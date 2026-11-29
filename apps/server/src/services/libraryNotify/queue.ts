import type {
  LibraryNotifyBinding,
  LibraryNotifyProvider,
} from '../../db/schema.ts'
import type { NotifyConnection } from './config.ts'
import type { NotifyDiscovery, NotifyPeer } from './providers.ts'
import { posix } from 'node:path'
import { and, asc, count, eq, lte, notInArray, or, sql } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import {
  libraryNotifyConnections,
  libraryNotifyJobs,
  libraryNotifyProviders,
  storageMoves,
} from '../../db/schema.ts'
import { restoreInProgress } from '../backups/index.ts'
import { managedFolders } from '../library/files.ts'
import { logFor } from '../logs/index.ts'
import {
  notifyConnection,
  notifyInFlight,
  notifyLibraryOf,
  notifyPeer,
} from './config.ts'
import {
  bindingKeyOf,
  managedNotifyPath,
  mappedNotifyPath,
  notifyBranchIdentity,
  notifyRoot,
  notifyRootIdentity,
} from './paths.ts'
import {
  discoverNotifyPeer,
  LibraryNotifyError,
  notifyError,
  sendNotifyPaths,
} from './providers.ts'

type Transaction = Parameters<
  Parameters<ReturnType<typeof getDb>['transaction']>[0]
>[0]
type Job = typeof libraryNotifyJobs.$inferSelect
type ConnectionPatch = Partial<typeof libraryNotifyConnections.$inferInsert>

interface LibraryChange {
  folderId: string
  relPath: string
  kind: 'change' | 'remove'
}

const minute = 60_000
const debounce = 5_000
const maxDebounce = 30_000
const maxAge = 24 * 60 * minute
const maxPending = 5000
const jellyfinBatch = 100
const discoveryAge = 5 * minute
const delays = [minute, 5 * minute, 15 * minute, 60 * minute, 4 * 60 * minute]

/** Call inside the SQLite transaction that has just committed the file change. */
export function enqueueLibraryChanges(
  tx: Transaction,
  changes: LibraryChange[],
) {
  if (!changes.length)
    return

  const connections = tx
    .select()
    .from(libraryNotifyConnections)
    .where(eq(libraryNotifyConnections.enabled, true))
    .all()
  const now = Date.now()

  for (const connection of connections) {
    let pending = tx
      .select({ count: count() })
      .from(libraryNotifyJobs)
      .where(eq(libraryNotifyJobs.provider, connection.provider))
      .get()!
      .count
    let skipped = 0

    for (const change of changes) {
      const source = managedNotifyPath(change.relPath)
      if (!source)
        continue

      const bindingKey = bindingKeyOf(change.folderId, source.branch)
      const binding = connection.bindings.find(
        value => bindingKeyOf(value.folderId, value.branch) === bindingKey,
      )
      if (!binding)
        continue

      // Both changes and removals ask the receiver to read the current state.
      const path
        = connection.provider === 'plex'
          ? posix.dirname(source.relative)
          : source.relative
      if (!mappedNotifyPath(binding, path))
        continue

      const existing = tx
        .select()
        .from(libraryNotifyJobs)
        .where(
          and(
            eq(libraryNotifyJobs.provider, connection.provider),
            eq(libraryNotifyJobs.bindingKey, bindingKey),
            eq(libraryNotifyJobs.path, path),
          ),
        )
        .get()

      if (existing) {
        const nextAt = Math.min(
          existing.firstAt.getTime() + maxDebounce,
          now + debounce,
        )
        tx.update(libraryNotifyJobs)
          .set({
            generation: existing.generation + 1,
            touchedAt: new Date(now),
            nextAt: new Date(
              existing.attempts
                ? Math.max(existing.nextAt.getTime(), nextAt)
                : nextAt,
            ),
          })
          .where(eq(libraryNotifyJobs.id, existing.id))
          .run()
      }
      else if (pending < maxPending) {
        tx.insert(libraryNotifyJobs)
          .values({
            provider: connection.provider,
            revision: connection.revision,
            bindingKey,
            path,
            firstAt: new Date(now),
            touchedAt: new Date(now),
            nextAt: new Date(now + debounce),
          })
          .run()
        pending++
      }
      else {
        skipped++
      }
    }

    if (skipped) {
      tx.update(libraryNotifyConnections)
        .set({
          skippedCount: sql`${libraryNotifyConnections.skippedCount} + ${skipped}`,
          errorKind: connection.errorKind ?? 'overflow',
        })
        .where(eq(libraryNotifyConnections.provider, connection.provider))
        .run()
    }
  }
}

function matchingConnection(connection: NotifyConnection) {
  return and(
    eq(libraryNotifyConnections.provider, connection.provider),
    eq(libraryNotifyConnections.revision, connection.revision),
    eq(libraryNotifyConnections.enabled, true),
  )
}

function matchingJob(job: Job) {
  return and(
    eq(libraryNotifyJobs.id, job.id),
    eq(libraryNotifyJobs.revision, job.revision),
    eq(libraryNotifyJobs.generation, job.generation),
  )
}

function patchConnection(connection: NotifyConnection, patch: ConnectionPatch) {
  getDb()
    .update(libraryNotifyConnections)
    .set(patch)
    .where(matchingConnection(connection))
    .run()
}

function pruneExpired(connection: NotifyConnection, now: Date) {
  getDb().transaction((tx) => {
    const { changes } = tx
      .delete(libraryNotifyJobs)
      .where(
        and(
          eq(libraryNotifyJobs.provider, connection.provider),
          eq(libraryNotifyJobs.revision, connection.revision),
          lte(libraryNotifyJobs.firstAt, new Date(now.getTime() - maxAge)),
        ),
      )
      .run()

    if (changes) {
      tx.update(libraryNotifyConnections)
        .set({
          skippedCount: sql`${libraryNotifyConnections.skippedCount} + ${changes}`,
          errorKind: connection.errorKind ?? 'expired',
        })
        .where(matchingConnection(connection))
        .run()
    }
  })
}

function dueJobs(connection: NotifyConnection, now: Date) {
  const active = and(
    eq(libraryNotifyJobs.provider, connection.provider),
    eq(libraryNotifyJobs.revision, connection.revision),
    connection.blockedBindings.length
      ? notInArray(libraryNotifyJobs.bindingKey, connection.blockedBindings)
      : undefined,
  )
  const due = lte(libraryNotifyJobs.nextAt, now)

  if (connection.provider === 'plex') {
    return getDb()
      .select()
      .from(libraryNotifyJobs)
      .where(and(active, due))
      .orderBy(asc(libraryNotifyJobs.nextAt), asc(libraryNotifyJobs.id))
      .limit(1)
      .all()
  }

  const time = now.getTime()
  const group = getDb()
    .select({ key: libraryNotifyJobs.bindingKey })
    .from(libraryNotifyJobs)
    .where(active)
    .groupBy(libraryNotifyJobs.bindingKey)
    .having(
      sql`min(${libraryNotifyJobs.nextAt}) <= ${time} AND
      min(min(${libraryNotifyJobs.firstAt}) + ${maxDebounce},
        max(${libraryNotifyJobs.touchedAt}) + ${debounce}) <= ${time}`,
    )
    .orderBy(sql`min(${libraryNotifyJobs.nextAt})`)
    .limit(1)
    .get()
  if (!group)
    return []

  return getDb()
    .select()
    .from(libraryNotifyJobs)
    .where(and(active, due, eq(libraryNotifyJobs.bindingKey, group.key)))
    .orderBy(asc(libraryNotifyJobs.nextAt), asc(libraryNotifyJobs.id))
    .limit(jellyfinBatch)
    .all()
}

function libraryIsMoving() {
  return Boolean(
    getDb()
      .select({ id: storageMoves.id })
      .from(storageMoves)
      .where(
        and(
          eq(storageMoves.kind, 'library'),
          or(
            eq(storageMoves.status, 'running'),
            sql`json_type(${storageMoves.recovery}, '$.current') = 'object'`,
          ),
        ),
      )
      .limit(1)
      .get(),
  )
}

async function localRootOf(binding: LibraryNotifyBinding) {
  const folder = managedFolders().find(
    folder => folder.id === binding.folderId,
  )
  if (!folder || notifyRoot(folder.path) !== binding.localRoot)
    throw new LibraryNotifyError('mapping')

  const identity = await notifyRootIdentity(folder.path)
  if (identity === undefined)
    return false

  if (
    !identity
    || identity.device !== binding.localIdentity?.device
    || identity.inode !== binding.localIdentity?.inode
  ) {
    throw new LibraryNotifyError('mapping')
  }

  if (folder.status === 'offline' || folder.status === 'denied')
    return false

  const current = await notifyBranchIdentity(
    folder.path,
    binding.branch,
    identity.device,
  )
  if (current === null)
    return false

  if (!current)
    return !binding.branchIdentity

  if (
    current.device !== binding.branchIdentity?.device
    || current.inode !== binding.branchIdentity?.inode
    || current.mountRoot !== binding.branchIdentity?.mountRoot
  ) {
    throw new LibraryNotifyError('mapping')
  }

  return true
}

const cachedDiscovery = new Map<
  LibraryNotifyProvider,
  { revision: string, expiresAt: number, discovery: NotifyDiscovery }
>()

async function refreshedDiscovery(
  connection: NotifyConnection,
  peer: NotifyPeer,
  signal: AbortSignal,
) {
  const cached = cachedDiscovery.get(connection.provider)
  if (cached?.revision === connection.revision && cached.expiresAt > Date.now())
    return cached.discovery

  const discovery = await discoverNotifyPeer(peer, signal)
  signal.throwIfAborted()

  if (discovery.server.id !== connection.serverId)
    throw new LibraryNotifyError('stale')

  cachedDiscovery.set(connection.provider, {
    revision: connection.revision,
    expiresAt: Date.now() + discoveryAge,
    discovery,
  })
  return discovery
}

function blockBinding(connection: NotifyConnection, key: string) {
  patchConnection(connection, {
    blockedBindings: [...connection.blockedBindings, key],
    // Another binding can still be delivered.
    failureCount: 0,
    retryAt: null,
    errorKind: 'mapping',
  })
  logFor('storage').warn(
    { event: 'library_notify.mapping', provider: connection.provider },
    'Media server path mapping needs attention',
  )
}

function accept(connection: NotifyConnection, jobs: Job[]) {
  getDb().transaction((tx) => {
    for (const job of jobs)
      tx.delete(libraryNotifyJobs).where(matchingJob(job)).run()

    tx.update(libraryNotifyConnections)
      .set({
        acceptedAt: new Date(),
        errorKind: connection.blockedBindings.length
          ? 'mapping'
          : sql`CASE WHEN ${libraryNotifyConnections.errorKind} IN ('expired', 'overflow')
          THEN ${libraryNotifyConnections.errorKind} END`,
        retryAt: null,
        failureCount: 0,
      })
      .where(matchingConnection(connection))
      .run()
  })
}

function retryDelay(attempts: number) {
  return Math.round(
    delays[Math.min(attempts, delays.length - 1)]!
    * (0.95 + Math.random() * 0.1),
  )
}

function deferLocal(jobs: Job[]) {
  const now = Date.now()
  getDb().transaction((tx) => {
    for (const job of jobs) {
      tx.update(libraryNotifyJobs)
        .set({
          nextAt: new Date(now + retryDelay(job.attempts)),
          attempts: job.attempts + 1,
        })
        .where(matchingJob(job))
        .run()
    }
  })
}

async function bindingReady(
  binding: LibraryNotifyBinding,
  jobs: Job[],
  signal: AbortSignal,
) {
  const ready = await localRootOf(binding)
  signal.throwIfAborted()
  if (!ready)
    deferLocal(jobs)

  return ready
}

function failConnection(
  connection: NotifyConnection,
  error: LibraryNotifyError,
) {
  cachedDiscovery.delete(connection.provider)
  const retry = error.kind === 'unavailable'
  const wait = Math.max(
    retryDelay(connection.failureCount),
    error.details.retryAfter ?? 0,
  )
  patchConnection(
    connection,
    retry
      ? {
          errorKind: error.kind,
          failureCount: connection.failureCount + 1,
          retryAt: new Date(Date.now() + Math.min(maxAge, wait)),
        }
      : { errorKind: error.kind, blocked: true, retryAt: null },
  )

  logFor('storage').warn(
    {
      event: 'library_notify.delivery_failed',
      provider: connection.provider,
      errorKind: error.kind,
    },
    'Media server update request failed',
  )
}

async function deliver(
  connection: NotifyConnection,
  jobs: Job[],
  signal: AbortSignal,
) {
  const key = jobs[0]!.bindingKey
  const binding = connection.bindings.find(
    binding => bindingKeyOf(binding.folderId, binding.branch) === key,
  )
  if (!binding)
    return blockBinding(connection, key)

  const paths = jobs.map(job => mappedNotifyPath(binding, job.path))
  if (!paths.every(path => path !== undefined))
    return blockBinding(connection, key)

  try {
    if (!(await bindingReady(binding, jobs, signal)))
      return
    const peer = notifyPeer(connection)
    const discovery = await refreshedDiscovery(connection, peer, signal)
    if (!notifyLibraryOf(connection.provider, binding, discovery))
      return blockBinding(connection, key)

    if (!(await bindingReady(binding, jobs, signal)))
      return
    if (
      libraryIsMoving()
      || restoreInProgress()
      || notifyConnection(connection.provider)?.revision !== connection.revision
    ) {
      return
    }

    try {
      await sendNotifyPaths(peer, binding.libraryId, paths, signal)
    }
    catch (error) {
      if (
        !(error instanceof LibraryNotifyError)
        || error.details.status !== 404
      ) {
        throw error
      }

      cachedDiscovery.delete(connection.provider)
      const current = await refreshedDiscovery(connection, peer, signal)
      if (!notifyLibraryOf(connection.provider, binding, current))
        return blockBinding(connection, key)

      throw error
    }

    if (!signal.aborted)
      accept(connection, jobs)
  }
  catch (error) {
    if (signal.aborted)
      return

    const failure = notifyError(error)
    if (failure.kind === 'mapping')
      blockBinding(connection, key)
    else failConnection(connection, failure)
  }
}

export async function processLibraryNotify(
  provider: LibraryNotifyProvider,
  now = new Date(),
) {
  if (notifyInFlight.has(provider))
    return

  const connection = notifyConnection(provider)
  if (!connection?.enabled)
    return

  pruneExpired(connection, now)
  if (connection.blocked || (connection.retryAt && connection.retryAt > now))
    return

  const jobs = dueJobs(connection, now)
  if (!jobs.length || libraryIsMoving() || restoreInProgress())
    return

  const controller = new AbortController()
  notifyInFlight.set(provider, controller)
  try {
    await deliver(connection, jobs, controller.signal)
  }
  finally {
    if (notifyInFlight.get(provider) === controller)
      notifyInFlight.delete(provider)
  }
}

export function startLibraryNotifyScheduler() {
  const tick = () => {
    for (const provider of libraryNotifyProviders) {
      void processLibraryNotify(provider).catch(() =>
        logFor('storage').warn(
          { event: 'library_notify.scheduler_failed', provider },
          'Media server update scheduler failed',
        ),
      )
    }
  }

  const timer = setInterval(tick, 1000)
  timer.unref()
  tick()

  return () => {
    clearInterval(timer)
    for (const controller of notifyInFlight.values()) controller.abort()
    cachedDiscovery.clear()
  }
}

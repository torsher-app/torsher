import type {
  LibraryNotifyCheck,
  LibraryNotifyCheckInput,
  LibraryNotifyUpdate,
} from '../../dto/libraryNotify.ts'
import type {
  LibraryNotifyBinding,
  LibraryNotifyProvider,
} from '../../db/schema.ts'
import type { NotifyDiscovery, NotifyPeer } from './providers.ts'
import { randomUUID } from 'node:crypto'
import { and, count, eq, gt, notInArray } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import {
  libraryNotifyConnections,
  libraryNotifyJobs,
} from '../../db/schema.ts'
import { managedFolders } from '../library/files.ts'
import { previewTrustedAddress } from '../net/trustedHttp.ts'
import { decryptSecret, encryptSecret } from '../secrets/index.ts'
import {
  bindingKeyOf,
  containsNotifyPath,
  notifyBranchIdentity,
  notifyLocation,
  notifyRoot,
  notifyRootIdentity,
  overlappingNotifyPaths,
} from './paths.ts'
import {
  discoverNotifyPeer,
  LibraryNotifyError,
  notifyBase,
  notifyError,
} from './providers.ts'

export type NotifyConnection = typeof libraryNotifyConnections.$inferSelect

export const notifyInFlight = new Map<LibraryNotifyProvider, AbortController>()

const firstClientId = { plex: randomUUID(), jellyfin: randomUUID() }

export function notifyConnection(provider: LibraryNotifyProvider) {
  return getDb()
    .select()
    .from(libraryNotifyConnections)
    .where(eq(libraryNotifyConnections.provider, provider))
    .get()
}

function nextLocalRetry(connection: NotifyConnection) {
  if (!connection.enabled || connection.blocked)
    return undefined

  // Job attempts are only incremented for local-root unavailability.
  return getDb()
    .select({ nextAt: libraryNotifyJobs.nextAt })
    .from(libraryNotifyJobs)
    .where(
      and(
        eq(libraryNotifyJobs.provider, connection.provider),
        eq(libraryNotifyJobs.revision, connection.revision),
        gt(libraryNotifyJobs.attempts, 0),
        connection.blockedBindings.length
          ? notInArray(libraryNotifyJobs.bindingKey, connection.blockedBindings)
          : undefined,
      ),
    )
    .orderBy(libraryNotifyJobs.nextAt)
    .limit(1)
    .get()
    ?.nextAt
}

function view(connection: NotifyConnection) {
  const localRetryAt = nextLocalRetry(connection)
  const localError = localRetryAt ? ('unavailable' as const) : null
  return {
    provider: connection.provider,
    url: connection.url,
    enabled: connection.enabled,
    hasToken: Boolean(connection.encryptedToken),
    server: {
      id: connection.serverId,
      name: connection.serverName,
      version: connection.serverVersion,
    },
    lanAddresses: connection.lanAddresses,
    bindings: connection.bindings.map(
      ({ folderId, localRoot, branch, libraryId, location, remoteRoot }) => ({
        folderId,
        localRoot,
        branch,
        libraryId,
        location,
        remoteRoot,
      }),
    ),
    pendingCount: getDb()
      .select({ count: count() })
      .from(libraryNotifyJobs)
      .where(eq(libraryNotifyJobs.provider, connection.provider))
      .get()!
      .count,
    skippedCount: connection.skippedCount,
    acceptedAt: connection.acceptedAt?.toISOString() ?? null,
    retryAt: (connection.retryAt ?? localRetryAt)?.toISOString() ?? null,
    errorKind:
      connection.errorKind
      ?? (connection.blockedBindings.length ? ('mapping' as const) : localError),
  }
}

export function getLibraryNotify() {
  return {
    roots: managedFolders().map(({ id, path }) => ({ id, path })),
    connections: getDb()
      .select()
      .from(libraryNotifyConnections)
      .all()
      .map(view),
  }
}

export async function previewNotifyAddress(input: string) {
  const url = notifyBase(input)
  try {
    return { url, ...(await previewTrustedAddress(new URL(url))) }
  }
  catch (error) {
    throw notifyError(error)
  }
}

function sameAddresses(a: string[], b: string[]) {
  return (
    a.length === b.length
    && new Set(b).size === b.length
    && a.every(address => b.includes(address))
  )
}

function validToken(token: string | undefined): token is string {
  return Boolean(
    token
    && token.length <= 512
    && [...token].every(
      character =>
        character >= '!'
        && character <= '~'
        && character !== '"'
        && character !== '\\',
    ),
  )
}

function readToken(connection: NotifyConnection) {
  try {
    return decryptSecret(connection.encryptedToken)
  }
  catch {
    throw new LibraryNotifyError('auth')
  }
}

export function notifyPeer(connection: NotifyConnection): NotifyPeer {
  return {
    provider: connection.provider,
    url: connection.url,
    clientId: connection.clientId,
    lanAddresses: connection.lanAddresses,
    token: readToken(connection),
  }
}

async function inspect(
  input: LibraryNotifyCheckInput,
  previous?: NotifyConnection,
) {
  const target = await previewNotifyAddress(input.url)
  const sameBase = previous?.url === target.url ? previous : undefined
  const lanAddresses = target.private ? target.addresses : []
  const approved = input.lanAddresses ?? sameBase?.lanAddresses ?? []

  if (target.private && !approved.length)
    throw new LibraryNotifyError('needs_confirmation', { lanAddresses })

  const addressClassChanged
    = sameBase
      && sameBase.errorKind !== 'needs_confirmation'
      && Boolean(sameBase.lanAddresses.length) !== target.private
  if (
    !sameAddresses(lanAddresses, approved)
    || (addressClassChanged && (!input.token || input.lanAddresses === undefined))
  ) {
    throw new LibraryNotifyError('address_changed', { lanAddresses })
  }

  const token = input.token ?? (sameBase && readToken(sameBase))
  if (!validToken(token))
    throw new LibraryNotifyError('auth')

  const peer: NotifyPeer = {
    provider: input.provider,
    url: target.url,
    clientId: previous?.clientId ?? firstClientId[input.provider],
    token,
    lanAddresses,
  }
  const discovery = await discoverNotifyPeer(peer)
  if (
    new Set(discovery.libraries.map(library => library.id)).size
      !== discovery.libraries.length
  ) {
    throw new LibraryNotifyError('unsupported')
  }

  return { peer, discovery }
}

export async function checkLibraryNotify(
  input: LibraryNotifyCheckInput,
): Promise<LibraryNotifyCheck> {
  const { peer, discovery } = await inspect(
    input,
    notifyConnection(input.provider),
  )
  return {
    server: discovery.server,
    libraries: discovery.libraries
      .filter(library => library.branches.length && library.locations.length)
      .map(({ id, name, branches, locations }) => ({
        id,
        name,
        branches,
        locations,
      })),
    lanAddresses: peer.lanAddresses,
  }
}

export function notifyLibraryOf(
  provider: LibraryNotifyProvider,
  binding: LibraryNotifyBinding,
  discovery: NotifyDiscovery,
) {
  const matching = discovery.libraries.filter(
    library => library.id === binding.libraryId,
  )
  const library = matching[0]
  if (
    matching.length !== 1
    || !library
    || !library.branches.includes(binding.branch)
    || !library.locations.includes(binding.location)
    || notifyRoot(binding.remoteRoot) !== binding.remoteRoot
    || !containsNotifyPath(binding.location, binding.remoteRoot)
    || (binding.libraryKey !== undefined && binding.libraryKey !== library.key)
  ) {
    return undefined
  }

  if (
    provider === 'jellyfin'
    && discovery.libraries.some(
      other =>
        other.id !== library.id
        && other.locations.some(path =>
          overlappingNotifyPaths(path, binding.remoteRoot),
        ),
    )
  ) {
    return undefined
  }

  return library
}

async function validateBindings(
  provider: LibraryNotifyProvider,
  bindings: LibraryNotifyBinding[],
  discovery: NotifyDiscovery,
) {
  const roots = new Map(
    managedFolders().map(root => [root.id, notifyRoot(root.path)]),
  )
  const matched: LibraryNotifyBinding[] = []
  const selected = new Set<string>()

  for (const value of bindings) {
    const { folderId, branch, libraryId } = value
    const localRoot = notifyRoot(value.localRoot)
    const location = notifyLocation(value.location)
    const remoteRoot = notifyRoot(value.remoteRoot)
    const key = bindingKeyOf(folderId, branch)
    if (
      !localRoot
      || localRoot !== roots.get(folderId)
      || !location
      || !remoteRoot
      || selected.has(key)
      || matched.some(binding =>
        overlappingNotifyPaths(binding.remoteRoot, remoteRoot),
      )
    ) {
      throw new LibraryNotifyError('mapping')
    }

    const binding = {
      folderId,
      branch,
      libraryId,
      localRoot,
      location,
      remoteRoot,
    }
    const library = notifyLibraryOf(provider, binding, discovery)
    if (!library)
      throw new LibraryNotifyError('mapping')

    const localIdentity = await notifyRootIdentity(localRoot)
    if (!localIdentity)
      throw new LibraryNotifyError('mapping')

    const branchIdentity = await notifyBranchIdentity(
      localRoot,
      branch,
      localIdentity.device,
    )
    if (branchIdentity === null)
      throw new LibraryNotifyError('mapping')

    matched.push({
      ...binding,
      libraryKey: library.key,
      localIdentity,
      branchIdentity,
    })
    selected.add(key)
  }

  return matched.sort((a, b) =>
    bindingKeyOf(a.folderId, a.branch).localeCompare(
      bindingKeyOf(b.folderId, b.branch),
    ),
  )
}

function changeWithoutNetwork(
  provider: LibraryNotifyProvider,
  type: 'disable' | 'delete',
) {
  const updated = getDb().transaction((tx) => {
    tx.delete(libraryNotifyJobs)
      .where(eq(libraryNotifyJobs.provider, provider))
      .run()

    if (type === 'delete') {
      tx.delete(libraryNotifyConnections)
        .where(eq(libraryNotifyConnections.provider, provider))
        .run()
      return undefined
    }

    return tx
      .update(libraryNotifyConnections)
      .set({
        enabled: false,
        revision: randomUUID(),
        blockedBindings: [],
        blocked: false,
        errorKind: null,
        failureCount: 0,
        retryAt: null,
      })
      .where(eq(libraryNotifyConnections.provider, provider))
      .returning()
      .get()
  })
  notifyInFlight.get(provider)?.abort()
  return updated
}

export async function updateLibraryNotify(
  provider: LibraryNotifyProvider,
  input: LibraryNotifyUpdate,
) {
  if (!input.enabled) {
    const disabled = changeWithoutNetwork(provider, 'disable')
    if (!disabled)
      throw new LibraryNotifyError('stale')

    return view(disabled)
  }

  const previous = notifyConnection(provider)
  const { peer, discovery } = await inspect({ ...input, provider }, previous)
  if (discovery.server.id !== input.expectedServerId)
    throw new LibraryNotifyError('stale')

  const bindings = await validateBindings(provider, input.bindings, discovery)
  const revision = randomUUID()
  const encryptedToken
    = input.token || !previous
      ? encryptSecret(peer.token)
      : previous.encryptedToken

  const updated = getDb().transaction((tx) => {
    if (notifyConnection(provider)?.revision !== previous?.revision)
      throw new LibraryNotifyError('stale')

    // A credential or address confirmation for the same instance can resume
    // pending work. Rebinding a path never forwards its old pending work.
    const unchangedDestination
      = previous?.enabled
        && previous.url === peer.url
        && previous.serverId === discovery.server.id
        && JSON.stringify(previous.bindings) === JSON.stringify(bindings)
    if (unchangedDestination) {
      tx.update(libraryNotifyJobs)
        .set({ revision, attempts: 0, nextAt: new Date() })
        .where(eq(libraryNotifyJobs.provider, provider))
        .run()
    }
    else {
      tx.delete(libraryNotifyJobs)
        .where(eq(libraryNotifyJobs.provider, provider))
        .run()
    }

    const values = {
      revision,
      clientId: peer.clientId,
      url: peer.url,
      encryptedToken,
      lanAddresses: peer.lanAddresses,
      serverId: discovery.server.id,
      serverName: discovery.server.name,
      serverVersion: discovery.server.version,
      bindings,
      enabled: true,
      blocked: false,
      blockedBindings: [],
      errorKind: null,
      retryAt: null,
      failureCount: 0,
      skippedCount: unchangedDestination ? previous.skippedCount : 0,
      acceptedAt: unchangedDestination ? previous.acceptedAt : null,
    }
    return tx
      .insert(libraryNotifyConnections)
      .values({ provider, ...values })
      .onConflictDoUpdate({
        target: libraryNotifyConnections.provider,
        set: values,
      })
      .returning()
      .get()
  })
  notifyInFlight.get(provider)?.abort()
  return view(updated)
}

export function deleteLibraryNotify(provider: LibraryNotifyProvider) {
  changeWithoutNetwork(provider, 'delete')
}

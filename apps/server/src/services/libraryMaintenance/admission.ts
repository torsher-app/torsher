import { basename, dirname, join, resolve } from 'node:path'
import { torrentDir } from '../storage/paths.ts'
import { AsyncLocalStorage } from 'node:async_hooks'
import { restoreHeld } from './restore.ts'
import type { EngineMaintenanceOperation } from '../engine/client.ts'
import { and, eq, inArray, ne, or } from 'drizzle-orm'
import { statSync } from 'node:fs'
import { getDb } from '../../db/index.ts'
import {
  libraryFolders,
  maintenanceFiles,
  maintenanceGroups,
  maintenanceOperations,
  mediaFiles,
  torrents,
  torrentUpdates,
  trackedTopics,
} from '../../db/schema.ts'
import { getSetting } from '../settings/index.ts'

export interface MaintenanceResource {
  titleId?: string | null
  torrentId?: string | null
  mediaFileId?: string | null
  infoHash?: string | null
  groupId?: string
  global?: boolean
  libraryTopology?: boolean
  paths?: string[]
  producer?: boolean
}
export class MaintenanceBusyError extends Error {
  readonly statusCode = 409
  readonly code = 'maintenance_resource_held'
  constructor() {
    super('maintenance_resource_held')
  }
}
const shared = new Map<symbol, Set<string>>()
const sharedScope = new AsyncLocalStorage<Set<symbol>>()
export function withMaintenanceScope<T>(run: () => Promise<T>) {
  return sharedScope.getStore() ? run() : sharedScope.run(new Set(), run)
}
const exclusive = new Map<symbol, Set<string>>()
const replacementTokens = new Set<symbol>()
const ownerContext = new AsyncLocalStorage<{
  id: string
  token: symbol
  keys: Set<string>
}>()
// Имя в одном каталоге остаётся тем же ресурсом через разные bind mounts.
export function maintenancePathKeys(path: string) {
  const keys = [`path:${path}`]
  try {
    const parent = statSync(dirname(path), { bigint: true })
    keys.push(`entry:${parent.dev}:${parent.ino}:${basename(path)}`)
  }
  catch {
    /* Отсутствующий путь всё ещё защищён исходным именем. */
  }
  return keys
}
export function resourceKeys(ref: MaintenanceResource) {
  const db = getDb()
  const keys = new Set<string>()
  for (const path of ref.paths ?? []) {
    [path, `${path}.part`]
      .flatMap(maintenancePathKeys)
      .forEach(key => keys.add(key))
  }
  if (ref.global)
    keys.add('*')
  if (ref.libraryTopology)
    keys.add('library-topology')
  if (ref.titleId)
    keys.add(`title:${ref.titleId}`)
  if (ref.torrentId)
    keys.add(`torrent:${ref.torrentId}`)
  if (ref.infoHash)
    keys.add(`hash:${ref.infoHash}`)
  if (ref.mediaFileId) {
    keys.add(`file:${ref.mediaFileId}`)
    const file = db
      .select()
      .from(mediaFiles)
      .where(eq(mediaFiles.id, ref.mediaFileId))
      .get()
    if (file?.titleId)
      keys.add(`title:${file.titleId}`)
    if (file) {
      const folder = db
        .select()
        .from(libraryFolders)
        .where(eq(libraryFolders.id, file.folderId))
        .get()
      if (folder) {
        maintenancePathKeys(join(folder.path, file.relPath)).forEach(key =>
          keys.add(key),
        )
      }
    }
  }
  if (ref.torrentId || ref.infoHash) {
    const torrent = db
      .select()
      .from(torrents)
      .where(
        or(
          ref.torrentId ? eq(torrents.id, ref.torrentId) : undefined,
          ref.infoHash ? eq(torrents.infoHash, ref.infoHash) : undefined,
        ),
      )
      .get()
    if (torrent) {
      for (const file of torrent.files ?? []) {
        const path
          = torrent.files?.length === 1 && file.path === torrent.name
            ? resolve(torrentDir(torrent), torrent.name)
            : resolve(torrentDir(torrent), torrent.name, file.path)
        const paths = [path, `${path}.part`]
        paths.flatMap(maintenancePathKeys).forEach(key => keys.add(key))
      }
      keys.add(`hash:${torrent.infoHash}`)
      if (torrent.titleId)
        keys.add(`title:${torrent.titleId}`)
    }
  }
  const owned = ref.mediaFileId
    ? db
        .select({ groupId: maintenanceFiles.groupId })
        .from(maintenanceFiles)
        .where(eq(maintenanceFiles.mediaFileId, ref.mediaFileId))
        .all()
        .map(file => file.groupId)
    : []
  const conditions = [
    ref.groupId ? eq(maintenanceGroups.id, ref.groupId) : undefined,
    ref.torrentId ? eq(maintenanceGroups.torrentId, ref.torrentId) : undefined,
    ref.infoHash
      ? eq(maintenanceGroups.initialInfoHash, ref.infoHash)
      : undefined,
    ref.titleId ? eq(maintenanceGroups.titleId, ref.titleId) : undefined,
    owned.length ? inArray(maintenanceGroups.id, owned) : undefined,
  ].filter(item => item !== undefined)
  if (conditions.length) {
    for (const group of db
      .select()
      .from(maintenanceGroups)
      .where(or(...conditions))
      .all()) {
      for (const file of db
        .select({ path: maintenanceFiles.path })
        .from(maintenanceFiles)
        .where(eq(maintenanceFiles.groupId, group.id))
        .all())
        maintenancePathKeys(file.path).forEach(key => keys.add(key))
      keys.add(`group:${group.id}`)
      keys.add(`hash:${group.initialInfoHash}`)
      keys.add(`title:${group.titleId}`)
    }
  }
  // Связываем пути по индексам title/torrent/file: другой bind mount может
  // принадлежать иной группе. Полные таблицы на playback hot path не читаем.
  {
    const titles = [...keys]
      .filter(key => key.startsWith('title:'))
      .map(key => key.slice(6))
    const conditions = [
      titles.length ? inArray(mediaFiles.titleId, titles) : undefined,
      ref.torrentId ? eq(mediaFiles.torrentId, ref.torrentId) : undefined,
      ref.mediaFileId ? eq(mediaFiles.id, ref.mediaFileId) : undefined,
    ].filter(item => item !== undefined)
    if (conditions.length) {
      for (const file of db
        .select({ root: libraryFolders.path, path: mediaFiles.relPath })
        .from(mediaFiles)
        .innerJoin(libraryFolders, eq(libraryFolders.id, mediaFiles.folderId))
        .where(or(...conditions))
        .all()) {
        maintenancePathKeys(join(file.root, file.path)).forEach(key =>
          keys.add(key),
        )
      }
    }
  }
  return keys
}
function overlaps(a: Set<string>, b: Set<string>) {
  return a.has('*') || b.has('*') || [...a].some(key => b.has(key))
}
export function unresolvedOperations() {
  return getDb()
    .select()
    .from(maintenanceOperations)
    .where(
      or(
        and(
          ne(maintenanceOperations.state, 'cleaned'),
          ne(maintenanceOperations.state, 'cancelled'),
        ),
        and(
          eq(maintenanceOperations.state, 'cleaned'),
          ne(maintenanceOperations.engineStage, 'finalized'),
        ),
      ),
    )
    .all()
}
/** Вызывается синхронно до первого await: между проверкой и арендой нет окна. */
export function acquireMaintenanceLease(ref: MaintenanceResource) {
  const keys = resourceKeys(ref)
  const owner = ownerContext.getStore()
  if (
    owner
    && exclusive.get(owner.token) === owner.keys
    && [...keys]
      .filter(key => !key.startsWith('entry:'))
      .every(key => owner.keys.has(key))
  ) {
    return () => {}
  }
  if (
    replacementFences().some(
      fence => fence.id !== owner?.id && overlaps(keys, fence.keys),
    )
  ) {
    throw new MaintenanceBusyError()
  }
  if (ref.producer && restoreHeld())
    throw new MaintenanceBusyError()
  if (
    externalMaintenanceFences()
      .filter(fence => !['finalized', 'cancelled'].includes(fence.state))
      .some(fence =>
        overlaps(
          keys,
          new Set([
            `hash:${fence.manifest.infoHash}`,
            ...fence.manifest.paths.flatMap(path =>
              maintenancePathKeys(path.path),
            ),
          ]),
        ),
      )
      || [...exclusive.values()].some(other => overlaps(keys, other))
      || unresolvedOperations().some(op =>
        overlaps(
          keys,
          new Set([
            `group:${op.groupId}`,
            `title:${op.titleId}`,
            `hash:${op.manifest.infoHash}`,
            ...op.manifest.paths.flatMap(path =>
              maintenancePathKeys(path.path),
            ),
          ]),
        ),
      )
  ) {
    throw new MaintenanceBusyError()
  }
  const id = Symbol('maintenance-lease')
  shared.set(id, keys)
  sharedScope.getStore()?.add(id)
  return () => {
    shared.delete(id)
    sharedScope.getStore()?.delete(id)
  }
}
export async function withMaintenanceLease<T>(
  ref: MaintenanceResource,
  run: () => Promise<T>,
): Promise<T> {
  return withMaintenanceScope(async () => {
    const release = acquireMaintenanceLease(ref)
    try {
      return await run()
    }
    finally {
      release()
    }
  })
}
/** Политика может меняться у остановленной операции, но не во время unlink. */
export function assertMaintenancePolicyChange(ref: MaintenanceResource) {
  const keys = resourceKeys(ref)
  const owner = ownerContext.getStore()
  if (
    [...exclusive.entries()].some(
      ([token, other]) =>
        token !== owner?.token
        && !replacementTokens.has(token)
        && overlaps(keys, other),
    )
  ) {
    throw new MaintenanceBusyError()
  }
}
export function acquireMaintenanceExclusive(
  resource: string | MaintenanceResource,
  paths: string[] = [],
) {
  const keys = resourceKeys(
    typeof resource === 'string' ? { groupId: resource } : resource,
  )
  for (const path of paths) {
    for (const key of maintenancePathKeys(path)) keys.add(key)
  }
  if (
    [...shared.values(), ...exclusive.values()].some(other =>
      overlaps(keys, other),
    )
  ) {
    throw new MaintenanceBusyError()
  }
  const id = Symbol('maintenance-lease')
  exclusive.set(id, keys)
  return () => {
    exclusive.delete(id)
  }
}
export function assertMaintenanceMutation(ref: MaintenanceResource) {
  acquireMaintenanceLease(ref)()
}

export function externalMaintenanceFences() {
  return (
    getSetting<EngineMaintenanceOperation[]>('maintenanceExternalFences') ?? []
  )
}

/** Reading journals here installs fences before any producer, including on restart. */
export function replacementFences() {
  const db = getDb()
  return db
    .select()
    .from(torrentUpdates)
    .all()
    .filter(
      op =>
        ['preparing', 'committing', 'relinked', 'activated'].includes(
          op.status,
        )
        || ((op.manifest?.linksCreated || op.manifest?.oldForgotten)
          && !['done', 'cancelled'].includes(op.status)),
    )
    .map(op => ({
      id: `manual:${op.id}`,
      keys: new Set([
        `torrent:${op.oldTorrentId}`,
        `torrent:${op.nextTorrentId}`,
        `hash:${op.oldInfoHash}`,
        `hash:${op.nextInfoHash}`,
        ...(op.titleId ? [`title:${op.titleId}`] : []),
        ...resourceKeys({ torrentId: op.oldTorrentId }),
        ...resourceKeys({ torrentId: op.nextTorrentId }),
        ...(op.manifest?.cleanup.paths ?? []).flatMap(maintenancePathKeys),
        ...(op.manifest?.next.files ?? []).flatMap((file) => {
          const path
            = op.manifest!.next.files.length === 1
              && file.path === op.manifest!.next.name
              ? resolve(
                  torrentDir({ downloadDir: op.manifest!.old.downloadDir }),
                  op.manifest!.next.name,
                )
              : resolve(
                  torrentDir({ downloadDir: op.manifest!.old.downloadDir }),
                  op.manifest!.next.name,
                  file.path,
                )
          const paths = [path, `${path}.part`]
          return paths.flatMap(maintenancePathKeys)
        }),
      ]),
    }))
}

function topicFences() {
  const db = getDb()
  return db
    .select()
    .from(trackedTopics)
    .all()
    .flatMap(topic =>
      topic.refresh
      && ['committing', 'relinked', 'added'].includes(topic.refresh.stage)
        ? [
            {
              id: `topic:${topic.id}`,
              keys: new Set([
                `title:${topic.titleId}`,
                `hash:${topic.infoHash}`,
                `torrent:${topic.refresh.torrentId}`,
                ...resourceKeys({ torrentId: topic.refresh.torrentId }),
                ...(topic.torrentId
                  ? [...resourceKeys({ torrentId: topic.torrentId })]
                  : []),
                ...(topic.refresh.cleanup?.paths ?? []).flatMap(
                  maintenancePathKeys,
                ),
              ]),
            },
          ]
        : [],
    )
}

/** The owner token is internal and valid only inside this exact exclusive lease. */
export async function withReplacementExclusive<T>(
  id: string,
  refs: MaintenanceResource[],
  run: () => Promise<T>,
) {
  const current = ownerContext.getStore()
  if (current?.id === id && exclusive.get(current.token) === current.keys)
    return run()
  const keys = new Set(refs.flatMap(ref => [...resourceKeys(ref)]))
  if (
    restoreHeld()
    || [...shared.entries()].some(
      ([token, other]) =>
        !sharedScope.getStore()?.has(token) && overlaps(keys, other),
    )
    || [...exclusive.values()].some(other => overlaps(keys, other))
    || replacementFences().some(
      fence => fence.id !== id && overlaps(keys, fence.keys),
    )
    || topicFences().some(
      fence => fence.id !== id && overlaps(keys, fence.keys),
    )
    || unresolvedOperations().some(op =>
      overlaps(keys, resourceKeys({ groupId: op.groupId })),
    )
  ) {
    throw new MaintenanceBusyError()
  }
  const token = Symbol('replacement-owner')
  exclusive.set(token, keys)
  replacementTokens.add(token)
  try {
    return await ownerContext.run({ id, token, keys }, run)
  }
  finally {
    exclusive.delete(token)
    replacementTokens.delete(token)
  }
}

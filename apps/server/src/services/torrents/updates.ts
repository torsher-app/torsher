import { restoreHeld } from '../libraryMaintenance/restore.ts'
import { Buffer } from 'node:buffer'
import type {
  Torrent,
  TorrentUpdate,
  TorrentUpdateManifest,
} from '../../db/schema.ts'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import {
  matchFiles,
  parseRelease,
  videoResolution,
} from '@torsher/release-parser'
import { and, eq, isNull, or } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import {
  followEpisodes,
  mediaFiles,
  titleProgress,
  torrents,
  torrentUpdates,
  trackedTopics,
  watchStates,
} from '../../db/schema.ts'
import { isEngineReady } from '../engine/index.ts'
import {
  MaintenanceBusyError,
  withReplacementExclusive,
} from '../libraryMaintenance/admission.ts'
import { durableSqlite } from '../libraryMaintenance/durable.ts'
import { protectReplacement } from '../libraryMaintenance/provenance.ts'
import { relinkMediaFiles } from '../library/files.ts'
import { relinkTitleProgress } from '../sources/progress.ts'
import { ensureSpaceFor, InsufficientStorageError } from '../storage/index.ts'
import { isMovingTorrent } from '../storage/moving.ts'
import { torrentDir } from '../storage/paths.ts'
import { isStreaming } from '../storage/streams.ts'
import {
  addMagnet,
  addTorrentFile,
  getTorrent,
  resolveTorrent,
  restoreTorrentStorage,
} from './index.ts'
import {
  carryMap,
  diskPathOf,
  executeReplacement,
  forgetKeepingFiles,
  moveWatchStates,
  NoLinkError,
  prepareReplacementFiles,
  removeReplacementFiles,
  replacementPathIdentities,
  replacementPathsUnchanged,
  replacementRemovalIdentities,
  replacementSafety,
  unlinkCarried,
} from './refresh.ts'

const ACTIVE: TorrentUpdate['status'][] = [
  'waiting',
  'preparing',
  'committing',
  'relinked',
  'activated',
]
const IRREVERSIBLE: TorrentUpdate['status'][] = [
  'committing',
  'relinked',
  'activated',
  'done',
]
export class TorrentUpdateError extends Error {
  readonly statusCode = 409
}
function save(id: string, patch: Partial<typeof torrentUpdates.$inferInsert>) {
  return getDb()
    .update(torrentUpdates)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(torrentUpdates.id, id))
    .returning()
    .get()
}
export function getTorrentUpdate(oldId: string, id: string) {
  return getDb()
    .select()
    .from(torrentUpdates)
    .where(
      and(eq(torrentUpdates.id, id), eq(torrentUpdates.oldTorrentId, oldId)),
    )
    .get()
}
export function listTorrentUpdates(oldId: string) {
  return getDb()
    .select()
    .from(torrentUpdates)
    .where(eq(torrentUpdates.oldTorrentId, oldId))
    .all()
}
export function torrentUpdateResponse(op: TorrentUpdate) {
  return {
    id: op.id,
    oldTorrentId: op.oldTorrentId,
    nextTorrentId: op.nextTorrentId,
    status: op.status,
    snapshot: op.snapshot,
    reason: op.reason,
    summary: op.summary,
    torrentId:
      op.status === 'done' || op.status === 'unchanged'
        ? op.nextTorrentId
        : null,
  }
}
function dependencies(id: string) {
  const db = getDb()
  return {
    media: db
      .select()
      .from(mediaFiles)
      .where(
        or(
          eq(mediaFiles.torrentId, id),
          eq(mediaFiles.replacementTorrentId, id),
        ),
      )
      .all(),
    progress: db
      .select()
      .from(titleProgress)
      .where(eq(titleProgress.torrentId, id))
      .all(),
    watch: db
      .select()
      .from(watchStates)
      .where(eq(watchStates.torrentId, id))
      .all(),
    episodes: db
      .select()
      .from(followEpisodes)
      .where(eq(followEpisodes.torrentId, id))
      .all(),
    topics: db
      .select()
      .from(trackedTopics)
      .where(eq(trackedTopics.torrentId, id))
      .all(),
  }
}
function snapshotOf(torrent: Torrent) {
  const { torrentFile: _bytes, lastAccessAt: _access, ...snapshot } = torrent
  return snapshot
}
function dependencyIdentity(id: string) {
  const refs = dependencies(id)
  return {
    media: refs.media,
    topics: refs.topics,
    watch: refs.watch.map(row => ({
      profileId: row.profileId,
      torrentId: row.torrentId,
      fileIndex: row.fileIndex,
    })),
    progress: refs.progress.map(row => ({
      profileId: row.profileId,
      titleId: row.titleId,
      season: row.season,
      episode: row.episode,
      torrentId: row.torrentId,
      fileIndex: row.fileIndex,
      mediaFileId: row.mediaFileId,
    })),
    episodes: refs.episodes.map(row => ({
      followId: row.followId,
      season: row.season,
      episode: row.episode,
      torrentId: row.torrentId,
      fileIndex: row.fileIndex,
    })),
  }
}
function fingerprint(old: Torrent, next: Torrent) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        old: snapshotOf(old),
        next: snapshotOf(next),
        oldRefs: dependencyIdentity(old.id),
        nextRefs: dependencyIdentity(next.id),
      }),
    )
    .digest('hex')
}
function targets(torrent: Torrent) {
  const entries = (torrent.files ?? [])
    .map((file, index) => ({ ...file, index }))
    .filter(file => !file.padding)
  const parsed = parseRelease(torrent.name)
  const matches = matchFiles(entries, parsed)
  return new Map(
    entries.map((file, i) => {
      const match = matches[i]
      const season
        = match?.season
          ?? (parsed.seasons.length === 1 ? parsed.seasons[0] : undefined)
      return [
        file.index,
        match?.kind === 'video'
        && season !== undefined
        && match.episode !== undefined
          ? `${season}:${match.episode}:${match.episodeTo ?? match.episode}`
          : `path:${file.path}`,
      ]
    }),
  )
}
function sameRelease(old: Torrent, next: Torrent) {
  const a = parseRelease(old.name)
  const b = parseRelease(next.name)
  const names = (parsed: typeof a) =>
    Object.values(parsed.titles)
      .flat()
      .filter((value): value is string => typeof value === 'string')
      .map(value => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
  return (
    names(a).some(name => name && names(b).includes(name))
    && JSON.stringify(a.seasons) === JSON.stringify(b.seasons)
    && videoResolution(a)?.value === videoResolution(b)?.value
    && JSON.stringify(
      a.audio.map(track => [track.language, track.studio, track.type]),
    )
    === JSON.stringify(
      b.audio.map(track => [track.language, track.studio, track.type]),
    )
  )
}
async function buildManifest(
  old: Torrent,
  next: Torrent,
  permittedLinks = new Set<string>(),
): Promise<{
  manifest: TorrentUpdateManifest
  summary: NonNullable<TorrentUpdate['summary']>
  reason: TorrentUpdate['reason']
}> {
  const dir = resolve(torrentDir(old))
  const bytes = carryMap(old, next)
  const from = targets(old)
  const to = targets(next)
  const targetMap = new Map<number, number>()
  for (const [index, key] of from) {
    const candidates = [...to].filter(([, value]) => value === key)
    if (candidates.length === 1)
      targetMap.set(index, candidates[0]![0])
  }
  const oldPaths = (old.files ?? []).flatMap(
    (_, index) => diskPathOf(old, index, dir) ?? [],
  )
  const nextPaths = new Set(
    (next.files ?? []).flatMap(
      (_, index) => diskPathOf(next, index, dir) ?? [],
    ),
  )
  const cleanup = oldPaths.filter(path => !nextPaths.has(path))
  const deps = dependencies(old.id)
  const nextDeps = dependencies(next.id)
  let reason: TorrentUpdate['reason'] = null
  if (!sameRelease(old, next)) {
    reason = 'different_release'
  }
  else if (
    (next.titleId && next.titleId !== old.titleId)
    || next.inEngine
    || next.retention === 'keep'
    || next.selectedFiles?.length
    || nextDeps.media.length
    || nextDeps.progress.length
    || nextDeps.watch.length
    || nextDeps.episodes.length
    || nextDeps.topics.length
  ) {
    reason = 'existing_version_conflict'
  }
  else if (deps.topics.some(row => row.refresh !== null)) {
    reason = 'unmapped_dependencies'
  }
  if (!reason) {
    reason = await replacementSafety(
      old,
      next,
      targetMap,
      bytes,
      dir,
      permittedLinks,
    )
  }
  const selected = (old.selectedFiles ?? []).flatMap(index =>
    targetMap.has(index) ? [targetMap.get(index)!] : [],
  )
  const mapPriority = (indexes: number[] | null) =>
    (indexes ?? []).flatMap(index =>
      targetMap.has(index) && selected.includes(targetMap.get(index)!)
        ? [targetMap.get(index)!]
        : [],
    )
  const oldByPath = new Map((old.files ?? []).map(file => [file.path, file]))
  const nextByPath = new Map(
    (next.files ?? []).map(file => [file.path, file]),
  )
  const summary = {
    added: [...nextByPath.keys()].filter(path => !oldByPath.has(path)),
    removed: [...oldByPath.keys()].filter(path => !nextByPath.has(path)),
    changed: [...nextByPath]
      .filter(
        ([path, file]) =>
          oldByPath.has(path) && oldByPath.get(path)!.size !== file.size,
      )
      .map(([path]) => path),
    carried: bytes.size,
    downloadBytes: selected
      .filter(index => ![...bytes.values()].includes(index))
      .reduce((sum, index) => sum + (next.files?.[index]?.size ?? 0), 0),
  }
  return {
    reason,
    summary,
    manifest: {
      old: {
        id: old.id,
        infoHash: old.infoHash,
        name: old.name,
        files: old.files ?? [],
        downloadDir: old.downloadDir,
        inEngine: old.inEngine,
      },
      next: {
        id: next.id,
        infoHash: next.infoHash,
        name: next.name,
        files: next.files ?? [],
      },
      retention: old.retention,
      selectedFiles: old.retention === 'cache' ? [] : selected,
      firstFiles: mapPriority(old.firstFiles),
      lowFiles: mapPriority(old.lowFiles),
      pauseReason: old.pauseReason,
      seedRule: old.seedRule,
      targetMap: [...targetMap],
      byteMap: [...bytes],
      cleanup: { root: join(dir, old.name), paths: cleanup },
      redownload: [],
      fingerprint: fingerprint(old, next),
      pathIdentities: await replacementPathIdentities(old, next, dir),
    },
  }
}
export async function refreshTorrentUpdate(op: TorrentUpdate) {
  if (op.status !== 'resolving' && op.status !== 'ready')
    return op
  const old = getTorrent(op.oldTorrentId)
  const next = getTorrent(op.nextTorrentId)
  if (!old || !next || next.status === 'failed')
    return save(op.id, { status: 'blocked', reason: 'metadata_unavailable' })
  if (next.status !== 'ready')
    return op
  if (op.status === 'ready' && op.snapshot === fingerprint(old, next))
    return op
  const { manifest, summary, reason } = await buildManifest(old, next)
  // A slow metadata/stat read cannot overwrite confirm/cancel or a newer draft snapshot.
  const updated = getDb()
    .update(torrentUpdates)
    .set({
      manifest,
      summary,
      snapshot: manifest.fingerprint,
      status: reason ? 'blocked' : 'ready',
      reason,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(torrentUpdates.id, op.id),
        eq(torrentUpdates.status, op.status),
        op.snapshot === null
          ? isNull(torrentUpdates.snapshot)
          : eq(torrentUpdates.snapshot, op.snapshot),
      ),
    )
    .returning()
    .get()
  return updated ?? getTorrentUpdate(op.oldTorrentId, op.id) ?? op
}
export async function prepareTorrentUpdate(
  old: Torrent,
  input: { magnet?: string, torrentFile?: string },
) {
  const active = getDb()
    .select()
    .from(torrentUpdates)
    .all()
    .filter(
      op =>
        ACTIVE.includes(op.status)
        || op.manifest?.linksCreated
        || op.manifest?.oldForgotten,
    )
  if (
    active.some(
      op => op.oldTorrentId === old.id || op.nextTorrentId === old.id,
    )
  ) {
    throw new TorrentUpdateError('torrent_update_pending')
  }
  const result = input.magnet
    ? await addMagnet(input.magnet, 'manual')
    : await addTorrentFile(
        Buffer.from(input.torrentFile ?? '', 'base64'),
        'manual',
      )
  const next = result.torrent
  // Import may await metadata while another request confirms a previously prepared pair.
  const accepted = getDb()
    .select()
    .from(torrentUpdates)
    .all()
    .find(
      op =>
        (ACTIVE.includes(op.status)
          || op.manifest?.linksCreated
          || op.manifest?.oldForgotten)
        && [op.oldTorrentId, op.nextTorrentId].some(
          id => id === old.id || id === next.id,
        ),
    )
  if (accepted) {
    if (accepted.oldTorrentId === old.id && accepted.nextTorrentId === next.id)
      return accepted
    throw new TorrentUpdateError('torrent_update_pending')
  }
  const previous = listTorrentUpdates(old.id).find(
    op =>
      op.nextTorrentId === next.id
      && !['cancelled', 'done'].includes(op.status),
  )
  if (previous)
    return refreshTorrentUpdate(save(previous.id, { status: 'resolving' }))
  const op = getDb()
    .insert(torrentUpdates)
    .values({
      oldTorrentId: old.id,
      nextTorrentId: next.id,
      oldInfoHash: old.infoHash,
      nextInfoHash: next.infoHash,
      titleId: old.titleId,
      status: old.id === next.id ? 'unchanged' : 'resolving',
    })
    .returning()
    .get()
  return refreshTorrentUpdate(op)
}
function validateCurrent(op: TorrentUpdate, old: Torrent, next: Torrent) {
  return (
    old.infoHash === op.oldInfoHash
    && next.infoHash === op.nextInfoHash
    && old.titleId === op.titleId
    && fingerprint(old, next) === op.snapshot
  )
}
export async function confirmTorrentUpdate(
  op: TorrentUpdate,
  snapshot: string,
) {
  op = getTorrentUpdate(op.oldTorrentId, op.id) ?? op
  if (ACTIVE.includes(op.status) || op.status === 'done')
    return op
  const old = getTorrent(op.oldTorrentId)
  const next = getTorrent(op.nextTorrentId)
  if (
    op.status !== 'ready'
    || snapshot !== op.snapshot
    || !old
    || !next
    || !validateCurrent(op, old, next)
  ) {
    throw new TorrentUpdateError('torrent_update_snapshot_changed')
  }
  const concurrent = getDb()
    .select()
    .from(torrentUpdates)
    .all()
    .filter(
      op =>
        ACTIVE.includes(op.status)
        || op.manifest?.linksCreated
        || op.manifest?.oldForgotten,
    )
  if (
    concurrent.some(other =>
      [other.oldTorrentId, other.nextTorrentId].some(
        id => id === old.id || id === next.id,
      ),
    )
  ) {
    throw new TorrentUpdateError('torrent_update_pending')
  }
  durableSqlite(getDb().$client, () =>
    save(op.id, { status: 'waiting', reason: null }))
  await runTorrentUpdate(op.id)
  return getTorrentUpdate(op.oldTorrentId, op.id)!
}
function publish(op: TorrentUpdate) {
  const db = getDb()
  const m = op.manifest!
  const map = new Map(m.targetMap)
  durableSqlite(db.$client, () => {
    protectReplacement(op.oldTorrentId, op.nextTorrentId)
    relinkMediaFiles(
      op.oldTorrentId,
      op.nextTorrentId,
      map,
      new Set(m.redownload),
    )
    relinkTitleProgress(op.oldTorrentId, op.nextTorrentId, map)
    moveWatchStates(op.oldTorrentId, op.nextTorrentId, map)
    for (const row of dependencies(op.oldTorrentId).episodes) {
      db.update(followEpisodes)
        .set({
          torrentId: op.nextTorrentId,
          fileIndex: map.get(row.fileIndex!)!,
        })
        .where(
          and(
            eq(followEpisodes.followId, row.followId),
            eq(followEpisodes.season, row.season),
            eq(followEpisodes.episode, row.episode),
          ),
        )
        .run()
    }
    db.update(trackedTopics)
      .set({
        torrentId: op.nextTorrentId,
        infoHash: op.nextInfoHash,
        releaseTitle: m.next.name,
      })
      .where(eq(trackedTopics.torrentId, op.oldTorrentId))
      .run()
    db.update(torrents)
      .set({
        titleId: op.titleId,
        matchStatus: null,
        matchSuggestion: null,
        retention: m.retention,
        selectedFiles: m.selectedFiles.length ? m.selectedFiles : null,
        firstFiles: m.firstFiles.length ? m.firstFiles : null,
        lowFiles: m.lowFiles.length ? m.lowFiles : null,
        pauseReason: m.pauseReason,
        seedRule: m.seedRule,
        downloadDir: m.old.downloadDir,
        inEngine: false,
      })
      .where(eq(torrents.id, op.nextTorrentId))
      .run()
    db.delete(torrents).where(eq(torrents.id, op.oldTorrentId)).run()
    save(op.id, { status: 'relinked' })
  })
}
const running = new Set<string>()
export async function runTorrentUpdate(id: string) {
  if (running.has(id))
    return
  let op = getDb()
    .select()
    .from(torrentUpdates)
    .where(eq(torrentUpdates.id, id))
    .get()
  if (
    !op
    || (!ACTIVE.includes(op.status)
      && !op.manifest?.linksCreated
      && !op.manifest?.oldForgotten)
    || !op.manifest
  ) {
    return
  }
  running.add(id)
  const m = op.manifest
  try {
    await withReplacementExclusive(
      `manual:${id}`,
      [
        { torrentId: op.oldTorrentId, titleId: op.titleId },
        { torrentId: op.nextTorrentId },
        {
          paths: [
            ...m.cleanup.paths,
            ...m.next.files.flatMap(
              (_, index) =>
                diskPathOf(
                  m.next,
                  index,
                  torrentDir({ downloadDir: m.old.downloadDir }),
                ) ?? [],
            ),
          ],
        },
      ],
      async () => {
        op = getDb()
          .select()
          .from(torrentUpdates)
          .where(eq(torrentUpdates.id, id))
          .get()!
        const stage = () =>
          op!.status === 'waiting' || op!.status === 'preparing'
            ? 'prepare'
            : op!.status === 'activated'
              ? 'added'
              : op!.status
        const persist = (
          patch: Partial<typeof torrentUpdates.$inferInsert>,
        ) => {
          if (getTorrentUpdate(op!.oldTorrentId, id)?.status === 'cancelled')
            throw new TorrentUpdateError('torrent_update_cancelled')
          op = durableSqlite(getDb().$client, () => save(id, patch))
        }
        if (op.status === 'blocked' && (m.linksCreated || m.oldForgotten))
          throw new TorrentUpdateError('torrent_update_rollback_required')
        await executeReplacement<boolean>({
          stage,
          prepare: async () => {
            const old = getTorrent(op!.oldTorrentId)
            const next = getTorrent(op!.nextTorrentId)
            if (!old || !next) {
              persist({ status: 'blocked', reason: 'metadata_unavailable' })
              return true
            }
            if (
              isStreaming(old.id)
              || isStreaming(next.id)
              || isMovingTorrent(old.id)
              || isMovingTorrent(next.id)
            ) {
              persist({ status: 'waiting', reason: 'busy' })
              return true
            }
            if (!isEngineReady()) {
              persist({ status: 'waiting', reason: 'engine_unavailable' })
              return true
            }
            if (
              !m.linksCreated
              && !m.oldForgotten
              && !validateCurrent(op!, old, next)
            ) {
              persist({ status: 'blocked', reason: 'snapshot_changed' })
              return true
            }
            const check = await buildManifest(
              { ...old, inEngine: m.old.inEngine },
              next,
              new Set(m.createdLinks ?? []),
            )
            if (check.reason) {
              persist({ status: 'blocked', reason: check.reason })
              return true
            }
            if (!(await replacementPathsUnchanged(m.pathIdentities ?? []))) {
              persist({ status: 'blocked', reason: 'snapshot_changed' })
              return true
            }
            persist({ status: 'preparing', reason: null })
            // Intents are persisted before their replayable external effects.
            m.linksCreated = true
            persist({ manifest: m })
            m.oldForgotten = true
            persist({ manifest: m })
            await forgetKeepingFiles(old)
            const states = await prepareReplacementFiles(
              old,
              next,
              torrentDir(old),
              new Map(m.byteMap),
              undefined,
              (path) => {
                m.createdLinks = [
                  ...new Set([...(m.createdLinks ?? []), path]),
                ]
                persist({ manifest: m })
              },
            )
            const library = dependencies(old.id).media
            if (
              library.some(
                row =>
                  row.fileIndex !== null
                  && states[new Map(m.targetMap).get(row.fileIndex)!] !== 'match',
              )
            ) {
              await unlinkCarried(
                old,
                next,
                new Map(m.byteMap),
                torrentDir(old),
                new Set(m.createdLinks ?? []),
              )
              if (m.old.inEngine)
                await restoreTorrentStorage({ ...old, inEngine: true })
              m.oldForgotten = false
              m.linksCreated = false
              persist({
                status: 'blocked',
                reason: 'unmapped_dependencies',
                manifest: m,
              })
              return true
            }
            m.redownload = states.flatMap((state, index) =>
              state === 'match' ? [] : [index],
            )
            await ensureSpaceFor({
              torrent: {
                ...next,
                retention: m.retention,
                downloadDir: old.downloadDir,
              },
              bytes: m.selectedFiles
                .filter(index => states[index] !== 'match')
                .reduce(
                  (sum, index) => sum + (next.files?.[index]?.size ?? 0),
                  0,
                ),
            })
            if (
              (await replacementSafety(
                old,
                next,
                new Map(m.targetMap),
                new Map(m.byteMap),
                torrentDir(old),
                new Set(m.createdLinks ?? []),
              ))
              || !(await replacementPathsUnchanged(m.pathIdentities ?? []))
            ) {
              throw new TorrentUpdateError('torrent_update_paths_changed')
            }
            durableSqlite(getDb().$client, () =>
              persist({ status: 'committing', manifest: m }))
          },
          commit: async () => {
            const dir = torrentDir({ downloadDir: m.old.downloadDir })
            await removeReplacementFiles(
              m.redownload.flatMap(
                index => diskPathOf(m.next, index, dir) ?? [],
              ),
              join(dir, m.next.name),
              replacementRemovalIdentities(
                m.old,
                m.next,
                dir,
                m.byteMap,
                m.createdLinks ?? [],
                m.pathIdentities ?? [],
              ),
            )
            publish(op!)
            op = getDb()
              .select()
              .from(torrentUpdates)
              .where(eq(torrentUpdates.id, id))
              .get()!
            return undefined
          },
          activate: async () => {
            const next = getTorrent(op!.nextTorrentId)
            if (!next)
              throw new Error('torrent_update_next_missing')
            await restoreTorrentStorage(next)
            persist({ status: 'activated' })
          },
          cleanup: async () => {
            await removeReplacementFiles(
              m.cleanup.paths,
              m.cleanup.root,
              m.pathIdentities ?? [],
            )
            persist({ status: 'done', reason: null, manifest: null })
            return true
          },
        })
        if (op.status === 'blocked' && (m.linksCreated || m.oldForgotten))
          throw new TorrentUpdateError('torrent_update_rollback_required')
      },
    )
  }
  catch (err) {
    const current = getDb()
      .select()
      .from(torrentUpdates)
      .where(eq(torrentUpdates.id, id))
      .get()!
    if (current.status === 'cancelled')
      return
    const reason: TorrentUpdate['reason']
      = err instanceof MaintenanceBusyError
        ? restoreHeld()
          ? 'maintenance_held'
          : 'busy'
        : err instanceof InsufficientStorageError
          ? 'no_space'
          : err instanceof NoLinkError
            ? 'hardlinks_unavailable'
            : 'retry_required'
    // Roll back reversible effects under the same reservation; failure to restore keeps its fence.
    if (
      !IRREVERSIBLE.includes(current.status)
      && current.manifest
      && !(err instanceof MaintenanceBusyError)
    ) {
      try {
        await withReplacementExclusive(
          `manual:${id}`,
          [
            { torrentId: current.oldTorrentId },
            { torrentId: current.nextTorrentId },
            {
              paths: [
                ...m.cleanup.paths,
                ...m.next.files.flatMap(
                  (_, index) =>
                    diskPathOf(
                      m.next,
                      index,
                      torrentDir({ downloadDir: m.old.downloadDir }),
                    ) ?? [],
                ),
              ],
            },
          ],
          async () => {
            const old = getTorrent(current.oldTorrentId)
            const next = getTorrent(current.nextTorrentId)
            if (old && next) {
              if (m.oldForgotten && m.old.inEngine)
                await restoreTorrentStorage({ ...old, inEngine: true })
              await unlinkCarried(
                old,
                next,
                new Map(m.byteMap),
                torrentDir(old),
                new Set(m.createdLinks ?? []),
              )
              m.oldForgotten = false
              m.linksCreated = false
              m.createdLinks = []
              durableSqlite(getDb().$client, () => save(id, { manifest: m }))
            }
          },
        )
      }
      catch {
        /* Persisted physical intents continue to fence unfinished rollback. */
      }
    }
    // Never clear a durable commit intent on failure.
    durableSqlite(getDb().$client, () =>
      save(id, {
        reason,
        ...(!IRREVERSIBLE.includes(current.status)
          ? {
              status:
                (current.status === 'blocked' || err instanceof NoLinkError)
                && !m.oldForgotten
                && !m.linksCreated
                  ? ('blocked' as const)
                  : ('waiting' as const),
            }
          : {}),
      }))
  }
  finally {
    running.delete(id)
  }
}
export async function cancelTorrentUpdate(op: TorrentUpdate) {
  op = getTorrentUpdate(op.oldTorrentId, op.id) ?? op
  if (IRREVERSIBLE.includes(op.status))
    throw new TorrentUpdateError('torrent_update_committing')
  if (!op.manifest?.linksCreated && !op.manifest?.oldForgotten) {
    const updated = getDb()
      .update(torrentUpdates)
      .set({
        status: 'cancelled',
        manifest: null,
        reason: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(torrentUpdates.id, op.id),
          eq(torrentUpdates.status, op.status),
          op.updatedAt ? eq(torrentUpdates.updatedAt, op.updatedAt) : undefined,
        ),
      )
      .returning()
      .get()
    if (updated)
      return updated
    throw new TorrentUpdateError('torrent_update_state_changed')
  }
  return withReplacementExclusive(
    `manual:${op.id}`,
    [{ torrentId: op.oldTorrentId }, { torrentId: op.nextTorrentId }],
    async () => {
      op = getTorrentUpdate(op.oldTorrentId, op.id) ?? op
      if (IRREVERSIBLE.includes(op.status))
        throw new TorrentUpdateError('torrent_update_committing')
      const old = getTorrent(op.oldTorrentId)
      const next = getTorrent(op.nextTorrentId)
      if (op.manifest && old && next) {
        if (op.manifest.oldForgotten && op.manifest.old.inEngine) {
          await restoreTorrentStorage({
            ...old,
            inEngine: op.manifest.old.inEngine,
          })
        }
        if (op.manifest.linksCreated) {
          await unlinkCarried(
            old,
            next,
            new Map(op.manifest.byteMap),
            torrentDir(old),
            new Set(op.manifest.createdLinks ?? []),
          )
        }
      }
      return save(op.id, { status: 'cancelled', manifest: null, reason: null })
    },
  )
}
export async function continueTorrentUpdates() {
  const all = getDb().select().from(torrentUpdates).all()
  for (const op of all) {
    if (op.status === 'resolving') {
      const next = getTorrent(op.nextTorrentId)
      if (next?.status === 'resolving' && isEngineReady())
        void resolveTorrent(next.id).catch(() => {})
      await refreshTorrentUpdate(op)
    }
    else if (
      ACTIVE.includes(op.status)
      || op.manifest?.linksCreated
      || op.manifest?.oldForgotten
    ) {
      await runTorrentUpdate(op.id)
    }
  }
  // Bounded result history; active journals and their fences are never purged.
  const results = getDb()
    .select()
    .from(torrentUpdates)
    .all()
    .filter(
      op =>
        !ACTIVE.includes(op.status)
        && !op.manifest?.linksCreated
        && !op.manifest?.oldForgotten,
    )
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  for (const op of results.slice(100))
    getDb().delete(torrentUpdates).where(eq(torrentUpdates.id, op.id)).run()
}

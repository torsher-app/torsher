import type { DiagnosticContext } from '../diagnostics/index.ts'
import type { SQLiteUpdateSetSource } from 'drizzle-orm/sqlite-core'
import { recordCheckpoint } from '../diagnostics/index.ts'
import {
  groupForTorrent,
  protectTorrent,
  reconcileSourceEviction,
  recordActivity,
  recordDownload,
  recordTitleLink,
} from '../libraryMaintenance/provenance.ts'
import {
  acquireMaintenanceLease,
  assertMaintenanceMutation,
  MaintenanceBusyError,
  withMaintenanceLease,
} from '../libraryMaintenance/admission.ts'
import type {
  Torrent,
  TorrentFileEntry,
  TorrentOrigin,
  WatchState,
} from '../../db/schema.ts'
import type {
  EngineStorageEntry,
  EngineTorrentDetails,
  EngineTorrentState,
} from '../engine/index.ts'
import { Buffer } from 'node:buffer'
import { lstat } from 'node:fs/promises'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { torrents, watchStates } from '../../db/schema.ts'
import {
  addTorrent,
  EngineError,
  engineGeneration,
  engineStorageEntryByHash,
  engineStorageInventory,
  engineUnavailableError,
  forgetTorrent,
  inspectTorrent,
  isEngineReady,
  listEngineTorrents,
  openStream,
  pauseTorrent,
  resolveMagnet,
  resumeTorrent,
  selectFiles,
  torrentStats,
} from '../engine/index.ts'
import { findSidecars } from '../media/subtitles.ts'
import { logFor } from '../logs/index.ts'
import {
  admitTorrentSpace,
  enforceStorage,
  hasPendingTorrentSpace,
  releaseTorrentSpace,
} from '../storage/index.ts'
import {
  isMovingTorrent,
  withTorrentStorageMutation as withEngineMutation,
} from '../storage/moving.ts'
import {
  downloadDirValue,
  isolatedTorrentDir,
  storagePath,
  torrentDir,
} from '../storage/paths.ts'
import { isStreaming } from '../storage/streams.ts'
import { parseMagnet } from './magnet.ts'
import type { TorrentSourcePolicy } from './privatePolicy.ts'
import { snapshotSeedObligations } from './privatePolicy.ts'
import { diskPathOf } from './refresh.ts'
import { isSeedObligationMet } from './seeding.ts'
import { isVideoFile } from './media.ts'
import { isPublicMetainfo } from './metainfo.ts'
import { downloadOrder } from './order.ts'
import type { PlaybackCache } from './playback.ts'
import {
  bufferedAheadBytes,
  fileOffsetOf,
  playbackCacheAt,
  verifiedFileOffsets,
} from './playback.ts'
import { peekPacketEnds, peekPlaybackIndex } from '../media/cueCache.ts'
import { hlsTiming, peekMediaProbe } from '../media/probe.ts'

export { InsufficientStorageError } from '../storage/index.ts'

export { parseMagnet } from './magnet.ts'
export { contentTypeOf, fileNameOf, isVideoFile } from './media.ts'
export { streamWindowOf } from './playback.ts'
export { downloadStateOf } from './state.ts'
export type { DownloadState } from './state.ts'

// Метаданные magnet приходят от пиров: у живой раздачи за секунды,
// у редкой — долго. Дальше считаем, что пиров нет
const MAGNET_RESOLVE_TIMEOUT_MS = 5 * 60 * 1000
// Столько ответ на добавление ждёт метаданные, прежде чем вернуть раздачу
// в статусе `resolving`: панель ждёт ответ не дольше 10 с
const ADD_WAIT_MS = 4000

/** Магнет не разобрался в infohash v1 */
export class InvalidMagnetError extends Error {
  constructor() {
    super('Invalid magnet link')
    this.name = 'InvalidMagnetError'
  }
}

export class TorrentSessionConflictError extends Error {
  constructor() {
    super('Torrent hash belongs to another tracker session')
    this.name = 'TorrentSessionConflictError'
  }
}

export class TorrentObligationError extends Error {
  constructor() {
    super('Torrent still has a seeding obligation')
    this.name = 'TorrentObligationError'
  }
}

export interface AddResult {
  torrent: Torrent
  created: boolean
}

const resolving = new Map<string, Promise<void>>()
const readyListeners = new Set<(torrent: Torrent) => void>()

/**
 * Раздача получила список файлов (magnet дождался пиров или добавлен
 * `.torrent`). Подписчик — распознавание тайтла по имени для раздач без него.
 */
export function onTorrentReady(listener: (torrent: Torrent) => void) {
  readyListeners.add(listener)

  return () => readyListeners.delete(listener)
}

function notifyReady(torrent: Torrent) {
  for (const listener of readyListeners) listener(torrent)
}

export function listTorrents() {
  return getDb().select().from(torrents).orderBy(desc(torrents.addedAt)).all()
}

export function getTorrent(id: string) {
  return getDb().select().from(torrents).where(eq(torrents.id, id)).get()
}

/** Раздачи, которые уже добавляли для тайтла: «Источники» помечают их */
export function titleTorrents(titleId: string) {
  return getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.titleId, titleId))
    .all()
}

function findByInfoHash(infoHash: string) {
  return getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.infoHash, infoHash))
    .get()
}

function toFileEntries(details: EngineTorrentDetails): TorrentFileEntry[] {
  return details.files.map(file => ({
    path: file.path,
    size: file.length,
    padding: file.padding,
  }))
}

function readyFields(bytes: Uint8Array, details: EngineTorrentDetails) {
  return {
    torrentFile: Buffer.from(bytes),
    files: toFileEntries(details),
    pieceLength: details.pieceLength,
    status: 'ready' as const,
    error: null,
  }
}

function trackerIdentity(details: EngineTorrentDetails) {
  return {
    trackerFingerprint: details.trackerFingerprint ?? null,
    primaryTrackerHost: details.primaryTrackerHost ?? null,
  }
}

function privateFields(
  details: EngineTorrentDetails,
  policy?: TorrentSourcePolicy,
) {
  return {
    isPrivate: true,
    fullDownload: true,
    ...trackerIdentity(details),
    seedObligations: snapshotSeedObligations(policy),
    sourceIndexerId: policy?.id ?? null,
    sourceIndexerName: policy?.name ?? null,
  }
}

async function refreshPrivacy(torrent: Torrent, enginePrivate = false) {
  if (
    torrent.isPrivate
    && torrent.fullDownload
    && torrent.seedObligations
    && (!torrent.torrentFile || torrent.trackerFingerprint)
  ) {
    return torrent
  }
  if (
    !enginePrivate
    && !torrent.isPrivate
    && (!torrent.torrentFile || isPublicMetainfo(torrent.torrentFile))
  ) {
    return torrent
  }
  const details
    = torrent.torrentFile && (await inspectTorrent(torrent.torrentFile))
  if (!details?.isPrivate && !enginePrivate && !torrent.isPrivate)
    return torrent
  return update(torrent.id, {
    ...(details ? trackerIdentity(details) : {}),
    isPrivate: true,
    fullDownload: true,
    seedObligations: torrent.seedObligations ?? snapshotSeedObligations(),
    startAnnounceState:
      torrent.startAnnounceState ?? (torrent.inEngine ? 'attempted' : null),
  })
}

function update(id: string, values: SQLiteUpdateSetSource<typeof torrents>) {
  return getDb()
    .update(torrents)
    .set(values)
    .where(eq(torrents.id, id))
    .returning()
    .get()
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function runResolveImpl(id: string) {
  const torrent = getTorrent(id)

  if (!torrent?.magnet || torrent.status !== 'resolving')
    return

  const startedAt = Date.now()
  const logFailed = (
    reason: 'timeout' | 'rejected' | 'failed' | 'hash_mismatch',
  ) => {
    logFor('storage').warn(
      {
        event: 'storage.metadata_failed',
        origin: 'server',
        torrentId: torrent.id,
        infoHash: torrent.infoHash,
        reason,
        elapsedMs: Date.now() - startedAt,
      },
      'Torrent metadata failed',
    )
  }
  try {
    const bytes = await resolveMagnet(
      torrent.magnet,
      MAGNET_RESOLVE_TIMEOUT_MS,
    )
    const details = await inspectTorrent(bytes)

    if (
      details.isPrivate
      || details.infoHash.toLowerCase() !== torrent.infoHash
    ) {
      if (update(id, { status: 'failed', error: 'rejected' }))
        logFailed('hash_mismatch')
      return
    }

    notifyReady(
      update(id, {
        ...readyFields(bytes, details),
        name: details.name || torrent.name,
      }),
    )
  }
  catch (err) {
    if (!(err instanceof EngineError))
      throw err

    // Движок перезапускается: раздача останется `resolving` и продолжит,
    // когда он снова ответит (`resumeResolving`)
    if (err.kind === 'unavailable')
      return

    // Раздачу удалили, пока ждали метаданные
    if (!getTorrent(id))
      return

    const reason
      = err.kind === 'timeout' || err.kind === 'rejected' ? err.kind : 'failed'
    if (update(id, { status: 'failed', error: reason }))
      logFailed(reason)
  }
}
function runResolve(...args: Parameters<typeof runResolveImpl>) {
  return withMaintenanceLease({ torrentId: args[0], producer: true }, () =>
    runResolveImpl(...args))
}

/** Одна загрузка метаданных на раздачу, сколько бы раз её ни запускали */
export function resolveTorrent(id: string) {
  const running = resolving.get(id)

  if (running)
    return running

  const task = runResolve(id).finally(() => resolving.delete(id))

  resolving.set(id, task)
  return task
}

/** После старта движка дожидаемся метаданных раздач, начатых до перезапуска */
export function resumeResolving() {
  const pending = getDb()
    .select({ id: torrents.id })
    .from(torrents)
    .where(eq(torrents.status, 'resolving'))
    .all()

  return Promise.all(pending.map(({ id }) => resolveTorrent(id)))
}

/**
 * Раздача по magnet. Метаданные (список файлов) приходят от пиров, поэтому
 * ответ ждёт их недолго, а дальше раздача остаётся `resolving` и дозагружается
 * в фоне. Повторное добавление раздачи, которая не дождалась пиров, — повтор.
 */
export async function addMagnet(
  input: string,
  origin: TorrentOrigin = 'search',
): Promise<AddResult> {
  const magnet = parseMagnet(input)

  if (!magnet)
    throw new InvalidMagnetError()

  assertMaintenanceMutation({ infoHash: magnet.infoHash })
  const existing = findByInfoHash(magnet.infoHash)

  if (existing?.isPrivate)
    throw new TorrentSessionConflictError()

  if (existing && existing.status !== 'failed')
    return { torrent: existing, created: false }

  if (!isEngineReady())
    throw engineUnavailableError()

  const torrent = existing
    ? update(existing.id, {
        status: 'resolving',
        error: null,
        magnet: input.trim(),
      })
    : getDb()
        .insert(torrents)
        .values({
          infoHash: magnet.infoHash,
          name: magnet.name ?? magnet.infoHash,
          source: 'magnet',
          magnet: input.trim(),
          status: 'resolving',
          origin,
        })
        .returning()
        .get()

  await Promise.race([resolveTorrent(torrent.id), sleep(ADD_WAIT_MS)])

  return { torrent: getTorrent(torrent.id) ?? torrent, created: !existing }
}

/** Повтор magnet, который не дождался пиров */
export async function retryTorrent(torrent: Torrent) {
  if (torrent.status !== 'failed' || !torrent.magnet)
    return torrent

  return (await addMagnet(torrent.magnet)).torrent
}

const REPLACEABLE_TRACKER_ERRORS = new Set([
  'rejected',
  'http_status',
  'invalid_url',
])

/** Раздача из `.torrent`: файлы известны сразу, движок только проверяет файл */
export async function addTorrentFile(
  bytes: Uint8Array,
  origin: TorrentOrigin = 'search',
  policy?: TorrentSourcePolicy,
): Promise<AddResult> {
  const details = await inspectTorrent(bytes)
  const infoHash = details.infoHash.toLowerCase()
  const name = details.name || infoHash
  const isPrivate = details.isPrivate === true || policy?.isPrivate === true
  const privacy = isPrivate
    ? privateFields(details, policy)
    : trackerIdentity(details)

  const useExisting = async (existing: Torrent): Promise<AddResult> => {
    if (isPrivate || existing.isPrivate) {
      const sameIdentity
        = isPrivate
          && existing.isPrivate
          && existing.source !== 'magnet'
          && Boolean(details.trackerFingerprint)
          && existing.trackerFingerprint === details.trackerFingerprint
      if (!sameIdentity) {
        const canReplaceHost
          = isPrivate
            && existing.isPrivate
            && existing.source !== 'magnet'
            && Boolean(details.trackerFingerprint)
            && Boolean(existing.primaryTrackerHost)
            && existing.primaryTrackerHost === details.primaryTrackerHost
        if (!canReplaceHost)
          throw new TorrentSessionConflictError()

        let trackerErrorCode = existing.trackerErrorCode
        let live: EngineTorrentState | undefined
        if (existing.inEngine) {
          if (!isEngineReady())
            throw engineUnavailableError()
          try {
            live = await torrentStats(existing.infoHash)
            trackerErrorCode = live.trackerErrorCode ?? null
          }
          catch (err) {
            if (!(err instanceof EngineError && err.kind === 'not_found'))
              throw err
          }
        }
        if (
          !trackerErrorCode
          || !REPLACEABLE_TRACKER_ERRORS.has(trackerErrorCode)
        ) {
          throw new TorrentSessionConflictError()
        }

        const nextFile = Buffer.from(bytes)
        if (existing.inEngine) {
          const paused = live
            ? live.paused || existing.pauseReason !== null
            : existing.pauseReason !== null
          const admitted = live
            ? !live.awaitingAdmission && existing.pauseReason === null
            : existing.pauseReason === null
          try {
            await addTorrent(
              nextFile,
              downloadOrder(existing, existing.selectedFiles ?? []),
              downloadDirValue(torrentDir(existing)) ?? undefined,
              priorityWithin(
                existing,
                existing.selectedFiles ?? [],
                'firstFiles',
              ) ?? [],
              priorityWithin(
                existing,
                existing.selectedFiles ?? [],
                'lowFiles',
              ) ?? [],
              paused,
              {
                isPrivate: true,
                admitted,
              },
            )
          }
          catch (err) {
            if (
              err instanceof EngineError
              && err.engineCode === 'torrent_session_conflict'
            ) {
              throw new TorrentSessionConflictError()
            }
            throw err
          }
        }

        const refreshed = update(existing.id, {
          ...(existing.status === 'ready'
            ? {}
            : { ...readyFields(bytes, details), name }),
          torrentFile: nextFile,
          trackerFingerprint: details.trackerFingerprint ?? null,
          primaryTrackerHost: details.primaryTrackerHost ?? null,
          trackerErrorCode: null,
        })
        if (existing.status !== 'ready')
          notifyReady(refreshed)
        return { torrent: refreshed, created: false }
      }
    }
    if (existing.status === 'ready')
      return { torrent: existing, created: false }

    // Magnet так и не дождался пиров — файл даёт то же самое сразу
    const ready = update(existing.id, {
      ...readyFields(bytes, details),
      ...privacy,
      name,
    })
    notifyReady(ready)
    return { torrent: ready, created: false }
  }

  assertMaintenanceMutation({ infoHash })
  const existing = findByInfoHash(infoHash)
  if (existing) {
    return withMaintenanceLease({ torrentId: existing.id }, () =>
      withEngineMutation(existing.id, async () => {
        const current = getTorrent(existing.id)
        if (!current)
          throw new TorrentSessionConflictError()
        const legacy
          = current.torrentFile
            && !current.isPrivate
            && !current.trackerFingerprint
            ? await refreshPrivacy(current)
            : current
        return useExisting(legacy)
      }))
  }

  // No await between the hash lookup and insert: another request cannot claim
  // the hash or publish a different source snapshot inside this section.
  const torrent = getDb()
    .insert(torrents)
    .values({
      infoHash,
      name,
      source: 'file',
      origin,
      ...readyFields(bytes, details),
      ...privacy,
    })
    .returning()
    .get()
  notifyReady(torrent)
  return { torrent, created: true }
}

/**
 * Убирает раздачу из списка и из движка. С `deleteFiles` движок удаляет и её
 * файлы, иначе скачанное остаётся на диске.
 */
async function deleteTorrentImpl(
  torrent: Torrent,
  options: {
    deleteFiles?: boolean
    confirmObligation?: boolean
    privateUnstartedOnly?: boolean
  } = {},
) {
  const current = getTorrent(torrent.id)
  if (!current)
    return
  torrent
    = current.torrentFile && !current.isPrivate && !current.trackerFingerprint
      ? await refreshPrivacy(current)
      : current
  let live: EngineTorrentState | undefined
  const pending = hasPendingTorrentSpace(torrent.id)
  if (
    torrent.inEngine
    || options.privateUnstartedOnly
    || pending
    || (torrent.isPrivate && isEngineReady())
  ) {
    try {
      live = await torrentStats(torrent.infoHash)
    }
    catch (err) {
      if (!(err instanceof EngineError) || err.kind !== 'not_found')
        throw err
    }
  }
  if (live?.isPrivate && !torrent.isPrivate)
    torrent = await refreshPrivacy(torrent, true)
  if (options.privateUnstartedOnly) {
    if (
      !live
      || live.startAnnounceState !== 'not_sent'
      || live.bytesCompleted !== 0
    ) {
      throw new TorrentObligationError()
    }
  }
  else if (
    !options.confirmObligation
    && !isSeedObligationMet(torrent, live)
  ) {
    throw new TorrentObligationError()
  }
  if (options.confirmObligation !== undefined)
    protectTorrent(torrent.id)

  if (torrent.inEngine || live || pending) {
    try {
      await forgetTorrent(torrent.infoHash, {
        ...options,
        requireVerified:
          torrent.isPrivate
          && !options.confirmObligation
          && !options.privateUnstartedOnly,
      })
    }
    catch (err) {
      if (
        err instanceof EngineError
        && (err.engineCode === 'torrent_obligation_unmet'
          || (options.privateUnstartedOnly && err.kind === 'not_found'))
      ) {
        throw new TorrentObligationError()
      }
      if (!(err instanceof EngineError) || err.kind !== 'not_found')
        throw err
      if (pending && !live) {
        throw new EngineError(
          'moving',
          'Previous download start is still unconfirmed',
        )
      }
    }
  }
  await releaseTorrentSpace(torrent.id)

  if (options.privateUnstartedOnly) {
    update(torrent.id, { inEngine: false })
    return
  }
  if (options.deleteFiles)
    await reconcileSourceEviction(torrent.id)
  getDb().delete(torrents).where(eq(torrents.id, torrent.id)).run()
}
export function deleteTorrent(...args: Parameters<typeof deleteTorrentImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => deleteTorrentImpl(...args)))
}

let lastLive = new Map<string, EngineTorrentState>()

/**
 * Последний известный список раздач движка: им пользуются значки на постерах,
 * чтобы списки карточек не ходили в движок. Обновляется каждым `liveTorrents`,
 * а связыватель библиотеки зовёт его раз в минуту.
 */
export function lastLiveTorrents() {
  return lastLive
}

/** Раздачи движка по infohash; без движка или при его ошибке — пусто */
export async function liveTorrents() {
  if (!isEngineReady())
    return new Map<string, EngineTorrentState>()

  try {
    const list = await listEngineTorrents()

    lastLive = new Map(list.map(item => [item.infoHash, item]))
    return lastLive
  }
  catch (err) {
    if (err instanceof EngineError)
      return new Map<string, EngineTorrentState>()

    throw err
  }
}

function withFiles(selected: number[] | null, added: number[]) {
  const files = selected ?? []

  return [...files, ...added.filter(index => !files.includes(index))]
}

/**
 * Выбор плюс внешние субтитры выбранных видео: они весят килобайты, а в
 * библиотеке ложатся рядом с серией. Дорожки не добавляются — их выбирают
 * руками: у раздачи их бывает на десятки гигабайт.
 */
export function withSubtitles(torrent: Torrent, files: number[]) {
  const all = torrent.files ?? []
  const subtitles = files.flatMap(index =>
    isVideoFile(all[index]?.path ?? '')
      ? findSidecars(all, index)
          .filter(sidecar => sidecar.kind === 'subtitle')
          .map(sidecar => sidecar.fileIndex)
      : [],
  )

  return withFiles(files, subtitles)
}

/**
 * Что качается целиком, пока смотрят файл. Раздача из кэша — только явный
 * выбор: просмотр качает окно впереди позиции. Закреплённая — «моё»: файл,
 * который начали смотреть, скачивается целиком.
 */
function streamSelection(torrent: Torrent, fileIndex: number) {
  return torrent.retention === 'keep'
    ? withFiles(torrent.selectedFiles, [fileIndex])
    : (torrent.selectedFiles ?? [])
}

/** Ручные уровни — только для выбранных файлов. */
function priorityWithin(
  torrent: Pick<Torrent, 'firstFiles' | 'lowFiles'>,
  selected: number[],
  key: 'firstFiles' | 'lowFiles',
) {
  const indices = (torrent[key] ?? []).filter(index =>
    selected.includes(index),
  )

  return indices.length ? indices : null
}

/** Раздачу убрали из движка мимо базы: менять выбор не у кого */
async function ignoreMissing(action: Promise<void>) {
  try {
    await action
  }
  catch (err) {
    if (!(err instanceof EngineError) || err.kind !== 'not_found')
      throw err
  }
}

/** Метаданных magnet ещё нет — скачивать и смотреть нечего */
export class NotReadyError extends Error {
  constructor() {
    super('Torrent metadata is not ready')
    this.name = 'NotReadyError'
  }
}

/** Пока выбор ждал очередь движка, его разрешение устарело. */
export class DownloadSelectionCancelledError extends Error {
  constructor() {
    super('Download selection is no longer current')
    this.name = 'DownloadSelectionCancelledError'
  }
}

/** Раздачи нет в движке — ставить на паузу нечего */
export class NotInEngineError extends Error {
  constructor() {
    super('Torrent is not downloading')
    this.name = 'NotInEngineError'
  }
}

/** Раздача выбрана из карточки тайтла: «Загрузки» показывают его постер и название */
export function linkTitle(torrent: Torrent, titleId: string) {
  assertMaintenanceMutation({ torrentId: torrent.id, titleId })
  recordTitleLink(torrent.id, titleId)
  return torrent.titleId === titleId
    ? torrent
    : update(torrent.id, {
        titleId,
        // Снимок торрента мог устареть после явного решения пользователя.
        matchStatus: sql`case when ${torrents.titleId} is not ${titleId}
          and ${torrents.matchStatus} = 'user' then null else ${torrents.matchStatus} end`,
      })
}

/**
 * Добавляет раздачу в сохранённом каталоге. Новая без своего каталога получает
 * действующий путь; изоляция переживает даже падение до сохранения engine session.
 */
async function verifiedProgress(
  torrent: Torrent,
  dir: string,
  files: number[],
) {
  if (!torrent.torrentFile || !torrent.files)
    return undefined
  for (const index of files) {
    const path = diskPathOf(torrent, index, dir)
    const file = path ? await lstat(path).catch(() => undefined) : undefined
    if (
      !file?.isFile()
      || file.size !== torrent.files[index]?.size
      || file.size === 0
    ) {
      continue
    }
    // File size is only a cheap reason to ask the engine to verify pieces.
    try {
      const details = await inspectTorrent(torrent.torrentFile, { dir })
      if (details.infoHash.toLowerCase() === torrent.infoHash) {
        return {
          dir,
          files: details.files.map(file => file.verifiedBytes ?? 0),
        }
      }
    }
    catch (err) {
      if (!(err instanceof EngineError))
        throw err
    }
    return undefined
  }
}

async function addToEngineImpl(
  torrent: Torrent,
  files: number[],
  dir?: Torrent['downloadDir'],
  streamFile?: number,
  paused = false,
  spaceKind: 'stream' | 'download' | 'unknown' = 'unknown',
  priorities?: Pick<Torrent, 'firstFiles' | 'lowFiles'>,
  recovery = false,
  isCurrent?: () => boolean,
) {
  const current = getTorrent(torrent.id)
  if (!current?.torrentFile)
    throw new NotReadyError()
  torrent = current

  if (isMovingTorrent(torrent.id))
    throw new EngineError('moving', 'Torrent is being moved')

  if ((!torrent.inEngine && !torrent.downloadDir) || dir !== undefined) {
    const downloadDir
      = dir !== undefined ? dir : downloadDirValue(storagePath('downloads'))
    if (downloadDir !== torrent.downloadDir)
      torrent = update(torrent.id, { downloadDir })
  }

  const target = [
    ...new Set([...files, ...(streamFile === undefined ? [] : [streamFile])]),
  ]
  const doAdd = async (actualDir = torrentDir(torrent)) => {
    if (isCurrent?.() === false)
      throw new DownloadSelectionCancelledError()
    const details = await addTorrent(
      torrent.torrentFile!,
      downloadOrder(torrent, files),
      downloadDirValue(actualDir) ?? undefined,
      priorityWithin(priorities ?? torrent, files, 'firstFiles') ?? [],
      priorityWithin(priorities ?? torrent, files, 'lowFiles') ?? [],
      paused || recovery,
      {
        isPrivate: torrent.isPrivate,
        admitted: torrent.isPrivate && !paused && !recovery,
      },
    )
    // A previous request may have reached the engine despite a lost HTTP response.
    const updated = update(torrent.id, {
      inEngine: true,
      downloadDir: downloadDirValue(details.dir ?? actualDir),
    })
    if (!paused && (details.paused || recovery || current.pauseReason))
      await resumeTorrent(updated.infoHash, updated.isPrivate)
    return updated
  }
  const start = async (forceDirectory = recovery) => {
    if (paused)
      return doAdd()
    const dir = torrentDir(torrent)
    const inspectFiles
      = torrent.fullDownload || torrent.isPrivate
        ? (torrent.files?.map((_, index) => index) ?? [])
        : target
    const diskProgress
      = !torrent.inEngine || forceDirectory
        ? await verifiedProgress(torrent, dir, inspectFiles)
        : undefined
    return admitTorrentSpace(
      {
        torrent,
        kind: spaceKind,
        bytes: 0,
        files: target,
        downloadDir: dir,
        forceDirectory,
        diskProgress,
        ...(spaceKind === 'download' && { retention: 'keep' }),
      },
      doAdd,
    )
  }
  try {
    return await start()
  }
  catch (error) {
    if (
      !(error instanceof EngineError)
      || error.engineCode !== 'storage_path_conflict'
    ) {
      throw error
    }
    const isolated = isolatedTorrentDir(torrentDir(torrent), torrent.infoHash)
    if (isolated === torrentDir(torrent))
      throw error
    // Путь retry переживает потерю ответа. Прогресс из общего каталога не засчитывается.
    torrent = update(torrent.id, { downloadDir: isolated })
    return start(true)
  }
}
function addToEngine(...args: Parameters<typeof addToEngineImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    addToEngineImpl(...args))
}

/**
 * Скачать выбранные файлы целиком сейчас. Скачанное руками закрепляется
 * («Оставить»): само оно не удалится. Места мало — сервер сразу ставит
 * загрузку на паузу, и раздача попадает в «Требуют внимания». `dir` —
 * свой каталог раздачи (`download_dir`): новая версия обновлённой темы
 * ложится туда, где лежит старая.
 */
function reconciledAnimeBinding(torrent: Torrent) {
  if (!torrent.animeBinding)
    return null
  const binding = { ...torrent.animeBinding }
  delete binding.selectionPending
  return binding
}

/** Отменённый запрос движка мог успеть применить выбор; файлы остаются в кэше. */
async function restoreEngineSelection(previous: Torrent) {
  const selected = previous.selectedFiles ?? []
  await ignoreMissing(
    selectFiles(
      previous.infoHash,
      downloadOrder(previous, selected),
      priorityWithin(previous, selected, 'firstFiles') ?? [],
      priorityWithin(previous, selected, 'lowFiles') ?? [],
    ),
  )
  if (
    previous.pauseReason
    || (!selected.length
      && (previous.isPrivate || previous.fullDownload)
      && !isStreaming(previous.id))
  ) {
    await ignoreMissing(pauseTorrent(previous.infoHash))
  }
  const current = getTorrent(previous.id)
  if (current?.animeBinding?.selectionPending)
    update(current.id, { animeBinding: reconciledAnimeBinding(current) })
}

/** Включая случаи, когда исходное слежение уже выключено или удалено. */
export async function reconcileAnimeSelections(): Promise<void> {
  if (!isEngineReady())
    return

  const rows = getDb()
    .select({
      id: torrents.id,
      infoHash: torrents.infoHash,
      animeBinding: torrents.animeBinding,
    })
    .from(torrents)
    .where(
      sql`json_extract(${torrents.animeBinding}, '$.selectionPending') = 1`,
    )
    .all()
  for (const snapshot of rows) {
    try {
      await withMaintenanceLease({ torrentId: snapshot.id }, () =>
        withEngineMutation(snapshot.id, async () => {
          const current = getTorrent(snapshot.id)
          const binding = current?.animeBinding
          if (
            current
            && current.infoHash === snapshot.infoHash
            && binding?.selectionPending
            && binding.revision === snapshot.animeBinding?.revision
            && binding.fileIndex === snapshot.animeBinding?.fileIndex
            && binding.followId === snapshot.animeBinding?.followId
            && binding.listingTitle === snapshot.animeBinding?.listingTitle
          ) {
            // После ручного действия SQLite уже описывает новый выбор владельца.
            // Применяем именно его, пока тот же mutex исключает другой выбор.
            await restoreEngineSelection(current)
          }
        }))
    }
    catch (error) {
      if (!(error instanceof MaintenanceBusyError)) {
        logFor('catalog').warn(
          { torrentId: snapshot.id },
          'Anime download selection is awaiting recovery',
        )
      }
    }
  }
}

async function downloadFilesImpl(
  torrent: Torrent,
  chosen: number[],
  options: {
    dir?: Torrent['downloadDir']
    origin?: 'follow' | 'manual' | 'preserve'
    isCurrent?: () => boolean
    onCommit?: () => void
    priorities?: { index: number, priority: 'high' | 'medium' | 'low' }[]
  } = {},
) {
  if (options.isCurrent?.() === false)
    throw new DownloadSelectionCancelledError()
  torrent = getTorrent(torrent.id) ?? torrent
  if (!torrent.torrentFile)
    throw new NotReadyError()

  const files = withSubtitles(torrent, chosen)
  const overrides = new Map(
    options.priorities?.map(item => [item.index, item.priority]),
  )
  const priorityOf = (index: number) =>
    overrides.get(index)
    ?? (torrent.firstFiles?.includes(index)
      ? 'high'
      : torrent.lowFiles?.includes(index)
        ? 'low'
        : 'medium')
  const first = files.filter(index => priorityOf(index) === 'high')
  const low = files.filter(index => priorityOf(index) === 'low')
  const priorities = {
    firstFiles: first.length ? first : null,
    lowFiles: low.length ? low : null,
  }
  const origin = options.origin ?? 'manual'
  if (origin === 'manual')
    protectTorrent(torrent.id)

  const pauseReason = origin === 'preserve' ? torrent.pauseReason : null
  const previous = torrent
  let attempted = false
  const allowed = options.isCurrent
    ? () => {
        const valid = options.isCurrent!()
        if (valid && !attempted) {
          const binding = getTorrent(torrent.id)?.animeBinding
          if (binding) {
            update(torrent.id, {
              animeBinding: { ...binding, selectionPending: true },
            })
          }
          attempted = true
        }
        return valid
      }
    : undefined
  try {
    torrent = await addToEngine(
      torrent,
      files,
      options.dir,
      undefined,
      pauseReason !== null,
      'download',
      priorities,
      false,
      allowed,
    )
    if (options.isCurrent?.() === false)
      throw new DownloadSelectionCancelledError()

    const commit = () => {
      const updated = update(torrent.id, {
        inEngine: true,
        selectedFiles: files,
        ...priorities,
        retention: 'keep',
        pauseReason,
        ...(torrent.animeBinding?.selectionPending && {
          animeBinding: reconciledAnimeBinding(torrent),
        }),
      })
      if (origin !== 'preserve') {
        const legacyKeep
          = torrent.retention === 'keep' && !groupForTorrent(torrent.id)
        recordDownload(updated, legacyKeep ? 'manual' : origin)
      }
      options.onCommit?.()
    }
    if (options.onCommit)
      getDb().transaction(commit)
    else commit()
  }
  catch (error) {
    if (attempted) {
      await restoreEngineSelection(previous)
      if (options.isCurrent?.() === false)
        throw new DownloadSelectionCancelledError()
    }
    throw error
  }

  await enforceStorage()

  return getTorrent(torrent.id) ?? torrent
}
export function downloadFiles(...args: Parameters<typeof downloadFilesImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => downloadFilesImpl(...args)))
}

async function pauseDownloadImpl(torrent: Torrent) {
  const current = getTorrent(torrent.id)
  if (!current?.inEngine)
    throw new NotInEngineError()

  await pauseTorrent(current.infoHash)
  await releaseTorrentSpace(current.id)

  return update(current.id, { pauseReason: 'user' })
}
export function pauseDownload(...args: Parameters<typeof pauseDownloadImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => pauseDownloadImpl(...args)))
}

/** Снимает любую паузу; если места всё ещё мало, сервер поставит свою снова */
async function resumeDownloadImpl(torrent: Torrent) {
  const current = getTorrent(torrent.id)
  if (!current?.inEngine)
    throw new NotInEngineError()

  await admitTorrentSpace(
    {
      torrent: current,
      kind: 'download',
      bytes: 0,
      files: current.selectedFiles ?? [],
      downloadDir: torrentDir(current),
    },
    () => resumeTorrent(current.infoHash, current.isPrivate),
  )
  if (current.pauseReason)
    return update(current.id, { pauseReason: null })
  return getTorrent(current.id) ?? current
}
export function resumeDownload(...args: Parameters<typeof resumeDownloadImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => resumeDownloadImpl(...args)))
}

export function resumeStorageDownload(id: string) {
  return withMaintenanceLease({ torrentId: id, producer: true }, () =>
    withEngineMutation(id, async () => {
      const torrent = getTorrent(id)
      if (torrent?.inEngine && torrent.pauseReason === 'storage')
        return resumeDownloadImpl(torrent)
    }))
}

/** Приоритет меняется сразу, только у выбранных файлов. */
async function setFilePriorityImpl(
  torrent: Torrent,
  files: number[],
  priority: 'high' | 'medium' | 'low',
) {
  if (!torrent.inEngine)
    throw new NotInEngineError()

  const selected = torrent.selectedFiles ?? []
  const changed = new Set(files.filter(index => selected.includes(index)))
  const first = selected.filter(index =>
    changed.has(index)
      ? priority === 'high'
      : torrent.firstFiles?.includes(index),
  )
  const low = selected.filter(index =>
    changed.has(index) ? priority === 'low' : torrent.lowFiles?.includes(index),
  )

  await selectFiles(
    torrent.infoHash,
    downloadOrder(torrent, selected),
    first,
    low,
  )

  return update(torrent.id, {
    firstFiles: first.length ? first : null,
    lowFiles: low.length ? low : null,
  })
}
export function setFilePriority(
  ...args: Parameters<typeof setFilePriorityImpl>
) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    setFilePriorityImpl(...args))
}

/** Видеофайлы, которые начали смотреть: на диске уже что-то есть */
async function startedVideos(torrent: Torrent) {
  if (!torrent.inEngine)
    return []

  let progress: number[]

  try {
    progress = (await torrentStats(torrent.infoHash)).fileProgress
  }
  catch (err) {
    if (err instanceof EngineError && err.kind === 'not_found')
      return []

    throw err
  }

  return (torrent.files ?? []).flatMap((file, index) =>
    !file.padding && isVideoFile(file.path) && (progress[index] ?? 0) > 0
      ? [index]
      : [],
  )
}

/**
 * «Оставить» выводит раздачу из-под вытеснения и докачивает начатые
 * видеофайлы. «Не оставлять» возвращает её в кэш и останавливает полную
 * закачку: скачанное остаётся в кэше до вытеснения.
 */
async function setRetentionImpl(
  torrent: Torrent,
  retention: Torrent['retention'],
) {
  const current = getTorrent(torrent.id)
  if (!current)
    throw new NotReadyError()
  torrent = current
  if (retention === 'keep')
    recordDownload(torrent, 'manual')
  if (torrent.fullDownload || torrent.isPrivate)
    return update(torrent.id, { retention })
  if (!isEngineReady())
    return update(torrent.id, { retention })

  const selected
    = retention === 'keep'
      ? withSubtitles(
          torrent,
          withFiles(torrent.selectedFiles, await startedVideos(torrent)),
        )
      : []

  const first = priorityWithin(torrent, selected, 'firstFiles')
  const low = priorityWithin(torrent, selected, 'lowFiles')

  if (torrent.inEngine) {
    const select = () =>
      selectFiles(
        torrent.infoHash,
        downloadOrder(torrent, selected),
        first ?? [],
        low ?? [],
      )
    await ignoreMissing(
      retention === 'keep' && selected.length
        ? admitTorrentSpace(
            { torrent, files: selected, bytes: 0, retention },
            select,
          )
        : select(),
    )
  }

  const updated = update(torrent.id, {
    retention,
    selectedFiles: selected.length ? selected : null,
    firstFiles: first,
    lowFiles: low,
  })

  await enforceStorage()

  return getTorrent(torrent.id) ?? updated
}
export function setRetention(...args: Parameters<typeof setRetentionImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => setRetentionImpl(...args)))
}

/**
 * Выбор, накопленный просмотром до окна просмотра: раньше просмотр добавлял
 * файл к выбору, и раздачи из кэша докачивались целиком. Снимаем его после
 * старта движка; повторный запуск ничего не меняет.
 */
export async function clearStreamSelections() {
  const rows = getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.retention, 'cache'))
    .all()
    .filter(
      row => row.selectedFiles?.length && !row.fullDownload && !row.isPrivate,
    )

  for (const row of rows) {
    let maintenanceRelease: () => void
    try {
      maintenanceRelease = acquireMaintenanceLease({
        torrentId: row.id,
        producer: true,
      })
    }
    catch (error) {
      if (error instanceof MaintenanceBusyError)
        continue
      throw error
    }
    try {
      await withEngineMutation(row.id, async () => {
        const current = getTorrent(row.id)
        if (
          !current
          || current.retention !== 'cache'
          || current.fullDownload
          || current.isPrivate
        ) {
          return
        }
        if (current.inEngine) {
          try {
            await ignoreMissing(selectFiles(row.infoHash, []))
          }
          catch (err) {
            if (err instanceof EngineError && err.kind === 'moving')
              return
            throw err
          }
        }
        update(row.id, {
          selectedFiles: null,
          firstFiles: null,
          lowFiles: null,
        })
      })
    }
    finally {
      maintenanceRelease()
    }
  }
}

export function playableFile(torrent: Torrent, fileIndex: number) {
  const file = torrent.files?.[fileIndex]

  return file && !file.padding ? file : undefined
}

/**
 * Готовит файл к просмотру: освобождает место под остаток файла (или
 * объясняет, почему не может) и добавляет раздачу в движок. Просмотр раздачи
 * из кэша качает только окно впереди позиции, закреплённой — файл целиком
 * (`streamSelection`). Просмотр снимает паузу: смотреть — значит качать.
 */
async function prepareStreamImpl(torrent: Torrent, fileIndex: number) {
  torrent = getTorrent(torrent.id) ?? torrent
  if (!torrent.torrentFile)
    throw new EngineError('rejected', 'Torrent metadata is not ready')

  const selected
    = torrent.fullDownload || torrent.isPrivate
      ? withFiles(torrent.selectedFiles, [fileIndex])
      : streamSelection(torrent, fileIndex)
  const firstFiles
    = torrent.fullDownload || torrent.isPrivate
      ? withFiles([fileIndex], torrent.firstFiles ?? [])
      : priorityWithin(torrent, selected, 'firstFiles')
  const lowFiles
    = priorityWithin(torrent, selected, 'lowFiles')?.filter(
      index => index !== fileIndex,
    ) ?? null

  torrent = await addToEngine(
    torrent,
    selected,
    undefined,
    fileIndex,
    false,
    'stream',
    { firstFiles, lowFiles },
  )

  return update(torrent.id, {
    inEngine: true,
    selectedFiles: selected.length ? selected : null,
    firstFiles,
    lowFiles,
    pauseReason: null,
    lastAccessAt: new Date(),
  })
}
export function prepareStream(...args: Parameters<typeof prepareStreamImpl>) {
  return withMaintenanceLease({ torrentId: args[0].id }, () =>
    withEngineMutation(args[0].id, () => prepareStreamImpl(...args)))
}

/**
 * Открывает поток файла в движке; `window` — сколько байт впереди позиции
 * качать, пока поток открыт. Раздачу, которую движок забыл (новый каталог
 * данных, сброс состояния), добавляет заново.
 */
export async function openFileStream(
  torrent: Torrent,
  fileIndex: number,
  range: string | undefined,
  signal: AbortSignal,
  window?: number,
) {
  try {
    return await openStream(torrent.infoHash, fileIndex, range, signal, window)
  }
  catch (err) {
    if (
      !(err instanceof EngineError)
      || (err.kind !== 'not_found'
        && err.engineCode !== 'torrent_admission_required')
    ) {
      throw err
    }
    const current = getTorrent(torrent.id)
    if (
      (current?.isPrivate || torrent.isPrivate)
      && current?.pauseReason === 'user'
    ) {
      throw err
    }

    if (!torrent.torrentFile)
      throw new EngineError('rejected', 'Torrent metadata is not ready')

    await withMaintenanceLease({ torrentId: torrent.id }, () =>
      withEngineMutation(torrent.id, () =>
        prepareStreamImpl(torrent, fileIndex)))

    return openStream(torrent.infoHash, fileIndex, range, signal, window)
  }
}

/** На каждом engine-ready, до библиотеки/переносов/follow. Неизвестные DB сессии не запускаем. */
let backfilledGeneration: number | undefined

export function enginePrivacyReady() {
  return isEngineReady() && backfilledGeneration === engineGeneration()
}

export async function backfillEnginePrivacy() {
  const generation = engineGeneration()
  const inventory = await engineStorageInventory()
  if (backfilledGeneration === generation)
    return inventory

  const inventoryByHash = new Map(
    inventory.map(item => [item.infoHash, item]),
  )
  for (const row of listTorrents()) {
    if (!row.torrentFile && !inventoryByHash.get(row.infoHash)?.isPrivate)
      continue
    await withEngineMutation(row.id, async () => {
      const current = getTorrent(row.id)
      if (!current)
        return
      const item = inventoryByHash.get(current.infoHash)
      const updated = await refreshPrivacy(current, item?.isPrivate)
      if (updated.isPrivate && item?.startAnnounceState)
        update(row.id, { startAnnounceState: item.startAnnounceState })
    })
  }
  if (generation !== engineGeneration())
    throw engineUnavailableError()
  backfilledGeneration = generation
  return inventory
}

function storageReconciliationChanges(
  torrent: Pick<Torrent, 'downloadDir' | 'inEngine' | 'pauseReason'>,
  item: EngineStorageEntry,
) {
  const downloadDir = downloadDirValue(item.dir)
  return {
    ...(torrent.downloadDir !== downloadDir && { downloadDir }),
    ...(!torrent.inEngine && { inEngine: true }),
    ...(item.awaitingAdmission
      && item.userPaused
      && !torrent.pauseReason && { pauseReason: 'user' as const }),
  }
}

async function reconcileEngineStorageImpl() {
  const inventory = await backfillEnginePrivacy()
  for (const item of inventory) {
    const known = getDb()
      .select({
        id: torrents.id,
        downloadDir: torrents.downloadDir,
        inEngine: torrents.inEngine,
        pauseReason: torrents.pauseReason,
      })
      .from(torrents)
      .where(eq(torrents.infoHash, item.infoHash.toLowerCase()))
      .get()
    if (!known)
      continue
    if (
      item.state === 'active'
      && !(item.paused && !known.pauseReason)
      && !Object.keys(storageReconciliationChanges(known, item)).length
    ) {
      continue
    }

    try {
      await withMaintenanceLease({ torrentId: known.id }, () =>
        withEngineMutation(known.id, async () => {
          const torrent = getTorrent(known.id)
          if (!torrent)
            return
          // Playback could have recovered this session since the first snapshot.
          const current = await engineStorageEntryByHash(item.infoHash)
          if (!current)
            return
          if (current.state === 'active') {
            const changes = storageReconciliationChanges(torrent, current)
            const active = Object.keys(changes).length
              ? update(torrent.id, changes)
              : torrent
            if (current.paused && !active.pauseReason)
              await resumeDownloadImpl(active)
            return
          }
          if (!torrent.torrentFile)
            return
          const isolated = isolatedTorrentDir(current.dir, torrent.infoHash)
          // A restored conflict stays paused until the new destination is admitted.
          await addToEngine(
            torrent,
            torrent.selectedFiles ?? [],
            isolated,
            undefined,
            Boolean(torrent.pauseReason || current.userPaused),
            'unknown',
            undefined,
            true,
          )
        }))
    }
    catch (err) {
      logFor('engine').warn(
        { err, torrentId: known.id },
        'Torrent storage recovery deferred',
      )
    }
  }
}

let storageReconciliation: Promise<void> | undefined
export function reconcileEngineStorage() {
  storageReconciliation ??= reconcileEngineStorageImpl().finally(() => {
    storageReconciliation = undefined
  })
  return storageReconciliation
}

export function touchTorrent(id: string) {
  recordActivity(id)
  getDb()
    .update(torrents)
    .set({ lastAccessAt: new Date() })
    .where(eq(torrents.id, id))
    .run()
}

/** Кадр видео из пробы: раздача показывает точное разрешение в «Источниках» */
export function rememberVideoSize(
  torrent: Torrent,
  width: number,
  height: number,
) {
  if (torrent.videoWidth === width && torrent.videoHeight === height)
    return

  update(torrent.id, { videoWidth: width, videoHeight: height })
}

/** Уже добавленные раздачи по infohash (в нижнем регистре, как в базе) */
export function torrentsByInfoHash(infoHashes: string[]) {
  if (infoHashes.length === 0)
    return new Map<string, Torrent>()

  const rows = getDb()
    .select()
    .from(torrents)
    .where(inArray(torrents.infoHash, infoHashes))
    .all()

  return new Map(rows.map(row => [row.infoHash, row]))
}

// `idle` — раздачи нет в движке (файл не начинали смотреть)
export type TorrentActivity = 'idle' | 'downloading'

export interface StreamStats {
  downloadSpeedMeasured?: boolean
  activity: TorrentActivity
  peers: {
    connected: number
    found: number
    seeders: number
    seedersKnown?: boolean
  }
  downloadSpeed: number
  uploadSpeed: number
  file: {
    size: number
    downloaded: number
    bufferedAhead: number
    playbackCache?: PlaybackCache | null
  }
  badPieces: number
}

/**
 * Статистика для экрана буферизации и OSD: пиры, скорость и сколько файла
 * скачано подряд от позиции чтения. Раздачи нет в движке — `idle`.
 */
export async function streamStats(
  torrent: Torrent,
  fileIndex: number,
  position: number,
  time?: number,
): Promise<StreamStats> {
  const files = torrent.files ?? []
  const size = files[fileIndex]?.size ?? 0
  const idle: StreamStats = {
    activity: 'idle',
    downloadSpeedMeasured: false,
    peers: { connected: 0, found: 0, seeders: 0, seedersKnown: false },
    downloadSpeed: 0,
    uploadSpeed: 0,
    file: {
      size,
      downloaded: 0,
      bufferedAhead: 0,
      ...(time === undefined ? {} : { playbackCache: null }),
    },
    badPieces: 0,
  }

  let stats

  try {
    stats = await torrentStats(torrent.infoHash)
  }
  catch (err) {
    if (err instanceof EngineError && err.kind === 'not_found')
      return idle

    throw err
  }

  const bufferedAhead = torrent.pieceLength
    ? bufferedAheadBytes({
        pieces: stats.pieces,
        pieceLength: torrent.pieceLength,
        fileOffset: fileOffsetOf(files, fileIndex),
        fileSize: size,
        position,
      })
    : 0

  const media
    = time === undefined
      ? undefined
      : peekMediaProbe(`${torrent.infoHash}:${fileIndex}`)

  return {
    activity: 'downloading',
    peers: stats.peers,
    downloadSpeed: stats.downloadSpeed,
    ...(stats.downloadSpeedMeasured === undefined
      ? {}
      : { downloadSpeedMeasured: stats.downloadSpeedMeasured }),
    uploadSpeed: stats.uploadSpeed,
    file: {
      size,
      downloaded: stats.fileProgress[fileIndex] ?? 0,
      bufferedAhead,
      ...(time === undefined
        ? {}
        : {
            playbackCache: torrent.pieceLength
              ? playbackCacheAt(
                  {
                    pieces: stats.pieces,
                    pieceLength: torrent.pieceLength,
                    fileOffsets: verifiedFileOffsets(
                      files,
                      fileIndex,
                      torrent.pieceLength,
                      stats.pieces.length,
                    ),
                    fileSize: size,
                  },
                  time,
                  media
                    ? hlsTiming(
                      media,
                      null,
                      peekPacketEnds(torrent.infoHash, fileIndex, size),
                    ).videoEnd
                    : null,
                  peekPlaybackIndex(torrent.infoHash, fileIndex, size),
                  media?.startTime ?? null,
                )
              : null,
          }),
    },
    badPieces: stats.badPieces,
  }
}

export function getWatchState(
  profileId: string,
  torrentId: string,
  fileIndex: number,
) {
  return getDb()
    .select()
    .from(watchStates)
    .where(
      and(
        eq(watchStates.profileId, profileId),
        eq(watchStates.torrentId, torrentId),
        eq(watchStates.fileIndex, fileIndex),
      ),
    )
    .get()
}

export function saveWatchState(
  values: Pick<
    WatchState,
    'profileId' | 'torrentId' | 'fileIndex' | 'position' | 'duration'
  >,
  context?: DiagnosticContext,
  titleProgressSaved = false,
) {
  const updatedAt = new Date()

  const saved = getDb()
    .insert(watchStates)
    .values({ ...values, updatedAt })
    .onConflictDoUpdate({
      target: [
        watchStates.profileId,
        watchStates.torrentId,
        watchStates.fileIndex,
      ],
      set: { position: values.position, duration: values.duration, updatedAt },
    })
    .returning()
    .get()
  if (
    !titleProgressSaved
    || (context?.saveReason && context.saveReason !== 'checkpoint')
  ) {
    recordCheckpoint('progress.file_saved', context, {
      ...values,
      committedAt: updatedAt.toISOString(),
    })
  }
  return saved
}

/** Recovery activation preserves intent verbatim; cache never goes through downloadFiles. */
export function restoreTorrentStorage(torrent: Torrent) {
  return withMaintenanceLease({ torrentId: torrent.id }, () =>
    withEngineMutation(torrent.id, async () => {
      if (torrent.retention === 'cache' && !torrent.inEngine)
        return torrent
      return addToEngine(
        torrent,
        torrent.selectedFiles ?? [],
        torrent.downloadDir,
        undefined,
        !!torrent.pauseReason,
        'unknown',
        { firstFiles: torrent.firstFiles, lowFiles: torrent.lowFiles },
      )
    }))
}

import { withDownloadAdmission } from '../newznab/admission.ts'
import { activeUsenetTargets } from '../usenet/index.ts'
import type { ParsedRelease } from '@torsher/release-parser'
import type { Torrent } from '../../db/schema.ts'
import type { RankedRelease } from './rank.ts'
import {
  classifyEpisodeNumbering,
  fileEpisodeNumbering,
  matchFiles,
  parseRelease,
} from '@torsher/release-parser'
import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { torrents } from '../../db/schema.ts'
import { heldFileIndexes } from '../library/files.ts'
import { isComplete, planVideos } from '../library/linker.ts'
import { isKeepable } from '../library/status.ts'
import { ensureSpaceFor } from '../storage/index.ts'
import { parseCatalogId } from '../tmdb/mappers.ts'
import {
  downloadFiles,
  DownloadSelectionCancelledError,
  getTorrent,
  isVideoFile,
  linkTitle,
  liveTorrents,
  setRetention,
  TorrentSessionConflictError,
} from '../torrents/index.ts'
import { SourceError } from '../torznab/index.ts'
import { getTitleSources, sourceAllowed } from './index.ts'
import {
  acquire,
  isSkippable,
  MAX_WATCH_ATTEMPTS,
  pickFile,
  seasonOfFile,
  WATCH_BUDGET_MS,
  WatchError,
} from './watch.ts'

import { titleAllowed } from '../profiles/access.ts'

/** Раздача не этого тайтла или файл не из неё */

export interface DownloadRequest {
  presetId?: string
  /** Сезон сериала для «Скачать сезон»; без него — первый */
  season?: number
  /** Раздача, которая ждала метаданные: повтор после `resolving` */
  candidateId?: string
  /** «Скачать выбранное» с экрана «Файлы»: раздача и её файлы */
  torrentId?: string
  files?: number[]
}

export type DownloadResult
  = | { status: 'started', torrentId: string, files: number, bytes: number }
  /** Magnet ждёт метаданные: клиент ждёт раздачу и повторяет с `candidateId`. */
    | { status: 'resolving', torrentId: string, candidateId: string }

export class DownloadNotFoundError extends Error {
  constructor() {
    super('Release not found')
    this.name = 'DownloadNotFoundError'
  }
}

/** Отменять нечего: у тайтла ничего не качается целиком */
export class NothingToCancelError extends Error {
  constructor() {
    super('Nothing is downloading')
    this.name = 'NothingToCancelError'
  }
}

/** «Оставить» нечего: тайтл не смотрели из кэша */
export class NothingToKeepError extends Error {
  constructor() {
    super('Nothing to keep')
    this.name = 'NothingToKeepError'
  }
}

/** Скачанный файл серии, который ещё не разложен в библиотеку. */
export async function downloadedEpisode(
  titleId: string,
  season: number,
  episode: number,
) {
  const rows = getDb()
    .select()
    .from(torrents)
    .where(and(eq(torrents.titleId, titleId), eq(torrents.status, 'ready')))
    .orderBy(desc(torrents.addedAt), torrents.id)
    .all()

  if (!rows.length)
    return undefined

  const live = await liveTorrents()
  for (const row of rows) {
    const state = live.get(row.infoHash)
    if (!state)
      continue

    const candidates = planVideos(row, 'series', {
      allowSingleEpisode: true,
    }).filter(
      video =>
        video.episode?.season === season
        && video.episode.episode <= episode
        && episode <= (video.episode.episodeTo ?? video.episode.episode)
        && isComplete(row, state, video.fileIndex),
    )
    if (!candidates.length)
      continue

    const held = heldFileIndexes(row.id)
    const video = candidates.find(item => !held.has(item.fileIndex))
    if (video)
      return { torrentId: row.id, fileIndex: video.fileIndex }
  }
}

/** Пак без диапазона серий или с диапазоном на весь сезон */
export function coversSeason(parsed: ParsedRelease, seasonEpisodes?: number) {
  const range = parsed.episodes

  if (!range)
    return true

  return (
    range.from <= 1
    && seasonEpisodes !== undefined
    && range.to >= seasonEpisodes
  )
}

/** Видео раздачи из этого сезона по `matchFiles`; сезон без номера — сезон раздачи */
export function seasonFiles(
  torrent: Pick<Torrent, 'files'>
    & Partial<Pick<Torrent, 'animeBinding' | 'name'>>,
  parsed: ParsedRelease,
  season: number,
) {
  if (
    torrent.animeBinding
    || classifyEpisodeNumbering(parsed)
    || (torrent.name && classifyEpisodeNumbering(parseRelease(torrent.name)))
  ) {
    return []
  }
  const entries = (torrent.files ?? [])
    .map((file, index) => ({ ...file, index }))
    .filter(file => !file.padding)
  const paths = entries.map(({ path, size }) => ({ path, size }))
  const withContext = matchFiles(paths, parsed)
  const unresolved = withContext.map(
    file => file.kind === 'video' && fileEpisodeNumbering(file.path),
  )
  const skipInferred = unresolved.some(Boolean)
  const matches = skipInferred ? matchFiles(paths) : withContext

  return entries.flatMap((file, i) => {
    const match = matches[i]

    return match?.kind === 'video'
      && !unresolved[i]
      && (!skipInferred || match.episode !== undefined)
      && seasonOfFile(match.season, parsed) === season
      ? [file.index]
      : []
  })
}

/** Сколько ещё скачать из этих файлов: то, что уже на диске, не считается */
async function remainingBytes(torrent: Torrent, files: number[]) {
  const live = (await liveTorrents()).get(torrent.infoHash)

  return files.reduce((sum, index) => {
    const size = torrent.files?.[index]?.size ?? 0

    return sum + Math.max(0, size - (live?.fileProgress[index] ?? 0))
  }, 0)
}

/**
 * Закачка целиком: место под остаток проверяется до старта (закреплённое
 * лимит кэша не занимает, только запас свободного места), выбор раздачи
 * дополняется — уже качающиеся файлы остаются. Нехватка места —
 * `InsufficientStorageError`. Общий путь «Скачать» и «Следить».
 * Устаревшее решение автоматики отменяется до выбора файлов (`undefined`).
 */
export async function startDownload(
  torrent: Torrent,
  files: number[],
  isCurrent: () => boolean = () => true,
  origin: 'follow' | 'manual' = 'manual',
  onCommit?: () => void,
) {
  const reference = torrent.titleId
    ? parseCatalogId(torrent.titleId)
    : undefined
  if (reference && torrent.titleId) {
    const active = activeUsenetTargets(torrent.titleId)
    if (active.size) {
      const intersects = planVideos(
        torrent,
        reference.type === 'movie' ? 'movie' : 'series',
      ).some((video) => {
        if (!files.includes(video.fileIndex))
          return false
        const { season, episode, episodeTo } = video.episode ?? {
          season: 0,
          episode: 0,
        }
        for (let i = episode; i <= (episodeTo ?? episode); i++) {
          if (active.has(`${season}:${i}`))
            return true
        }
        return false
      })
      if (intersects) {
        if (origin === 'follow')
          return undefined
        throw new WatchError(
          'not_playable',
          'An active download owns the target',
        )
      }
    }
  }
  const bytes = await remainingBytes(torrent, files)

  if (!isCurrent())
    return undefined

  await ensureSpaceFor({
    torrent: { ...torrent, retention: 'keep' },
    kind: 'download',
    bytes,
  })

  if (!isCurrent())
    return undefined

  const selected
    = torrent.retention === 'keep'
      ? [
          ...(torrent.selectedFiles ?? []),
          ...files.filter(index => !torrent.selectedFiles?.includes(index)),
        ]
      : files
  let updated
  try {
    updated = await downloadFiles(torrent, selected, {
      origin,
      ...(origin === 'follow'
        && torrent.animeBinding && { isCurrent, onCommit }),
    })
  }
  catch (error) {
    if (error instanceof DownloadSelectionCancelledError)
      return undefined
    throw error
  }

  return {
    status: 'started' as const,
    torrentId: updated.id,
    files: files.length,
    bytes,
  }
}

function filesOf(
  torrent: Torrent,
  release: RankedRelease,
  kind: 'movie' | 'series',
  season: number,
) {
  if (kind === 'movie') {
    const index = pickFile(torrent, release.parsed, { kind })

    return index === undefined ? [] : [index]
  }

  return seasonFiles(torrent, release.parsed, season)
}

/**
 * «Скачать фильм / сезон» — лучшая раздача по профилю и озвучке (тройка
 * ранжирования; у сезона сначала раздачи на весь сезон), «Скачать выбранное» —
 * файлы раздачи с экрана «Файлы». `undefined` — ID не из каталога.
 */
async function downloadTitleImpl(
  titleId: string,
  request: DownloadRequest,
  profileId: string,
): Promise<DownloadResult | undefined> {
  const ref = parseCatalogId(titleId)

  if (!ref)
    return undefined

  if (request.torrentId) {
    const torrent = getTorrent(request.torrentId)
    const files = [...new Set(request.files ?? [])]

    if (
      !torrent
      || torrent.titleId !== titleId
      || torrent.status !== 'ready'
      || !files.length
      || files.some((index) => {
        const file = torrent.files?.[index]

        return !file || file.padding || !isVideoFile(file.path)
      })
    ) {
      throw new DownloadNotFoundError()
    }

    return startDownload(torrent, files)
  }

  const kind = ref.type === 'movie' ? 'movie' : 'series'
  const season = kind === 'series' ? (request.season ?? 1) : 0
  const sources = await getTitleSources(titleId, {
    season: kind === 'series' ? season : undefined,
    profileId,
    presetId: request.presetId,
  })

  if (!sources)
    return undefined

  const { ranked } = sources.ranking
  const byId = new Map(ranked.map(release => [release.id, release]))
  let queue: RankedRelease[]

  if (request.candidateId) {
    const chosen = byId.get(request.candidateId)

    if (!chosen || !sourceAllowed(profileId, chosen))
      throw new WatchError('candidate_gone', 'Release is no longer available')

    queue = [chosen]
  }
  else {
    queue = ranked.filter(
      release =>
        sourceAllowed(profileId, release)
        && release.eligible
        && release.audioFit !== 'foreign',
    )
    if (kind === 'series') {
      const count = sources.identity.episodeCounts?.[season]
      queue.sort(
        (a, b) =>
          (a.audioPriority ?? 0) - (b.audioPriority ?? 0)
          || (a.typePriority ?? 0) - (b.typePriority ?? 0)
          || Number(coversSeason(b.parsed, count))
          - Number(coversSeason(a.parsed, count)),
      )
    }
  }

  if (queue.length === 0)
    throw new WatchError('no_sources', 'No suitable releases found')

  const startedAt = Date.now()
  const hasTime = () => Date.now() - startedAt < WATCH_BUDGET_MS

  for (const release of queue.slice(0, MAX_WATCH_ATTEMPTS)) {
    if (!hasTime())
      break

    let torrent: Torrent | undefined

    try {
      torrent = await acquire(
        release,
        hasTime,
        'search',
        () => true,
        torrent => titleAllowed(profileId, torrent.titleId),
      )
    }
    catch (err) {
      if (request.candidateId && err instanceof TorrentSessionConflictError)
        throw err
      if (request.candidateId && err instanceof SourceError) {
        throw new WatchError(
          'torrent_download_failed',
          'Could not download torrent file from indexer',
        )
      }
      if (isSkippable(err))
        continue

      throw err
    }

    if (!torrent || torrent.status === 'failed')
      continue

    torrent = linkTitle(torrent, titleId)

    if (torrent.status === 'resolving') {
      return {
        status: 'resolving',
        torrentId: torrent.id,
        candidateId: release.id,
      }
    }

    const files = filesOf(torrent, release, kind, season)

    if (files.length)
      return startDownload(torrent, files)
  }

  throw new WatchError(
    'not_playable',
    'None of the releases can be downloaded',
  )
}

export function downloadTitle(...args: Parameters<typeof downloadTitleImpl>) {
  return withDownloadAdmission(args[0], () => downloadTitleImpl(...args))
}

/**
 * «Оставить» тайтл: раздачи, которые смотрели из кэша, закрепляются и
 * докачивают начатые видео — связыватель кладёт их в библиотеку.
 */
export async function keepTitle(titleId: string) {
  const live = await liveTorrents()
  const rows = getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.titleId, titleId))
    .all()
    .filter(row => isKeepable(row, live.get(row.infoHash)))

  if (!rows.length)
    throw new NothingToKeepError()

  // Докачать предстоит начатые видео: проверяем место под их остаток
  const bytes = rows.reduce((sum, row) => {
    const state = live.get(row.infoHash)!

    return (
      sum
      + (row.files ?? []).reduce((files, file, index) => {
        const done = state.fileProgress[index] ?? 0

        return !file.padding && isVideoFile(file.path) && done > 0
          ? files + Math.max(0, file.size - done)
          : files
      }, 0)
    )
  }, 0)

  await ensureSpaceFor({
    torrent: { ...rows[0]!, retention: 'keep' },
    kind: 'download',
    bytes,
  })

  for (const row of rows) await setRetention(row, 'keep')

  return rows.length
}

/**
 * «Отменить загрузку»: закреплённые раздачи тайтла с недокачанным выбором
 * возвращаются в кэш — полная закачка встаёт, скачанное остаётся в кэше до
 * вытеснения, файлы, уже лежащие в библиотеке, не трогаются. С `torrentId` —
 * только эта раздача: у сериала другие сезоны продолжают качаться.
 */
export async function cancelTitleDownload(titleId: string, torrentId?: string) {
  const live = await liveTorrents()
  const rows = getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.titleId, titleId))
    .all()
    .filter((row) => {
      const state = live.get(row.infoHash)

      return (
        (!torrentId || row.id === torrentId)
        && row.retention === 'keep'
        && !!state
        && state.wantedCompleted < state.bytesWanted
      )
    })

  if (!rows.length)
    throw new NothingToCancelError()

  for (const row of rows) await setRetention(row, 'cache')

  return rows.length
}

import type { AddResult } from '../torrents/index.ts'
import type { DiagnosticContext } from '../diagnostics/index.ts'
import { newDecisionId, recordDecision } from '../diagnostics/index.ts'
import type { ParsedRelease } from '@torsher/release-parser'
import type { Torrent, TorrentOrigin } from '../../db/schema.ts'
import type { RankedRelease } from './rank.ts'
import {
  classifyEpisodeNumbering,
  fileEpisodeNumbering,
  matchFiles,
  parseRelease,
} from '@torsher/release-parser'
import { EngineError } from '../engine/index.ts'
import { unavailableTorrentFiles } from '../library/folders.ts'
import { parseCatalogId } from '../tmdb/mappers.ts'
import {
  addMagnet,
  addTorrentFile,
  getTorrent,
  InvalidMagnetError,
  isVideoFile,
  linkTitle,
  TorrentSessionConflictError,
} from '../torrents/index.ts'
import { downloadTorrent, SourceError } from '../torznab/index.ts'
import { getTitleSources, sourceAllowed } from './index.ts'
import type { TitleRef } from './progress.ts'
import type { VoiceRef } from './profile.ts'
import { rememberChoice } from './progress.ts'
import {
  cycleRevision,
  exactViewingRef,
  playableCycle,
  saveCycleCursor,
} from '../mine/viewing.ts'
import { seasonReleases } from './seasonRelease.ts'
import { titleAllowed, titleAllowedCached } from '../profiles/access.ts'
import { getIndexer, indexerCookie } from '../indexers/index.ts'

// Столько кандидатов пробуем за один запрос: каждый стоит загрузки
// `.torrent` или ожидания метаданных
export const MAX_WATCH_ATTEMPTS = 3
// API-клиент витрины ждёт ответ 10 с: новую попытку начинаем только в первые
// 4 с, а сама попытка длится не дольше 5 с (загрузка `.torrent` или 4 с
// ожидания метаданных magnet)
export const WATCH_BUDGET_MS = 4000
const DOWNLOAD_TIMEOUT_MS = 5000

/**
 * `no_sources` — подходящих раздач нет, `not_playable` — ни одна из
 * кандидатов не добавилась или в ней нет нужной серии, `candidate_gone` —
 * выбранной раздачи больше нет в результатах поиска.
 */
export type WatchErrorKind
  = 'no_sources' | 'not_playable' | 'candidate_gone' | 'torrent_download_failed'

export class WatchError extends Error {
  readonly kind: WatchErrorKind

  constructor(kind: WatchErrorKind, message: string) {
    super(message)
    this.name = 'WatchError'
    this.kind = kind
  }
}

export interface WatchRequest {
  presetId?: string
  season?: number
  episode?: number
  /** Раздача из листа источников; без неё — лучшая по профилю. */
  candidateId?: string
  /** Раздача сезона, уже в базе: серия из неё без поиска по индексаторам. */
  torrentId?: string
  cycleId?: string
}

function rememberWatchChoice(
  ref: TitleRef,
  torrent: Torrent,
  fileIndex: number,
  voice: VoiceRef | undefined,
  cycleId: string | undefined,
  revision: number | undefined,
) {
  if (!cycleId) {
    rememberChoice(ref, { torrentId: torrent.id, fileIndex, voice })
    return
  }
  const episode = exactViewingRef(ref)
  if (
    !episode
    || revision === undefined
    || !playableCycle(episode, cycleId, revision)
  ) {
    throw new WatchError('candidate_gone', 'Playback is no longer available')
  }
  saveCycleCursor(episode, cycleId, {
    source: { kind: 'torrent', infoHash: torrent.infoHash, fileIndex },
    voice,
  })
}

export type WatchResult
  = | {
    status: 'ready'
    torrentId: string
    fileIndex: number
    candidateId: string
  }
  /** Magnet ждёт метаданные: клиент ждёт раздачу и повторяет с `candidateId`. */
  | { status: 'resolving', torrentId: string, candidateId: string }

export function isSkippable(err: unknown) {
  if (
    err instanceof SourceError
    || err instanceof InvalidMagnetError
    || err instanceof TorrentSessionConflictError
  ) {
    return true
  }

  // Недоступный движок — не вина раздачи: следующая упадёт так же
  return err instanceof EngineError && err.kind !== 'unavailable'
}

/** Что нужно, чтобы добавить раздачу: ссылка индексатора, magnet или infohash */
export type AcquirableRelease = Pick<
  RankedRelease,
  | 'title'
  | 'link'
  | 'magnet'
  | 'infoHash'
  | 'sourceIndexerId'
  | 'sourceIsPrivate'
  | 'minimumRatio'
  | 'minimumSeedTimeMinutes'
  | 'seedType'
>

function magnetOf(release: AcquirableRelease) {
  if (release.magnet)
    return release.magnet

  return release.infoHash
    ? `magnet:?xt=urn:btih:${release.infoHash}&dn=${encodeURIComponent(release.title)}`
    : undefined
}

/** Раздача в базе: по `.torrent` от индексатора, а без него — по magnet */
export async function acquire(
  release: AcquirableRelease,
  hasTime: () => boolean,
  origin: TorrentOrigin = 'search',
  isCurrent: () => boolean = () => true,
  canUseExisting?: (torrent: Torrent) => Promise<boolean>,
): Promise<Torrent | undefined> {
  const indexerId = release.link?.indexerId ?? release.sourceIndexerId
  const currentIndexer = () => (indexerId ? getIndexer(indexerId) : undefined)
  const indexer = currentIndexer()
  const sourceIsPrivate = () =>
    !!(
      release.sourceIsPrivate
      || indexer?.isPrivate
      || currentIndexer()?.isPrivate
    )
  const canAcquire = () => {
    const current = currentIndexer()
    return (
      origin !== 'follow'
      || !!(current?.enabled && !current.missing && current.allowAutomation)
    )
  }
  if (!canAcquire())
    return undefined
  if (sourceIsPrivate() && !release.link) {
    throw new SourceError(
      'bad_response',
      'Private sources require a torrent file',
    )
  }

  const magnet = magnetOf(release)
  const accepted = async (result: AddResult) =>
    result.created || !canUseExisting || (await canUseExisting(result.torrent))
      ? result.torrent
      : undefined

  if (release.link) {
    try {
      const downloaded = await downloadTorrent(
        release.link.url,
        DOWNLOAD_TIMEOUT_MS,
        {
          trustedOrigin: release.link.indexerOrigin,
          sessionCookie: indexerCookie(
            release.link.indexerId,
            release.link.indexerOrigin,
          ),
        },
      )

      if (!isCurrent() || !canAcquire())
        return undefined
      const current = currentIndexer()
      if (sourceIsPrivate() && !current) {
        throw new SourceError(
          'bad_response',
          'Private source is no longer available',
        )
      }
      if (downloaded.kind === 'file') {
        return accepted(
          await addTorrentFile(
            downloaded.bytes,
            origin,
            current && {
              ...current,
              isPrivate: sourceIsPrivate(),
              minimumRatio: release.minimumRatio,
              minimumSeedTimeMinutes: release.minimumSeedTimeMinutes,
              seedType: release.seedType,
            },
          ),
        )
      }
      if (sourceIsPrivate()) {
        throw new SourceError(
          'bad_response',
          'Private sources require a torrent file',
        )
      }
      return accepted(await addMagnet(downloaded.magnet, origin))
    }
    catch (err) {
      if (sourceIsPrivate() && err instanceof SourceError) {
        throw new SourceError(
          'bad_response',
          'Private source did not return a torrent file',
        )
      }
      if (!(err instanceof SourceError) || !magnet || !hasTime())
        throw err
    }
  }

  return magnet && isCurrent() && canAcquire() && !sourceIsPrivate()
    ? accepted(await addMagnet(magnet, origin))
    : undefined
}

export function seasonOfFile(
  fileSeason: number | undefined,
  parsed: ParsedRelease,
) {
  if (fileSeason !== undefined)
    return fileSeason

  return parsed.seasons.length === 1 ? parsed.seasons[0] : undefined
}

/**
 * Файл для просмотра: у фильма — самое крупное видео, у серии — видео с её
 * номером по `matchFiles`. Раздача ровно на одну эту серию с одним видео
 * подходит и без номера в имени файла.
 */
export function pickFile(
  torrent: Torrent,
  parsed: ParsedRelease,
  target: { kind: 'movie' | 'series', season?: number, episode?: number },
): number | undefined {
  if (torrent.animeBinding || classifyEpisodeNumbering(parsed))
    return undefined

  const entries = (torrent.files ?? [])
    .map((file, index) => ({ ...file, index }))
    .filter(file => !file.padding)
  const videos = entries.filter(file => isVideoFile(file.path))
  const nonSeasonal = new Set(
    videos
      .filter(file => fileEpisodeNumbering(file.path))
      .map(file => file.index),
  )

  if (target.kind === 'movie') {
    return videos
      .filter(file => !nonSeasonal.has(file.index))
      .sort((a, b) => b.size - a.size)[0]
      ?.index
  }

  const { season = 1, episode = 1 } = target
  const numbered = matchFiles(entries, parsed)
  const needsIndependentNumbers = numbered.some(
    (match, index) =>
      match.kind === 'video' && nonSeasonal.has(entries[index]!.index),
  )
  const matches = needsIndependentNumbers ? matchFiles(entries) : numbered
  const found = matches.findIndex(
    (match, index) =>
      match.kind === 'video'
      && !nonSeasonal.has(entries[index]!.index)
      && match.episode !== undefined
      && (seasonOfFile(match.season, parsed) ?? season) === season
      && episode >= match.episode
      && episode <= (match.episodeTo ?? match.episode),
  )

  if (found !== -1)
    return entries[found]!.index

  const single
    = nonSeasonal.size === 0
      && parsed.episodes?.from === episode
      && parsed.episodes.to === episode

  return single && videos.length === 1 ? videos[0]!.index : undefined
}

export type OpenResult
  = | { status: 'ready', torrentId: string }
    | { status: 'resolving', torrentId: string }

/**
 * Экран «Источники»: выбранная раздача → база и движок, без выбора файла —
 * его выбирают в «Файлах». Поиск уже в кэше: список только что показан.
 */
export async function openCandidate(
  titleId: string,
  candidateId: string,
  profileId: string,
  query?: string,
): Promise<OpenResult | undefined> {
  // Список мог прийти по строке зрителя: кандидат — в её поиске
  const sources = await getTitleSources(titleId, {
    allSeasons: true,
    profileId,
    query,
  })

  if (!sources)
    return undefined

  const release = sources.ranking.ranked.find(
    item => item.id === candidateId,
  )

  if (!release || !sourceAllowed(profileId, release))
    throw new WatchError('candidate_gone', 'Release is no longer available')

  let torrent: Torrent | undefined

  try {
    torrent = await acquire(
      release,
      () => true,
      'search',
      () => true,
      torrent => titleAllowed(profileId, torrent.titleId),
    )
  }
  catch (err) {
    if (err instanceof TorrentSessionConflictError)
      throw err
    if (err instanceof SourceError) {
      throw new WatchError(
        'torrent_download_failed',
        'Could not download torrent file from indexer',
      )
    }
    if (isSkippable(err))
      throw new WatchError('not_playable', 'The release could not be added')

    throw err
  }

  if (!torrent || torrent.status === 'failed')
    throw new WatchError('not_playable', 'The release could not be added')

  const linked = linkTitle(torrent, titleId)

  return {
    status: linked.status === 'resolving' ? 'resolving' : 'ready',
    torrentId: linked.id,
  }
}

/** Серия из раздачи сезона: раздача уже в базе, файл — по номеру серии */
async function watchTorrent(
  titleId: string,
  request: WatchRequest & { torrentId: string },
  profileId: string,
  revision: number | undefined,
  current: () => boolean,
  checkCycle: () => void,
): Promise<WatchResult | undefined> {
  const ref = parseCatalogId(titleId)

  if (!ref)
    return undefined

  const initial = getTorrent(request.torrentId)
  const allowed
    = initial
      && initial.status !== 'failed'
      && (await titleAllowed(profileId, initial.titleId))
  if (!current())
    return undefined

  const found = getTorrent(request.torrentId)
  if (
    !allowed
    || !found
    || found.status === 'failed'
    || !titleAllowedCached(profileId, found.titleId)
  ) {
    throw new WatchError('candidate_gone', 'Release is no longer available')
  }

  checkCycle()
  const target = {
    kind: ref.type === 'movie' ? ('movie' as const) : ('series' as const),
    season: request.season,
    episode: request.episode,
  }
  const fileIndex
    = found.status === 'ready'
      ? pickFile(found, parseRelease(found.name), target)
      : undefined
  if (
    request.cycleId
    && fileIndex !== undefined
    && unavailableTorrentFiles(profileId, found.id).has(fileIndex)
  ) {
    throw new WatchError('candidate_gone', 'Release is no longer available')
  }

  const torrent = linkTitle(found, titleId)
  if (torrent.status === 'resolving')
    return { status: 'resolving', torrentId: torrent.id, candidateId: '' }
  if (fileIndex === undefined)
    throw new WatchError('not_playable', 'The episode is not in this release')

  const voice = !request.cycleId
    ? seasonReleases(profileId, titleId).find(
      release => release.season === request.season,
    )?.voice
    : undefined

  rememberWatchChoice(
    { profileId, titleId, season: target.season, episode: target.episode },
    torrent,
    fileIndex,
    voice,
    request.cycleId,
    revision,
  )

  return { status: 'ready', torrentId: torrent.id, fileIndex, candidateId: '' }
}

/**
 * «Смотреть» из карточки: лучший кандидат (или выбранный в листе) → раздача
 * в базе и движке → файл серии. Не вышло — следующий кандидат тройки.
 * `undefined` — ID не из каталога.
 */
export async function watchTitle(
  titleId: string,
  request: WatchRequest,
  profileId: string,
  viewerCurrent: () => boolean,
  context?: DiagnosticContext,
): Promise<WatchResult | undefined> {
  const { cycleId } = request
  const revision = cycleId ? cycleRevision(profileId, cycleId) : undefined
  const current = () =>
    viewerCurrent() && titleAllowedCached(profileId, titleId)
  const checkCycle = () => {
    if (!cycleId)
      return
    const ref = exactViewingRef({
      profileId,
      titleId,
      season: request.season,
      episode: request.episode,
    })
    if (
      !ref
      || revision === undefined
      || !playableCycle(ref, cycleId, revision)
    ) {
      throw new WatchError('candidate_gone', 'Playback is no longer available')
    }
  }
  if (!current())
    return undefined
  checkCycle()
  if (request.torrentId) {
    recordDecision('sources', 'source.resolve', context, {
      titleId,
      branch: 'known_torrent',
      rankingApplied: false,
      torrentId: request.torrentId,
    })
    return watchTorrent(
      titleId,
      { ...request, torrentId: request.torrentId },
      profileId,
      revision,
      current,
      checkCycle,
    )
  }

  // У сериала без серии — первая; у фильма серия не учитывается
  const sources = await getTitleSources(titleId, {
    season: request.season,
    episode: request.episode ?? 1,
    profileId,
    presetId: request.presetId,
  })

  if (!sources || !current())
    return undefined

  checkCycle()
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
  }

  if (queue.length === 0)
    throw new WatchError('no_sources', 'No suitable releases found')

  const target = {
    kind: sources.identity.kind,
    season: sources.season,
    episode: sources.episode,
  }

  const rankingDecisionId = newDecisionId()
  const operation = { ...context, rankingDecisionId }
  recordDecision(
    'sources',
    'source.ranked',
    operation,
    { titleId, found: ranked.length, eligible: queue.length },
    {
      candidates: queue.slice(0, MAX_WATCH_ATTEMPTS).map(release => ({
        candidateId: release.id,
        rank: ranked.indexOf(release) + 1,
        score: release.score,
        audioPriority: release.audioPriority,
        typePriority: release.typePriority,
        confidence: release.match.confidence,
        seeders: release.seeders,
        quality: release.parsed.quality,
        resolution: release.resolution,
      })),
    },
  )
  const startedAt = Date.now()
  const hasTime = () => Date.now() - startedAt < WATCH_BUDGET_MS

  for (const release of queue.slice(0, MAX_WATCH_ATTEMPTS)) {
    if (!hasTime())
      break

    const facts = {
      titleId,
      candidateId: release.id,
      attemptIndex: queue.indexOf(release) + 1,
    }
    recordDecision('sources', 'source.attempt', operation, {
      ...facts,
      outcome: 'started',
    })
    let torrent: Torrent | undefined
    let existing = false

    try {
      torrent = await acquire(
        release,
        hasTime,
        'search',
        () => current() && sourceAllowed(profileId, release),
        (torrent) => {
          existing = true
          return titleAllowed(profileId, torrent.titleId)
        },
      )
    }
    catch (err) {
      if (!current())
        return undefined
      if (request.candidateId && err instanceof TorrentSessionConflictError)
        throw err
      if (request.candidateId && err instanceof SourceError) {
        throw new WatchError(
          'torrent_download_failed',
          'Could not download torrent file from indexer',
        )
      }
      if (isSkippable(err)) {
        recordDecision('sources', 'source.attempt', operation, {
          ...facts,
          outcome: 'open_rejected',
        })
        continue
      }

      throw err
    }

    if (!current())
      return undefined
    checkCycle()
    torrent = torrent && getTorrent(torrent.id)
    if (
      !torrent
      || torrent.status === 'failed'
      || !sourceAllowed(profileId, release)
      || ((existing || torrent.titleId !== null)
        && !titleAllowedCached(profileId, torrent.titleId))
    ) {
      recordDecision('sources', 'source.attempt', operation, {
        ...facts,
        outcome: 'open_rejected',
      })
      continue
    }

    const fileIndex
      = torrent.status === 'ready'
        ? pickFile(torrent, release.parsed, target)
        : undefined
    if (
      cycleId
      && fileIndex !== undefined
      && unavailableTorrentFiles(profileId, torrent.id).has(fileIndex)
    ) {
      recordDecision('sources', 'source.attempt', operation, {
        ...facts,
        torrentId: torrent.id,
        outcome: 'open_rejected',
      })
      continue
    }

    torrent = linkTitle(torrent, titleId)
    if (torrent.status === 'resolving') {
      recordDecision('sources', 'source.selected', operation, {
        ...facts,
        torrentId: torrent.id,
        outcome: 'resolving',
      })
      return {
        status: 'resolving',
        torrentId: torrent.id,
        candidateId: release.id,
      }
    }

    if (fileIndex === undefined) {
      recordDecision('sources', 'source.attempt', operation, {
        ...facts,
        torrentId: torrent.id,
        outcome: 'episode_absent',
      })
      continue
    }
    rememberWatchChoice(
      { profileId, titleId, season: target.season, episode: target.episode },
      torrent,
      fileIndex,
      release.audioLanguage === 'ru' ? release.voice : undefined,
      request.cycleId,
      revision,
    )

    recordDecision('sources', 'source.selected', operation, {
      ...facts,
      torrentId: torrent.id,
      fileIndex,
      outcome: 'file_found',
    })
    return {
      status: 'ready',
      torrentId: torrent.id,
      fileIndex,
      candidateId: release.id,
    }
  }

  throw new WatchError('not_playable', 'None of the releases can be played')
}

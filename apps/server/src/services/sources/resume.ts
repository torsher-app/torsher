import type { SQL } from 'drizzle-orm'
import { fileMatchesTarget } from './known.ts'
import type { EpisodeSkips } from '../diagnostics/episodes.ts'
import { episodeSkips, skippedEpisode } from '../diagnostics/episodes.ts'
import type { DiagnosticContext } from '../diagnostics/index.ts'
import { decisionSnapshot } from '../diagnostics/index.ts'
import type { TitleProgress } from '../../db/schema.ts'
import { and, desc, eq, gte, lt, max } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { titleProgress } from '../../db/schema.ts'
import {
  playableMediaFile,
  unavailableTorrentFiles,
} from '../library/folders.ts'
import { droppedSince } from '../mine/index.ts'
import { hasWatchedMark, watchedMarkedTitles } from '../mine/marks.ts'
import { getTorrent } from '../torrents/index.ts'
import { resumePosition } from '../torrents/playback.ts'
import { titleFiles } from './files.ts'
import {
  episodeProgress,
  isProgressWatched,
  lastTitleProgress,
  playbackSeen,
} from './progress.ts'

export interface EpisodeRef {
  season: number
  episode: number
}

/** Сезон из деталей TMDB: сколько серий уже вышло */
export interface AiredSeason {
  number: number
  airedEpisodeCount: number
}

export interface EpisodeFile {
  torrentId: string
  fileIndex: number
}

/** Что продолжать: начатая серия (фильм) или следующая после досмотренной */
export interface ResumeTarget {
  decisionId?: string
  /** У фильма сезона и серии нет */
  season: number | null
  episode: number | null
  position: number
  duration: number | null
  /** Серия следующая после досмотренной, а не та, что смотрели */
  next: boolean
  /** Файл серии в уже известной раздаче; null — раздачу ещё искать */
  file: EpisodeFile | null
  updatedAt: Date
  mediaFileId?: string | null
  addonHttp?: true
}

/** У записи библиотечного просмотра раздача — происхождение того же файла. */
export function visibleResumeSource(
  profileId: string,
  target: Pick<ResumeTarget, 'mediaFileId' | 'file'>,
) {
  const mediaFileId = target.mediaFileId ?? null
  if (mediaFileId && !playableMediaFile(mediaFileId, profileId))
    return { file: null, mediaFileId: null }

  const file = target.file
  if (
    !mediaFileId
    && file
    && unavailableTorrentFiles(profileId, file.torrentId).has(file.fileIndex)
  ) {
    return { file: null, mediaFileId }
  }

  return { file, mediaFileId }
}

/**
 * Следующая вышедшая серия после `after`, которую ещё не отметили
 * просмотренной: дальше в том же сезоне, потом с начала следующих
 */
export function nextAiredEpisode(
  seasons: AiredSeason[],
  after: EpisodeRef,
  watched: (ref: EpisodeRef) => boolean = () => false,
): EpisodeRef | undefined {
  const ordered = seasons
    .filter(item => item.number >= after.season && item.number > 0)
    .sort((a, b) => a.number - b.number)

  for (const item of ordered) {
    const first = item.number === after.season ? after.episode + 1 : 1

    for (let episode = first; episode <= item.airedEpisodeCount; episode++) {
      const ref = { season: item.number, episode }

      if (!watched(ref))
        return ref
    }
  }

  return undefined
}

/**
 * Тайтлы, которые профиль убрал из «Продолжить»: «Брошено» позже последнего
 * просмотра. Новый просмотр снимает отметку сам
 */
export function excludedFromContinue(profileId: string): Set<string> {
  return new Set([
    ...droppedSince(profileId).keys(),
    ...watchedMarkedTitles(profileId),
  ])
}

/** Файл серии в раздаче — по именам файлов, как экран «Файлы» */
export function episodeFileIn(
  torrentId: string,
  ref: { profileId: string, titleId: string } & EpisodeRef,
): EpisodeFile | null {
  const torrent = getTorrent(torrentId)

  if (!torrent || torrent.status !== 'ready')
    return null
  if (torrent.titleId !== ref.titleId) {
    // Old raw playback saved a title context without binding the torrent.
    // Only that profile's persisted history can restore this legacy relation.
    if (
      torrent.titleId !== null
      || !getDb()
        .select({ torrentId: titleProgress.torrentId })
        .from(titleProgress)
        .where(
          and(
            eq(titleProgress.profileId, ref.profileId),
            eq(titleProgress.titleId, ref.titleId),
            eq(titleProgress.torrentId, torrentId),
          ),
        )
        .get()
    ) {
      return null
    }
  }

  const file = titleFiles(torrent, { ...ref, kind: 'series' }).filter(item =>
    fileMatchesTarget(item, ref.season, ref.episode),
  )

  return file.length === 1
    ? { torrentId, fileIndex: file[0]!.fileIndex }
    : null
}

/** Прогресс серий тайтла по ключу «сезон:серия» */
function episodeRows(profileId: string, titleId: string) {
  return new Map(
    episodeProgress(profileId, titleId).map(row => [
      `${row.season}:${row.episode}`,
      row,
    ]),
  )
}

/** Следующая вышедшая серия профиля: отмеченные просмотренными пропускаются */
export function nextEpisodeFor(
  profileId: string,
  titleId: string,
  seasons: AiredSeason[],
  after: EpisodeRef,
  skipped?: EpisodeSkips,
) {
  const rows = episodeRows(profileId, titleId)

  return nextAiredEpisode(seasons, after, (ref) => {
    const row = rows.get(`${ref.season}:${ref.episode}`)

    const watched = !!row && isProgressWatched(row)
    if (watched && skipped)
      skippedEpisode(skipped, ref, 'watched')
    return watched
  })
}

function fileOf(row: TitleProgress): EpisodeFile | null {
  return row.torrentId && row.fileIndex !== null
    ? { torrentId: row.torrentId, fileIndex: row.fileIndex }
    : null
}

/**
 * Цель «Продолжить»: последняя серия из плеера, если она не просмотрена или
 * её пересматривают с места; иначе следующая вышедшая. Сезоны сериала загружаются, только когда нужна следующая.
 * `undefined` — продолжать нечего: не смотрели, фильм досмотрен или только
 * начат, новых серий нет.
 */
export async function resumeTarget(
  profileId: string,
  titleId: string,
  loadSeasons: () => Promise<AiredSeason[] | undefined>,
  context?: DiagnosticContext,
): Promise<ResumeTarget | undefined> {
  if (hasWatchedMark(profileId, titleId))
    return undefined

  const last = lastTitleProgress(profileId, titleId)

  if (!last) {
    decisionSnapshot('resume.decided', `${profileId}:${titleId}`, context, {
      profileId,
      titleId,
      reason: 'no_history',
    })
    return undefined
  }

  const position = resumePosition(last.position, last.duration)

  // Пересмотр в первых 5% позиции не оставляет: случайный запуск просмотренной
  // серии не уводит «Продолжить» назад
  if (!isProgressWatched(last) || position !== null) {
    // Фильм начат, но продолжать нечего: в ряду он играл бы с начала
    if (position === null && last.season === 0 && last.episode === 0)
      return undefined

    const decisionId = decisionSnapshot(
      'resume.decided',
      `${profileId}:${titleId}`,
      context,
      {
        profileId,
        titleId,
        season: last.season,
        episode: last.episode,
        reason: isProgressWatched(last)
          ? 'resume_rewatch'
          : 'resume_incomplete',
        position: position ?? 0,
        duration: last.duration,
        watched: isProgressWatched(last),
        previousPosition: last.position,
        selectionHistory: 'unavailable',
        torrentId: last.torrentId,
        fileIndex: last.fileIndex,
        mediaFileId: last.mediaFileId,
      },
    )
    return {
      ...(decisionId && { decisionId }),
      season: last.episode ? last.season : null,
      episode: last.episode || null,
      ...(last.lastSourceKind === 'addonHttp' && { addonHttp: true as const }),
      position: position ?? 0,
      duration: last.duration,
      next: false,
      file: fileOf(last),
      mediaFileId: last.mediaFileId,
      updatedAt: last.updatedAt,
    }
  }

  if (last.season === 0 && last.episode === 0)
    return undefined

  const seasons = await loadSeasons()

  if (!seasons) {
    decisionSnapshot('resume.decided', `${profileId}:${titleId}`, context, {
      profileId,
      titleId,
      reason: 'metadata_unavailable',
      previousSeason: last.season,
      previousEpisode: last.episode,
    })
    return undefined
  }

  const skipped = episodeSkips()
  const next = nextEpisodeFor(profileId, titleId, seasons, last, skipped)

  if (!next) {
    decisionSnapshot(
      'resume.decided',
      `${profileId}:${titleId}`,
      context,
      {
        profileId,
        titleId,
        reason: 'no_aired_unwatched',
        previousSeason: last.season,
        previousEpisode: last.episode,
      },
      { skipped },
    )
    return undefined
  }

  const row = episodeRows(profileId, titleId).get(
    `${next.season}:${next.episode}`,
  )
  const ref = { profileId, titleId, ...next }

  const file
    = row?.lastSourceKind === 'addonHttp'
      ? null
      : ((row && fileOf(row))
        ?? (last.torrentId
          && (!last.mediaFileId || playableMediaFile(last.mediaFileId, profileId))
          ? episodeFileIn(last.torrentId, ref)
          : null))
  const decisionId = decisionSnapshot(
    'resume.decided',
    `${profileId}:${titleId}`,
    context,
    {
      profileId,
      titleId,
      ...next,
      reason: 'next_unwatched',
      previousSeason: last.season,
      previousEpisode: last.episode,
      previousWatched: isProgressWatched(last),
      previousPosition: last.position,
      previousDuration: last.duration,
      torrentId: file?.torrentId,
      fileIndex: file?.fileIndex,
      mediaFileId: row?.mediaFileId,
      position: row?.position ?? 0,
      duration: row?.duration,
      selectionHistory: 'unavailable',
    },
    { skipped },
  )
  return {
    ...(decisionId && { decisionId }),
    ...next,
    mediaFileId: row?.mediaFileId,
    ...(row?.lastSourceKind === 'addonHttp' && { addonHttp: true as const }),
    position: row?.position ?? 0,
    duration: row?.duration ?? null,
    next: true,
    file,
    updatedAt: last.updatedAt,
  }
}

function playedFrom(profileId: string) {
  return and(eq(titleProgress.profileId, profileId), playbackSeen())
}

/** Тайтлы, которые профиль смотрел в плеере с `since`, — свежие первыми */
export function recentWatchedTitles(
  profileId: string,
  since: Date,
  filter?: SQL,
) {
  const latest = max(titleProgress.updatedAt)
  return getDb()
    .select({ titleId: titleProgress.titleId, updatedAt: latest })
    .from(titleProgress)
    .where(
      and(playedFrom(profileId), gte(titleProgress.updatedAt, since), filter),
    )
    .groupBy(titleProgress.titleId)
    .orderBy(desc(latest))
}

export function watchedTitles(profileId: string, limit: number, since: Date) {
  return recentWatchedTitles(profileId, since)
    .limit(limit)
    .all()
    .map(row => row.titleId)
}

/**
 * Есть ли просмотры из плеера раньше `before`. Тайтл с новыми просмотрами
 * тоже даёт `true`: это только повод пересчитать остаток, а не сам остаток
 */
export function playedBefore(profileId: string, before: Date) {
  return !!getDb()
    .select({ titleId: titleProgress.titleId })
    .from(titleProgress)
    .where(and(playedFrom(profileId), lt(titleProgress.updatedAt, before)))
    .limit(1)
    .get()
}

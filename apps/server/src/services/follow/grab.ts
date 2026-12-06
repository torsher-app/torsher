import { withDownloadAdmission } from '../newznab/admission.ts'
import { activeUsenetTargets } from '../usenet/index.ts'
import { followErrorFacts, rememberFollowFailure } from './logDiagnostics.ts'
import type { FollowChoiceDiagnostics } from './decide.ts'
import { newDecisionId, recordDecision } from '../diagnostics/index.ts'
import { withMaintenanceLease } from '../libraryMaintenance/admission.ts'
import {
  hasSuppressed,
  suppressedFileIndexes,
} from '../libraryMaintenance/suppression.ts'
import type {
  Follow,
  FollowEpisode,
  FollowPendingCandidate,
  Torrent,
} from '../../db/schema.ts'
import type { FoundRelease, RankedRelease } from '../sources/rank.ts'
import type { TopicKey } from './topics.ts'
import type { EpisodeRef } from './wanted.ts'
import {
  classifyEpisodeNumbering,
  fileEpisodeNumbering,
  matchFiles,
  parseRelease,
} from '@torsher/release-parser'
import { and, eq, gt, inArray, isNotNull, isNull } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { followEpisodes } from '../../db/schema.ts'
import { forgetLibraryPasses, syncLibrary } from '../library/linker.ts'
import { logFor } from '../logs/index.ts'
import { backoffUntil, recordBackgroundOutcome } from '../indexers/backoff.ts'
import { decryptSecret, encryptSecret, SecretError } from '../secrets/index.ts'
import { startDownload } from '../sources/download.ts'
import { getPinnedVoice, pinVoice } from '../sources/voices.ts'
import {
  acquire,
  isSkippable,
  pickFile,
  seasonOfFile,
} from '../sources/watch.ts'
import { InsufficientStorageError } from '../storage/index.ts'
import { withTorrentStorageMutation } from '../storage/moving.ts'
import { getTorrent, linkTitle } from '../torrents/index.ts'
import { SourceError } from '../torznab/index.ts'
import {
  blockedPart,
  blockedReleases,
  blockRelease,
  listingsOf,
  rememberListing,
} from './blocklist.ts'
import { recordHistory } from './history.ts'
import { followById } from './index.ts'
import { followAudio } from './audio.ts'
import {
  bindAnimeVideo,
  claimAnimeTorrent,
  currentAnimeGrab,
  eligibleAnimeTarget,
} from './animeBinding.ts'
import {
  animeVideoIndex,
  checkAnimeMapping,
  checkAnimeTmdb,
} from './animeMap.ts'
import { announceOtherVoice } from './notify.ts'
import {
  finishTopicRefresh,
  refreshTargets,
  reserveTopicRefresh,
  trackTopic,
  updatedTopicFor,
} from './topics.ts'
import {
  beginUpgrade,
  markReplacements,
  restoreUpgrades,
  upgradeKeys,
  upgradingRows,
} from './upgrade.ts'
import { episodeKey } from './wanted.ts'
import {
  permitsCandidate,
  seasonVoice,
  voiceFingerprint,
  voiceGuard,
} from './voice.ts'
import { automationIndexer } from '../sources/search.ts'

// Ссылка индексатора не ответила: следующая попытка того же кандидата — не
// на каждом тике, скачивание `.torrent` у Prowlarr считается в его лимит.
// Так же ждёт кандидат, которому не хватило места
const ACQUIRE_RETRY_MS = 15 * 60 * 1000

const retryAt = new Map<string, number>()

export type GrabResult
  = 'started' | 'resolving' | 'no_space' | 'blocked' | 'no_files' | 'later'

/**
 * Ссылка индексатора не ответила: кандидат остаётся отложенным с кончившимся
 * окном, и захват повторится сам — не раньше чем через 15 минут.
 */
export function retryLater(
  follow: Follow,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
  now: Date,
  until = new Date(now.getTime() + ACQUIRE_RETRY_MS),
): GrabResult {
  retryAt.set(candidate.id, until.getTime())

  // Серия в библиотеке кандидата не ждёт: апгрейд повторит следующий поиск
  const upgrades = upgradeKeys(follow, episodes)

  updateEpisodes(
    follow,
    episodes.filter(item => !upgrades.has(episodeKey(item))),
    { pending: candidate, waitUntil: now },
  )
  return 'later'
}

/**
 * Кандидат для `pending`: ссылка на `.torrent` и magnet (в `tr=` бывает
 * passkey) уходят в базу шифртекстом. Индексатор и адрес страницы —
 * отслеживаемой темы, если раздача из неё, иначе того индексатора, чья ссылка.
 */
export function pendingOf(
  release: FoundRelease
    & Partial<Pick<RankedRelease, 'resolution' | 'voice' | 'audioLanguage'>>,
  topic?: TopicKey,
): FollowPendingCandidate {
  const indexer
    = (topic
      && release.indexers.find(
        item =>
          item.id === topic.indexerId && item.detailsUrl === topic.detailsUrl,
      ))
      || (release.link
        ? release.indexers.find(item => item.id === release.link!.indexerId)
        : (release.indexers.find(item => item.id === release.sourceIndexerId)
          ?? release.indexers[0]))

  return {
    ...(release.animeEpisode && { animeEpisode: release.animeEpisode }),
    id: release.id,
    title: release.title,
    infoHash: release.infoHash,
    magnetSecret: release.magnet && encryptSecret(release.magnet),
    link: release.link && {
      secret: encryptSecret(release.link.url),
      indexerId: release.link.indexerId,
      indexerOrigin: release.link.indexerOrigin,
    },
    indexerId: indexer?.id,
    sourceIndexerId:
      release.link?.indexerId ?? release.sourceIndexerId ?? indexer?.id,
    sourceIsPrivate: release.sourceIsPrivate,
    minimumRatio: release.minimumRatio,
    minimumSeedTimeMinutes: release.minimumSeedTimeMinutes,
    seedType: release.seedType,
    detailsUrl: indexer?.detailsUrl,
    size: release.size,
    seeders: release.seeders,
    quality: release.resolution?.value,
    studio: release.voice?.studio,
    voiceType: release.voice?.type,
    language: release.audioLanguage,
  }
}

export function pendingSourceAllowed(candidate: FollowPendingCandidate) {
  const indexer = automationIndexer(
    candidate.link?.indexerId
    ?? candidate.sourceIndexerId
    ?? candidate.indexerId,
  )
  return (
    !!indexer
    && (!(indexer.isPrivate || candidate.sourceIsPrivate) || !!candidate.link)
  )
}

export function linkOf(candidate: FollowPendingCandidate) {
  if (!candidate.link)
    return undefined

  try {
    return {
      url: decryptSecret(candidate.link.secret),
      indexerId: candidate.link.indexerId,
      indexerOrigin: candidate.link.indexerOrigin,
    }
  }
  catch (err) {
    // Сменился ключ сервера: остаётся magnet или infohash
    if (err instanceof SecretError)
      return undefined

    throw err
  }
}

/** Записи прежних версий хранят magnet открытым текстом */
export function pendingMagnet(candidate: FollowPendingCandidate) {
  if (!candidate.magnetSecret)
    return candidate.magnet

  try {
    return decryptSecret(candidate.magnetSecret)
  }
  catch (err) {
    // Сменился ключ сервера: остаётся ссылка или infohash
    if (err instanceof SecretError)
      return undefined

    throw err
  }
}

export function acquisitionOf(candidate: FollowPendingCandidate) {
  return {
    title: candidate.title,
    link: linkOf(candidate),
    magnet: pendingMagnet(candidate),
    infoHash: candidate.infoHash,
    sourceIndexerId:
      candidate.link?.indexerId
      ?? candidate.sourceIndexerId
      ?? candidate.indexerId,
    sourceIsPrivate: candidate.sourceIsPrivate,
    minimumRatio: candidate.minimumRatio,
    minimumSeedTimeMinutes: candidate.minimumSeedTimeMinutes,
    seedType: candidate.seedType,
  }
}

function episodesWhere(follow: Follow, episodes: EpisodeRef[]) {
  const seasons = [...new Set(episodes.map(item => item.season))]

  return seasons.map(season =>
    and(
      eq(followEpisodes.followId, follow.id),
      eq(followEpisodes.season, season),
      inArray(
        followEpisodes.episode,
        episodes
          .filter(item => item.season === season)
          .map(item => item.episode),
      ),
    ),
  )
}

/** Меняет строки серий; строки создаёт решатель при первом появлении */
export function updateEpisodes(
  follow: Follow,
  episodes: EpisodeRef[],
  values: Partial<typeof followEpisodes.$inferInsert>,
) {
  const db = getDb()

  for (const where of episodesWhere(follow, episodes))
    db.update(followEpisodes).set(values).where(where).run()
}

/**
 * Серия снова нужна: захват или выбор сняты, кандидат забыт, первое
 * появление остаётся. Не удался апгрейд — серия возвращается к прежней
 * закачке; серию, которая уже лежит в библиотеке от автоматики, не трогаем.
 */
export function resetEpisodes(follow: Follow, episodes: EpisodeRef[]) {
  restoreUpgrades(follow, upgradingRows(follow, episodes))

  const db = getDb()

  for (const where of episodesWhere(follow, episodes)) {
    db.update(followEpisodes)
      .set({
        torrentId: null,
        fileIndex: null,
        grabbedAt: null,
        pending: null,
        waitUntil: null,
        stateNote: null,
        picked: null,
        pickedAt: null,
      })
      .where(
        and(
          where,
          isNull(followEpisodes.downloadedAt),
          isNull(followEpisodes.upgradeFrom),
        ),
      )
      .run()
  }
}

/** Просроченное решение не снимает новую резервацию той же серии. */
export function resetAnimeCandidate(
  follow: Follow,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
) {
  const db = getDb()
  for (const where of episodesWhere(follow, episodes)) {
    const owned = db
      .select()
      .from(followEpisodes)
      .where(where)
      .all()
      .filter(
        row =>
          row.pending?.id === candidate.id
          && row.pending.animeEpisode?.revision
          === candidate.animeEpisode?.revision,
      )
    if (owned.length)
      resetEpisodes(follow, owned)
  }
}

/** Показ кандидата у его индексатора */
export function candidateRelease(candidate: FollowPendingCandidate) {
  return {
    infoHash: candidate.infoHash,
    title: candidate.title,
    size: candidate.size,
    indexers: [{ id: candidate.indexerId, detailsUrl: candidate.detailsUrl }],
  }
}

/**
 * Раздача в чёрный список; `only` — только эти серии: остальные серии
 * раздачи в её файлах есть. Кандидат без infohash запоминается, как его
 * показал индексатор: так его узнают до скачивания `.torrent`.
 */
export function blockTorrent(
  follow: Follow,
  torrent: Pick<Torrent, 'infoHash' | 'name'>,
  reason: 'stalled' | 'failed_check',
  episodes: EpisodeRef[],
  detailsUrl?: string,
  options: { only?: boolean, candidate?: FollowPendingCandidate } = {},
) {
  const { candidate } = options

  blockRelease({
    titleId: follow.titleId,
    infoHash: torrent.infoHash,
    releaseTitle: torrent.name,
    reason,
    detailsUrl,
    ...(options.only && { episodes: episodes.map(episodeKey) }),
    ...(candidate
      && !candidate.infoHash && {
      listings: listingsOf(candidateRelease(candidate)),
    }),
  })

  for (const season of new Set(episodes.map(item => item.season))) {
    recordHistory({
      followId: follow.id,
      titleId: follow.titleId,
      kind: 'blocklisted',
      season,
      episodes: episodes
        .filter(item => item.season === season)
        .map(item => item.episode),
      releaseTitle: torrent.name,
      params: { reason },
    })
  }
}

/** Файл каждой серии в раздаче; у фильма — крупнейшее видео */
export function filesFor(
  torrent: Torrent,
  title: string,
  kind: 'movie' | 'series',
  episodes: EpisodeRef[],
) {
  const parsed = parseRelease(title)
  if (
    torrent.animeBinding
    || classifyEpisodeNumbering(parsed)
    || (torrent.name !== title
      && classifyEpisodeNumbering(parseRelease(torrent.name)))
  ) {
    return new Map<string, number>()
  }

  if (kind === 'movie') {
    const index = pickFile(torrent, parsed, { kind })

    return new Map(
      index === undefined ? [] : [[episodeKey(episodes[0]!), index]],
    )
  }

  const entries = (torrent.files ?? [])
    .map((file, index) => ({ ...file, index }))
    .filter(file => !file.padding)
  const paths = entries.map(({ path, size }) => ({ path, size }))
  const withContext = matchFiles(paths, parsed)
  const unresolved = withContext.map(
    file => file.kind === 'video' && fileEpisodeNumbering(file.path),
  )
  const matches = unresolved.some(Boolean) ? matchFiles(paths) : withContext
  const files = new Map<string, number>()

  for (const episode of episodes) {
    const found = matches.findIndex(
      (match, i) =>
        match.kind === 'video'
        && !unresolved[i]
        && match.episode !== undefined
        && (seasonOfFile(match.season, parsed) ?? episode.season)
        === episode.season
        && episode.episode >= match.episode
        && episode.episode <= (match.episodeTo ?? match.episode),
    )
    const index
      = found === -1
        ? pickFile(torrent, parsed, { kind, ...episode })
        : entries[found]!.index

    if (index !== undefined)
      files.set(episodeKey(episode), index)
  }

  return files
}

/**
 * Первая закачка автоматики закрепляет студию за сезоном без закрепления —
 * если она не спорит со студией сезона из правил или прошлого сезона.
 * Студии закрепляются только у русской озвучки.
 */
export function pinFirstVoice(
  follow: Follow,
  season: number,
  candidate: FollowPendingCandidate,
  ownStudio: string | undefined,
) {
  const current = followById(follow.id)
  if (
    !current
    || (current.voiceMode && current.voiceMode !== 'auto')
    || !voiceGuard(follow, [season])()
  ) {
    return
  }
  follow = current
  ownStudio = seasonVoice(current, season)?.studio ?? ownStudio
  if (
    !candidate.studio
    || followAudio(follow) !== 'ru'
    || getPinnedVoice(follow.titleId, season)
  ) {
    return
  }

  if (ownStudio && ownStudio.toLowerCase() !== candidate.studio.toLowerCase())
    return

  pinVoice(follow.titleId, season, { studio: candidate.studio })
}

/**
 * Выбор файлов нужных серий в раздаче с метаданными и закачка тем же путём,
 * что «Скачать». Серий из названия нет в файлах — раздача в чёрный список
 * навсегда, по этим сериям или целиком: её список файлов не изменится.
 */
function supportsEpisodeNumbering(
  follow: Follow,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
  torrentId?: string,
) {
  const proof = candidate.animeEpisode
  const numbering = classifyEpisodeNumbering(parseRelease(candidate.title))
  if (!proof)
    return !numbering
  return (
    numbering === 'absolute'
    && episodes.length === 1
    && episodeKey(episodes[0]!) === episodeKey(proof)
    && eligibleAnimeTarget(follow, candidate, torrentId)
  )
}

async function startGrabImpl(
  follow: Follow,
  torrent: Torrent,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
  options: {
    ownStudio?: string
    now?: Date
    isCurrent?: () => boolean
    diagnostics?: FollowChoiceDiagnostics
  } = {},
): Promise<GrabResult> {
  const now = options.now ?? new Date()
  if (!pendingSourceAllowed(candidate)) {
    resetEpisodes(follow, episodes)
    return 'blocked'
  }
  const activeUsenet = activeUsenetTargets(follow.titleId)
  if (episodes.some(episode => activeUsenet.has(episodeKey(episode))))
    return 'later'
  if (hasSuppressed(follow.titleId, episodes))
    return 'blocked'
  if (options.isCurrent && !options.isCurrent())
    return 'later'
  const anime = candidate.animeEpisode
  if (anime) {
    const mapping = await checkAnimeMapping(anime)
    if (mapping === 'unavailable' || options.isCurrent?.() === false)
      return 'later'
    if (mapping === 'mismatch') {
      resetAnimeCandidate(follow, candidate, episodes)
      return 'blocked'
    }
  }
  if (
    !supportsEpisodeNumbering(follow, candidate, episodes, torrent.id)
    || !!torrent.animeBinding !== !!anime
  ) {
    resetAnimeCandidate(follow, candidate, episodes)
    return 'blocked'
  }

  let files: Map<string, number>
  let animeCurrent = () => true
  if (anime) {
    const status = await checkAnimeTmdb(anime)
    if (status === 'unavailable') {
      resetAnimeCandidate(follow, candidate, episodes)
      return options.isCurrent?.() === false
        ? 'later'
        : retryLater(follow, candidate, episodes, now)
    }

    const binding
      = status === 'verified'
        ? await withTorrentStorageMutation(torrent.id, async () => {
            const latest = getTorrent(torrent.id)
            if (
              !latest
              || latest.infoHash !== torrent.infoHash
              || options.isCurrent?.() === false
            ) {
              return undefined
            }
            const index = animeVideoIndex(latest.files ?? [], anime)
            return index === undefined
              ? undefined
              : bindAnimeVideo(latest, follow, candidate, index)
          })
        : undefined
    const index = binding?.animeBinding?.fileIndex
    if (!binding || index === undefined || index === null) {
      resetAnimeCandidate(follow, candidate, episodes)
      return 'no_files'
    }

    torrent = binding
    files = new Map([[episodeKey(anime), index]])
    animeCurrent = () => {
      const latest = getTorrent(torrent.id)
      const blocked = blockedPart(
        {
          ...candidateRelease(candidate),
          infoHash: latest?.infoHash ?? candidate.infoHash,
        },
        blockedReleases(follow.titleId, now),
      )
      return (
        !!latest
        && latest.infoHash === torrent.infoHash
        && currentAnimeGrab(latest, follow, candidate)?.fileIndex === index
        && animeVideoIndex(latest.files ?? [], anime) === index
        && !activeUsenetTargets(follow.titleId).has(episodeKey(anime))
        && blocked !== null
        && !blocked?.has(episodeKey(anime))
      )
    }
  }
  else {
    files = filesFor(torrent, candidate.title, follow.kind, episodes)
  }
  const held = suppressedFileIndexes(torrent, candidate.title)
  if ([...files.values()].some(index => held.has(index)))
    return 'blocked'
  const present = episodes.filter(item => files.has(episodeKey(item)))
  const absent = episodes.filter(item => !files.has(episodeKey(item)))

  if (absent.length) {
    blockTorrent(
      follow,
      torrent,
      'failed_check',
      absent,
      candidate.detailsUrl,
      {
        only: present.length > 0,
        candidate,
      },
    )
    resetEpisodes(follow, absent)
  }

  if (!present.length)
    return 'no_files'

  const upgrades = anime ? [] : upgradingRows(follow, present)
  const upgrading = new Set(upgrades.map(episodeKey))
  const commitEpisodes = () => {
    for (const episode of present) {
      updateEpisodes(follow, [episode], {
        torrentId: torrent.id,
        fileIndex: files.get(episodeKey(episode))!,
        grabbedAt: now,
        grabbedTitle: candidate.title,
        pending: null,
        waitUntil: null,
        stateNote: null,
      })
    }
  }

  try {
    const started = await startDownload(
      torrent,
      [...new Set(files.values())],
      () =>
        !hasSuppressed(follow.titleId, episodes)
        && pendingSourceAllowed(candidate)
        && (options.isCurrent?.() ?? true)
        && animeCurrent(),
      'follow',
      anime ? commitEpisodes : undefined,
    )
    if (!started) {
      if (anime)
        resetAnimeCandidate(follow, candidate, episodes)
      restoreUpgrades(follow, upgrades)
      return 'later'
    }
  }
  catch (err) {
    // Апгрейд подождёт следующего поиска, серия остаётся в библиотеке
    restoreUpgrades(follow, upgrades)

    if (options.isCurrent && !options.isCurrent())
      return 'later'

    if (!(err instanceof InsufficientStorageError)) {
      rememberFollowFailure(err, follow)
      throw err
    }

    const waitUntil = new Date(now.getTime() + ACQUIRE_RETRY_MS)

    // Кандидат остаётся: захват повторится, когда место освободится, — не на
    // каждом тике, а с паузой
    updateEpisodes(
      follow,
      present.filter(item => !upgrading.has(episodeKey(item))),
      {
        torrentId: null,
        fileIndex: null,
        grabbedAt: null,
        pending: candidate,
        waitUntil,
        stateNote: 'no_space',
      },
    )
    // Та же пауза у апгрейда; серия остаётся в библиотеке с прежним файлом
    updateEpisodes(
      follow,
      present.filter(item => upgrading.has(episodeKey(item))),
      { waitUntil, stateNote: 'no_space' },
    )

    return 'no_space'
  }

  if (!anime)
    commitEpisodes()

  markReplacements(
    follow,
    torrent.id,
    new Map([...files].filter(([key]) => upgrading.has(key))),
  )

  for (const season of new Set(present.map(item => item.season))) {
    pinFirstVoice(follow, season, candidate, options.ownStudio)
    if (!anime)
      trackTopic(follow, torrent, candidate, season, now)

    for (const upgrade of [false, true]) {
      const episodes = present.filter(
        item =>
          item.season === season && upgrading.has(episodeKey(item)) === upgrade,
      )

      if (!episodes.length)
        continue

      recordHistory(
        {
          followId: follow.id,
          titleId: follow.titleId,
          kind: 'grabbed',
          season,
          episodes: episodes.map(item => item.episode),
          releaseTitle: candidate.title,
          indexerId: candidate.indexerId,
          torrentId: torrent.id,
          params: {
            ...(candidate.studio && { studio: candidate.studio }),
            ...(candidate.voiceType && { voiceType: candidate.voiceType }),
            ...(candidate.quality && { quality: candidate.quality }),
            ...(upgrade && { upgrade: true }),
          },
        },
        now,
      )
    }
  }

  recordDecision(
    'sources',
    'follow.choice',
    { actorKind: 'system', actionId: newDecisionId() },
    {
      followId: follow.id,
      titleId: follow.titleId,
      candidateId: candidate.id,
      torrentId: torrent.id,
      mode: 'grab',
      selectionHistory: options.diagnostics?.selectionHistory ?? 'unavailable',
      selectionReason: options.diagnostics?.selectionReason ?? 'unavailable',
      upgraded: upgrades.length,
      quality: candidate.quality,
    },
    {
      decision: options.diagnostics,
      episodes: present.slice(0, 20).map(item => ({
        season: item.season,
        episode: item.episode,
        fileIndex: files.get(episodeKey(item)),
      })),
      total: present.length,
      truncated: present.length > 20,
    },
  )
  for (const season of new Set(present.map(item => item.season))) {
    const episodes = present.filter(item => item.season === season)
    logFor('catalog').info(
      {
        event: 'follow.grabbed',
        origin: 'server',
        titleId: follow.titleId,
        followId: follow.id,
        torrentId: torrent.id,
        infoHash: torrent.infoHash,
        season,
        episodes: episodes
          .slice(0, 20)
          .map(item => item.episode)
          .join(','),
        episodeCount: episodes.length,
        episodesTruncated: episodes.length > 20,
      },
      'Follow download started',
    )
  }
  await announceOtherVoice(
    follow,
    candidate,
    present.filter(item => !upgrading.has(episodeKey(item))),
    options.ownStudio,
  )

  // Уже скачанные целиком файлы ложатся в библиотеку сразу
  if (anime)
    forgetLibraryPasses(torrent.id)
  void syncLibrary()

  return 'started'
}
export function startGrab(...args: Parameters<typeof startGrabImpl>) {
  return withDownloadAdmission(args[0].titleId, () =>
    startReservedGrab(...args))
}

function startReservedGrab(...args: Parameters<typeof startGrabImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].titleId, torrentId: args[1].id, producer: true },
    () => startGrabImpl(...args),
  )
}

/**
 * Захват кандидата для серий: `.torrent` по ссылке индексатора или magnet,
 * тайтл, выбор файлов, место. Magnet без метаданных — серии «качаются», файлы
 * выберутся на тике, когда раздача будет готова (`continueGrabs`).
 */
async function grabCandidateImpl(
  follow: Follow,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
  options: {
    ownStudio?: string
    now?: Date
    isCurrent?: () => boolean
    diagnostics?: FollowChoiceDiagnostics
  } = {},
): Promise<GrabResult | { topicId: string, now: Date }> {
  if (!pendingSourceAllowed(candidate)) {
    resetEpisodes(follow, episodes)
    return 'blocked'
  }
  const now = options.now ?? new Date()
  const anime = candidate.animeEpisode
  if (anime) {
    const mapping = await checkAnimeMapping(anime)
    if (mapping === 'unavailable' || options.isCurrent?.() === false)
      return 'later'
    if (mapping === 'mismatch') {
      resetAnimeCandidate(follow, candidate, episodes)
      return 'blocked'
    }
  }
  if (!supportsEpisodeNumbering(follow, candidate, episodes)) {
    resetAnimeCandidate(follow, candidate, episodes)
    return 'blocked'
  }
  const currentRules = voiceGuard(
    follow,
    episodes.map(item => item.season),
  )
  candidate = {
    ...candidate,
    rulesFingerprint: voiceFingerprint(
      follow,
      episodes.map(item => item.season),
    ),
  }
  let claimedTorrentId: string | undefined
  const isCurrent = () =>
    currentRules()
    && pendingSourceAllowed(candidate)
    && episodes.every(item =>
      permitsCandidate(follow, candidate, item.season),
    )
    && !hasSuppressed(follow.titleId, episodes)
    && followById(follow.id)?.state === 'active'
    && (!anime || eligibleAnimeTarget(follow, candidate, claimedTorrentId))
    && (options.isCurrent?.() ?? true)

  // Проход начался раньше: слежение могли остановить или удалить
  if (!isCurrent())
    return 'later'

  const activeUsenet = activeUsenetTargets(follow.titleId)
  episodes = episodes.filter(item => !activeUsenet.has(episodeKey(item)))
  if (!episodes.length)
    return 'later'

  const blocks = blockedReleases(follow.titleId, now)

  episodes = withoutBlocked(
    follow,
    episodes,
    blockedPart(candidateRelease(candidate), blocks),
  )

  if (!episodes.length)
    return 'blocked'

  // Места не хватило недавно: до конца паузы `.torrent` снова не качаем,
  // откуда бы ни пришёл кандидат
  const spaceWait = noSpaceWait(follow, episodes, now)

  episodes = episodes.filter(item => !spaceWait.has(episodeKey(item)))

  if (!episodes.length)
    return 'later'

  if ((retryAt.get(candidate.id) ?? 0) > now.getTime())
    return 'later'

  if (anime) {
    const status = await checkAnimeTmdb(anime)
    if (!isCurrent())
      return 'later'
    if (status === 'unavailable')
      return retryLater(follow, candidate, episodes, now)
    if (status === 'mismatch') {
      resetAnimeCandidate(follow, candidate, episodes)
      return 'blocked'
    }
  }

  let torrent: Torrent | undefined

  try {
    torrent = await acquire(
      acquisitionOf(candidate),
      () => true,
      'follow',
      isCurrent,
    )
  }
  catch (err) {
    if (!isCurrent())
      return 'later'

    if (!isSkippable(err)) {
      rememberFollowFailure(err, follow)
      throw err
    }

    logFor('catalog').warn(
      {
        event: 'follow.acquire_failed',
        origin: 'server',
        titleId: follow.titleId,
        followId: follow.id,
        ...followErrorFacts(err),
      },
      'Follow could not add a release',
    )
    return retryLater(
      follow,
      candidate,
      episodes,
      now,
      backOffIndexer(candidate, err, now),
    )
  }

  if (!isCurrent())
    return 'later'

  if (!torrent)
    return retryLater(follow, candidate, episodes, now)

  retryAt.delete(candidate.id)

  const blocked = blockedPart(
    { infoHash: torrent.infoHash, title: candidate.title, indexers: [] },
    blocks,
  )

  // Раздачу без infohash узнали только сейчас: по показу её узнают до
  // скачивания, и `.torrent` не качается на каждом проходе
  if (blocked !== undefined && !candidate.infoHash) {
    for (const listing of listingsOf(candidateRelease(candidate)))
      rememberListing(torrent.infoHash, listing, now)
  }

  episodes = withoutBlocked(follow, episodes, blocked)

  if (!episodes.length)
    return 'blocked'

  if (anime) {
    const found = torrent
    const claimed = await withTorrentStorageMutation(found.id, async () => {
      const latest = getTorrent(found.id)
      if (!latest || latest.infoHash !== found.infoHash || !isCurrent())
        return undefined
      const value = claimAnimeTorrent(latest, follow, candidate)
      if (!value)
        return undefined
      const linked = linkTitle(value, follow.titleId)
      updateEpisodes(follow, episodes, {
        torrentId: linked.id,
        fileIndex: null,
        grabbedAt: now,
        pending: candidate,
        waitUntil: null,
        stateNote: null,
      })
      return linked
    })
    if (!claimed) {
      resetAnimeCandidate(follow, candidate, episodes)
      return 'blocked'
    }
    claimedTorrentId = claimed.id
    torrent = claimed
  }
  else {
    if (torrent.animeBinding) {
      resetEpisodes(follow, episodes)
      return 'blocked'
    }
    torrent = linkTitle(torrent, follow.titleId)
  }

  if (torrent.status === 'failed') {
    blockTorrent(follow, torrent, 'stalled', episodes, candidate.detailsUrl, {
      candidate,
    })
    resetEpisodes(follow, episodes)
    return 'blocked'
  }

  const topic = anime
    ? undefined
    : updatedTopicFor(follow, candidate, torrent.infoHash)

  // Новая версия отслеживаемой темы: не рядом со старой, а вместо неё. Серии,
  // которые уже лежат в библиотеке, подмена не заменяет
  if (topic) {
    const upgrades = upgradeKeys(follow, episodes)
    const fresh = episodes.filter(item => !upgrades.has(episodeKey(item)))

    if (!fresh.length)
      return 'no_files'
    return (
      reserveTopicRefresh(follow, topic, torrent, candidate, fresh, now) ?? {
        topicId: topic.id,
        now,
      }
    )
  }

  if (!anime)
    beginUpgrade(follow, episodes, torrent.id)

  try {
    if (torrent.status === 'resolving') {
      if (anime)
        return 'resolving'
      updateEpisodes(follow, episodes, {
        torrentId: torrent.id,
        fileIndex: null,
        grabbedAt: now,
        pending: candidate,
        waitUntil: null,
        stateNote: null,
      })

      return 'resolving'
    }

    return await startReservedGrab(follow, torrent, candidate, episodes, {
      ...options,
      now,
      isCurrent,
    })
  }
  catch (err) {
    // Иначе серия осталась бы с прежним файлом и пометкой апгрейда, и итог
    // апгрейда записал бы замену, которой не было
    restoreUpgrades(follow, upgradingRows(follow, episodes))
    rememberFollowFailure(err, follow)
    throw err
  }
}
export function grabCandidate(...args: Parameters<typeof grabCandidateImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].titleId, producer: true },
    async () => {
      const grabbed = await withDownloadAdmission(args[0].titleId, () =>
        grabCandidateImpl(...args))
      // The journal already owns the episodes. Refresh can fall back to a
      // normal grab, so it must run outside the title admission lock.
      return typeof grabbed === 'string'
        ? grabbed
        : finishTopicRefresh(grabbed.topicId, grabbed.now)
    },
  )
}

/** Серии, у которых идёт пауза после нехватки места */
function noSpaceWait(follow: Follow, episodes: EpisodeRef[], now: Date) {
  const keys = new Set<string>()

  for (const where of episodesWhere(follow, episodes)) {
    const rows = getDb()
      .select()
      .from(followEpisodes)
      .where(
        and(
          where,
          eq(followEpisodes.stateNote, 'no_space'),
          gt(followEpisodes.waitUntil, now),
        ),
      )
      .all()

    for (const row of rows) keys.add(episodeKey(row))
  }

  return keys
}

/**
 * Серии кандидата без тех, что в чёрном списке у его раздачи; заблокированные
 * снова нужны
 */
export function withoutBlocked(
  follow: Follow,
  episodes: EpisodeRef[],
  blocked: Set<string> | null | undefined,
) {
  if (blocked === undefined)
    return episodes

  const free = blocked
    ? episodes.filter(item => !blocked.has(episodeKey(item)))
    : []

  resetEpisodes(
    follow,
    episodes.filter(item => !free.includes(item)),
  )
  return free
}

/**
 * Индексатор просит подождать (`Retry-After` у 429 или 503): срок уходит в
 * его бэкофф — его не спросят ни лента, ни поиск, — и кандидат ждёт столько же.
 */
function backOffIndexer(
  candidate: FollowPendingCandidate,
  err: unknown,
  now: Date,
) {
  const retry = new Date(now.getTime() + ACQUIRE_RETRY_MS)

  if (!(err instanceof SourceError) || !err.retryAt || !candidate.link)
    return retry

  const { indexerId } = candidate.link

  recordBackgroundOutcome(
    [{ id: indexerId }],
    [{ id: indexerId, kind: err.kind, retryAt: err.retryAt }],
    now,
  )

  return new Date(
    Math.max(retry.getTime(), backoffUntil(1, now, err.retryAt).getTime()),
  )
}

/** Серии, захват которых ждёт метаданные magnet, по раздачам */
export function awaitingMetadata(): Map<string, FollowEpisode[]> {
  const rows = getDb()
    .select()
    .from(followEpisodes)
    .where(
      and(
        isNotNull(followEpisodes.torrentId),
        isNull(followEpisodes.fileIndex),
        isNull(followEpisodes.downloadedAt),
      ),
    )
    .all()
  const byTorrent = new Map<string, FollowEpisode[]>()

  for (const row of rows) {
    const list = byTorrent.get(row.torrentId!) ?? []

    list.push(row)
    byTorrent.set(row.torrentId!, list)
  }

  return byTorrent
}

/** Magnet дождался метаданных — выбираем файлы; не дождался — чёрный список */
export async function continueGrabs(
  followOf: (id: string) => Follow | undefined,
  now = new Date(),
) {
  const refreshing = refreshTargets()

  for (const [torrentId, rows] of awaitingMetadata()) {
    // Подмену темы ведёт `continueRefreshes`
    if (refreshing.has(torrentId))
      continue

    const torrent = getTorrent(torrentId)
    const follow = followOf(rows[0]!.followId)

    // Восстановление выбора движка предшествует любому повтору или сбросу.
    if (
      !torrent
      || !follow
      || torrent.status === 'resolving'
      || torrent.animeBinding?.selectionPending
    ) {
      continue
    }

    const episodes = rows.map(row => ({
      season: row.season,
      episode: row.episode,
    }))
    const candidate = rows[0]!.pending
    if (
      candidate?.animeEpisode
      && (await checkAnimeMapping(candidate.animeEpisode)) === 'unavailable'
    ) {
      continue
    }

    if (
      (candidate
        && (!supportsEpisodeNumbering(follow, candidate, episodes, torrentId)
          || (candidate.animeEpisode && !pendingSourceAllowed(candidate))))
        || (torrent.animeBinding && !candidate?.animeEpisode)
    ) {
      if (candidate)
        resetAnimeCandidate(follow, candidate, episodes)
      else resetEpisodes(follow, episodes)
      continue
    }

    if (torrent.status === 'failed' || !candidate) {
      blockTorrent(
        follow,
        torrent,
        'stalled',
        episodes,
        candidate?.detailsUrl,
        {
          candidate: candidate ?? undefined,
        },
      )
      resetEpisodes(follow, episodes)
      continue
    }

    const currentRules = voiceGuard(
      follow,
      episodes.map(item => item.season),
    )
    if (
      (candidate.rulesFingerprint
        && candidate.rulesFingerprint
        !== voiceFingerprint(
          follow,
          episodes.map(item => item.season),
        ))
        || !episodes.every(item =>
          permitsCandidate(follow, candidate, item.season),
        )
    ) {
      resetEpisodes(follow, episodes)
      continue
    }
    await startGrab(follow, torrent, candidate, episodes, {
      isCurrent: currentRules,
      ownStudio: seasonVoice(follow, episodes[0]!.season)?.studio,
      now,
    })
  }
}

export function resetGrabRetries() {
  retryAt.clear()
}

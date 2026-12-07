import type {
  CheckedCandidate,
  DecideContext,
  FollowChoiceDiagnostics,
  SeasonPlan,
} from './decide.ts'
import { withMaintenanceLease } from '../libraryMaintenance/admission.ts'
import { suppressedEpisodes } from '../libraryMaintenance/suppression.ts'
import type {
  Follow,
  FollowDecision,
  FollowEpisode,
  FollowPendingCandidate,
  TrackedTopic,
} from '../../db/schema.ts'
import type { VoiceRef } from '../sources/profile.ts'
import type { FoundRelease, RankContext } from '../sources/rank.ts'
import type { NewPending } from './notify.ts'
import type { UpgradeCheck, UpgradeTarget } from './upgrade.ts'
import type { EpisodeRef, EpisodeWithState } from './wanted.ts'
import type { VideoClass } from '@torsher/release-parser'
import {
  classifyEpisodeNumbering,
  matchTitle,
  parseRelease,
  videoResolution,
} from '@torsher/release-parser'
import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import {
  followAnimeRejections,
  followEpisodes,
  follows,
  followSeasons,
  libraryFolders,
  mediaFiles,
} from '../../db/schema.ts'
import { summaryOf } from '../mine/cards.ts'
import { syncTitleAliases } from '../sources/aliases.ts'
import { rankReleases } from '../sources/rank.ts'
import { knownResolutions } from '../sources/resolution.ts'
import { getTitleIdentity } from '../tmdb/index.ts'
import {
  animeEntriesFor,
  animeEntry,
  animeProof,
  checkAnimeTmdb,
  hasAnimeNumbering,
  overlapsAnimeSeason,
  refreshAnimeNumbering,
} from './animeMap.ts'
import { followSourceProfile } from './audio.ts'
import { movieAvailableFrom } from './availability.ts'
import { blockedReleases } from './blocklist.ts'
import {
  bestQualitySeen,
  cutoffStepOf,
  isAtCutoff,
  planSeason,
  positionOf,
  releaseSeasons,
} from './decide.ts'
import { followEpisodeStates, movieState, stateInputs } from './episodes.ts'
import {
  grabCandidate,
  pendingOf,
  pendingSourceAllowed,
  resetAnimeCandidate,
  resetEpisodes,
  updateEpisodes,
} from './grab.ts'
import { recordHistory, reportedEpisodes } from './history.ts'
import { announceWaiting } from './notify.ts'
import { followById, scheduleOf } from './index.ts'
import { pickCandidate } from './pick.ts'
import {
  seasonTopics,
  titleTopics,
  topicOfRelease,
  touchTopics,
} from './topics.ts'
import { recordTrackerEpisodes } from './trackerEpisodes.ts'
import { upgradeTargets, versionOf } from './upgrade.ts'
import { permitsCandidate, seasonVoice, voiceGuard } from './voice.ts'
import { compareEpisodes, episodeKey, WANTED_STATES } from './wanted.ts'

// Фону язык зрителя не нужен: из деталей берётся только расписание, а
// обновление расписания держит свежими детали на этом языке
export const BACKGROUND_LANGUAGE = 'en-US'
// Снимок кандидатов серии для панели: что нашли и почему отклонили
const DECISIONS_PER_EPISODE = 20

/**
 * Доступность фильма для слежения: с какого момента его можно скачать и
 * наступил ли он. Не фильм — `undefined`.
 */
export async function movieAvailability(
  follow: Pick<Follow, 'kind' | 'titleId'>,
  now = new Date(),
) {
  if (follow.kind !== 'movie')
    return undefined

  const from = await movieAvailableFrom(follow.titleId)

  return { from, available: !!from && from <= now }
}

/** Состояния серий слежения на расписании из кэша TMDB */
export async function followStates(
  follow: Follow,
  now = new Date(),
): Promise<EpisodeWithState[]> {
  const summary = await summaryOf(follow.titleId, BACKGROUND_LANGUAGE)

  if (!summary)
    return []

  // Фильм нужен с проката, а без него — с цифрового релиза
  if (follow.kind === 'movie') {
    return movieState(
      follow,
      summary.details.status === 'released'
      || !!(await movieAvailability(follow, now))?.available,
    )
  }

  return followEpisodeStates(
    follow,
    scheduleOf(summary),
    BACKGROUND_LANGUAGE,
    now,
  )
}

function episodeRows(followId: string) {
  return getDb()
    .select()
    .from(followEpisodes)
    .where(eq(followEpisodes.followId, followId))
    .all()
}

function seasonRow(followId: string, season: number) {
  return getDb()
    .select()
    .from(followSeasons)
    .where(
      and(
        eq(followSeasons.followId, followId),
        eq(followSeasons.season, season),
      ),
    )
    .get()
}

function decisionOf(
  candidate: CheckedCandidate,
  verdict: FollowDecision['verdict'],
  key: string,
): FollowDecision {
  const { release } = candidate
  const own = candidate.episodeRejections.get(key)

  return {
    id: release.id,
    title: release.title,
    infoHash: release.infoHash,
    indexers: release.indexers.map(item => item.name),
    sources: release.indexers.map(item => ({
      id: item.id,
      detailsUrl: item.detailsUrl,
    })),
    size: release.size,
    seeders: release.seeders,
    quality: release.resolution?.value,
    studio: release.voice?.studio,
    voiceType: release.voice?.type,
    verdict,
    // Раздача берётся ради других серий, а эту не заменит: почему
    rejections:
      !candidate.rejections.length && own ? [own] : candidate.rejections,
  }
}

/** Снимок кандидатов, которые называют серию: выбранный первым */
function decisionsFor(plan: SeasonPlan, episode: EpisodeRef) {
  const key = episodeKey(episode)
  const grabbed = plan.grabs.find(item =>
    item.episodes.some(ref => episodeKey(ref) === key),
  )?.candidate
  const pending = plan.pending.find(
    item => episodeKey(item.episode) === key,
  )?.candidate
  const chosen = grabbed ?? pending
  const named = plan.candidates.filter(item =>
    item.considered.some(ref => episodeKey(ref) === key),
  )
  const rest = named.filter(item => item !== chosen)
  const list = chosen ? [chosen, ...rest] : rest

  return list
    .slice(0, DECISIONS_PER_EPISODE)
    .map(item =>
      decisionOf(
        item,
        item === grabbed ? 'grab' : item === pending ? 'pending' : 'rejected',
        key,
      ),
    )
}

function saveAnimeRejections(
  follow: Follow,
  rejected: Map<string, FollowDecision[]>,
  fullSearch: boolean,
) {
  if (rejected.size) {
    const decisions = Object.fromEntries(rejected)
    getDb()
      .insert(followAnimeRejections)
      .values({ followId: follow.id, decisions })
      .onConflictDoUpdate({
        target: followAnimeRejections.followId,
        set: { decisions },
      })
      .run()
  }
  else if (fullSearch) {
    getDb()
      .delete(followAnimeRejections)
      .where(eq(followAnimeRejections.followId, follow.id))
      .run()
  }
}

function historyBySeason(
  follow: Follow,
  kind: 'found' | 'pending' | 'missing' | 'downloaded',
  episodes: EpisodeRef[],
  extra: { releaseTitle?: string, params?: Record<string, unknown> } = {},
  at = new Date(),
) {
  for (const season of new Set(episodes.map(item => item.season))) {
    recordHistory(
      {
        followId: follow.id,
        titleId: follow.titleId,
        kind,
        season,
        episodes: episodes
          .filter(item => item.season === season)
          .map(item => item.episode),
        ...extra,
      },
      at,
    )
  }
}

function saveSeason(
  follow: Follow,
  season: number,
  best: VideoClass | undefined,
  now: Date,
) {
  getDb()
    .insert(followSeasons)
    .values({
      followId: follow.id,
      season,
      bestQualitySeen: best ?? null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [followSeasons.followId, followSeasons.season],
      set: { bestQualitySeen: best ?? null, updatedAt: now },
    })
    .run()
}

/**
 * Записи решателя по сезону: первое появление, отложенные, снимок нужных и
 * рассмотренных апгрейдом серий
 */
function savePlan(
  follow: Follow,
  plan: SeasonPlan,
  rows: Map<string, FollowEpisode>,
  considered: EpisodeRef[],
  topics: TrackedTopic[],
  now: Date,
): NewPending[] {
  const db = getDb()
  const fresh: NewPending[] = []
  const found: EpisodeRef[] = []

  for (const [key, at] of plan.found) {
    const [season, episode] = key.split(':').map(Number) as [number, number]

    db.insert(followEpisodes)
      .values({ followId: follow.id, season, episode, firstSeenAt: at })
      .onConflictDoNothing()
      .run()
    found.push({ season, episode })
  }

  if (found.length)
    historyBySeason(follow, 'found', found, {}, now)

  const pendingByCandidate = new Map<
    string,
    { candidate: FollowPendingCandidate, episodes: EpisodeRef[] }
  >()

  for (const item of plan.pending) {
    const key = episodeKey(item.episode)
    const row = rows.get(key)
    const candidate = pendingOf(
      item.candidate.release,
      item.candidate.release.animeEpisode
        ? undefined
        : topicOfRelease(item.candidate.release, topics),
    )

    db.update(followEpisodes)
      .set({ pending: candidate, waitUntil: item.until, stateNote: null })
      .where(
        and(
          eq(followEpisodes.followId, follow.id),
          eq(followEpisodes.season, item.episode.season),
          eq(followEpisodes.episode, item.episode.episode),
        ),
      )
      .run()

    if (!row?.pending) {
      const group = pendingByCandidate.get(candidate.id) ?? {
        candidate,
        episodes: [],
      }

      group.episodes.push(item.episode)
      pendingByCandidate.set(candidate.id, group)
    }
  }

  for (const [id, { candidate, episodes }] of pendingByCandidate) {
    const item = plan.pending.find(
      entry => entry.candidate.release.id === id,
    )!
    const wait = item.candidate.rejections.find(
      rejection => rejection.code === 'wait',
    )?.params

    historyBySeason(
      follow,
      'pending',
      episodes,
      {
        releaseTitle: item.candidate.release.title,
        params: { until: item.until.toISOString(), ...wait },
      },
      now,
    )
    fresh.push({
      episodes,
      candidate,
      until: item.until,
      wait: wait ?? {},
    })
  }

  for (const episode of considered) {
    if (!rows.has(episodeKey(episode)) && !plan.found.has(episodeKey(episode)))
      continue

    db.update(followEpisodes)
      .set({ decisions: decisionsFor(plan, episode) })
      .where(
        and(
          eq(followEpisodes.followId, follow.id),
          eq(followEpisodes.season, episode.season),
          eq(followEpisodes.episode, episode.episode),
        ),
      )
      .run()
  }

  return fresh
}

/** Заменяемые серии сезона для решателя: версия текущего файла или запрет */
function upgradeChecks(
  targets: Map<string, UpgradeTarget>,
  season: number,
  ctx: RankContext,
) {
  const checks = new Map<string, UpgradeCheck>()

  for (const [key, target] of targets) {
    if (Number(key.split(':')[0]) !== season)
      continue

    checks.set(
      key,
      target.current
        ? { current: versionOf(target.current, ctx), picked: target.picked }
        : { blocked: target.blocked },
    )
  }

  return checks
}

/**
 * Есть ли у слежения серии в библиотеке, которые ещё стоит заменить: можно
 * заменить и файл не в cutoff сезона. По ним идёт целевой поиск апгрейда.
 */
export async function upgradeNeeded(
  follow: Follow,
  states: EpisodeWithState[],
  now = new Date(),
) {
  const targets = [...upgradeTargets(follow, states, now)].filter(
    ([, target]) => target.current,
  )

  if (!targets.length)
    return false

  const identity = await getTitleIdentity(follow.titleId)
  const rows = episodeRows(follow.id)
  const profile = followSourceProfile(follow)

  return targets.some(([key, target]) => {
    const season = Number(key.split(':')[0])
    const voice = seasonVoice(follow, season)
    const stored = seasonRow(follow.id, season)
    const seasonCtx = {
      season,
      voice,
      cutoffStep: cutoffStepOf(
        follow.qualityPreset,
        (stored?.bestQualitySeen as VideoClass | null) ?? undefined,
        rows.filter(row => row.season === season).length,
      ),
    }
    const version = versionOf(target.current!, {
      kind: follow.kind,
      originalLanguage: identity?.originalLanguage,
      profile,
      pinned: voice,
    })

    return !isAtCutoff(
      positionOf(version, seasonCtx, {
        russianOriginal: identity?.originalLanguage === 'ru',
        originalLanguage: identity?.originalLanguage,
        profile,
        preset: follow.qualityPreset,
        voiceMode: follow.voiceMode,
      }),
      seasonCtx,
    )
  })
}

/**
 * Фильм в библиотеке или выбран (режим `notify`), и заменять его больше
 * незачем или нельзя (cutoff, посмотрели, выбран вручную, прошло 60 дней):
 * слежение завершается само.
 * Пока идёт захват или апгрейд, слежение ждёт его.
 */
async function completeMovieImpl(follow: Follow, now = new Date()) {
  if (follow.kind !== 'movie' || follow.state !== 'active')
    return false

  const states = await followStates(follow, now)
  const grabbing = episodeRows(follow.id).some(
    row => !!row.upgradeFrom || (!!row.torrentId && !row.downloadedAt),
  )

  if (
    (states[0]?.state !== 'in_library' && states[0]?.state !== 'ready')
    || grabbing
    || (await upgradeNeeded(follow, states, now))
  ) {
    return false
  }

  getDb()
    .update(follows)
    .set({ state: 'done', nextSearchAt: null, updatedAt: now })
    .where(eq(follows.id, follow.id))
    .run()
  return true
}
export function completeMovie(...args: Parameters<typeof completeMovieImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].titleId, producer: true },
    () => completeMovieImpl(...args),
  )
}

/**
 * Захват кандидата или, в режиме `notify`, его выбор вместо захвата. Режим
 * читается заново: его могли сменить, пока шёл проход.
 */
async function takeCandidate(
  follow: Follow,
  candidate: FollowPendingCandidate,
  episodes: EpisodeRef[],
  options: {
    ownStudio?: string
    now: Date
    isCurrent: () => boolean
    diagnostics?: FollowChoiceDiagnostics
  },
) {
  if (!pendingSourceAllowed(candidate)) {
    resetEpisodes(follow, episodes)
    return 'blocked' as const
  }
  const mode = followById(follow.id)?.mode ?? follow.mode
  const numbering = classifyEpisodeNumbering(parseRelease(candidate.title))
  if (numbering && (mode !== 'download' || !candidate.animeEpisode)) {
    resetAnimeCandidate(follow, candidate, episodes)
    return 'blocked' as const
  }

  return mode === 'notify'
    ? pickCandidate(follow, candidate, episodes, options)
    : grabCandidate(follow, candidate, episodes, options)
}

/**
 * Прогон решателя по найденным раздачам: нужные серии по сезонам, проверки,
 * порядок Р5 с закреплённой студией сезона, жадное покрытие, окно ожидания.
 * Кандидаты в cutoff и с кончившимся окном захватываются сразу, как и
 * апгрейд серии в библиотеке. Серии раздач, которых нет в TMDB, сначала
 * записываются с трекера — и становятся нужными в том же прогоне.
 */
async function decideFollowImpl(
  follow: Follow,
  releases: FoundRelease[],
  now = new Date(),
  observe?: (season: number, plan: SeasonPlan, episodes: number) => void,
) {
  const canonical: FoundRelease[] = []
  const absolute: FoundRelease[] = []
  for (const release of releases) {
    const numbering = classifyEpisodeNumbering(release.parsed)
    if (!numbering)
      canonical.push(release)
    else if (numbering === 'absolute' && release.match.confidence === 'high')
      absolute.push(release)
  }
  const animeReady
    = follow.kind === 'series'
      && follow.mode === 'download'
      && absolute.length
      && hasAnimeNumbering(follow.titleId)
      && (await refreshAnimeNumbering(follow.titleId)) === 'ready'
  const animeEntries = animeReady ? animeEntriesFor(follow.titleId) : []
  const guard = voiceGuard(follow, [
    ...new Set(canonical.flatMap(release => release.parsed.seasons)),
    ...new Set(animeEntries.map(entry => entry.season)),
    follow.startSeason,
  ])
  let observedCurrent = true
  const currentRules = () => {
    observedCurrent = guard()
    return observedCurrent
  }
  // Проход начался раньше: слежение могли остановить или удалить
  if (followById(follow.id)?.state !== 'active')
    return

  if (follow.kind === 'series')
    await recordTrackerEpisodes(follow.titleId, canonical, now)

  if (!currentRules())
    return

  forgetRemoved(follow)

  const states = await followStates(follow, now)
  const suppressed = suppressedEpisodes(follow.titleId)
  const wanted = states.filter(
    item =>
      WANTED_STATES.has(item.state)
      && !suppressed.has(`${item.season}:${item.episode}`),
  )
  const targets = upgradeTargets(follow, states, now)

  if (!wanted.length && !targets.size)
    return

  const identity = await getTitleIdentity(follow.titleId)
  releases = canonical
  const rejectedAnime = new Map<string, FollowDecision[]>()
  if (animeEntries.length && identity && wanted.length) {
    const aliases = syncTitleAliases(follow.titleId, identity).map(
      alias => alias.value,
    )
    const needed = new Set(wanted.map(episodeKey))
    const checks = new Map<
      string,
      Awaited<ReturnType<typeof checkAnimeTmdb>>
    >()
    for (const release of absolute) {
      if (
        matchTitle(release.parsed, {
          aliases,
          kind: 'series',
          year: identity.year,
          endYear: identity.endYear,
          seasonYears: identity.seasonYears,
        }).confidence !== 'high'
      ) {
        continue
      }
      const match = animeEntry(follow.titleId, release.parsed, aliases)
      if (!('entry' in match) || !needed.has(episodeKey(match.entry)))
        continue
      const { entry } = match
      if (overlapsAnimeSeason(entry, identity.episodeCounts, animeEntries)) {
        const key = episodeKey(entry)
        const items = rejectedAnime.get(key) ?? []
        if (
          items.length < DECISIONS_PER_EPISODE
          && !items.some(item => item.id === release.id)
        ) {
          items.push({
            id: release.id,
            title: release.title,
            infoHash: release.infoHash,
            indexers: release.indexers.map(item => item.name),
            size: release.size,
            seeders: release.seeders,
            quality: videoResolution(release.parsed)?.value,
            verdict: 'rejected',
            rejections: [{ code: 'anime_number_ambiguous', type: 'permanent' }],
          })
          rejectedAnime.set(key, items)
        }
        continue
      }
      const status
        = checks.get(entry.revision) ?? (await checkAnimeTmdb(entry))
      checks.set(entry.revision, status)
      if (status !== 'verified')
        continue
      const { season, episode } = entry
      releases.push({
        ...release,
        animeEpisode: animeProof(entry),
        parsed: {
          ...release.parsed,
          seasons: [season],
          episodes: { from: episode, to: episode, unit: 'episode' },
        },
      })
    }
  }

  const availability = await movieAvailability(follow, now)
  const rows = new Map(
    episodeRows(follow.id).map(row => [episodeKey(row), row]),
  )
  if (!currentRules())
    return
  if (follow.kind === 'series')
    saveAnimeRejections(follow, rejectedAnime, !!observe)
  const profile = followSourceProfile(follow)
  const ctx: DecideContext = {
    kind: follow.kind,
    preset: follow.qualityPreset,
    voiceMode: follow.voiceMode,
    voiceStrict: follow.voiceStrict,
    requireRussian: follow.audio === 'ru' && follow.requireRussian,
    waitHours: follow.waitHours,
    russianOriginal: identity?.originalLanguage === 'ru',
    // Слежение без своего правила — по языку сервера на этот проход
    originalLanguage: identity?.originalLanguage,
    profile,
    episodeCounts: identity?.episodeCounts,
    wanted: new Set(wanted.map(episodeKey)),
    downloading: new Set(
      states.filter(item => item.state === 'downloading').map(episodeKey),
    ),
    blocked: blockedReleases(follow.titleId, now),
    firstSeen: new Map(
      [...rows.values()].map(row => [episodeKey(row), row.firstSeenAt]),
    ),
    ...(availability
      && !availability.available && {
      unavailableUntil: availability.from ?? null,
    }),
    now,
  }
  const grabs: {
    plan: SeasonPlan
    voice?: VoiceRef
    season: number
    episodes: number
  }[] = []
  const waiting: NewPending[] = []
  const topics = titleTopics(follow.titleId)
  const ownTopics = seasonTopics(follow.id)
  const seenTopics = new Set<string>()

  const considered = states.filter(
    item => WANTED_STATES.has(item.state) || targets.has(episodeKey(item)),
  )

  for (const season of new Set(considered.map(item => item.season))) {
    const inSeason = releases.filter(release =>
      releaseSeasons(release, follow.kind).includes(season),
    )

    for (const release of inSeason) {
      const topic = release.animeEpisode
        ? undefined
        : topicOfRelease(release, topics)

      if (topic)
        seenTopics.add(topic.id)
    }

    const voice = seasonVoice(follow, season)
    const rankCtx = {
      kind: follow.kind,
      originalLanguage: identity?.originalLanguage,
      episodeCounts: identity?.episodeCounts,
      profile,
      pinned: voice,
    }
    const { ranked } = rankReleases(inSeason, {
      ...rankCtx,
      known: knownResolutions(inSeason),
    })
    const stored = seasonRow(follow.id, season)
    const best = bestQualitySeen(
      ranked,
      (stored?.bestQualitySeen as VideoClass | null) ?? undefined,
    )
    const seen = [...rows.values()].filter(
      row => row.season === season,
    ).length
    const plan = planSeason(
      ranked,
      {
        season,
        voice,
        cutoffStep: cutoffStepOf(follow.qualityPreset, best, seen),
        topic: ownTopics.get(season),
      },
      { ...ctx, upgrades: upgradeChecks(targets, season, rankCtx) },
    )

    if (best)
      saveSeason(follow, season, best, now)

    waiting.push(
      ...savePlan(
        follow,
        plan,
        rows,
        considered.filter(item => item.season === season),
        topics,
        now,
      ),
    )
    grabs.push({
      plan,
      voice,
      season,
      episodes: considered.filter(item => item.season === season).length,
    })
  }

  touchTopics([...seenTopics], now)
  await announceWaiting(follow, waiting)

  for (const { plan, voice } of grabs) {
    for (const grab of plan.grabs) {
      if (!currentRules())
        return
      await takeCandidate(
        follow,
        pendingOf(
          grab.candidate.release,
          grab.candidate.release.animeEpisode
            ? undefined
            : topicOfRelease(grab.candidate.release, topics),
        ),
        grab.episodes,
        {
          ownStudio: voice?.studio,
          diagnostics: grab.diagnostics,
          now,
          isCurrent: currentRules,
        },
      )
    }
  }
  if (observe && observedCurrent) {
    for (const item of grabs) observe(item.season, item.plan, item.episodes)
  }
}
export function decideFollow(...args: Parameters<typeof decideFollowImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].titleId, producer: true },
    () => decideFollowImpl(...args),
  )
}

/**
 * Окно кончилось или пауза после нехватки места прошла: отложенные кандидаты
 * захватываются без нового поиска. Серии, которые за это время скачали или
 * оставили перед курсором, кандидата больше не ждут.
 */
async function grabPendingImpl(follow: Follow, now = new Date()) {
  const rows = getDb()
    .select()
    .from(followEpisodes)
    .where(
      and(
        eq(followEpisodes.followId, follow.id),
        isNotNull(followEpisodes.pending),
        isNull(followEpisodes.torrentId),
      ),
    )
    .all()
    // Без срока — кандидат без места из прежних версий. Выбору место не
    // нужно: в режиме `notify` серия без места ждать не будет
    .filter(
      row =>
        (follow.mode === 'notify' && row.stateNote === 'no_space')
        || (row.waitUntil ? row.waitUntil <= now : row.stateNote === 'no_space'),
    )

  if (!rows.length)
    return
  const currentRules = voiceGuard(
    follow,
    rows.map(row => row.season),
  )

  const { library, downloading } = stateInputs(follow, follow.kind)
  const cursor = { season: follow.startSeason, episode: follow.startEpisode }
  const groups = new Map<
    string,
    {
      candidate: FollowPendingCandidate
      episodes: EpisodeRef[]
      expired: number
      noSpace: number
    }
  >()

  for (const row of rows) {
    const key = episodeKey(row)

    if (
      library.has(key)
      || downloading.has(key)
      || compareEpisodes(row, cursor) < 0
    ) {
      resetEpisodes(follow, [row])
      continue
    }

    if (!permitsCandidate(follow, row.pending!, row.season)) {
      updateEpisodes(follow, [row], {
        pending: null,
        waitUntil: null,
        stateNote: null,
      })
      continue
    }
    const group = groups.get(row.pending!.id) ?? {
      candidate: row.pending!,
      episodes: [],
      expired: 0,
      noSpace: 0,
    }

    group.episodes.push({ season: row.season, episode: row.episode })
    if (row.waitUntil && row.waitUntil <= now)
      group.expired++
    if (row.stateNote === 'no_space')
      group.noSpace++
    groups.set(row.pending!.id, group)
  }

  for (const { candidate, episodes, expired, noSpace } of groups.values()) {
    if (!currentRules())
      return
    await takeCandidate(follow, candidate, episodes, {
      diagnostics: {
        selectionHistory: 'unavailable',
        selectionReason: 'pending_ready',
        expiredEpisodes: expired,
        noSpaceEpisodes: noSpace,
      },
      ownStudio: seasonVoice(follow, episodes[0]!.season)?.studio,
      now,
      isCurrent: currentRules,
    })
  }
}
export function grabPending(...args: Parameters<typeof grabPendingImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].titleId, producer: true },
    () => grabPendingImpl(...args),
  )
}

/** Серии, чей файл пропал вместе с недоступной папкой библиотеки */
function unreachableEpisodes(titleId: string) {
  const keys = new Set<string>()
  const rows = getDb()
    .select({
      season: mediaFiles.season,
      episode: mediaFiles.episode,
      episodeTo: mediaFiles.episodeTo,
    })
    .from(mediaFiles)
    .innerJoin(libraryFolders, eq(libraryFolders.id, mediaFiles.folderId))
    .where(
      and(
        eq(mediaFiles.titleId, titleId),
        eq(mediaFiles.state, 'missing'),
        inArray(libraryFolders.status, ['offline', 'denied']),
      ),
    )
    .all()

  for (const row of rows) {
    if (row.season === null || row.episode === null)
      continue

    for (
      let episode = row.episode;
      episode <= (row.episodeTo ?? row.episode);
      episode++
    )
      keys.add(episodeKey({ season: row.season, episode }))
  }

  return keys
}

/**
 * Скачанную серию убрали из библиотеки и она не качается: её закачка
 * забывается. Новый захват — первый, а не замена файла, которого нет.
 * Файл в отключённой папке не убран: диск вернётся вместе с ним.
 */
function forgetRemoved(follow: Follow) {
  const rows = getDb()
    .select()
    .from(followEpisodes)
    .where(
      and(
        eq(followEpisodes.followId, follow.id),
        isNotNull(followEpisodes.downloadedAt),
      ),
    )
    .all()

  if (!rows.length)
    return

  const { library, downloading } = stateInputs(follow, follow.kind)
  const unreachable = unreachableEpisodes(follow.titleId)

  for (const row of rows) {
    const key = episodeKey(row)

    if (library.has(key) || downloading.has(key) || unreachable.has(key))
      continue

    getDb()
      .update(followEpisodes)
      .set({
        downloadedAt: null,
        torrentId: null,
        fileIndex: null,
        grabbedAt: null,
        upgradeFrom: null,
        waitUntil: null,
        stateNote: null,
      })
      .where(
        and(
          eq(followEpisodes.followId, follow.id),
          eq(followEpisodes.season, row.season),
          eq(followEpisodes.episode, row.episode),
        ),
      )
      .run()
  }
}

/** Файл захваченной серии лёг в библиотеку: событие `downloaded` один раз */
export function markDownloaded(follow: Follow, now = new Date()) {
  const rows = getDb()
    .select()
    .from(followEpisodes)
    .where(
      and(
        eq(followEpisodes.followId, follow.id),
        isNotNull(followEpisodes.torrentId),
        isNotNull(followEpisodes.fileIndex),
        isNull(followEpisodes.downloadedAt),
        // Апгрейд кончается заменой файла, а не появлением серии
        isNull(followEpisodes.upgradeFrom),
      ),
    )
    .all()

  if (!rows.length)
    return

  const { library } = stateInputs(follow, follow.kind)
  const done = rows.filter(row => library.has(episodeKey(row)))

  for (const row of done) {
    getDb()
      .update(followEpisodes)
      .set({ downloadedAt: now })
      .where(
        and(
          eq(followEpisodes.followId, follow.id),
          eq(followEpisodes.season, row.season),
          eq(followEpisodes.episode, row.episode),
        ),
      )
      .run()
  }

  if (done.length)
    historyBySeason(follow, 'downloaded', done, {}, now)
}

/** «Не нашли»: событие один раз на серию; возвращает впервые не найденные */
export function reportMissing(
  follow: Follow,
  states: EpisodeWithState[],
  now = new Date(),
) {
  const missing = states.filter(item => item.state === 'missing')

  if (!missing.length)
    return []

  const reported = reportedEpisodes(follow.id, 'missing')
  const fresh = missing.filter(item => !reported.has(episodeKey(item)))

  if (fresh.length)
    historyBySeason(follow, 'missing', fresh, {}, now)

  return fresh
}

/** Действующие слежения: на паузе и остановленные ничего не ищут и не качают */
export function activeFollows() {
  return getDb()
    .select()
    .from(follows)
    .where(eq(follows.state, 'active'))
    .all()
}

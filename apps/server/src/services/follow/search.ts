import { logSearchCacheHit } from '../sources/logDiagnostics.ts'
import { withMaintenanceLease } from '../libraryMaintenance/admission.ts'
import { suppressedEpisodes } from '../libraryMaintenance/suppression.ts'
import type { Follow } from '../../db/schema.ts'
import type { SearchOutcome } from '../sources/search.ts'
import type { EpisodeRef, EpisodeWithState } from './wanted.ts'
import { and, eq, gte, isNull } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { follows, followSeasons, trackedTopics } from '../../db/schema.ts'
import {
  availableForBackground,
  indexerPause,
  recordBackgroundOutcome,
  rememberIndexerRetryAfter,
} from '../indexers/backoff.ts'
import { listSearchableIndexers } from '../indexers/index.ts'
import { logFor, throttleLog } from '../logs/index.ts'
import { followErrorFacts, followPlanFacts } from './logDiagnostics.ts'
import { syncTitleAliases } from '../sources/aliases.ts'
import { cachedSearch, peekSearch, SEARCH_TTL_MS } from '../sources/cache.ts'
import {
  automationRelease,
  isViewerSearching,
  searchReleases,
} from '../sources/search.ts'
import { getTitleIdentity, TmdbError } from '../tmdb/index.ts'
import {
  hasAnimeNumbering,
  matchingAnimeEntries,
  refreshAnimeNumbering,
} from './animeMap.ts'
import { recordHistory } from './history.ts'
import { withPendingReleases } from './feed.ts'
import { followById } from './index.ts'
import { announceMissing } from './notify.ts'
import { followSettings } from './settings.ts'
import {
  decideFollow,
  followStates,
  movieAvailability,
  reportMissing,
  upgradeNeeded,
} from './pass.ts'
import { canSearchUsenet, searchFollowUsenet } from './usenet.ts'
import {
  episodeKey,
  localDay,
  MISSING_AFTER_DAYS,
  WANTED_STATES,
} from './wanted.ts'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
// После выхода серии: в день выхода, через 3, 6, 12 и 24 ч, дальше раз в
// сутки до 14 дней и раз в неделю до 60 (у Sonarr — 14 дней)
const LADDER_MS = [
  0,
  3 * HOUR_MS,
  6 * HOUR_MS,
  12 * HOUR_MS,
  ...Array.from({ length: 14 }, (_, index) => (index + 1) * DAY_MS),
  ...Array.from(
    { length: Math.floor((MISSING_AFTER_DAYS - 14) / 7) },
    (_, index) => (21 + index * 7) * DAY_MS,
  ),
]
// Фильм до цифрового релиза и через 14 дней после него ищется раз в неделю,
// эти 14 дней — раз в сутки
const MOVIE_EVERY_MS = 7 * DAY_MS
const MOVIE_DAILY_MS = 14 * DAY_MS
// Окно апгрейда: серии в библиотеке ищется замена раз в сутки
const UPGRADE_EVERY_MS = DAY_MS
// Без нужных серий слежение смотрится хотя бы раз в сутки: TMDB мог сдвинуть даты
const IDLE_RECHECK_MS = DAY_MS
// Между стартами целевых поисков; общий бюджет — в час
const SEARCH_GAP_MS = MINUTE_MS
// После старта сервера фон молчит, как льготный период монитора уведомлений
const QUIET_AFTER_START_MS = 5 * MINUTE_MS
// Фон не торопится: срок больше, параллельно меньше, запросов меньше, чем у
// «Источников» (запрос по ID и два названия)
const SEARCH_DEADLINE_MS = 20_000
const SEARCH_CONCURRENCY = 2
const TEXT_QUERIES = 2
const animeSearchOffsets = new Map<string, number>()

/**
 * `manual` — «Искать сейчас», без бюджета; `retry` — после зависшей закачки;
 * `gap` — лента индексатора пропустила период
 */
export type SearchRequest = 'manual' | 'retry' | 'gap'

interface SearchState {
  startedAt: number
  starts: number[]
  requested: Map<string, SearchRequest>
}

const state: SearchState = {
  startedAt: Date.now(),
  starts: [],
  requested: new Map(),
}

export function searchesPerHour() {
  return followSettings().searchesPerHour
}

/** Начало дня выхода в поясе сервера */
function airStart(airDate: string) {
  return new Date(`${airDate}T00:00:00`).getTime()
}

export interface SearchPlanInput {
  kind: 'movie' | 'series'
  /** Нужные серии; без даты — давно вышедшие (только поиск при включении) */
  wanted: { airDate?: string }[]
  /** Серии в библиотеке, которые ещё стоит заменить (апгрейд) */
  upgrading?: boolean
  /** Фильм: когда стал или станет доступен (цифровой релиз) */
  availableFrom?: Date
  /** Ближайшая невышедшая серия */
  upcomingAirDate?: string
  /** Привязанные темы сезонов с курсора, независимо от расписания TMDB */
  topics?: {
    expectedTotal: number | null
    episodesTo: number | null
    updatedAt: Date
  }[]
  lastSearchAt?: Date | null
  now: Date
}

/**
 * Фильм: до доступности — раз в неделю и в день доступности, с неё — раз в
 * сутки 14 дней, потом раз в неделю
 */
function moviePlan(input: SearchPlanInput, now: number, last: number) {
  const from = input.availableFrom?.getTime()
  const daily
    = from !== undefined && from <= now && now < from + MOVIE_DAILY_MS
  const every = daily ? DAY_MS : MOVIE_EVERY_MS
  let next = last + every

  if (from !== undefined && from > last)
    next = Math.min(next, from)

  return { due: next <= now, next: new Date(Math.max(next, now)) }
}

/**
 * Пора ли искать и когда смотреть слежение снова. Поиск при включении — если
 * есть нужные серии и поиска ещё не было; дальше — точки лестницы от дня
 * выхода каждой нужной серии, прошедшие с прошлого поиска, а пока серии в
 * библиотеке можно заменить — раз в сутки.
 */
export function searchPlan(input: SearchPlanInput) {
  const now = input.now.getTime()
  const last = input.lastSearchAt?.getTime()
  const needed = input.wanted.length > 0 || !!input.upgrading
  let due = needed && last === undefined
  let next = now + IDLE_RECHECK_MS

  if (input.kind === 'movie') {
    if (needed && last !== undefined)
      return moviePlan(input, now, last)

    return { due, next: new Date(next) }
  }

  for (const topic of input.topics ?? []) {
    const age = now - topic.updatedAt.getTime()
    const recentIncomplete
      = topic.expectedTotal !== null
        && topic.episodesTo !== null
        && topic.episodesTo < topic.expectedTotal
        && age >= 0
        && age <= 30 * DAY_MS
    const every = recentIncomplete ? 12 * HOUR_MS : 3 * DAY_MS

    if (last === undefined) {
      due = true
    }
    else {
      due ||= now - last >= every
      next = Math.min(next, Math.max(last + every, now))
    }
  }

  if (input.upgrading && last !== undefined) {
    due ||= now - last >= UPGRADE_EVERY_MS
    next = Math.min(next, Math.max(last + UPGRADE_EVERY_MS, now))
  }

  for (const item of input.wanted) {
    if (!item.airDate)
      continue

    const start = airStart(item.airDate)

    for (const offset of LADDER_MS) {
      const point = start + offset

      if (point > now) {
        next = Math.min(next, point)
        break
      }

      if (last !== undefined && point > last)
        due = true
    }
  }

  if (input.upcomingAirDate) {
    const start = airStart(input.upcomingAirDate)

    if (start > now)
      next = Math.min(next, start)
  }

  return { due, next: new Date(next) }
}

/** Поиск по слежению стоит в очереди: что известно для порядка */
export interface DueSearch {
  follow: Follow
  request?: SearchRequest
  airedToday: boolean
  wanted?: EpisodeRef[]
}

/**
 * Порядок очереди: «Искать сейчас» → повтор после зависшей закачки или
 * пробела ленты → ещё не искали → серия вышла сегодня → по сроку.
 */
export function compareDue(a: DueSearch, b: DueSearch) {
  const rank = (item: DueSearch) =>
    item.request === 'manual'
      ? 0
      : item.request === 'retry' || item.request === 'gap'
        ? 1
        : !item.follow.lastSearchAt
            ? 2
            : item.airedToday
              ? 3
              : 4

  return (
    rank(a) - rank(b)
    || (a.follow.nextSearchAt?.getTime() ?? 0)
    - (b.follow.nextSearchAt?.getTime() ?? 0)
    || a.follow.createdAt.getTime() - b.follow.createdAt.getTime()
  )
}

/** Первые минуты после старта сервера фон к индексаторам не ходит */
export function isQuietAfterStart(now: Date) {
  return now.getTime() - state.startedAt < QUIET_AFTER_START_MS
}

/** Бюджет фона: не чаще раза в минуту и не больше N в час; «Искать сейчас» — сразу */
export function canStartSearch(
  request: SearchRequest | undefined,
  now: Date,
  perHour = searchesPerHour(),
) {
  if (request === 'manual')
    return true

  const time = now.getTime()

  if (isQuietAfterStart(now) || isViewerSearching())
    return false

  state.starts = state.starts.filter(start => time - start < HOUR_MS)

  const lastStart = state.starts.at(-1)

  return (
    state.starts.length < perHour
    && (lastStart === undefined || time - lastStart >= SEARCH_GAP_MS)
  )
}

/**
 * «Искать сейчас» из панели, повторный поиск после зависшей раздачи и после
 * пробела ленты. Уже поставленный запрос не понижается: «Искать сейчас»
 * остаётся без бюджета.
 */
export function requestFollowSearch(
  followId: string,
  request: SearchRequest = 'manual',
) {
  const current = state.requested.get(followId)

  if (!current || request === 'manual')
    state.requested.set(followId, request)
}

export function requestedSearch(followId: string) {
  return state.requested.get(followId)
}

/** Поиск ушёл к индексаторам: он тратит бюджет; ответ из кэша — нет */
export function followSearchStarted(now: Date) {
  state.starts.push(now.getTime())
}

function setSchedule(follow: Follow, values: Partial<Follow>) {
  // Изменение предпочтений обнуляет lastSearchAt. Старый проход после await
  // не должен вернуть отменённое расписание поверх этого сигнала переоценки.
  return getDb()
    .update(follows)
    .set(values)
    .where(
      and(
        eq(follows.id, follow.id),
        follow.lastSearchAt
          ? eq(follows.lastSearchAt, follow.lastSearchAt)
          : isNull(follows.lastSearchAt),
      ),
    )
    .run()
}

function postpone(
  follow: Follow,
  until: Date,
  reason: 'title_missing' | 'indexers_paused' | 'no_indexers' | 'not_released',
) {
  const changed = setSchedule(follow, { nextSearchAt: until }).changes
  if (
    changed
    && follow.nextSearchAt?.getTime() !== until.getTime()
    && throttleLog(`follow-postponed:${follow.id}:${reason}`, 10 * MINUTE_MS)
  ) {
    logFor('catalog').info(
      {
        event: 'follow.postponed',
        origin: 'server',
        titleId: follow.titleId,
        followId: follow.id,
        reason,
        until: until.toISOString(),
      },
      'Follow search postponed',
    )
  }
}

/** Состояние слежения для планировщика: пора ли искать и когда смотреть снова */
async function evaluate(follow: Follow, now: Date) {
  const states = await followStates(follow, now)

  await announceMissing(follow, reportMissing(follow, states, now), now)

  const suppressed = suppressedEpisodes(follow.titleId)
  const wanted = states.filter(
    item =>
      WANTED_STATES.has(item.state)
      && !suppressed.has(`${item.season}:${item.episode}`),
  )
  const upgrading = await upgradeNeeded(follow, states, now)
  const availability = await movieAvailability(follow, now)
  const upcoming = states.find(item => item.state === 'upcoming')?.airDate
  const plan = searchPlan({
    kind: follow.kind,
    wanted: wanted.map(item => ({ airDate: item.airDate })),
    upgrading,
    availableFrom: availability?.from,
    upcomingAirDate: upcoming,
    topics:
      follow.kind === 'series'
        ? getDb()
            .select({
              expectedTotal: followSeasons.expectedTotal,
              episodesTo: trackedTopics.episodesTo,
              updatedAt: trackedTopics.updatedAt,
            })
            .from(followSeasons)
            .innerJoin(
              trackedTopics,
              eq(trackedTopics.id, followSeasons.topicId),
            )
            .where(
              and(
                eq(followSeasons.followId, follow.id),
                gte(followSeasons.season, follow.startSeason),
              ),
            )
            .all()
        : [],
    lastSearchAt: follow.lastSearchAt,
    now,
  })

  const notReleased
    = (availability?.from && availability.from > now)
      || (!wanted.length
        && !upgrading
        && upcoming
        && airStart(upcoming) > now.getTime())
  return { ...plan, states, wanted, notReleased: !!notReleased }
}

function airedToday(states: EpisodeWithState[], now: Date) {
  const today = localDay(now)

  return states.some(
    item => WANTED_STATES.has(item.state) && item.airDate === today,
  )
}

/**
 * Раздачи слежения: свежий поиск «Источников» по всем сезонам берётся как есть
 * (он полнее), иначе — свой урезанный поиск по индексаторам вне бэкоффа.
 * `undefined` — спросить некого: все индексаторы в бэкоффе или их нет.
 */
export async function followReleases(
  follow: Follow,
  now: Date,
  refresh = false,
  wanted: EpisodeRef[] = [],
): Promise<
  | { outcome: SearchOutcome, network: boolean }
  | { nextAt?: Date, paused?: boolean }
  | undefined
> {
  const eligible
    = follow.kind === 'series'
      && follow.mode === 'download'
      && wanted.length
      && hasAnimeNumbering(follow.titleId)
  const animeIdentity = eligible
    ? await getTitleIdentity(follow.titleId)
    : undefined
  const animeAliases = animeIdentity
    ? syncTitleAliases(follow.titleId, animeIdentity)
    : undefined
  const numberingReady
    = animeAliases && (await refreshAnimeNumbering(follow.titleId)) === 'ready'
  const wantedKeys = new Set(wanted.map(episodeKey))
  const animeTargets
    = animeAliases && numberingReady
      ? matchingAnimeEntries(
          follow.titleId,
          animeAliases.map(alias => alias.value),
        ).filter(entry => wantedKeys.has(episodeKey(entry)))
      : []
  const offset = animeSearchOffsets.get(follow.titleId) ?? 0
  const target = animeTargets[offset % animeTargets.length]
  const viewer = target ? undefined : peekSearch(`${follow.titleId}:all`)

  if (
    viewer
    && !refresh
    && now.getTime() - viewer.updatedAt.getTime() < SEARCH_TTL_MS
  ) {
    logSearchCacheHit(viewer.outcome)
    return { outcome: automationOutcome(viewer.outcome), network: false }
  }

  const key = target
    ? `follow:anime:${target.revision}`
    : `follow:${follow.titleId}`
  const own = peekSearch(key)

  if (
    own
    && !refresh
    && now.getTime() - own.updatedAt.getTime() < SEARCH_TTL_MS
  ) {
    logSearchCacheHit(own.outcome)
    if (target) {
      animeSearchOffsets.set(
        follow.titleId,
        (offset + 1) % animeTargets.length,
      )
    }
    return { outcome: automationOutcome(own.outcome), network: false }
  }

  const all = listSearchableIndexers().filter(
    indexer => indexer.allowAutomation,
  )
  const { available, nextAt } = availableForBackground(all, now)

  if (!available.length)
    return { nextAt, paused: all.length > 0 }

  const identity = animeIdentity ?? (await getTitleIdentity(follow.titleId))

  if (!identity)
    return undefined

  const aliases = animeAliases ?? syncTitleAliases(follow.titleId, identity)
  const absoluteEpisodeQuery
    = target
      && `${target.alias} ${String(target.absolute).padStart(target.numberWidth, '0')}`
  const search = await cachedSearch(
    key,
    async () => {
      const outcome = await searchReleases(
        { titleId: follow.titleId, identity, aliases },
        available,
        {
          skipped: all.length - available.length,
          deadlineMs: SEARCH_DEADLINE_MS,
          concurrency: SEARCH_CONCURRENCY,
          textQueries: TEXT_QUERIES,
          absoluteEpisodeQuery,
          indexerPause,
          onRetryAfter: rememberIndexerRetryAfter,
        },
      )

      recordBackgroundOutcome(available, outcome.failed, now)
      return outcome
    },
    { refresh: true, now: now.getTime() },
  )

  if (
    search.outcome.failed.every(item => item.kind === 'skipped')
    && search.outcome.diagnostics?.asked === 0
  ) {
    const { nextAt } = availableForBackground(all)
    return { nextAt, paused: true }
  }

  if (target)
    animeSearchOffsets.set(follow.titleId, (offset + 1) % animeTargets.length)
  return { outcome: automationOutcome(search.outcome), network: true }
}

function automationOutcome(outcome: SearchOutcome): SearchOutcome {
  return {
    ...outcome,
    releases: outcome.releases.flatMap(
      release => automationRelease(release) ?? [],
    ),
    unmatched: outcome.unmatched.flatMap(
      release => automationRelease(release) ?? [],
    ),
  }
}

export function torznabPassAllowsUsenet(outcome: SearchOutcome) {
  return (
    outcome.diagnostics?.skipped === 0
    && outcome.failed.every(item => item.kind === 'unsupported')
  )
}

/** Целевой поиск по слежению и прогон решателя по найденному */
async function runSearchImpl(due: DueSearch, now: Date) {
  const { follow } = due
  const found = await followReleases(
    follow,
    now,
    due.request === 'manual',
    due.wanted,
  )

  // Проход начался раньше: слежение могли остановить или удалить
  if (followById(follow.id)?.state !== 'active')
    return false

  // Тайтла нет в каталоге: иначе он каждый проход занимал бы единственный
  // поиск, а остальные слежения ждали бы
  if (!found) {
    state.requested.delete(follow.id)
    postpone(follow, new Date(now.getTime() + HOUR_MS), 'title_missing')
    return false
  }

  if (!('outcome' in found) && !found.paused && canSearchUsenet(follow)) {
    state.requested.delete(follow.id)
    const fallback = await searchFollowUsenet(follow, new Set(), now)
    if (fallback.searched) {
      followSearchStarted(now)
      const { next } = await evaluate({ ...follow, lastSearchAt: now }, now)
      setSchedule(follow, {
        lastSearchAt: now,
        nextSearchAt:
          fallback.nextAt && fallback.nextAt < next ? fallback.nextAt : next,
      })
      return true
    }
  }

  if (!('outcome' in found)) {
    // Все индексаторы в бэкоффе: ждём первый освободившийся
    postpone(
      follow,
      found.nextAt ?? new Date(now.getTime() + HOUR_MS),
      found.paused ? 'indexers_paused' : 'no_indexers',
    )
    return false
  }

  if (found.network)
    followSearchStarted(now)

  state.requested.delete(follow.id)

  const { outcome } = found

  recordHistory(
    {
      followId: follow.id,
      titleId: follow.titleId,
      kind: 'search',
      params: {
        found: outcome.releases.length,
        indexers: outcome.indexerCount,
        failed: outcome.failed.length,
        ...(due.request && { request: due.request }),
      },
    },
    now,
  )

  const searched = { ...follow, lastSearchAt: now }

  setSchedule(follow, { lastSearchAt: now })
  const summaries: Array<
    { season: number } & ReturnType<typeof followPlanFacts>
  > = []
  const reserved = new Set<string>()
  await decideFollow(
    searched,
    await withPendingReleases(follow, outcome.releases),
    now,
    (season, plan, episodes) => {
      summaries.push({ season, ...followPlanFacts(plan, episodes) })
      for (const grab of plan.grabs) {
        for (const episode of grab.episodes) reserved.add(episodeKey(episode))
      }
      for (const pending of plan.pending)
        reserved.add(episodeKey(pending.episode))
    },
  )
  for (const summary of summaries) {
    logFor('catalog').info(
      {
        event: 'follow.search',
        origin: 'server',
        titleId: follow.titleId,
        followId: follow.id,
        modeAtSearchStart: follow.mode,
        ...summary,
        found: outcome.releases.length,
        indexers: outcome.indexerCount,
        failed: outcome.failed.length,
        cached: !found.network,
        network: found.network,
      },
      `Follow search: ${summary.toGrab} planned actions, ${summary.pending} pending, ${summary.rejected} rejected`,
    )
  }

  const fallback = torznabPassAllowsUsenet(outcome)
    ? await searchFollowUsenet(searched, reserved, now)
    : undefined
  const { next } = await evaluate(searched, now)

  setSchedule(searched, {
    nextSearchAt:
      fallback?.nextAt && fallback.nextAt < next ? fallback.nextAt : next,
  })
  return true
}
function runSearch(...args: Parameters<typeof runSearchImpl>) {
  return withMaintenanceLease(
    { titleId: args[0].follow.titleId, producer: true },
    () => runSearchImpl(...args),
  )
}

/**
 * Проход целевого поиска: слежения, которым пора, по порядку очереди; за
 * проход — не больше одного поиска. Остальные просто получают срок.
 */
export async function searchPass(active: Follow[], now = new Date()) {
  const due: DueSearch[] = []

  for (const follow of active) {
    const request = state.requested.get(follow.id)

    if (!request && follow.nextSearchAt && follow.nextSearchAt > now)
      continue

    const plan = await evaluate(follow, now)

    const usenetDue
      = canSearchUsenet(follow)
        && follow.nextSearchAt
        && follow.nextSearchAt <= now
        && plan.wanted.length > 0
    if (!plan.due && !request && !usenetDue) {
      if (plan.notReleased)
        postpone(follow, plan.next, 'not_released')
      else setSchedule(follow, { nextSearchAt: plan.next })
      continue
    }

    due.push({
      follow,
      request,
      airedToday: airedToday(plan.states, now),
      wanted: plan.wanted,
    })
  }

  const first = due.sort(compareDue)[0]

  if (!first || !canStartSearch(first.request, now))
    return false

  try {
    return await runSearch(first, now)
  }
  catch (err) {
    if (err instanceof TmdbError && err.kind === 'not_found') {
      postpone(
        first.follow,
        new Date(now.getTime() + HOUR_MS),
        'title_missing',
      )
    }
    else {
      logFor('catalog').warn(
        {
          event: 'follow.search_failed',
          origin: 'server',
          titleId: first.follow.titleId,
          followId: first.follow.id,
          ...followErrorFacts(err),
        },
        'Follow search failed',
      )
      setSchedule(first.follow, {
        nextSearchAt: new Date(now.getTime() + HOUR_MS),
      })
    }
    return false
  }
}

/** Тесты: чистая очередь и бюджет, тишина после старта задаётся явно */
export function resetFollowSearch(startedAt = 0) {
  animeSearchOffsets.clear()
  state.startedAt = startedAt
  state.starts = []
  state.requested.clear()
}

export function startFollowSearch(now = Date.now()) {
  state.startedAt = now
}

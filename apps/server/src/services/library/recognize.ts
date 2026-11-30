import { withMaintenanceLease } from '../libraryMaintenance/admission.ts'
import type { ParsedRelease } from '@torsher/release-parser'
import type { Torrent } from '../../db/schema.ts'
import {
  matchFiles,
  matchTitle,
  parseRelease,
  titleKey,
} from '@torsher/release-parser'
import { and, eq, inArray, isNull, ne } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { titleAliases, torrents } from '../../db/schema.ts'
import { logFor } from '../logs/index.ts'
import { syncTitleAliases } from '../sources/aliases.ts'
import { getTitleIdentity, searchCatalog } from '../tmdb/index.ts'
import { parseCatalogId } from '../tmdb/mappers.ts'
import { getTorrent, linkTitle } from '../torrents/index.ts'

// Поиск TMDB — по каждому названию раздачи, кандидатов на проверку — не больше
const MAX_QUERIES = 3
const MAX_CANDIDATES = 6
// Язык поиска не важен: проверка идёт по алиасам тайтла на всех языках
const SEARCH_LANGUAGE = 'en-US'

export type Recognition
  = | { status: 'matched', titleId: string }
    | { status: 'unsure', suggestion: string }
    | { status: 'unmatched' }

export function namesOf(parsed: ParsedRelease) {
  const { ru, orig, translit, alt = [] } = parsed.titles

  return [
    ...new Set(
      [ru, orig, translit, ...alt].filter((name): name is string => !!name),
    ),
  ]
}

/** Тайтлы, которые владелец уже выбирал для такого же названия (алиас `user`) */
function userTitles(names: string[]) {
  const keys = names.map(titleKey).filter(Boolean)

  if (!keys.length)
    return []

  return getDb()
    .selectDistinct({ titleId: titleAliases.titleId })
    .from(titleAliases)
    .where(
      and(
        eq(titleAliases.kind, 'user'),
        inArray(titleAliases.normalized, keys),
      ),
    )
    .all()
    .map(row => row.titleId)
}

const EPISODE_MARKER
  = /(?:^|[\s._()[\]{}+&~,;:–—-])(?:s\d{1,2}e|ep?|\d{1,2}x)\d{1,4}/gi

function hasSingleEpisodeMarker(path: string, season: number) {
  const fileName = path.split(/[/\\]/).at(-1)!
  const name = fileName.slice(0, fileName.lastIndexOf('.'))
  const [marker, otherMarker] = name.matchAll(EPISODE_MARKER)
  if (!marker || otherMarker)
    return false

  const tail = name.slice(marker.index + marker[0].length)
  if (
    (tail && !/^[\s._()[\]{}]/.test(tail))
    || /^\s*[+&~,;:–—-]\s*\d{1,4}\b/.test(tail)
  ) {
    return false
  }

  // Парсер может оставить только первый номер. Отдельно проверяем остальную разметку.
  const remainder = parseRelease(`${name.slice(0, marker.index)} ${tail}`)
  return (
    !remainder.episodes
    && !remainder.absolute
    && remainder.seasons.every(number => number === season)
  )
}

function packEpisodes(
  files: Torrent['files'],
  parsed: ParsedRelease,
  season: number,
) {
  const matches = matchFiles(
    files?.filter(file => !file.padding) ?? [],
    parsed,
  )
  const fileKeys = new Set<string>()
  const episodes = new Set<number>()

  for (const file of matches) {
    if (file.kind !== 'video')
      continue
    if (
      file.season !== season
      || file.episode === undefined
      || file.episode <= 0
      || file.episodeTo !== undefined
      || (file.confidence ?? 0) < 0.8
      || !hasSingleEpisodeMarker(file.path, season)
    ) {
      return undefined
    }

    fileKeys.add(JSON.stringify([file.path, file.size]))
    episodes.add(file.episode)
  }

  return episodes.size ? { fileKeys, episodes } : undefined
}

/** Наследуем ручной выбор у прежней версии того же сезонного пака. */
function recognizeSeasonPack(torrent: Torrent): Recognition | undefined {
  if (torrent.origin !== 'manual')
    return undefined

  const parsed = parseRelease(torrent.name)
  const [season] = parsed.seasons
  if (
    !parsed.isPack
    || parsed.seasons.length !== 1
    || !season
    || parsed.absolute
    || (parsed.episodes && parsed.episodes.from === parsed.episodes.to)
  ) {
    return undefined
  }

  const previousPacks = getDb()
    .select({
      files: torrents.files,
      titleId: torrents.titleId,
      status: torrents.matchStatus,
    })
    .from(torrents)
    .where(
      and(
        eq(torrents.name, torrent.name),
        ne(torrents.id, torrent.id),
        eq(torrents.status, 'ready'),
        inArray(torrents.matchStatus, ['user', 'ignored']),
      ),
    )
    .all()
  if (!previousPacks.length)
    return undefined

  const current = packEpisodes(torrent.files, parsed, season)
  if (!current)
    return undefined

  const confirmedTitles = new Set<string | null>()
  let hasNewEpisode = false
  for (const previous of previousPacks) {
    const pack = packEpisodes(previous.files, parsed, season)
    if (!pack || !pack.fileKeys.isSubsetOf(current.fileKeys))
      continue
    if (previous.status === 'ignored')
      return { status: 'unmatched' }

    confirmedTitles.add(previous.titleId)
    // Совпадающие наборы учитываем для конфликтов. Наследование требует новой серии.
    hasNewEpisode ||= !current.episodes.isSubsetOf(pack.episodes)
  }

  if (confirmedTitles.size > 1)
    return { status: 'unmatched' }
  if (!hasNewEpisode)
    return undefined

  const [titleId] = confirmedTitles
  const aliases = userTitles(namesOf(parsed))
  if (
    !titleId
    || parseCatalogId(titleId)?.type !== 'tv'
    || aliases.length !== 1
    || aliases[0] !== titleId
  ) {
    return { status: 'unmatched' }
  }

  return { status: 'matched', titleId }
}

/**
 * Название без подзаголовка: «Звёзды в джунглях. Карибский» → «Звёзды в
 * джунглях». Парсер не отличает подзаголовок сезона от части названия, а поиск
 * TMDB по полному имени тогда пуст. Только для поиска: сверка идёт по полному
 * имени, иначе «Игра престолов. Дом дракона» молча стала бы «Игрой престолов».
 */
export function headOf(name: string) {
  const head = name.split(/\. |: /)[0]!.trim()

  return head && head !== name ? head : undefined
}

export type KindHint = 'movie' | 'series'

async function candidatesOf(
  parsed: ParsedRelease,
  names: string[],
  hint?: KindHint,
) {
  const ids = userTitles(names)
  const kind
    = hint
      ?? (parsed.kind === 'movie'
        ? 'movie'
        : parsed.kind === 'series'
          ? 'series'
          : undefined)
  const head = headOf(names[0]!)
  const queries = [...names.slice(0, MAX_QUERIES), ...(head ? [head] : [])]

  for (const name of queries) {
    const found = await searchCatalog(name, SEARCH_LANGUAGE)

    for (const card of found.items) {
      // Вид из имени раздачи отсекает однофамильцев другого вида
      if (!kind || card.kind === kind)
        ids.push(card.id)
    }
  }

  return [...new Set(ids)].slice(0, MAX_CANDIDATES)
}

/**
 * Тайтл раздачи по её имени, как в «Источниках», только наоборот: названия
 * из `parseRelease` → поиск TMDB → алиасы кандидата → `matchTitle`. Один
 * `high` — узнали; несколько `high` (омонимы) или `medium` — похоже, ждём
 * подтверждения; иначе — не узнали. Выбор владельца для такого же названия
 * (алиас `user`) проверяется первым.
 */
export async function recognizeRelease(
  name: string,
  hint?: KindHint,
): Promise<Recognition> {
  const parsed = parseRelease(name)
  const names = namesOf(parsed)

  if (!names.length)
    return { status: 'unmatched' }

  const high: string[] = []
  const medium: string[] = []

  for (const id of await candidatesOf(parsed, names, hint)) {
    const identity = await getTitleIdentity(id)

    if (!identity)
      continue

    const match = matchTitle(parsed, {
      kind: identity.kind,
      aliases: syncTitleAliases(id, identity).map(alias => alias.value),
      year: identity.year,
      endYear: identity.endYear,
      seasonYears: identity.seasonYears,
    })

    if (match.confidence === 'high')
      high.push(id)
    else if (match.confidence === 'medium')
      medium.push(id)
  }

  if (high.length === 1)
    return { status: 'matched', titleId: high[0]! }

  const suggestion = high[0] ?? medium[0]

  return suggestion
    ? { status: 'unsure', suggestion }
    : { status: 'unmatched' }
}

const queue: string[] = []
let draining: Promise<void> | undefined
let onMatched: (() => void) | undefined

async function recognizeOneImpl(id: string) {
  const torrent = getTorrent(id)

  // Тайтл уже есть (раздачу выбрали из карточки) или владелец уже решил
  if (
    !torrent
    || torrent.status !== 'ready'
    || torrent.titleId
    || torrent.matchStatus
  ) {
    return
  }

  const result
    = recognizeSeasonPack(torrent) ?? (await recognizeRelease(torrent.name))
  const fresh = getTorrent(id)

  if (!fresh || fresh.titleId || fresh.matchStatus)
    return

  if (result.status === 'matched') {
    linkTitle(fresh, result.titleId)
    setMatch(id, { matchStatus: 'matched', matchSuggestion: null })
    logFor('catalog').info({ torrentId: id }, 'Torrent recognized')
    onMatched?.()
  }
  else {
    setMatch(id, {
      matchStatus: result.status,
      matchSuggestion: result.status === 'unsure' ? result.suggestion : null,
    })
  }
}
function recognizeOne(...args: Parameters<typeof recognizeOneImpl>) {
  return withMaintenanceLease({ torrentId: args[0], producer: true }, () =>
    recognizeOneImpl(...args))
}

function setMatch(
  id: string,
  values: Pick<Torrent, 'matchStatus' | 'matchSuggestion'>,
) {
  getDb().update(torrents).set(values).where(eq(torrents.id, id)).run()
}

async function drain() {
  for (let id = queue.shift(); id; id = queue.shift()) {
    try {
      await recognizeOne(id)
    }
    catch (err) {
      // Каталог недоступен — распознаем при следующем старте
      logFor('catalog').warn(
        { err, torrentId: id },
        'Torrent recognition failed',
      )
    }
  }
}

/** Ставит раздачу в очередь распознавания: по одной, запросы к TMDB не толпятся */
export function queueRecognition(id: string) {
  if (!queue.includes(id))
    queue.push(id)

  draining ??= drain().finally(() => {
    draining = undefined

    if (queue.length)
      void queueRecognition(queue[0]!)
  })

  return draining
}

/**
 * Распознавание раздач без тайтла: новых — когда пришёл список файлов, прежних —
 * при старте. `matched` — после распознавания (связыватель кладёт файлы).
 */
export function startRecognition(matched: () => void) {
  onMatched = matched

  const pending = getDb()
    .select({ id: torrents.id })
    .from(torrents)
    .where(
      and(
        isNull(torrents.titleId),
        isNull(torrents.matchStatus),
        eq(torrents.status, 'ready'),
      ),
    )
    .all()

  for (const row of pending) void queueRecognition(row.id)
}

/** Только для тестов: дождаться очереди */
export function recognitionIdle() {
  return draining ?? Promise.resolve()
}

/** Выбор владельца для названия раздачи или папки: такое же имя узнаётся само */
export function rememberUserAlias(titleId: string, releaseName: string) {
  const { ru, orig, translit } = parseRelease(releaseName).titles
  const names = [ru, orig, translit].filter((name): name is string => !!name)

  if (!names.length)
    return

  getDb()
    .insert(titleAliases)
    .values(
      names.map(value => ({
        titleId,
        value,
        normalized: titleKey(value),
        lang: null,
        kind: 'user' as const,
        syncedAt: new Date(),
      })),
    )
    .onConflictDoNothing()
    .run()
}

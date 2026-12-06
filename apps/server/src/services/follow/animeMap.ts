import type { ParsedRelease } from '@torsher/release-parser'
import type { TmdbAbsoluteEpisode } from '../tmdb/episodeGroups.ts'
import type { AnimeEpisodeProof, TorrentFileEntry } from '../../db/schema.ts'
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import {
  classifyEpisodeNumbering,
  hasAlternativeEpisodeMarkers,
  hasExplicitSeasonEpisode,
  matchFiles,
  matchTitle,
  normalizeTitle,
  parseRelease,
} from '@torsher/release-parser'
import { eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../db/index.ts'
import { followAnimeRejections, follows } from '../../db/schema.ts'
import { loadCustomOrderRows } from './customOrder.ts'
import { logFor } from '../logs/index.ts'
import { getSetting, setSetting } from '../settings/index.ts'
import {
  listTmdbAbsoluteGroups,
  loadTmdbAbsoluteGroup,
  tmdbEpisodeGroupId,
} from '../tmdb/episodeGroups.ts'
import { previewTitleAliases } from '../sources/aliases.ts'
import { peekTitleIdentity } from '../tmdb/identity.ts'
import {
  canonicalTmdbEpisode,
  getTitleIdentity,
  tmdbEpisodeExists,
  TmdbError,
} from '../tmdb/index.ts'

const FILE_NAME = 'anime-episode-map.json'
const MAX_BYTES = 1024 * 1024
const positive = z.int().positive()
const metadataSchema = z.strictObject({
  schemaVersion: z.literal(1),
  rules: z.array(z.unknown()).max(512),
})
const ruleSchema = z.strictObject({
  tmdbSeriesId: positive,
  alias: z.string().trim().min(1).max(240),
  releaseGroup: z.string().trim().min(1).max(128),
  numberWidth: positive.max(9).default(1),
  entries: z.array(z.unknown()).min(1).max(4096),
})
const entrySchema = z.strictObject({
  absolute: positive,
  season: positive,
  episode: positive,
  tmdbEpisodeId: positive,
  sourceNote: z.string().trim().min(1).max(500),
})
const releaseTitleSample = z.string().trim().min(1).max(500)
const confirmation = z.object({
  releaseTitle: releaseTitleSample,
  season: positive,
  episode: positive,
})
const seriesRuleBase = ruleSchema.pick({
  tmdbSeriesId: true,
  alias: true,
  releaseGroup: true,
  numberWidth: true,
})
const tmdbRuleSchema = seriesRuleBase.extend({
  groupId: tmdbEpisodeGroupId,
  confirmedThrough: positive.max(4096),
  prefix: z.string().regex(/^[a-f\d]{64}$/),
  confirmation: confirmation.optional(),
})
const customRuleSchema = seriesRuleBase.extend({
  groupId: z.literal('custom'),
  confirmedThrough: positive.max(4096),
  confirmation,
  tmdbEpisodeId: positive,
  observed: z
    .object({
      through: positive.max(4096),
      prefix: z.string().regex(/^[a-f\d]{64}$/),
    })
    .optional(),
})
const seriesRuleSchema = z.union([customRuleSchema, tmdbRuleSchema])
type SeriesRule = z.infer<typeof seriesRuleSchema>
type TmdbRule = z.infer<typeof tmdbRuleSchema>
type CustomRule = z.infer<typeof customRuleSchema>
const SERIES_RULES = 'follow.absolute_numbering'
const MAX_RULES = 512
const seriesRulesSchema = z.array(seriesRuleSchema).max(MAX_RULES)
const GROUP_RETRY_MS = 60_000

const scopeFields = z.object({
  alias: ruleSchema.shape.alias,
  releaseGroup: ruleSchema.shape.releaseGroup,
})
const readableNumber = positive.optional().catch(undefined)
const entryKeys = z.object({
  absolute: readableNumber,
  season: readableNumber,
  episode: readableNumber,
  tmdbEpisodeId: readableNumber,
})

interface Entry extends AnimeEpisodeProof {
  tmdbSeriesId: number
  alias: string
  normalizedAlias: string
  group: string
  numberWidth: number
}

type EntryLookup = { entry: Entry } | { error: string }

interface AnimeMap {
  entries: Entry[]
  byScope: Map<string, Map<number, Entry>>
  byRevision: Map<string, Entry>
  errors: string[]
}

function emptyMap(errors: string[] = []): AnimeMap {
  return { entries: [], byScope: new Map(), byRevision: new Map(), errors }
}

let animeMap = emptyMap()

const groupKey = (name: string) => name.trim().normalize('NFC').toLowerCase()
function scopeKey(alias: string, group: string) {
  return JSON.stringify([alias, group])
}
function keyOfEpisode(episode: { season: number, episode: number }) {
  return `S${episode.season}E${episode.episode}`
}

function duplicates<T>(
  items: readonly T[],
  keyOf: (item: T) => string | number | undefined,
) {
  const seen = new Set<string | number>()
  const repeated = new Set<string | number>()
  for (const item of items) {
    const key = keyOf(item)
    if (key === undefined)
      continue
    if (seen.has(key))
      repeated.add(key)
    seen.add(key)
  }
  return repeated
}

export function parseAnimeMap(value: unknown): AnimeMap {
  const metadata = metadataSchema.safeParse(value)
  if (!metadata.success)
    return emptyMap(['Invalid anime map format or schemaVersion'])

  const result = emptyMap()
  // Ошибка в другом поле не снимает конфликт с уже объявленной схемой.
  const duplicateScopes = duplicates(metadata.data.rules, (data) => {
    const parsed = scopeFields.safeParse(data)
    if (!parsed.success)
      return
    const alias = normalizeTitle(parsed.data.alias)
    if (alias)
      return scopeKey(alias, groupKey(parsed.data.releaseGroup))
  })
  const rules = metadata.data.rules.flatMap((data, i) => {
    const parsed = ruleSchema.safeParse(data)
    if (!parsed.success || !normalizeTitle(parsed.data.alias)) {
      result.errors.push(`Invalid anime map rule ${i + 1}`)
      return []
    }
    const rule = parsed.data
    const normalizedAlias = normalizeTitle(rule.alias)
    const group = groupKey(rule.releaseGroup)
    return [
      {
        ...rule,
        index: i + 1,
        normalizedAlias,
        group,
        scope: scopeKey(normalizedAlias, group),
      },
    ]
  })
  for (const rule of rules) {
    if (duplicateScopes.has(rule.scope)) {
      result.errors.push(
        `Duplicate alias and group in anime map rule ${rule.index}`,
      )
      continue
    }

    const rows = rule.entries.flatMap((data, i) => {
      const row = entrySchema.safeParse(data)
      if (!row.success) {
        result.errors.push(
          `Invalid anime map entry ${i + 1} in rule ${rule.index}`,
        )
        return []
      }
      return [row.data]
    })
    const declared = rule.entries.flatMap((data) => {
      const parsed = entryKeys.safeParse(data)
      return parsed.success ? [parsed.data] : []
    })
    const repeatedAbsolute = duplicates(declared, row => row.absolute)
    const repeatedEpisode = duplicates(declared, ({ season, episode }) =>
      season !== undefined && episode !== undefined
        ? keyOfEpisode({ season, episode })
        : undefined)
    const repeatedTmdbId = duplicates(declared, row => row.tmdbEpisodeId)
    const scope = new Map<number, Entry>()
    for (const {
      absolute,
      season,
      episode,
      tmdbEpisodeId,
      sourceNote,
    } of rows) {
      if (
        repeatedAbsolute.has(absolute)
        || repeatedEpisode.has(keyOfEpisode({ season, episode }))
        || repeatedTmdbId.has(tmdbEpisodeId)
      ) {
        result.errors.push(
          `Conflicting absolute number ${absolute} in rule ${rule.index}`,
        )
        continue
      }
      const entry = makeEntry(
        rule,
        absolute,
        { season, episode, tmdbEpisodeId },
        sourceNote,
      )
      scope.set(absolute, entry)
      result.byRevision.set(entry.revision, entry)
      result.entries.push(entry)
    }
    result.byScope.set(rule.scope, scope)
  }

  return result
}

function makeEntry(
  rule: Pick<SeriesRule, 'tmdbSeriesId' | 'alias' | 'numberWidth'> & {
    group: string
    normalizedAlias: string
  },
  absolute: number,
  { season, episode, tmdbEpisodeId }: TmdbAbsoluteEpisode,
  evidence: string,
): Entry {
  const { alias, group, normalizedAlias, numberWidth, tmdbSeriesId } = rule
  const titleId = `tmdb:tv:${tmdbSeriesId}`
  const revision = digest([
    titleId,
    numberWidth,
    normalizedAlias,
    group,
    absolute,
    season,
    episode,
    tmdbEpisodeId,
    evidence,
  ])
  return {
    revision,
    titleId,
    absolute,
    season,
    episode,
    tmdbEpisodeId,
    alias,
    group,
    normalizedAlias,
    numberWidth,
    tmdbSeriesId,
  }
}

function digest(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

function rulesForSeries() {
  return (
    seriesRulesSchema.safeParse(getSetting<unknown>(SERIES_RULES) ?? []).data
    ?? []
  )
}

function seriesRule(titleId: string) {
  return rulesForSeries().find(
    rule => titleId === `tmdb:tv:${rule.tmdbSeriesId}`,
  )
}

function ruleScope(rule: SeriesRule) {
  return scopeKey(normalizeTitle(rule.alias), groupKey(rule.releaseGroup))
}

interface SeriesMap {
  signature: string
  rowsHash?: string
  retryAt?: number
  missing?: true
  map: AnimeMap
}

const seriesMaps = new Map<string, SeriesMap>()
const loading = new Map<string, Promise<SeriesMap>>()

function immutableCustomRule({
  observed: _observed,
  ...immutable
}: CustomRule) {
  return immutable
}

function seriesRuleRevision(rule: SeriesRule) {
  return digest(isCustomRule(rule) ? immutableCustomRule(rule) : rule)
}

// Изменение подписи и появление новых эпизодов не инвалидируют существующие привязки.
function seriesRuleSignature(saved: SeriesRule) {
  if (isCustomRule(saved)) {
    const {
      tmdbSeriesId,
      alias,
      releaseGroup,
      numberWidth,
      confirmedThrough,
      tmdbEpisodeId,
      confirmation,
    } = saved
    return digest([
      'custom',
      tmdbSeriesId,
      alias,
      releaseGroup,
      numberWidth,
      confirmedThrough,
      tmdbEpisodeId,
      confirmation.season,
      confirmation.episode,
    ])
  }
  const { confirmation: _confirmation, ...rule } = saved
  return digest(rule)
}

function isCustomRule(rule: SeriesRule): rule is CustomRule {
  return rule.groupId === 'custom'
}

function confirmedPrefixMatches(rule: TmdbRule, rows: TmdbAbsoluteEpisode[]) {
  return (
    rows.length >= rule.confirmedThrough
    && digest(rows.slice(0, rule.confirmedThrough)) === rule.prefix
  )
}

function customPrefixMatches(rule: CustomRule, rows: TmdbAbsoluteEpisode[]) {
  const anchor = rows[0]
  return (
    anchor?.season === rule.confirmation.season
    && anchor.episode === rule.confirmation.episode
    && anchor.tmdbEpisodeId === rule.tmdbEpisodeId
    && (!rule.observed
      || (rows.length >= rule.observed.through
        && digest(rows.slice(0, rule.observed.through)) === rule.observed.prefix))
  )
}

function currentSeriesMap(rule: SeriesRule) {
  const snapshot = seriesMaps.get(`tmdb:tv:${rule.tmdbSeriesId}`)
  return snapshot?.signature === seriesRuleSignature(rule)
    ? snapshot
    : undefined
}

function mapOf(
  rule: SeriesRule,
  rows: TmdbAbsoluteEpisode[],
  signature: string,
): SeriesMap {
  const map = emptyMap()
  const custom = isCustomRule(rule)
  if (
    custom
      ? customPrefixMatches(rule, rows)
      : confirmedPrefixMatches(rule, rows)
  ) {
    const group = groupKey(rule.releaseGroup)
    const normalizedAlias = normalizeTitle(rule.alias)
    const scope = new Map<number, Entry>()
    for (const [index, row] of rows.entries()) {
      const entry = makeEntry(
        { ...rule, group, normalizedAlias },
        index + (custom ? rule.confirmedThrough : 1),
        row,
        signature,
      )
      scope.set(entry.absolute, entry)
      map.byRevision.set(entry.revision, entry)
      map.entries.push(entry)
    }
    map.byScope.set(ruleScope(rule), scope)
  }
  return { signature, rowsHash: digest(rows), map }
}

export function savedAnimeOrderSummary(titleId: string) {
  const rule = seriesRule(titleId)
  if (!rule)
    return null
  return {
    mode: isCustomRule(rule) ? ('custom' as const) : ('tmdb' as const),
    releaseGroup: rule.releaseGroup,
  }
}

export async function savedAnimeOrder(titleId: string) {
  const rule = seriesRule(titleId)
  if (!rule) {
    return {
      savedOrderId: null,
      releaseGroup: null,
      revision: null,
      confirmation: null,
    }
  }
  if (isCustomRule(rule) || rule.confirmation) {
    return {
      savedOrderId: rule.groupId,
      releaseGroup: rule.releaseGroup,
      revision: seriesRuleRevision(rule),
      confirmation: rule.confirmation
        ? { ...rule.confirmation, absolute: rule.confirmedThrough }
        : null,
    }
  }

  // Старые правила сохранили номер и отпечаток порядка, но не имя исходного выпуска.
  const rows = await loadTmdbAbsoluteGroup(
    rule.tmdbSeriesId,
    rule.groupId,
  ).catch(() => [])
  const latest = seriesRule(titleId)
  if (!latest || seriesRuleSignature(latest) !== seriesRuleSignature(rule)) {
    return {
      savedOrderId: latest?.groupId ?? null,
      releaseGroup: latest?.releaseGroup ?? null,
      revision: latest ? seriesRuleRevision(latest) : null,
      confirmation: latest?.confirmation
        ? { ...latest.confirmation, absolute: latest.confirmedThrough }
        : null,
    }
  }
  const anchor = confirmedPrefixMatches(rule, rows)
    ? rows[rule.confirmedThrough - 1]
    : undefined
  const number = String(rule.confirmedThrough).padStart(rule.numberWidth, '0')
  return {
    savedOrderId: rule.groupId,
    releaseGroup: latest.releaseGroup,
    revision: seriesRuleRevision(latest),
    confirmation: latest.confirmation
      ? { ...latest.confirmation, absolute: latest.confirmedThrough }
      : anchor
        ? {
            releaseTitle: `[${rule.releaseGroup}] ${rule.alias} - ${number}`,
            absolute: rule.confirmedThrough,
            season: anchor.season,
            episode: anchor.episode,
          }
        : null,
  }
}

export function hasConfiguredAnimeNumbering(titleId: string) {
  return !!seriesRule(titleId)
}

export function hasAnimeNumbering(titleId: string) {
  return (
    hasConfiguredAnimeNumbering(titleId)
    || animeMap.entries.some(entry => entry.titleId === titleId)
  )
}

/** A pending candidate can be read after a restart, before the next search pass. */
export async function refreshAnimeNumbering(titleId: string) {
  const rule = seriesRule(titleId)
  if (!rule)
    return 'ready'

  const signature = seriesRuleSignature(rule)
  const current = currentSeriesMap(rule)
  if (current?.retryAt && current.retryAt > Date.now())
    return current.missing ? 'ready' : 'unavailable'

  let pending = loading.get(signature)
  if (!pending) {
    const rows = isCustomRule(rule)
      ? loadCustomOrderRows(rule.tmdbSeriesId, {
          ...rule.confirmation,
          tmdbEpisodeId: rule.tmdbEpisodeId,
        })
      : loadTmdbAbsoluteGroup(rule.tmdbSeriesId, rule.groupId)
    pending = rows.then(
      rows =>
        current?.rowsHash === digest(rows)
          ? current
          : mapOf(rule, rows, signature),
      (error: unknown) => ({
        signature,
        map: emptyMap(),
        ...(error instanceof TmdbError && error.kind === 'not_found'
          ? { missing: true as const }
          : {}),
        retryAt:
          Date.now()
          + (error instanceof TmdbError
            ? (error.retryAfterMs ?? GROUP_RETRY_MS)
            : GROUP_RETRY_MS),
      }),
    )
    loading.set(signature, pending)
  }

  const snapshot = await pending
  loading.delete(signature)
  const latest = seriesRule(titleId)
  if (!latest || seriesRuleSignature(latest) !== signature)
    return 'unavailable'
  if (
    isCustomRule(latest)
    && snapshot.rowsHash
    && snapshot.map.entries.length > (latest.observed?.through ?? 0)
  ) {
    const observed = {
      through: snapshot.map.entries.length,
      prefix: snapshot.rowsHash,
    }
    setSetting(
      SERIES_RULES,
      rulesForSeries().map(item =>
        item.tmdbSeriesId === latest.tmdbSeriesId
          ? { ...latest, observed }
          : item,
      ),
    )
  }
  if (!seriesMaps.has(titleId) && seriesMaps.size >= MAX_RULES)
    seriesMaps.delete(seriesMaps.keys().next().value!)
  seriesMaps.set(titleId, snapshot)
  return snapshot.retryAt && !snapshot.missing ? 'unavailable' : 'ready'
}

function activeMap(titleId: string) {
  const rule = seriesRule(titleId)
  return rule ? (currentSeriesMap(rule)?.map ?? emptyMap()) : animeMap
}

export function validAnimeListing(parsed: ParsedRelease) {
  return (
    classifyEpisodeNumbering(parsed) === 'absolute'
    && parsed.absolute
    && parsed.absolute.from === parsed.absolute.to
    && !!parsed.group
  )
}

type AnimeOrderMismatchCode
  = | 'title_mismatch'
    | 'no_release_group'
    | 'invalid_numbering'
    | 'number_out_of_order'

interface AnimeOrderError {
  entry?: never
  error: string
  reason: 'unavailable' | 'conflict' | 'mismatch'
  code?: AnimeOrderMismatchCode
}
type AnimeOrderConfiguration
  = | { entry: Entry, error?: never, reason?: never, code?: never }
    | AnimeOrderError

interface ExpectedAnimeOrder {
  season: number
  episode: number
  tmdbEpisodeId?: number
  revision?: string | null
}

function sampleErrorCode(
  parsed: ParsedRelease,
): AnimeOrderMismatchCode | undefined {
  if (
    classifyEpisodeNumbering(parsed) !== 'absolute'
    || !parsed.absolute
    || parsed.absolute.from !== parsed.absolute.to
  ) {
    return 'invalid_numbering'
  }
  if (!parsed.group)
    return 'no_release_group'
  return undefined
}

function orderSample(parsed: ParsedRelease, aliases: readonly string[]) {
  const releaseTitle = releaseTitleSample.safeParse(parsed.raw)
  if (!releaseTitle.success || !validAnimeListing(parsed))
    return undefined
  const alias = aliases.find(value =>
    parsedAliases(parsed).includes(normalizeTitle(value)),
  )
  if (!alias || parsed.absolute!.from > 4096)
    return undefined
  const confirmedThrough = parsed.absolute!.from
  const widths = [...parsed.raw.matchAll(/[-–—]\s*(\d+)/g)]
  const width
    = widths.findLast(match => Number(match[1]) === confirmedThrough)?.[1]
      ?.length ?? 1
  return {
    alias,
    releaseGroup: parsed.group!,
    numberWidth: Math.min(width, 9),
    confirmedThrough,
    releaseTitle: releaseTitle.data,
  }
}

async function inspectAnimeOrder(
  tmdbSeriesId: number,
  groupId: string,
  parsed: ParsedRelease,
  aliases: readonly string[],
) {
  const sample = orderSample(parsed, aliases)
  if (!tmdbEpisodeGroupId.safeParse(groupId).success || !sample) {
    return {
      error:
        'Use an Absolute group ID and a grouped release with one absolute episode number',
      reason: 'mismatch' as const,
      code: sampleErrorCode(parsed),
    }
  }
  const { alias, releaseGroup, confirmedThrough, numberWidth, releaseTitle }
    = sample
  let rows: TmdbAbsoluteEpisode[]
  try {
    const groups = await listTmdbAbsoluteGroups(tmdbSeriesId)
    if (!groups.some(group => group.id === groupId)) {
      return {
        error: 'This Absolute order is not listed for the series in TMDB',
        reason: 'mismatch' as const,
      }
    }
    rows = await loadTmdbAbsoluteGroup(tmdbSeriesId, groupId)
  }
  catch {
    return {
      error: 'TMDB could not load the Absolute order',
      reason: 'unavailable' as const,
    }
  }
  const anchor = rows[confirmedThrough - 1]
  if (!anchor) {
    return {
      error: 'The sample number is missing from this Absolute order',
      reason: 'mismatch' as const,
      code: 'number_out_of_order' as const,
    }
  }

  let episode
  try {
    episode = await canonicalTmdbEpisode(
      tmdbSeriesId,
      anchor.season,
      anchor.episode,
      'en-US',
      anchor.tmdbEpisodeId,
      false,
    )
  }
  catch {
    return {
      error: 'TMDB could not verify the canonical episode',
      reason: 'unavailable' as const,
    }
  }
  if (!episode) {
    return {
      error: 'TMDB could not verify the canonical episode',
      reason: 'mismatch' as const,
    }
  }

  const rule: TmdbRule = {
    tmdbSeriesId,
    alias,
    releaseGroup,
    numberWidth,
    groupId,
    confirmedThrough,
    prefix: digest(rows.slice(0, confirmedThrough)),
    confirmation: {
      releaseTitle,
      season: anchor.season,
      episode: anchor.episode,
    },
  }
  const entry = makeEntry(
    {
      ...rule,
      group: groupKey(rule.releaseGroup),
      normalizedAlias: normalizeTitle(alias),
    },
    confirmedThrough,
    anchor,
    seriesRuleSignature(rule),
  )
  return { rule, entry, episode }
}

export async function configureAnimeNumbering(
  tmdbSeriesId: number,
  groupId: string,
  parsed: ParsedRelease,
  aliases: readonly string[],
  expected: ExpectedAnimeOrder,
  legacy = animeMap,
): Promise<AnimeOrderConfiguration> {
  const resolved = await inspectAnimeOrder(
    tmdbSeriesId,
    groupId,
    parsed,
    aliases,
  )
  if (!resolved.entry) {
    return {
      error: resolved.error,
      reason: resolved.reason,
      code: 'code' in resolved ? resolved.code : undefined,
    }
  }
  const { entry, rule } = resolved
  if (
    entry.season !== expected.season
    || entry.episode !== expected.episode
    || (expected.tmdbEpisodeId !== undefined
      && entry.tmdbEpisodeId !== expected.tmdbEpisodeId)
  ) {
    return {
      error:
        'The sample number does not point to the confirmed TMDB episode in this order',
      reason: 'mismatch',
    }
  }
  return persistOrder(rule, entry, expected.revision, legacy)
}

function persistOrder(
  rule: SeriesRule,
  entry: Entry,
  revision: string | null | undefined,
  legacy = animeMap,
): AnimeOrderConfiguration {
  return getDb().transaction(
    () => {
      const { tmdbSeriesId } = rule
      const stored = rulesForSeries()
      const current = stored.find(item => item.tmdbSeriesId === tmdbSeriesId)
      if (
        revision !== undefined
        && revision !== (current ? seriesRuleRevision(current) : null)
      ) {
        return {
          error: 'The episode order was changed while it was open',
          reason: 'conflict',
        }
      }
      const rules = stored.filter(item => item.tmdbSeriesId !== tmdbSeriesId)
      const scope = ruleScope(rule)
      if (
        rules.some(item => ruleScope(item) === scope)
        || [...(legacy.byScope.get(scope)?.values() ?? [])].some(
          item => item.tmdbSeriesId !== tmdbSeriesId,
        )
      ) {
        return {
          error:
            'This release alias and group are already assigned to another series',
          reason: 'conflict' as const,
        }
      }
      if (rules.length >= MAX_RULES) {
        return {
          error: 'Too many series with Absolute numbering configured',
          reason: 'conflict' as const,
        }
      }
      const saved
        = current
          && isCustomRule(current)
          && isCustomRule(rule)
          && seriesRuleSignature(current) === seriesRuleSignature(rule)
          ? { ...rule, observed: current.observed }
          : rule
      setSetting(SERIES_RULES, [...rules, saved])
      clearAnimeRejections(entry.titleId)
      seriesMaps.delete(entry.titleId)
      return { entry }
    },
    { behavior: 'immediate' },
  )
}

async function parsedOrderSample(tmdbSeriesId: number, releaseTitle: string) {
  const titleId = `tmdb:tv:${tmdbSeriesId}`
  const identity = await getTitleIdentity(titleId).catch(() => undefined)
  if (!identity) {
    return {
      error: 'TMDB could not confirm the series',
      reason: 'unavailable' as const,
    }
  }

  const aliases = previewTitleAliases(titleId, identity).map(
    alias => alias.value,
  )
  const parsed = parseRelease(releaseTitle)
  if (
    matchTitle(parsed, {
      aliases,
      kind: 'series',
      year: identity.year,
      endYear: identity.endYear,
      seasonYears: identity.seasonYears,
    }).confidence !== 'high'
  ) {
    return {
      error: 'Release title does not match the TMDB series confidently',
      reason: 'mismatch' as const,
      code: 'title_mismatch' as const,
    }
  }
  return { parsed, aliases }
}

async function inspectCustomOrder(
  tmdbSeriesId: number,
  parsed: ParsedRelease,
  aliases: readonly string[],
  selected?: Pick<ExpectedAnimeOrder, 'season' | 'episode'>,
) {
  const sample = orderSample(parsed, aliases)
  if (!sample || !selected) {
    return {
      error: 'A grouped release and a canonical episode are required',
      reason: 'mismatch' as const,
      code: !sample ? sampleErrorCode(parsed) : undefined,
    }
  }
  const { alias, releaseGroup, numberWidth, confirmedThrough, releaseTitle }
    = sample
  const { season, episode: episodeNumber } = selected
  let episode
  try {
    episode = await canonicalTmdbEpisode(
      tmdbSeriesId,
      season,
      episodeNumber,
      'en-US',
      undefined,
      false,
    )
  }
  catch (error) {
    return {
      error: 'TMDB could not verify the canonical episode',
      reason:
        error instanceof TmdbError && error.kind === 'not_found'
          ? ('mismatch' as const)
          : ('unavailable' as const),
    }
  }
  if (!episode?.id || !positive.safeParse(episode.id).success) {
    return {
      error: 'TMDB could not verify the canonical episode',
      reason: 'mismatch' as const,
    }
  }
  const rule: CustomRule = {
    groupId: 'custom',
    tmdbSeriesId,
    alias,
    releaseGroup,
    numberWidth,
    confirmedThrough,
    confirmation: { releaseTitle, season, episode: episodeNumber },
    tmdbEpisodeId: episode.id,
  }
  const row = { season, episode: episodeNumber, tmdbEpisodeId: episode.id }
  const entry = makeEntry(
    {
      ...rule,
      group: groupKey(releaseGroup),
      normalizedAlias: normalizeTitle(alias),
    },
    confirmedThrough,
    row,
    seriesRuleSignature(rule),
  )
  return { rule, entry, episode }
}

export async function previewFollowAnimeOrder(
  tmdbSeriesId: number,
  groupId: string,
  releaseTitle: string,
  selected?: Pick<ExpectedAnimeOrder, 'season' | 'episode'>,
) {
  const sample = await parsedOrderSample(tmdbSeriesId, releaseTitle)
  if (!sample.parsed) {
    return {
      error: sample.error,
      reason: sample.reason,
      code: 'code' in sample ? sample.code : undefined,
    }
  }
  const resolved
    = groupId === 'custom'
      ? await inspectCustomOrder(
          tmdbSeriesId,
          sample.parsed,
          sample.aliases,
          selected,
        )
      : await inspectAnimeOrder(
          tmdbSeriesId,
          groupId,
          sample.parsed,
          sample.aliases,
        )
  if (!resolved.entry) {
    return {
      error: resolved.error,
      reason: resolved.reason,
      code: 'code' in resolved ? resolved.code : undefined,
    }
  }

  const { absolute, season, episode, tmdbEpisodeId } = resolved.entry
  return {
    example: {
      groupId,
      releaseGroup: resolved.rule.releaseGroup,
      absolute,
      season,
      episode,
      tmdbEpisodeId,
      name: resolved.episode.name ?? '',
      airDate: resolved.episode.air_date || null,
    },
  }
}

export async function saveFollowAnimeOrder(
  tmdbSeriesId: number,
  groupId: string,
  releaseTitle: string,
  expected: ExpectedAnimeOrder,
): Promise<AnimeOrderConfiguration> {
  const sample = await parsedOrderSample(tmdbSeriesId, releaseTitle)
  if (!sample.parsed) {
    return {
      error: sample.error,
      reason: sample.reason,
      code: 'code' in sample ? sample.code : undefined,
    }
  }
  if (groupId === 'custom') {
    const resolved = await inspectCustomOrder(
      tmdbSeriesId,
      sample.parsed,
      sample.aliases,
      expected,
    )
    if (!resolved.entry) {
      return {
        error: resolved.error,
        reason: resolved.reason,
        code: 'code' in resolved ? resolved.code : undefined,
      }
    }
    if (resolved.entry.tmdbEpisodeId !== expected.tmdbEpisodeId)
      return { error: 'The selected TMDB episode changed', reason: 'mismatch' }
    return persistOrder(resolved.rule, resolved.entry, expected.revision)
  }
  return configureAnimeNumbering(
    tmdbSeriesId,
    groupId,
    sample.parsed,
    sample.aliases,
    expected,
  )
}

export function removeAnimeNumbering(tmdbSeriesId: number) {
  return getDb().transaction(
    () => {
      const all = rulesForSeries()
      const rules = all.filter(item => item.tmdbSeriesId !== tmdbSeriesId)
      if (rules.length === all.length)
        return false
      setSetting(SERIES_RULES, rules)
      const titleId = `tmdb:tv:${tmdbSeriesId}`
      clearAnimeRejections(titleId)
      seriesMaps.delete(titleId)
      return true
    },
    { behavior: 'immediate' },
  )
}

function clearAnimeRejections(titleId: string) {
  const db = getDb()
  const followIds = db
    .select({ id: follows.id })
    .from(follows)
    .where(eq(follows.titleId, titleId))
  db.delete(followAnimeRejections)
    .where(inArray(followAnimeRejections.followId, followIds))
    .run()
}

export function readAnimeMap(dataDir: string): AnimeMap {
  const path = join(dataDir, FILE_NAME)
  try {
    const stat = statSync(path)
    if (!stat.isFile() || stat.size > MAX_BYTES)
      return emptyMap(['Anime map must be a file no larger than 1 MiB'])
    return parseAnimeMap(JSON.parse(readFileSync(path, 'utf8')))
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      return emptyMap()
    return emptyMap(['Could not read anime-episode-map.json as JSON'])
  }
}

export function installAnimeMap(dataDir: string) {
  animeMap = readAnimeMap(dataDir)
  seriesMaps.clear()
  if (animeMap.errors.length) {
    logFor('catalog').warn(
      {
        rejected: animeMap.errors.length,
        errors: animeMap.errors.slice(0, 20),
      },
      'Anime episode map contains invalid entries',
    )
  }
}

export function animeEntriesFor(titleId: string) {
  return activeMap(titleId).entries.filter(
    entry => entry.titleId === titleId,
  )
}

export function matchingAnimeEntries(
  titleId: string,
  aliases: readonly string[],
  map = activeMap(titleId),
) {
  const known = new Set(aliases.map(normalizeTitle))
  return map.entries.filter(
    entry => entry.titleId === titleId && known.has(entry.normalizedAlias),
  )
}

function parsedAliases(parsed: ParsedRelease) {
  const { ru, orig, translit, alt } = parsed.titles
  return [ru, orig, translit, ...(alt ?? [])]
    .filter((name): name is string => !!name)
    .map(normalizeTitle)
}

export function animeEntry(
  titleId: string,
  parsed: ParsedRelease,
  aliases: readonly string[],
  map = activeMap(titleId),
): EntryLookup {
  if (!validAnimeListing(parsed)) {
    return { error: 'Use a grouped release with one absolute episode number' }
  }
  const normalized = parsedAliases(parsed)
  const known = new Set(aliases.map(normalizeTitle))
  const group = groupKey(parsed.group!)
  const scopes = new Set(normalized.map(alias => scopeKey(alias, group)))
  if (
    rulesForSeries().some(
      rule =>
        scopes.has(ruleScope(rule))
        && titleId !== `tmdb:tv:${rule.tmdbSeriesId}`,
    )
  ) {
    return {
      error: 'Release alias and group also identify another configured series',
    }
  }
  const candidates = [...scopes].flatMap((scope) => {
    const entry = map.byScope.get(scope)?.get(parsed.absolute!.from)
    return entry ? [entry] : []
  })
  const entry = candidates[0]
  if (
    candidates.length !== 1
    || !entry
    || entry.titleId !== titleId
    || !known.has(entry.normalizedAlias)
  ) {
    return {
      error: 'No unambiguous map entry for this title, group and number',
    }
  }

  return { entry }
}

export async function checkAnimeTmdb(
  entry: AnimeEpisodeProof,
  allowStale = !hasConfiguredAnimeNumbering(entry.titleId),
) {
  try {
    const dm = Number(entry.titleId.slice('tmdb:tv:'.length))
    return (await tmdbEpisodeExists(
      dm,
      entry.season,
      entry.episode,
      'en-US',
      entry.tmdbEpisodeId,
      allowStale,
    ))
      ? 'verified'
      : 'mismatch'
  }
  catch {
    return 'unavailable'
  }
}

export function animeProof(entry: AnimeEpisodeProof): AnimeEpisodeProof {
  const { titleId, absolute, season, episode, tmdbEpisodeId, revision } = entry
  return { titleId, absolute, season, episode, tmdbEpisodeId, revision }
}

export function currentAnimeEntry(proof: AnimeEpisodeProof) {
  const entry = activeMap(proof.titleId).byRevision.get(proof.revision)
  return entry
    && entry.titleId === proof.titleId
    && entry.absolute === proof.absolute
    && entry.season === proof.season
    && entry.episode === proof.episode
    && entry.tmdbEpisodeId === proof.tmdbEpisodeId
    ? entry
    : undefined
}

/** A bare number can also be the local ordinal in another regular season. */
export function overlapsAnimeSeason(
  proof: AnimeEpisodeProof,
  counts?: Record<number, number>,
  entries = animeEntriesFor(proof.titleId),
) {
  return (
    entries.some(
      row =>
        row.season > 0
        && row.season !== proof.season
        && row.episode === proof.absolute,
    )
    || Object.entries(counts ?? {}).some(
      ([season, count]) =>
        Number(season) > 0
        && Number(season) !== proof.season
        && count >= proof.absolute,
    )
  )
}

export async function checkAnimeMapping(proof: AnimeEpisodeProof) {
  if ((await refreshAnimeNumbering(proof.titleId)) === 'unavailable')
    return 'unavailable'
  if (!currentAnimeEntry(proof))
    return 'mismatch'
  const identity
    = peekTitleIdentity(proof.titleId)
      ?? (await getTitleIdentity(proof.titleId).catch(() => undefined))
  if (!identity)
    return 'unavailable'
  return overlapsAnimeSeason(proof, identity.episodeCounts)
    ? 'mismatch'
    : 'verified'
}

function conflictsWithEpisode(parsed: ParsedRelease, entry: Entry) {
  const names = parsedAliases(parsed)
  return (
    hasAlternativeEpisodeMarkers(parsed.raw)
    || classifyEpisodeNumbering(parsed) === 'ambiguous'
    || (parsed.group !== undefined && groupKey(parsed.group) !== entry.group)
    || parsed.seasons.some(season => season !== entry.season)
    || (!!parsed.episodes
      && (parsed.episodes.unit !== 'episode'
        || parsed.episodes.from !== entry.episode
        || parsed.episodes.to !== entry.episode))
      || (!!parsed.absolute
        && (parsed.absolute.from !== entry.absolute
          || parsed.absolute.to !== entry.absolute))
        || (names.length > 0 && !names.includes(entry.normalizedAlias))
  )
}

/** Номер определяется исключительно в basename; классификация исключает явно названные extras. */
export function animeVideoIndex(
  files: TorrentFileEntry[],
  proof: AnimeEpisodeProof,
) {
  const entry = currentAnimeEntry(proof)
  if (!entry)
    return undefined
  // Равный размер исключает предположение, что маленькое второе видео — sample.
  const real = files.flatMap((file, index) =>
    !file.padding ? [{ ...file, index }] : [],
  )
  const videos = matchFiles(
    real.map(file => ({ path: file.path, size: 1 })),
  ).flatMap((item, index) => (item.kind === 'video' ? [real[index]!] : []))
  const file = videos[0]
  if (videos.length !== 1 || !file || file.size === 0)
    return undefined

  const parts = file.path.replaceAll('\\', '/').split('/').filter(Boolean)
  const name = parts.pop()!
  const parsed = parseRelease(name.slice(0, -extname(name).length))
  if (conflictsWithEpisode(parsed, entry))
    return undefined
  for (const part of parts) {
    const directory = parseRelease(part)
    if (
      hasAlternativeEpisodeMarkers(part)
      || ((directory.absolute
        || directory.seasons.length
        || directory.episodes
        || directory.group)
      && conflictsWithEpisode(directory, entry))
    ) {
      return undefined
    }
  }

  const numbering = classifyEpisodeNumbering(parsed)
  if (numbering === 'absolute') {
    return parsed.absolute?.from === entry.absolute
      && parsed.absolute.to === entry.absolute
      ? file.index
      : undefined
  }
  if (
    hasExplicitSeasonEpisode(parsed)
    && parsed.seasons.length === 1
    && parsed.seasons[0] === entry.season
    && parsed.episodes?.unit === 'episode'
    && parsed.episodes.from === entry.episode
    && parsed.episodes.to === entry.episode
  ) {
    return file.index
  }
  return undefined
}

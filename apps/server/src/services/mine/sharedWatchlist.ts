import type { Profile } from '../../db/schema.ts'
import type { TmdbMovie } from '../tmdb/types.ts'
import { createHmac, randomBytes } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { sharedWatchlistPermissions } from '../../db/schema.ts'
import { readMetaCacheBatchRows } from '../tmdb/cache.ts'
import {
  certificationAge,
  titleDetailsCacheKey,
} from '../tmdb/certification.ts'
import { parseCatalogId, posterUrl, toCatalogId } from '../tmdb/mappers.ts'
import { cancelPendingSharedWatchlistGrants } from './sharedWatchlistPending.ts'

const policyKey = randomBytes(32)

function direction(sourceProfileId: string, recipientProfileId: string) {
  return and(
    eq(sharedWatchlistPermissions.sourceProfileId, sourceProfileId),
    eq(sharedWatchlistPermissions.recipientProfileId, recipientProfileId),
  )
}

function revisionOf(source: Profile, recipient: Profile) {
  if (!source.pinHash)
    return undefined
  return getDb()
    .select({ revision: sharedWatchlistPermissions.revision })
    .from(sharedWatchlistPermissions)
    .where(direction(source.id, recipient.id))
    .get()
    ?.revision
}

export function sharedWatchlistPolicy(source: Profile, partner: Profile) {
  const outgoing = revisionOf(source, partner)
  const incoming = revisionOf(partner, source)
  const canGrant = !!source.pinHash && !outgoing
  const canRevoke = !!outgoing
  const needsPartnerPermission = !!partner.pinHash && !incoming
  const allowed = !canGrant && !needsPartnerPermission
  const policyVersion = allowed
    ? createHmac('sha256', policyKey)
        .update(
          JSON.stringify([
            source.id,
            partner.id,
            source.ageLimit,
            partner.ageLimit,
            outgoing,
            incoming,
          ]),
        )
        .digest('base64url')
    : undefined

  return {
    allowed,
    policyVersion,
    canGrant,
    canRevoke,
    needsPartnerPermission,
  }
}

export function grantSharedWatchlistPermission(
  sourceProfileId: string,
  recipientProfileId: string,
) {
  getDb()
    .insert(sharedWatchlistPermissions)
    .values({ sourceProfileId, recipientProfileId })
    .onConflictDoNothing()
    .run()
}

export function revokeSharedWatchlistPermission(
  sourceProfileId: string,
  recipientProfileId: string,
) {
  cancelPendingSharedWatchlistGrants({ sourceProfileId, recipientProfileId })
  getDb()
    .delete(sharedWatchlistPermissions)
    .where(direction(sourceProfileId, recipientProfileId))
    .run()
}

function movieOf(raw: string | undefined, id: number) {
  if (raw === undefined)
    return undefined
  try {
    const value: unknown = JSON.parse(raw)
    if (
      value
      && typeof value === 'object'
      && !Array.isArray(value)
      && 'id' in value
      && value.id === id
      && 'title' in value
      && typeof value.title === 'string'
      && value.title.trim()
      && !('content_ratings' in value)
      && (!('media_type' in value) || value.media_type === 'movie')
    ) {
      return value as TmdbMovie
    }
  }
  catch (error) {
    if (!(error instanceof SyntaxError))
      throw error
  }
  return undefined
}

function ageOf(movie?: TmdbMovie) {
  if (!movie)
    return undefined
  try {
    return certificationAge(movie)
  }
  catch (error) {
    if (!(error instanceof TypeError))
      throw error
    return undefined
  }
}

export function sharedWatchlistItems(
  source: Profile,
  partner: Profile,
  language: string,
) {
  const rows = getDb().all<{ id: string }>(sql`
    SELECT source.title_id AS id
    FROM profile_titles source
    JOIN profile_titles partner ON partner.profile_id = ${partner.id}
      AND partner.title_id = source.title_id
    WHERE source.profile_id = ${source.id}
      AND source.watchlist_at IS NOT NULL AND partner.watchlist_at IS NOT NULL
  `)
  const titles = rows.flatMap(({ id }) => {
    const ref = parseCatalogId(id)
    if (
      ref?.type !== 'movie'
      || !Number.isSafeInteger(ref.tmdbId)
      || ref.tmdbId <= 0
      || toCatalogId('movie', ref.tmdbId) !== id
    ) {
      return []
    }
    return [
      {
        id,
        tmdbId: ref.tmdbId,
        preferred: titleDetailsCacheKey(ref, language),
        ru: titleDetailsCacheKey(ref, 'ru-RU'),
        en: titleDetailsCacheKey(ref, 'en-US'),
      },
    ]
  })
  const keys = [
    ...new Set(titles.flatMap(({ preferred, ru, en }) => [preferred, ru, en])),
  ]
  const cache = new Map(
    readMetaCacheBatchRows(keys, Date.now()).map(({ key, json }) => [
      key,
      json,
    ]),
  )
  const limit = Math.min(
    source.ageLimit ?? Infinity,
    partner.ageLimit ?? Infinity,
  )
  const collator = new Intl.Collator(language)

  return titles
    .flatMap(({ id, tmdbId, preferred, ru, en }) => {
      if (Number.isFinite(limit)) {
        // Preserve presence of the higher-priority row even if it is malformed.
        const age = ageOf(movieOf(cache.get(ru) ?? cache.get(en), tmdbId))
        if (age === undefined || age >= limit)
          return []
      }

      const movie
        = movieOf(cache.get(preferred), tmdbId)
          ?? movieOf(cache.get(en), tmdbId)
          ?? movieOf(cache.get(ru), tmdbId)
      if (!movie)
        return []
      const date = movie.release_date
      const year
        = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? Number(date.slice(0, 4))
          : undefined
      const posterPath = movie.poster_path
      const poster
        = typeof posterPath === 'string'
          && /^\/[\w-]+\.(?:jpg|jpeg|png|webp)$/.test(posterPath)
          ? posterUrl(posterPath)
          : undefined
      return [{ id, tmdbId, title: movie.title.trim(), year, poster }]
    })
    .sort((a, b) => collator.compare(a.title, b.title) || a.tmdbId - b.tmdbId)
    .map(({ id, title, year, poster }) => ({ id, title, year, poster }))
}

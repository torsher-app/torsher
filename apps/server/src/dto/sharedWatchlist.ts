import { z } from 'zod'
import { tmdbLanguage } from './catalog.ts'
import { profilePin } from './profiles.ts'

const profileId = z.string().min(1).max(100)
export const sharedWatchlistActor = z.strictObject({
  expectedProfileId: profileId,
})
export const sharedWatchlistQuery = sharedWatchlistActor.extend({
  language: tmdbLanguage,
})
export const sharedWatchlistParams = z.strictObject({ partnerId: profileId })
export const sharedWatchlistGrant = sharedWatchlistActor
  .extend({ pin: profilePin })
  .meta({ id: 'sharedWatchlistGrant' })

export const sharedWatchlistProfiles = z
  .strictObject({
    profiles: z.array(
      z.strictObject({
        id: z.string(),
        name: z.string(),
        hasPin: z.boolean(),
      }),
    ),
    count: z.number().int().nonnegative().optional(),
    policyVersion: z.string().optional(),
  })
  .meta({ id: 'sharedWatchlistProfiles' })

export const sharedWatchlistAccess = z
  .strictObject({
    allowed: z.boolean(),
    policyVersion: z.string().optional(),
  })
  .meta({ id: 'sharedWatchlistAccess' })

export const sharedWatchlist = sharedWatchlistAccess
  .extend({
    canGrant: z.boolean(),
    canRevoke: z.boolean(),
    needsPartnerPermission: z.boolean(),
    items: z.array(
      z.strictObject({
        id: z.string(),
        title: z.string(),
        year: z.number().int().optional(),
        poster: z.string().optional(),
      }),
    ),
  })
  .meta({ id: 'sharedWatchlist' })

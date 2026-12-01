import { z } from 'zod'
import { tmdbLanguage } from './catalog.ts'

export const guestRequestTarget = z.object({
  titleId: z.string().min(1).max(100),
  season: z.number().int().min(1).max(9999).optional(),
  language: tmdbLanguage,
})

export const guestRequestParams = z.object({ id: z.uuid() })

export const guestRequest = z
  .object({
    id: z.uuid(),
    titleId: z.string(),
    title: z.string(),
    season: z.number().nullable(),
    episodes: z.array(z.number()),
    availableEpisodes: z.array(z.number()),
    state: z.enum([
      'pending',
      'approved',
      'declined',
      'cancelled',
      'fulfilled',
    ]),
    available: z.boolean(),
    createdAt: z.iso.datetime(),
    account: z.string().optional(),
    hasExistingDownload: z.boolean().optional(),
    problem: z.enum(['space', 'review', 'manual']).optional(),
  })
  .meta({ id: 'guestRequest' })

export const guestRequestList = z.object({ items: z.array(guestRequest) })

export const guestRequestDownload = z.object({
  torrentId: z.string().min(1).max(100),
  files: z.array(z.number().int().nonnegative()).min(1).max(500),
})

export const guestRequestStart = guestRequestDownload.extend({
  maxBytes: z.number().int().nonnegative(),
  folderId: z.string().min(1).max(100),
  targetRevision: z.string().regex(/^[a-f0-9]{64}$/),
})

export const guestRequestPreview = z.object({
  maxBytes: z.number().int().nonnegative(),
  folderId: z.string(),
  folderPath: z.string(),
  fullDownload: z.boolean(),
  targetRevision: z.string(),
})

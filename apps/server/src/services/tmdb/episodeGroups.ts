import { z } from 'zod'
import { withMetaCache } from './cache.ts'
import { tmdbGet } from './client.ts'

export const ABSOLUTE_GROUP_TTL_MS = 60 * 60 * 1000
const MAX_EPISODES = 4096
const positive = z.int().positive()
const order = z.int().nonnegative()
export const tmdbEpisodeGroupId = z.string().regex(/^[a-f\d]{24}$/i)

const summary = z.object({
  id: tmdbEpisodeGroupId,
  type: positive,
  name: z.string(),
})
const summaries = z.object({
  id: positive,
  results: z.array(summary).max(512),
})
const detail = z.object({
  id: tmdbEpisodeGroupId,
  type: positive,
  group_count: positive,
  episode_count: positive.max(MAX_EPISODES),
  groups: z
    .array(
      z.object({
        order,
        episodes: z
          .array(
            z.object({
              order,
              id: positive,
              show_id: positive,
              season_number: positive,
              episode_number: positive,
            }),
          )
          .min(1)
          .max(MAX_EPISODES),
      }),
    )
    .min(1)
    .max(MAX_EPISODES),
})

export async function listTmdbAbsoluteGroups(seriesId: number) {
  const response = summaries.parse(
    await tmdbGet<unknown>(`/tv/${seriesId}/episode_groups`, {}),
  )
  if (response.id !== seriesId)
    return []
  return response.results.filter(group => group.type === 2)
}

export interface TmdbAbsoluteEpisode {
  season: number
  episode: number
  tmdbEpisodeId: number
}

export function parseTmdbAbsoluteGroup(
  value: unknown,
  seriesId: number,
  groupId: string,
): TmdbAbsoluteEpisode[] {
  const result = detail.safeParse(value)
  if (!result.success)
    return []
  const group = result.data
  if (
    group.id !== groupId
    || group.type !== 2
    || group.group_count !== group.groups.length
  ) {
    return []
  }

  const groups = group.groups.sort((left, right) => left.order - right.order)
  const start = groups[0]!.order
  if (start > 1 || groups.some((part, index) => part.order !== start + index))
    return []

  const rows: TmdbAbsoluteEpisode[] = []
  const ids = new Set<number>()
  const coordinates = new Set<string>()
  for (const part of groups) {
    part.episodes.sort((left, right) => left.order - right.order)
    for (const [index, item] of part.episodes.entries()) {
      const key = `${item.season_number}:${item.episode_number}`
      if (
        item.order !== index
        || item.show_id !== seriesId
        || ids.has(item.id)
        || coordinates.has(key)
        || rows.length >= group.episode_count
      ) {
        return []
      }
      ids.add(item.id)
      coordinates.add(key)
      rows.push({
        season: item.season_number,
        episode: item.episode_number,
        tmdbEpisodeId: item.id,
      })
    }
  }
  return rows.length === group.episode_count ? rows : []
}

export function loadTmdbAbsoluteGroup(seriesId: number, groupId: string) {
  return withMetaCache(
    `tmdb:tv:${seriesId}:absolute:${groupId}:v1`,
    ABSOLUTE_GROUP_TTL_MS,
    async () =>
      parseTmdbAbsoluteGroup(
        await tmdbGet<unknown>(`/tv/episode_group/${groupId}`, {}),
        seriesId,
        groupId,
      ),
    false,
  )
}

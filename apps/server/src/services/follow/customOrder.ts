import type { TmdbAbsoluteEpisode } from '../tmdb/episodeGroups.ts'
import { canonicalTmdbSeason, canonicalTmdbSeasons } from '../tmdb/index.ts'

const MAX_EPISODES = 4096

export async function customOrderCatalog(
  tmdbSeriesId: number,
  selectedSeason?: number,
) {
  const seasons = (await canonicalTmdbSeasons(tmdbSeriesId)).filter(
    item => item.number <= 999,
  )
  const season
    = selectedSeason === undefined
      ? undefined
      : seasons.find(item => item.number === selectedSeason)
  const details
    = season && (await canonicalTmdbSeason(tmdbSeriesId, season.number))
  return {
    seasons: seasons.map(item => ({ number: item.number, name: item.name })),
    episodes:
      details && details.season_number === selectedSeason
        ? details.episodes
            .filter(
              item =>
                !!item.id
                && Number.isSafeInteger(item.id)
                && item.id > 0
                && Number.isSafeInteger(item.episode_number)
                && item.episode_number > 0
                && item.episode_number <= 9999,
            )
            .map(item => ({
              number: item.episode_number,
              name: item.name,
              airDate: item.air_date || null,
            }))
        : [],
  }
}

/** Contiguous regular episodes from the confirmed coordinate, without tracker data. */
export async function loadCustomOrderRows(
  tmdbSeriesId: number,
  anchor: TmdbAbsoluteEpisode,
) {
  const seasons = (await canonicalTmdbSeasons(tmdbSeriesId)).sort(
    (a, b) => a.number - b.number,
  )
  const rows: TmdbAbsoluteEpisode[] = []
  const ids = new Set<number>()
  let expectedSeason = anchor.season
  for (const season of seasons.filter(item => item.number >= anchor.season)) {
    if (season.number !== expectedSeason || season.episodeCount < 1)
      break
    const raw = await canonicalTmdbSeason(tmdbSeriesId, season.number)
    if (raw.season_number !== season.number)
      break
    const start = season.number === anchor.season ? anchor.episode : 1
    const episodes = raw.episodes
      .filter(item => item.episode_number >= start)
      .sort((a, b) => a.episode_number - b.episode_number)
    let expectedEpisode = start
    for (const episode of episodes) {
      const { id, episode_number: number } = episode
      if (
        number !== expectedEpisode
        || number > season.episodeCount
        || !id
        || !Number.isSafeInteger(id)
        || id < 1
        || ids.has(id)
        || (!rows.length && id !== anchor.tmdbEpisodeId)
      ) {
        return rows
      }
      ids.add(id)
      rows.push({ season: season.number, episode: number, tmdbEpisodeId: id })
      if (rows.length === MAX_EPISODES)
        return rows
      expectedEpisode++
    }
    if (expectedEpisode !== season.episodeCount + 1)
      break
    expectedSeason++
  }
  return rows
}

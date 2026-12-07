import { describe, expect, it } from 'vitest'
import { parseTmdbAbsoluteGroup } from './episodeGroups.ts'

const id = '533333333333333333333333'
const seriesId = 900001

function group() {
  return {
    id,
    type: 2,
    group_count: 2,
    episode_count: 3,
    groups: [
      {
        order: 2,
        episodes: [
          {
            order: 0,
            id: 13,
            show_id: seriesId,
            season_number: 2,
            episode_number: 1,
          },
        ],
      },
      {
        order: 1,
        episodes: [
          {
            order: 1,
            id: 12,
            show_id: seriesId,
            season_number: 1,
            episode_number: 2,
          },
          {
            order: 0,
            id: 11,
            show_id: seriesId,
            season_number: 1,
            episode_number: 1,
          },
        ],
      },
    ],
  }
}

describe('порядок Absolute в TMDB', () => {
  it('использует явный порядок подгрупп и эпизодов вместо порядка ответа', () => {
    expect(parseTmdbAbsoluteGroup(group(), seriesId, id)).toEqual([
      { season: 1, episode: 1, tmdbEpisodeId: 11 },
      { season: 1, episode: 2, tmdbEpisodeId: 12 },
      { season: 2, episode: 1, tmdbEpisodeId: 13 },
    ])
  })

  it.each([
    { order: 1 },
    { id: 12 },
    { season_number: 1, episode_number: 2 },
    { season_number: 0 },
    { show_id: 900002 },
  ])('отклоняет повреждённый или неоднозначный ряд %j', (override) => {
    const source = group()
    Object.assign(source.groups[0]!.episodes[0]!, override)
    expect(parseTmdbAbsoluteGroup(source, seriesId, id)).toEqual([])
  })

  it('отклоняет другой тип, неполное число эпизодов и пропуск в порядке подгрупп', () => {
    expect(
      parseTmdbAbsoluteGroup({ ...group(), type: 1 }, seriesId, id),
    ).toEqual([])
    expect(
      parseTmdbAbsoluteGroup({ ...group(), episode_count: 4 }, seriesId, id),
    ).toEqual([])
    const source = group()
    source.groups[0]!.order = 3
    expect(parseTmdbAbsoluteGroup(source, seriesId, id)).toEqual([])
  })
})

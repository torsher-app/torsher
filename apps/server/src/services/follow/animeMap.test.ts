import { expect, it } from 'vitest'
import { parseAnimeMap } from './animeMap.ts'

const rule = {
  tmdbSeriesId: 900001,
  alias: 'Iverne Clock Atlas',
  releaseGroup: 'ExampleGroup',
  numberWidth: 3,
}
const first = {
  absolute: 25,
  season: 2,
  episode: 1,
  tmdbEpisodeId: 900025,
  sourceNote: 'Synthetic mapping',
}
const second = {
  ...first,
  absolute: 26,
  episode: 2,
  tmdbEpisodeId: 900026,
}

it.each([
  { absolute: first.absolute, season: 3, episode: 5, tmdbEpisodeId: 900035 },
  { absolute: 35, season: first.season, episode: first.episode },
  { absolute: 35, season: 3, episode: 1, tmdbEpisodeId: first.tmdbEpisodeId },
])('rejects a conflict declared by a malformed entry: %o', (conflicting) => {
  const map = parseAnimeMap({
    schemaVersion: 1,
    rules: [{ ...rule, entries: [first, second, conflicting] }],
  })

  expect(map.entries.map(({ absolute }) => absolute)).toEqual([
    second.absolute,
  ])
  expect(map.errors).toHaveLength(2)
})

it('blocks both claims to the same alias and group even when one rule is malformed', () => {
  const other = { ...rule, releaseGroup: 'AnotherGroup', entries: [first] }
  const map = parseAnimeMap({
    schemaVersion: 1,
    rules: [
      { ...rule, entries: [first] },
      {
        alias: rule.alias.toUpperCase(),
        releaseGroup: rule.releaseGroup,
        tmdbSeriesId: 900002,
      },
      other,
    ],
  })

  expect(map.entries.map(({ group }) => group)).toEqual(['anothergroup'])
  expect(map.errors).toHaveLength(2)
})

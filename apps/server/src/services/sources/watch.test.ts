import type { Torrent } from '../../db/schema.ts'
import { parseRelease } from '@torsher/release-parser'
import { expect, it } from 'vitest'
import { pickFile } from './watch.ts'

it('does not use a filename with unresolved numbering as a seasonal fallback', () => {
  const path = 'Season 2/Iverne Clock Atlas - 03.mkv'
  const torrent = { files: [{ path, size: 1024, padding: false }] } as Torrent
  const canonical = parseRelease('Iverne Clock Atlas S02E03 1080p')
  const ambiguous = parseRelease('Iverne Clock Atlas S2 Part 2 - 03 1080p')
  const target = { kind: 'series', season: 2, episode: 3 } as const

  expect(pickFile(torrent, canonical, target)).toBeUndefined()
  expect(pickFile(torrent, ambiguous, target)).toBeUndefined()
  expect(pickFile(torrent, canonical, { kind: 'movie' })).toBeUndefined()

  torrent.files![0]!.path = 'Iverne.Clock.Atlas.S02E03.mkv'
  expect(pickFile(torrent, ambiguous, target)).toBeUndefined()
  expect(pickFile(torrent, canonical, target)).toBe(0)
})

it('does not number an unmarked video by order alongside an unresolved video', () => {
  const torrent = {
    files: [
      { path: 'Iverne Clock Atlas - 03.5.mkv', size: 1024, padding: false },
      { path: 'Unmarked.mkv', size: 1024, padding: false },
    ],
  } as Torrent
  const pack = parseRelease('Iverne Clock Atlas S02E03E04 1080p')
  expect(
    pickFile(torrent, pack, { kind: 'series', season: 2, episode: 4 }),
  ).toBeUndefined()
})

it('does not reuse a guarded torrent through ordinary episode guessing', () => {
  const parsed = parseRelease('Iverne Clock Atlas S02E03 1080p')
  const torrent = {
    animeBinding: {
      titleId: 'tmdb:tv:900001',
      revision: 'previous-map',
      absolute: 25,
      season: 2,
      episode: 3,
      tmdbEpisodeId: 900025,
      followId: 'removed-follow',
      listingTitle: '[ExampleGroup] Iverne Clock Atlas - 025',
      fileIndex: null,
    },
    files: [{ path: 'Unmarked.mkv', size: 1024, padding: false }],
  } as Torrent
  expect(
    pickFile(torrent, parsed, { kind: 'series', season: 2, episode: 3 }),
  ).toBeUndefined()
})

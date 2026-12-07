import type { MediaFile } from '../../db/schema.ts'
import { expect, it } from 'vitest'
import { planFiles } from './match.ts'

it('keeps unresolved episode numbering available for explicit library matching', () => {
  const group = 'Iverne Clock Atlas S02'
  const row = {
    relPath: `${group}/Season 2/Iverne Clock Atlas - 03.mkv`,
    size: 1024,
  } as MediaFile

  expect(planFiles([row], group, true)[0]).toMatchObject({
    video: true,
    episode: null,
  })

  row.relPath = `${group}/Iverne.Clock.Atlas.S02E03.mkv`
  expect(planFiles([row], group, true)[0]?.episode).toEqual({
    season: 2,
    episode: 3,
    episodeTo: null,
  })
})

it('keeps canonical pack numbering when a subtitle has an absolute number', () => {
  const group = 'Iverne Clock Atlas S02E03E04'
  const rows = ['Alpha.mkv', 'Beta.mkv', 'Iverne Clock Atlas - 025.srt'].map(
    name => ({ relPath: `${group}/${name}`, size: 1024 }) as MediaFile,
  )

  expect(planFiles(rows, group, true).map(({ episode }) => episode)).toEqual([
    { season: 2, episode: 3, episodeTo: null },
    { season: 2, episode: 4, episodeTo: null },
    null,
  ])
})

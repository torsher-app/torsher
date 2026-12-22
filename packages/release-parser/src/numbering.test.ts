import { describe, expect, it } from 'vitest'
import { fileEpisodeNumbering } from './files.ts'
import { matchTitle } from './match.ts'
import {
  classifyEpisodeNumbering,
  hasAlternativeEpisodeMarkers,
  hasExplicitSeasonEpisode,
} from './numbering.ts'
import { parseRelease } from './parse.ts'

describe('episode numbering evidence', () => {
  it.each([
    '[ExampleGroup] Iverne Clock Atlas - 025 [1080p]',
    '[ExampleGroup] Iverne Clock Atlas - 025v2 (1080p) [ABCD1234]',
    '[ExampleGroup] Iverne Clock Atlas - 025V3 [2026, 1080p]',
  ])('reads the same isolated absolute number in %s', (title) => {
    const parsed = parseRelease(title)
    expect(classifyEpisodeNumbering(parsed)).toBe('absolute')
    expect(parsed.absolute).toEqual({ from: 25, to: 25 })
  })

  it.each([
    'Iverne Clock Atlas S2 Part 2 - 03 [1080p]',
    'Iverne Clock Atlas S2 Part 2 [1080p]',
    'Iverne Clock Atlas Cour 2 - 03 [1080p]',
    '[ExampleGroup] Iverne Clock Atlas [Cour2] - 025 [1080p]',
    '[ExampleGroup] Iverne Clock Atlas [Part2] - 025 [1080p]',
    '[ExampleGroup] Iverne Clock Atlas [Cour II] - 025 [1080p]',
    'Iverne Clock Atlas - 00 [1080p]',
    'Iverne Clock Atlas - 03.5 [1080p]',
    'Iverne Clock Atlas - 03–08 [1080p]',
    'Iverne Clock Atlas - 01-12 [1080p]',
    'Iverne Clock Atlas [01-12] [1080p]',
    'Iverne Clock Atlas OVA - 03 [1080p]',
    'Iverne Clock Atlas S2 - 03 [OVA]',
    'Iverne Clock Atlas - 03 [Recap]',
    'Iverne Clock Atlas - 03 [Batch]',
    'Iverne Clock Atlas - 03 [S02E01]',
  ])('does not treat an ambiguous number as seasonal in %s', (title) => {
    expect(classifyEpisodeNumbering(parseRelease(title))).toBe('ambiguous')
  })

  it.each([
    'Iverne.Clock.Atlas.S02E01.1080p',
    'Iverne_Clock_Atlas_S02E01_1080p',
    'Iverne Clock Atlas Part 2 S02E01 1080p',
    'Iverne Clock Atlas S02E01 Part 2 1080p',
    'Iverne Clock Atlas S00E01 1080p',
    'Show S01E01-Pilot',
    'Show S01E01–Pilot',
    'Show S01E01-1984',
  ])('preserves explicit season notation in %s', (title) => {
    const parsed = parseRelease(title)
    expect(classifyEpisodeNumbering(parsed)).toBeUndefined()
    expect(hasExplicitSeasonEpisode(parsed)).toBe(true)
  })

  it('distinguishes explicit coordinates from inherited and compound numbers', () => {
    expect(
      fileEpisodeNumbering('Season 2/Iverne Clock Atlas - 025v2.mkv'),
    ).toBe('absolute')
    expect(fileEpisodeNumbering('Season 2/025.mkv')).toBeUndefined()
    expect(
      hasExplicitSeasonEpisode(parseRelease('Iverne Clock Atlas S2 - 03')),
    ).toBe(false)
    expect(
      hasExplicitSeasonEpisode(parseRelease('Iverne Clock Atlas S02E03E04')),
    ).toBe(false)
    expect(
      hasExplicitSeasonEpisode(
        parseRelease('Iverne Clock Atlas S02E03 S02E04'),
      ),
    ).toBe(false)
  })

  it('can detect markers separately from explicit episode coordinates', () => {
    const name = 'Iverne Clock Atlas S02E01 [OVA]'
    expect(hasExplicitSeasonEpisode(parseRelease(name))).toBe(true)
    expect(hasAlternativeEpisodeMarkers(name)).toBe(true)
    expect(hasAlternativeEpisodeMarkers('Cour 2')).toBe(true)
    expect(hasAlternativeEpisodeMarkers('Part2')).toBe(true)
    expect(hasAlternativeEpisodeMarkers('Season 2')).toBe(false)
  })

  it('rejects an absolute episode as a film release', () => {
    expect(
      classifyEpisodeNumbering(
        parseRelease('Iverne Clock Atlas — 2026 [1080p]'),
      ),
    ).toBeUndefined()
    expect(
      matchTitle(parseRelease('Iverne Clock Atlas - 025 [1080p]'), {
        kind: 'movie',
        aliases: ['Iverne Clock Atlas'],
      }),
    ).toEqual({ confidence: 'low', issues: ['kind'] })
  })
})

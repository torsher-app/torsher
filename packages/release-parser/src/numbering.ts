import type { ParsedRelease } from './types.ts'

const SCENE_EPISODE = /(?<![\da-z])S(\d{1,2})E(\d{1,4})(?![\da-z])/gi
const NUMBERING_PART
  = /(?<![\da-z])(?:cour|part)(?:[\s._-]*\d+|[\s._-]+[ivx]+)(?![\da-z])/i
const SPECIAL_OR_PACK
  = /(?<![\da-z])(?:ova|oad|ona|sp|specials?|recap|ncop|nced|batch|complete)\d*(?![\da-z])/i
const DASH_NUMBER = /\s[-–—]\s+(#?\d+(?:[.,–—]\d+)?(?:v\d+)?)(?=$|[\s\])}])/gi
const NUMBER_BEFORE_TAG
  = /^(?:\s*[[({]|\s+(?:S\d+E\d+|\d{3,4}[pi]|WEB[-. ]?DL|BDRip)\b|\s*$)/i

/** Формат полей здесь подтверждает только номер, встретившийся в имени. */
export function hasExplicitSeasonEpisode(parsed: ParsedRelease) {
  const [single, other] = parsed.raw.matchAll(SCENE_EPISODE)
  const range = parsed.episodes
  return (
    !!single
    && !other
    && !!range
    && range.unit === 'episode'
    && range.from === range.to
    && parsed.seasons.length === 1
    && parsed.seasons[0] === Number(single[1])
    && range.from === Number(single[2])
  )
}

/** Обозначения кура, спецвыпуска или пака требуют отдельного маппинга. */
export function hasAlternativeEpisodeMarkers(name: string) {
  return NUMBERING_PART.test(name) || SPECIAL_OR_PACK.test(name)
}

/**
 * Номера, которые нельзя автоматически интерпретировать как сезонные.
 * Даже одиночный абсолютный номер требует соответствия на стороне сервера.
 */
export function classifyEpisodeNumbering(
  parsed: ParsedRelease,
): 'absolute' | 'ambiguous' | undefined {
  const { raw, absolute } = parsed
  const scene = [...raw.matchAll(SCENE_EPISODE)]
  const dashNumbers = [...raw.matchAll(DASH_NUMBER)].filter(
    number => parsed.year !== Number(number[1]),
  )
  const explicitDashNumbers = dashNumbers.filter(({ index, 0: text }) =>
    NUMBER_BEFORE_TAG.test(raw.slice(index + text.length)),
  )

  if (
    NUMBERING_PART.test(raw)
    && (absolute
      || (dashNumbers.length > 0 && !hasExplicitSeasonEpisode(parsed))
      || (parsed.seasons.length > 0 && !parsed.episodes))
  ) {
    return 'ambiguous'
  }

  if (
    explicitDashNumbers.some(number => /[.,#–—]/.test(number[0]))
    || (scene.length > 0 && explicitDashNumbers.length > 0)
    || (explicitDashNumbers.length > 0 && SPECIAL_OR_PACK.test(raw))
  ) {
    return 'ambiguous'
  }

  if (!absolute)
    return undefined

  if (
    !Number.isSafeInteger(absolute.from)
    || absolute.from <= 0
    || absolute.from !== absolute.to
    || parsed.isPack
    || dashNumbers.length !== 1
    || SPECIAL_OR_PACK.test(raw)
  ) {
    return 'ambiguous'
  }

  return 'absolute'
}

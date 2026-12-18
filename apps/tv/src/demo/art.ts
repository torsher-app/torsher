import type { DemoTitle } from '@torsher/demo/titles'
import { backdropUrl, posterUrl } from '@torsher/demo/art'
import ashfallSummerBackdrop from '@torsher/demo/media/ashfall-summer-backdrop.jpg?url'
import ashfallSummerPoster from '@torsher/demo/media/ashfall-summer-poster.jpg?inline'
import bbbBackdrop from '@torsher/demo/media/bbb-backdrop.jpg?url'
import bbbPoster from '@torsher/demo/media/bbb-poster.jpg?inline'
import brightwaterNinetyBackdrop from '@torsher/demo/media/brightwater-ninety-backdrop.jpg?url'
import brightwaterNinetyPoster from '@torsher/demo/media/brightwater-ninety-poster.jpg?inline'
import chargeBackdrop from '@torsher/demo/media/charge-backdrop.jpg?url'
import chargePoster from '@torsher/demo/media/charge-poster.jpg?inline'
import copperWeatherBackdrop from '@torsher/demo/media/copper-weather-backdrop.jpg?url'
import copperWeatherPoster from '@torsher/demo/media/copper-weather-poster.jpg?inline'
import emberCartographyBackdrop from '@torsher/demo/media/ember-cartography-backdrop.jpg?url'
import emberCartographyPoster from '@torsher/demo/media/ember-cartography-poster.jpg?inline'
import glasswingBackdrop from '@torsher/demo/media/glasswing-backdrop.jpg?url'
import glasswingPoster from '@torsher/demo/media/glasswing-poster.jpg?inline'
import hollowtideBackdrop from '@torsher/demo/media/hollowtide-backdrop.jpg?url'
import hollowtidePoster from '@torsher/demo/media/hollowtide-poster.jpg?inline'
import kitesMarethBackdrop from '@torsher/demo/media/kites-mareth-backdrop.jpg?url'
import kitesMarethPoster from '@torsher/demo/media/kites-mareth-poster.jpg?inline'
import lamplightersOskBackdrop from '@torsher/demo/media/lamplighters-osk-backdrop.jpg?url'
import lamplightersOskPoster from '@torsher/demo/media/lamplighters-osk-poster.jpg?inline'
import lanternsVellBackdrop from '@torsher/demo/media/lanterns-vell-backdrop.jpg?url'
import lanternsVellPoster from '@torsher/demo/media/lanterns-vell-poster.jpg?inline'
import lighthouseCorvaneBackdrop from '@torsher/demo/media/lighthouse-corvane-backdrop.jpg?url'
import lighthouseCorvanePoster from '@torsher/demo/media/lighthouse-corvane-poster.jpg?inline'
import lowOrbitDinerBackdrop from '@torsher/demo/media/low-orbit-diner-backdrop.jpg?url'
import lowOrbitDinerPoster from '@torsher/demo/media/low-orbit-diner-poster.jpg?inline'
import mothMeridianBackdrop from '@torsher/demo/media/moth-meridian-backdrop.jpg?url'
import mothMeridianPoster from '@torsher/demo/media/moth-meridian-poster.jpg?inline'
import ninefoldHarborBackdrop from '@torsher/demo/media/ninefold-harbor-backdrop.jpg?url'
import ninefoldHarborPoster from '@torsher/demo/media/ninefold-harbor-poster.jpg?inline'
import northboundStaticBackdrop from '@torsher/demo/media/northbound-static-backdrop.jpg?url'
import northboundStaticPoster from '@torsher/demo/media/northbound-static-poster.jpg?inline'
import orbitSmallThingsBackdrop from '@torsher/demo/media/orbit-small-things-backdrop.jpg?url'
import orbitSmallThingsPoster from '@torsher/demo/media/orbit-small-things-poster.jpg?inline'
import paperCometsBackdrop from '@torsher/demo/media/paper-comets-backdrop.jpg?url'
import paperCometsPoster from '@torsher/demo/media/paper-comets-poster.jpg?inline'
import quietOrchardBackdrop from '@torsher/demo/media/quiet-orchard-backdrop.jpg?url'
import quietOrchardPoster from '@torsher/demo/media/quiet-orchard-poster.jpg?inline'
import saintsSmallHoursBackdrop from '@torsher/demo/media/saints-small-hours-backdrop.jpg?url'
import saintsSmallHoursPoster from '@torsher/demo/media/saints-small-hours-poster.jpg?inline'
import saltwaterLullabyBackdrop from '@torsher/demo/media/saltwater-lullaby-backdrop.jpg?url'
import saltwaterLullabyPoster from '@torsher/demo/media/saltwater-lullaby-poster.jpg?inline'
import signalHaldenBackdrop from '@torsher/demo/media/signal-halden-backdrop.jpg?url'
import signalHaldenPoster from '@torsher/demo/media/signal-halden-poster.jpg?inline'
import sintelBackdrop from '@torsher/demo/media/sintel-backdrop.jpg?url'
import sintelPoster from '@torsher/demo/media/sintel-poster.jpg?inline'
import starlingProtocolBackdrop from '@torsher/demo/media/starling-protocol-backdrop.jpg?url'
import starlingProtocolPoster from '@torsher/demo/media/starling-protocol-poster.jpg?inline'
import tosBackdrop from '@torsher/demo/media/tos-backdrop.jpg?url'
import tosPoster from '@torsher/demo/media/tos-poster.jpg?inline'
import vantmoorFilesBackdrop from '@torsher/demo/media/vantmoor-files-backdrop.jpg?url'
import vantmoorFilesPoster from '@torsher/demo/media/vantmoor-files-poster.jpg?inline'
import velvetAtlasBackdrop from '@torsher/demo/media/velvet-atlas-backdrop.jpg?url'
import velvetAtlasPoster from '@torsher/demo/media/velvet-atlas-poster.jpg?inline'
import winterTolvarBackdrop from '@torsher/demo/media/winter-tolvar-backdrop.jpg?url'
import winterTolvarPoster from '@torsher/demo/media/winter-tolvar-poster.jpg?inline'

/**
 * Кадры открытых фильмов и постеры/фоны выдуманных тайтлов демо.
 * Постер — картинка под названием в той же SVG-обёртке, поэтому кадр постера
 * встроен data:-адресом: SVG в `<img>` внешние картинки не грузит.
 * Фон обёртке не нужен — он отдаётся файлом.
 */
interface TitlePhotoArt {
  poster?: string
  backdrop?: string
}

const PHOTOS: Record<string, TitlePhotoArt> = {
  sintel: { poster: sintelPoster, backdrop: sintelBackdrop },
  bbb: { poster: bbbPoster, backdrop: bbbBackdrop },
  tos: { poster: tosPoster, backdrop: tosBackdrop },
  charge: { poster: chargePoster, backdrop: chargeBackdrop },
}

const ART_BY_TITLE_NAME: Record<string, TitlePhotoArt> = {
  'Ashfall Summer': {
    poster: ashfallSummerPoster,
    backdrop: ashfallSummerBackdrop,
  },
  'Brightwater Ninety': {
    poster: brightwaterNinetyPoster,
    backdrop: brightwaterNinetyBackdrop,
  },
  'Ember Cartography': {
    poster: emberCartographyPoster,
    backdrop: emberCartographyBackdrop,
  },
  'Glasswing': { poster: glasswingPoster, backdrop: glasswingBackdrop },
  'Hollowtide': { poster: hollowtidePoster, backdrop: hollowtideBackdrop },
  'Kites over Mareth': {
    poster: kitesMarethPoster,
    backdrop: kitesMarethBackdrop,
  },
  'Lanterns of Vell': {
    poster: lanternsVellPoster,
    backdrop: lanternsVellBackdrop,
  },
  'Low Orbit Diner': {
    poster: lowOrbitDinerPoster,
    backdrop: lowOrbitDinerBackdrop,
  },
  'Moth and Meridian': {
    poster: mothMeridianPoster,
    backdrop: mothMeridianBackdrop,
  },
  'Ninefold Harbor': {
    poster: ninefoldHarborPoster,
    backdrop: ninefoldHarborBackdrop,
  },
  'Northbound Static': {
    poster: northboundStaticPoster,
    backdrop: northboundStaticBackdrop,
  },
  'Orbit of Small Things': {
    poster: orbitSmallThingsPoster,
    backdrop: orbitSmallThingsBackdrop,
  },
  'Paper Comets': { poster: paperCometsPoster, backdrop: paperCometsBackdrop },
  'Saints of Small Hours': {
    poster: saintsSmallHoursPoster,
    backdrop: saintsSmallHoursBackdrop,
  },
  'Saltwater Lullaby': {
    poster: saltwaterLullabyPoster,
    backdrop: saltwaterLullabyBackdrop,
  },
  'Signal from Halden Reach': {
    poster: signalHaldenPoster,
    backdrop: signalHaldenBackdrop,
  },
  'Starling Protocol': {
    poster: starlingProtocolPoster,
    backdrop: starlingProtocolBackdrop,
  },
  'The Copper Weather': {
    poster: copperWeatherPoster,
    backdrop: copperWeatherBackdrop,
  },
  'The Lamplighters of Osk': {
    poster: lamplightersOskPoster,
    backdrop: lamplightersOskBackdrop,
  },
  'The Lighthouse at Corvane': {
    poster: lighthouseCorvanePoster,
    backdrop: lighthouseCorvaneBackdrop,
  },
  'The Quiet Orchard': {
    poster: quietOrchardPoster,
    backdrop: quietOrchardBackdrop,
  },
  'The Vantmoor Files': {
    poster: vantmoorFilesPoster,
    backdrop: vantmoorFilesBackdrop,
  },
  'Velvet Atlas': { poster: velvetAtlasPoster, backdrop: velvetAtlasBackdrop },
  'Winter in Tolvar': {
    poster: winterTolvarPoster,
    backdrop: winterTolvarBackdrop,
  },
}

// Рисунок — сотни килобайт SVG: строится один раз на тайтл
const posters = new Map<string, string>()
const backdrops = new Map<string, string>()

function photoOf(title: DemoTitle): TitlePhotoArt | undefined {
  return (
    ART_BY_TITLE_NAME[title.title]
    ?? (title.real ? PHOTOS[title.real.slug] : undefined)
  )
}

export function hasBackdropPhoto(title: DemoTitle): boolean {
  return Boolean(photoOf(title)?.backdrop)
}

export function posterFor(title: DemoTitle) {
  let url = posters.get(title.id)

  if (!url) {
    url = posterUrl(title, photoOf(title)?.poster)
    posters.set(title.id, url)
  }

  return url
}

export function backdropFor(title: DemoTitle) {
  let url = backdrops.get(title.id)

  if (!url) {
    url = photoOf(title)?.backdrop ?? backdropUrl(title)
    backdrops.set(title.id, url)
  }

  return url
}

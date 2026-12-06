import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pino from 'pino'
import {
  closeLogFiles,
  createLogger,
  installLogger,
  logFor,
  queryLogs,
} from '../logs/index.ts'
import { projectRecord, projectRingEntry } from '../logs/reportProjection.ts'
import { LOG_RETENTION_MS } from '../logs/ring.ts'
import { deleteSetting, getSetting, setSetting } from '../settings/index.ts'
import * as picks from './pick.ts'
import * as watch from '../sources/watch.ts'
import * as storage from '../storage/index.ts'
import * as notify from './notify.ts'
import { saveSourceProfile } from '../sources/profile.ts'
import type { Follow } from '../../db/schema.ts'
import type { EngineTorrentState } from '../engine/index.ts'
import { Buffer } from 'node:buffer'
import { eq } from 'drizzle-orm'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { createApp } from '../../app.ts'
import { runCli } from '../../cli.ts'
import { ACCESS_TOKEN_COOKIE } from '../../config.ts'
import { getDb, migrateDb } from '../../db/index.ts'
import {
  followEpisodes,
  followHistory,
  followProfiles,
  follows,
  followSeasons,
  indexers,
  libraries,
  libraryFolders,
  mediaFiles,
  metaCache,
  notifications,
  profiles,
  releaseBlocklist,
  titleProgress,
  titleVoices,
  torrents,
  trackedTopics,
  users,
} from '../../db/schema.ts'
import { parseRelease } from '@torsher/release-parser'
import { setEngineDown, setEngineReady } from '../engine/index.ts'
import { sampleTorrentFile } from '../engine/fixtures/index.ts'
import { setTorrentTitle } from '../library/index.ts'
import { planVideos, sourcePathOf, syncLibrary } from '../library/linker.ts'
import { protectGroup } from '../libraryMaintenance/index.ts'
import { groupForTorrent } from '../libraryMaintenance/provenance.ts'
import { cachedSearch, clearSearchCache } from '../sources/cache.ts'
import { tvOngoing } from '../tmdb/fixtures/index.ts'
import { pinVoice } from '../sources/voices.ts'
import { confirmUnsure } from './feed.ts'
import {
  continueGrabs,
  pendingMagnet,
  pendingOf,
  resetGrabRetries,
} from './grab.ts'
import { purgeHistory } from './history.ts'
import { followById, updateFollow } from './index.ts'
import {
  decideFollow,
  followStates,
  grabPending,
  reportMissing,
} from './pass.ts'
import { followNewEpisodes } from './badges.ts'
import { claimAnimeTorrent } from './animeBinding.ts'
import {
  animeEntry,
  animeProof,
  checkAnimeMapping,
  installAnimeMap,
} from './animeMap.ts'
import { openPick, PickError, settlePicks } from './pick.ts'
import { followAutomation, followTick, underFollowLock } from './schedule.ts'
import {
  followReleases,
  requestedSearch,
  requestFollowSearch,
  resetFollowSearch,
  searchPass,
} from './search.ts'
import { setServerAudio } from './audio.ts'
import { saveFollowSettings } from './settings.ts'
import { checkStalled, resetStallTracking, STALL_AFTER_MS } from './stalled.ts'
import { signToken } from '../../utils/token.ts'
import { localDay } from './wanted.ts'
import { isWatched } from '../torrents/playback.ts'

const disk = vi.hoisted(() => ({ total: 1024 ** 4, free: 512 * 1024 ** 3 }))

vi.mock('../storage/disk.ts', () => ({
  diskUsage: async () => ({ ...disk }),
}))

const SERIES = 'tmdb:tv:3000'
const GB = 1024 ** 3
const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const PACK_HASH = 'a'.repeat(40)
const SINGLE_HASH = 'b'.repeat(40)
const PARTIAL_HASH = 'c'.repeat(40)
const EPISODE_8_TITLE
  = 'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm'
const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function day(offset: number) {
  return localDay(new Date(Date.now() + offset * DAY_MS))
}

// Идёт второй сезон из 12 серий: вышли 1–8, последняя — вчера
function series() {
  return {
    ...tvOngoing,
    id: 3000,
    name: 'Тихая гавань',
    original_name: 'Quiet Harbor',
    original_language: 'en',
    first_air_date: '2023-05-01',
    status: 'Returning Series',
    last_episode_to_air: {
      season_number: 2,
      episode_number: 8,
      air_date: day(-1),
    },
    next_episode_to_air: {
      season_number: 2,
      episode_number: 9,
      air_date: day(6),
    },
    seasons: [
      {
        season_number: 1,
        name: 'S1',
        episode_count: 8,
        air_date: '2023-05-01',
      },
      { season_number: 2, name: 'S2', episode_count: 12, air_date: day(-50) },
    ],
  }
}

function season2() {
  return {
    season_number: 2,
    name: 'S2',
    episodes: Array.from({ length: 12 }, (_, index) => ({
      id: 70000 + index + 1,
      episode_number: index + 1,
      name: `Episode ${index + 1}`,
      air_date: day(-1 - (7 - index) * 7),
      runtime: 50,
    })),
  }
}

interface Item {
  title: string
  hash: string
  seeders?: number
  size?: number
  /** Только ссылка на `.torrent`, без infohash */
  noHash?: boolean
  /** Страница раздачи; по умолчанию — по infohash */
  page?: string
}

function searchXml(items: Item[]) {
  const body = items
    .map(
      item => `<item>
  <title>${item.title}</title>
  <guid>${item.page ?? `https://tracker.example/topic/${item.hash.slice(0, 4)}`}</guid>
  <comments>${item.page ?? `https://tracker.example/topic/${item.hash.slice(0, 4)}`}</comments>
  <link>https://a.indexer.example/download/${item.hash}</link>
  <size>${item.size ?? 12 * GB}</size>
  <torznab:attr name="seeders" value="${item.seeders ?? 30}" />
  ${item.noHash ? '' : `<torznab:attr name="infohash" value="${item.hash}" />`}
</item>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:torznab="http://torznab.com/schemas/2015/feed"><channel>${body}</channel></rss>`
}

/** Раздача в движке: серии второго сезона по одной в файле */
function details(hash: string, name: string, episodes: number[]) {
  return {
    infoHash: hash,
    name,
    pieceLength: 4_194_304,
    pieceCount: 100,
    files: episodes.map(number => ({
      path: `${name}/Quiet.Harbor.S02E0${number}.1080p.WEB-DL.mkv`,
      length: 1.5 * GB,
      padding: false,
    })),
  }
}

const PACK_TITLE
  = 'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 1-8 из 12 (2024) WEB-DL 1080p | LostFilm'
const pack = details(
  PACK_HASH,
  'Quiet.Harbor.S02.1080p',
  [1, 2, 3, 4, 5, 6, 7, 8],
)
const single = details(SINGLE_HASH, 'Quiet.Harbor.S02E08.1080p', [8])
// В паке «1–8» лежат только шесть серий
const partial = details(
  PARTIAL_HASH,
  'Quiet.Harbor.S02.1080p',
  [1, 2, 3, 4, 5, 6],
)

let items: Item[] = []
let live: EngineTorrentState[] = []
let inspected = pack
let inspectionOverride: typeof inspected | undefined
let animeMapDir: string | undefined
let indexerSearches = 0
let indexerRequests = 0
let torrentDownloads = 0
let onIndexerSearch: (() => void) | undefined
let downloadFailure: Response | undefined
let enginePuts: { path: string, body: unknown }[] = []
let engineAdds: string[] = []

let folderId = ''

function liveOf(hash: string, wantedCompleted: number): EngineTorrentState {
  return {
    infoHash: hash,
    paused: false,
    selected: [5, 6, 7],
    high: [],
    bytesCompleted: wantedCompleted,
    bytesWanted: 4.5 * GB,
    wantedCompleted,
    queued: false,
    seeding: false,
    uploaded: 0,
    peers: { connected: 0, found: 3, seeders: 0 },
    downloadSpeed: 0,
    uploadSpeed: 0,
    fileProgress: [0, 0, 0, 0, 0, 0, 0, 0],
    badPieces: 0,
  }
}

function insertFollow(values: Partial<Follow> = {}) {
  return getDb()
    .insert(follows)
    .values({
      titleId: SERIES,
      kind: 'series',
      state: 'active',
      startSeason: 2,
      startEpisode: 1,
      requireRussian: true,
      waitHours: 24,
      ...values,
    })
    .returning()
    .get()
}

function libraryEpisodes(...numbers: number[]) {
  for (const episode of numbers) {
    getDb()
      .insert(mediaFiles)
      .values({
        folderId,
        relPath: `Quiet Harbor/Season 02/E${episode}.mkv`,
        size: 1000,
        mtime: new Date(),
        titleId: SERIES,
        season: 2,
        episode,
      })
      .run()
  }
}

function rows(followId: string) {
  return getDb()
    .select()
    .from(followEpisodes)
    .where(eq(followEpisodes.followId, followId))
    .all()
    .sort((a, b) => a.episode - b.episode)
}

function inbox() {
  return getDb()
    .select()
    .from(notifications)
    .all()
    .map(row => ({ kind: row.kind, params: row.params }))
}

function historyKinds(followId: string) {
  return getDb()
    .select()
    .from(followHistory)
    .where(eq(followHistory.followId, followId))
    .all()
    .map(row => row.kind)
}

const app = createApp()
const owner = { [ACCESS_TOKEN_COOKIE]: signToken('owner', 'user_access') }

beforeAll(async () => {
  await migrateDb()
  getDb()
    .insert(users)
    .values({
      id: 'owner',
      username: 'Owner',
      passwordHash: 'hash',
    })
    .run()
  await app.inject({ url: '/api/profiles', cookies: owner })
  getDb()
    .insert(indexers)
    .values({
      id: 'indexer-001',
      name: 'Indexer A',
      url: 'https://a.indexer.example/torznab',
      caps: {
        search: { available: true, params: ['q'] },
        tvSearch: { available: true, params: ['q'] },
        movieSearch: { available: false, params: [] },
        categories: [],
      },
    })
    .run()

  const library = getDb()
    .insert(libraries)
    .values({ kind: 'video', name: 'Library', managed: true })
    .returning()
    .get()

  folderId = getDb()
    .insert(libraryFolders)
    .values({ libraryId: library.id, path: '/library' })
    .returning()
    .get()
    .id
})

beforeEach(() => {
  // These fixtures exercise Russian studio continuity explicitly.
  setSetting('sources.profile', {
    qualities: ['1080p', '2160p', '720p', 'SD'],
    audioLanguages: ['ru'],
    voiceTypes: ['D', 'MVO', 'DVO', 'AVO', 'VO', 'L'],
  })
  for (const table of [
    follows,
    followHistory,
    mediaFiles,
    torrents,
    titleVoices,
    releaseBlocklist,
    metaCache,
    trackedTopics,
    notifications,
    titleProgress,
  ])
    getDb().delete(table).run()

  deleteSetting('follow.absolute_numbering')

  getDb()
    .update(indexers)
    .set({
      backoffUntil: null,
      backoffSince: null,
      retryAfterUntil: null,
      failureCount: 0,
      checkStatus: null,
      rssCursor: null,
      rssCheckedAt: null,
      rssFailures: 0,
    })
    .run()
  clearSearchCache()
  resetFollowSearch(0)
  resetGrabRetries()
  resetStallTracking()
  disk.free = 512 * GB
  items = []
  live = []
  inspected = pack
  inspectionOverride = undefined
  indexerSearches = 0
  indexerRequests = 0
  torrentDownloads = 0
  onIndexerSearch = undefined
  downloadFailure = undefined
  enginePuts = []
  engineAdds = []
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    const method = init.method ?? 'GET'

    if (url.pathname === '/3/movie/3001') {
      return json({
        id: 3001,
        title: 'The Paper Lantern',
        original_title: 'The Paper Lantern',
        original_language: 'en',
        release_date: '2021-06-11',
        status: 'Released',
        runtime: 90,
        genres: [],
        overview: '',
        vote_average: 0,
        vote_count: 0,
        poster_path: null,
        backdrop_path: null,
        alternative_titles: { titles: [] },
        translations: { translations: [] },
        external_ids: {},
        release_dates: { results: [] },
      })
    }

    if (url.pathname === '/3/tv/3000')
      return json(series())

    if (url.pathname === '/3/tv/3000/season/2')
      return json(season2())

    if (url.hostname === 'api.themoviedb.org')
      return json({ status_message: 'not found' }, 404)

    if (url.hostname === 'a.indexer.example')
      indexerRequests++

    if (url.pathname === '/torznab/api') {
      indexerSearches++
      onIndexerSearch?.()
      return new Response(searchXml(items))
    }

    if (url.pathname.startsWith('/download/')) {
      torrentDownloads++

      if (downloadFailure)
        return downloadFailure.clone()

      inspected
        = inspectionOverride
          ?? (url.pathname.endsWith(SINGLE_HASH)
            ? single
            : url.pathname.endsWith(PARTIAL_HASH)
              ? partial
              : pack)
      return new Response(sampleTorrentFile())
    }

    if (url.host === '127.0.0.1:4000') {
      if (
        url.pathname === '/torrents/inspect'
        || (url.pathname === '/torrents' && method === 'POST')
      ) {
        if (method === 'POST')
          engineAdds.push(String(init.body ?? ''))

        return json(inspected)
      }

      if (url.pathname === '/torrents' && method === 'GET')
        return json(live)

      if (method === 'PUT') {
        enginePuts.push({
          path: url.pathname,
          body: JSON.parse(String(init.body ?? 'null')),
        })
        return new Response(null, { status: 204 })
      }
    }

    return json({ kind: 'torrent_not_found', message: 'not found' }, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('TMDB_ACCESS_TOKEN', 'test-token')
  setEngineReady('http://127.0.0.1:4000')
})

afterEach(() => {
  if (animeMapDir) {
    rmSync(animeMapDir, { recursive: true, force: true })
    installAnimeMap(animeMapDir)
    animeMapDir = undefined
  }
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  setEngineDown('stopped')
})

describe('абсолютная нумерация «Следить»', () => {
  const title = '[ExampleGroup] Quiet Harbor - 025v2 [1080p WEB-DL] Original'
  const video = '[ExampleGroup] Quiet Harbor - 025v2 [1080p].mkv'
  const episode = { season: 2, episode: 8 }

  function setupMap(tmdbEpisodeId = 70008, sourceNote = 'Synthetic fixture') {
    animeMapDir ??= mkdtempSync(join(tmpdir(), 'torsher-anime-map-'))
    const data = {
      schemaVersion: 1,
      rules: [
        {
          tmdbSeriesId: 3000,
          alias: 'Quiet Harbor',
          releaseGroup: 'ExampleGroup',
          numberWidth: 3,
          entries: [{ absolute: 25, ...episode, tmdbEpisodeId, sourceNote }],
        },
      ],
    }
    writeFileSync(
      join(animeMapDir, 'anime-episode-map.json'),
      JSON.stringify(data),
    )
    installAnimeMap(animeMapDir)
    const databasePath = join(animeMapDir, 'database-placeholder')
    writeFileSync(databasePath, '')
    return { dataDir: animeMapDir, databasePath }
  }

  function candidates(raw = title) {
    return [
      {
        id: SINGLE_HASH,
        title: raw,
        infoHash: SINGLE_HASH,
        link: {
          url: `https://a.indexer.example/download/${SINGLE_HASH}`,
          indexerId: 'indexer-001',
          indexerOrigin: 'https://a.indexer.example',
        },
        indexers: [{ id: 'indexer-001', name: 'Indexer A' }],
        size: GB,
        seeders: 30,
        parsed: parseRelease(raw),
        match: { confidence: 'high' as const, issues: [] },
      },
    ]
  }

  function following(overrides: Partial<Follow> = {}) {
    return insertFollow({
      startSeason: 2,
      startEpisode: 8,
      audio: 'original',
      requireRussian: false,
      waitHours: 0,
      ...overrides,
    })
  }

  function metadata(paths: string[]) {
    inspectionOverride = {
      ...single,
      name: 'Unnumbered Container',
      files: paths.map(path => ({ path, length: 4, padding: false })),
    }
  }

  it('проверяет TMDB в CLI, ищет в отдельном слоте и импортирует доказанный файл как S02E08', async () => {
    const paths = setupMap()
    const out: string[] = []
    const errors: string[] = []
    expect(
      await runCli(
        ['anime-map', '3000', title],
        {
          out: line => out.push(line),
          err: line => errors.push(line),
          readStdin: async () => '',
        },
        paths,
      ),
    ).toBe(0)
    expect(errors).toEqual([])
    expect(out).toContain('25 -> S2E8 (TMDB episode 70008): verified')
    expect(torrentDownloads).toBe(0)

    const follow = following()
    metadata([video])
    const downloadPath = join(paths.dataDir, 'downloads')
    const libraryPath = join(paths.dataDir, 'library')
    mkdirSync(downloadPath)
    mkdirSync(libraryPath)
    vi.stubEnv('DOWNLOADS_PATH', downloadPath)
    vi.stubEnv('LIBRARY_PATH', libraryPath)
    writeFileSync(join(downloadPath, video), 'demo')
    items = [{ title, hash: SINGLE_HASH }]

    const viewerKey = `${SERIES}:all`
    await cachedSearch(viewerKey, async () => ({
      releases: [],
      unmatched: [],
      indexerCount: 1,
      failed: [],
    }))
    const scoped = await followReleases(follow, new Date(), false, [episode])
    expect(scoped && 'outcome' in scoped && scoped.network).toBe(true)
    const releases
      = scoped && 'outcome' in scoped ? scoped.outcome.releases : []
    expect(releases).toHaveLength(1)
    const queries = fetchMock.mock.calls.flatMap(([input]) => {
      const url = new URL(String(input))
      return url.pathname === '/torznab/api' ? [url.searchParams.get('q')] : []
    })
    expect(queries).toEqual(['Quiet Harbor 025', 'Quiet Harbor'])

    await decideFollow(follow, releases)
    const grabbed = rows(follow.id)[0]
    const torrent = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.infoHash, SINGLE_HASH))
      .get()
    expect(grabbed).toMatchObject({
      ...episode,
      torrentId: torrent?.id,
      fileIndex: 0,
    })
    expect(torrent).toMatchObject({
      animeBinding: {
        ...episode,
        absolute: 25,
        tmdbEpisodeId: 70008,
        fileIndex: 0,
      },
      selectedFiles: [0],
    })
    expect(planVideos(torrent!, 'series')).toEqual([{ fileIndex: 0, episode }])

    live = [
      {
        ...liveOf(SINGLE_HASH, 4),
        fileProgress: [4],
        bytesWanted: 4,
        selected: [0],
      },
    ]
    expect(await sourcePathOf(torrent!, 0)).toBe(join(downloadPath, video))
    await syncLibrary()
    await syncLibrary()
    const placed = getDb()
      .select()
      .from(mediaFiles)
      .where(eq(mediaFiles.titleId, SERIES))
      .all()
    expect(placed).toEqual([
      expect.objectContaining({
        ...episode,
        torrentId: torrent?.id,
        fileIndex: 0,
      }),
    ])

    // Перезапуск с другой картой и потеря связи со слежением не переводят
    // сохранённый torrent guard на обычные эвристики импортёра.
    setupMap(90008)
    getDb().delete(follows).where(eq(follows.id, follow.id)).run()
    expect(planVideos(torrent!, 'series')).toEqual([])
    expect(
      getDb()
        .select()
        .from(mediaFiles)
        .where(eq(mediaFiles.titleId, SERIES))
        .all(),
    ).toEqual(placed)
  })

  it.each(['tmdb', 'custom', 'custom-with-absolute', 'custom-overlap'])(
    'проверяет новый сезон по одному сохранённому порядку %s без JSON и перезапуска',
    async (mode) => {
      animeMapDir = mkdtempSync(join(tmpdir(), 'torsher-anime-series-'))
      const databasePath = join(animeMapDir, 'database-placeholder')
      writeFileSync(databasePath, '')
      const paths = { dataDir: animeMapDir, databasePath }
      const downloadPath = join(paths.dataDir, 'downloads')
      const libraryPath = join(paths.dataDir, 'library')
      mkdirSync(downloadPath)
      mkdirSync(libraryPath)
      vi.stubEnv('DOWNLOADS_PATH', downloadPath)
      vi.stubEnv('LIBRARY_PATH', libraryPath)

      const custom = mode !== 'tmdb'
      const overlap = mode === 'custom-overlap'
      const absoluteGroupId = '533333333333333333333333'
      const groupId = custom ? 'custom' : absoluteGroupId
      const orders
        = mode === 'custom' ? [] : [{ id: absoluteGroupId, name: 'Absolute' }]
      const anchorNumber = overlap ? 2 : custom ? 40 : 16
      const nextNumber = String(anchorNumber + 1).padStart(3, '0')
      const anchor = `[ExampleGroup] Quiet Harbor - ${String(anchorNumber).padStart(3, '0')} [1080p WEB-DL] Original`
      const next = `[ExampleGroup] Quiet Harbor - ${nextNumber}v3 [1080p WEB-DL] Original`
      const nextFile = `[ExampleGroup] Quiet Harbor - ${nextNumber}v3 [1080p].mkv`
      const newEpisode = { season: 3, episode: 1 }
      const groups = [1, 2].map(season => ({
        order: season - 1,
        episodes: Array.from({ length: 8 }, (_, order) => ({
          order,
          show_id: 3000,
          season_number: season,
          episode_number: order + 1,
          id: 50000 + season * 10000 + order + 1,
        })),
      }))
      let nextSeason = false
      let groupStatus = 200
      let reordered = false
      const original = fetchMock.getMockImplementation()!
      fetchMock.mockImplementation(async (input, init) => {
        const { pathname } = new URL(String(input))
        if (pathname === '/3/tv/3000/episode_groups') {
          return json({
            id: 3000,
            results: orders.map(order => ({ ...order, type: 2 })),
          })
        }
        if (pathname === `/3/tv/episode_group/${absoluteGroupId}`) {
          const parts = structuredClone(groups)
          if (reordered) {
            parts[0]!.episodes[0]!.order = 1
            parts[0]!.episodes[1]!.order = 0
          }
          if (nextSeason) {
            parts.push({
              order: 2,
              episodes: [
                {
                  order: 0,
                  id: 80001,
                  show_id: 3000,
                  season_number: 3,
                  episode_number: 1,
                },
              ],
            })
          }
          return json(
            {
              id: absoluteGroupId,
              type: 2,
              groups: parts,
              group_count: parts.length,
              episode_count: nextSeason ? 17 : 16,
            },
            groupStatus,
          )
        }
        if (pathname === '/3/tv/3000') {
          const current = series()
          const seasons = current.seasons.map(season => ({
            ...season,
            episode_count: 8,
          }))
          const airing = {
            season_number: 3,
            episode_number: 1,
            air_date: day(-1),
          }
          return json({
            ...current,
            seasons: nextSeason
              ? [
                  ...seasons,
                  {
                    season_number: 3,
                    name: 'S3',
                    episode_count: 1,
                    air_date: day(-1),
                  },
                ]
              : seasons,
            last_episode_to_air: nextSeason
              ? airing
              : current.last_episode_to_air,
            next_episode_to_air: null,
          })
        }
        if (pathname === '/3/tv/3000/season/2') {
          return json({
            ...season2(),
            episodes: season2().episodes.slice(0, 8),
          })
        }
        if (nextSeason && pathname === '/3/tv/3000/season/3') {
          return json(
            {
              season_number: 3,
              name: 'S3',
              episodes: [
                {
                  id: custom && reordered ? 80002 : 80001,
                  episode_number: 1,
                  name: 'Episode 1',
                  air_date: day(-1),
                  runtime: 50,
                },
              ],
            },
            custom ? groupStatus : 200,
          )
        }
        return original(input, init)
      })
      const errors: string[] = []
      const out: string[] = []
      const io = {
        out: (line: string) => out.push(line),
        err: (line: string) => errors.push(line),
        readStdin: async () => '',
      }
      const follow = following({ startSeason: 2, startEpisode: 9 })
      const url = `/api/follows/${follow.id}/episode-order`
      const previewUrl = `${url}/preview`
      const releaseUrl = `${url}/releases`
      const catalogUrl = `${url}/catalog?season=2`
      const request = {
        groupId,
        releaseTitle: anchor,
        season: 2,
        episode: 8,
        tmdbEpisodeId: 70008,
        revision: null,
      }
      expect((await app.inject({ url })).statusCode).toBe(401)
      expect((await app.inject({ url: releaseUrl })).statusCode).toBe(401)
      expect((await app.inject({ url: catalogUrl })).statusCode).toBe(401)
      expect(
        (
          await app.inject({
            method: 'POST',
            url: previewUrl,
            payload: request,
          })
        ).statusCode,
      ).toBe(401)
      expect(
        (await app.inject({ method: 'PUT', url, payload: request })).statusCode,
      ).toBe(401)
      expect((await app.inject({ method: 'DELETE', url })).statusCode).toBe(
        401,
      )
      const initial = await app.inject({ url, cookies: owner })
      expect(initial.json()).toEqual({
        savedOrderId: null,
        releaseGroup: null,
        revision: null,
        confirmation: null,
        orders,
      })
      const catalog = await app.inject({ url: catalogUrl, cookies: owner })
      expect(catalog.statusCode).toBe(200)
      expect(catalog.json().episodes).toContainEqual(
        expect.objectContaining({ number: 8, name: 'Episode 8' }),
      )

      items = [{ title: anchor, hash: PARTIAL_HASH }]
      const examples = await app.inject({ url: releaseUrl, cookies: owner })
      expect(examples.json()).toMatchObject({
        status: 'ready',
        items: [{ title: anchor, indexer: 'Indexer A' }],
      })
      const preview = await app.inject({
        method: 'POST',
        url: previewUrl,
        payload: {
          groupId,
          releaseTitle: examples.json().items[0].title,
          ...(custom ? { season: 2, episode: 8 } : {}),
        },
        cookies: owner,
      })
      expect(preview.json()).toMatchObject({
        groupId,
        releaseGroup: 'ExampleGroup',
        absolute: anchorNumber,
        season: 2,
        episode: 8,
        tmdbEpisodeId: 70008,
        name: 'Episode 8',
      })
      if (mode === 'custom-with-absolute') {
        const wrongOrder = await app.inject({
          method: 'POST',
          url: previewUrl,
          payload: { groupId: absoluteGroupId, releaseTitle: anchor },
          cookies: owner,
        })
        expect(wrongOrder.statusCode).toBe(422)
      }
      if (custom) {
        const missing = await app.inject({
          method: 'POST',
          url: previewUrl,
          payload: { groupId, releaseTitle: anchor, season: 2, episode: 99 },
          cookies: owner,
        })
        expect(missing.statusCode).toBe(422)
      }
      expect(torrentDownloads).toBe(0)
      expect(getSetting('follow.absolute_numbering')).toBeUndefined()
      const staleEpisode = await app.inject({
        method: 'PUT',
        url,
        payload: { ...request, tmdbEpisodeId: 70007 },
        cookies: owner,
      })
      expect(staleEpisode.statusCode).toBe(422)

      const mismatch = await app.inject({
        method: 'PUT',
        url,
        payload: { ...request, episode: 7 },
        cookies: owner,
      })
      expect(mismatch.statusCode).toBe(422)
      expect(getSetting('follow.absolute_numbering')).toBeUndefined()

      const configured = await app.inject({
        method: 'PUT',
        url,
        payload: request,
        cookies: owner,
      })
      expect(configured.statusCode).toBe(200)
      expect(configured.json()).toEqual({
        groupId,
        absolute: anchorNumber,
        season: 2,
        episode: 8,
      })
      expect(
        (
          await app.inject({
            method: 'PUT',
            url,
            payload: request,
            cookies: owner,
          })
        ).statusCode,
      ).toBe(409)
      expect((await app.inject({ url, cookies: owner })).json()).toMatchObject({
        savedOrderId: groupId,
        releaseGroup: 'ExampleGroup',
        confirmation: { releaseTitle: anchor, season: 2, episode: 8 },
      })
      const saved = getSetting<Record<string, unknown>[]>(
        'follow.absolute_numbering',
      )!
      const savedRevision = (await app.inject({ url, cookies: owner })).json().revision

      expect(await followStates(follow)).not.toContainEqual(
        expect.objectContaining(newEpisode),
      )
      expect(await runCli(['anime-map', '3000', anchor], io, paths)).toBe(0)
      const confirmed = animeEntry(SERIES, parseRelease(anchor), [
        'Quiet Harbor',
      ])
      if (!('entry' in confirmed))
        throw new Error(confirmed.error)
      const reset = animeEntry(
        SERIES,
        parseRelease('[ExampleGroup] Quiet Harbor - 01 [1080p]'),
        ['Quiet Harbor'],
      )
      if (custom) {
        expect(reset).toHaveProperty('error')
      }
      else {
        if (!('entry' in reset))
          throw new Error(reset.error)
        expect(reset.entry).toMatchObject({ season: 1, episode: 1 })
        expect(await checkAnimeMapping(animeProof(reset.entry))).toBe(
          'mismatch',
        )
        const [{ confirmation: _confirmation, ...legacy }] = saved as [
          Record<string, unknown>,
        ]
        setSetting('follow.absolute_numbering', [legacy])
        expect(
          (await app.inject({ url, cookies: owner })).json(),
        ).toMatchObject({
          savedOrderId: groupId,
          confirmation: {
            releaseTitle: '[ExampleGroup] Quiet Harbor - 016',
            season: 2,
            episode: 8,
          },
        })
        setSetting('follow.absolute_numbering', saved)
      }
      expect(await checkAnimeMapping(animeProof(confirmed.entry))).toBe(
        overlap ? 'mismatch' : 'verified',
      )

      nextSeason = true
      // Истекли штатные TTL расписания и порядка в работающем процессе.
      getDb()
        .update(metaCache)
        .set({ fetchedAt: new Date(Date.now() - 8 * DAY_MS) })
        .run()
      items = [{ title: next, hash: SINGLE_HASH }]
      metadata([nextFile])
      writeFileSync(join(downloadPath, nextFile), 'demo')
      expect(await searchPass([follow], new Date())).toBe(true)
      if (overlap) {
        expect(torrentDownloads).toBe(0)
        expect(rows(follow.id)).toEqual([])
        expect(
          getDb()
            .select()
            .from(mediaFiles)
            .where(eq(mediaFiles.titleId, SERIES))
            .all(),
        ).toEqual([])
        const card = await app.inject({
          url: `/api/follows/${follow.id}`,
          cookies: owner,
        })
        expect(card.json().episodes).toContainEqual(
          expect.objectContaining({
            ...newEpisode,
            candidates: 1,
            state: 'searching',
          }),
        )
        const listing = await app.inject({
          url: `/api/follows/${follow.id}/candidates?season=3&episode=1`,
          cookies: owner,
        })
        expect(listing.json()).toMatchObject({
          firstSeenAt: null,
          items: [
            {
              title: next,
              verdict: 'rejected',
              rejections: [
                { code: 'anime_number_ambiguous', type: 'permanent' },
              ],
            },
          ],
        })
        const ambiguous = animeEntry(SERIES, parseRelease(next), [
          'Quiet Harbor',
        ])
        if (!('entry' in ambiguous))
          throw new Error(ambiguous.error)
        expect(await checkAnimeMapping(animeProof(ambiguous.entry))).toBe(
          'mismatch',
        )
        expect(
          (await app.inject({ method: 'DELETE', url, cookies: owner }))
            .statusCode,
        ).toBe(200)
        const cleared = await app.inject({
          url: `/api/follows/${follow.id}/candidates?season=3&episode=1`,
          cookies: owner,
        })
        expect(cleared.json()).toEqual({ firstSeenAt: null, items: [] })
        return
      }
      expect(rows(follow.id)).toContainEqual(
        expect.objectContaining({ ...newEpisode, fileIndex: 0 }),
      )
      const queries = fetchMock.mock.calls.flatMap(([input]) => {
        const url = new URL(String(input))
        return url.pathname === '/torznab/api'
          ? [url.searchParams.get('q')]
          : []
      })
      expect(queries).toContain(`Quiet Harbor ${nextNumber}`)
      expect(await checkAnimeMapping(animeProof(confirmed.entry))).toBe(
        'verified',
      )

      const torrent = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.infoHash, SINGLE_HASH))
        .get()!
      expect(torrent.animeBinding).toMatchObject({
        ...newEpisode,
        absolute: anchorNumber + 1,
        tmdbEpisodeId: 80001,
      })
      live = [
        {
          ...liveOf(SINGLE_HASH, 4),
          fileProgress: [4],
          bytesWanted: 4,
          selected: [0],
        },
      ]
      await syncLibrary()
      expect(
        getDb()
          .select()
          .from(mediaFiles)
          .where(eq(mediaFiles.titleId, SERIES))
          .all(),
      ).toEqual([
        expect.objectContaining({
          ...newEpisode,
          torrentId: torrent.id,
          fileIndex: 0,
        }),
      ])
      if (custom) {
        expect(getSetting('follow.absolute_numbering')).toMatchObject([
          { ...saved[0]!, observed: { through: 2 } },
        ])
        expect(
          (await app.inject({ url, cookies: owner })).json().revision,
        ).toBe(savedRevision)
        installAnimeMap(paths.dataDir)
        expect(await checkAnimeMapping(torrent.animeBinding!)).toBe('verified')
      }
      else {
        expect(getSetting('follow.absolute_numbering')).toEqual(saved)
      }
      expect(() =>
        readFileSync(join(paths.dataDir, 'anime-episode-map.json')),
      ).toThrow(/ENOENT/)

      const groupKey = custom
        ? 'tmdb:tv:3000:season:3:en-US'
        : `tmdb:tv:3000:absolute:${groupId}:v1`
      getDb()
        .update(metaCache)
        .set({ fetchedAt: new Date(Date.now() - 2 * DAY_MS) })
        .where(eq(metaCache.key, groupKey))
        .run()
      groupStatus = 503
      expect(await checkAnimeMapping(torrent.animeBinding!)).toBe(
        'unavailable',
      )
      groupStatus = 200
      reordered = true
      const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
      try {
        expect(await checkAnimeMapping(torrent.animeBinding!)).toBe('mismatch')
      }
      finally {
        clock.mockRestore()
      }
      expect(
        (await app.inject({ method: 'DELETE', url, cookies: owner }))
          .statusCode,
      ).toBe(200)
      expect((await app.inject({ url, cookies: owner })).json()).toMatchObject({
        savedOrderId: null,
      })
      expect(await checkAnimeMapping(torrent.animeBinding!)).toBe('mismatch')
      expect(
        getDb()
          .select()
          .from(mediaFiles)
          .where(eq(mediaFiles.titleId, SERIES))
          .all(),
      ).toEqual([
        expect.objectContaining({
          ...newEpisode,
          torrentId: torrent.id,
          fileIndex: 0,
        }),
      ])
    },
  )

  it.each([false, true])(
    'перезапускает ожидающий захват с проверкой ревизии: $0',
    async (changed) => {
      setupMap()
      const follow = following()
      metadata(['S02E08.mkv'])
      inspected = inspectionOverride!
      const torrent = getDb()
        .insert(torrents)
        .values({
          infoHash: SINGLE_HASH,
          source: 'file',
          name: inspected.name,
          titleId: SERIES,
          status: 'ready',
          files: [
            { path: '.pad/1', padding: true, size: 1 },
            { path: 'S02E08.mkv', padding: false, size: 4 },
          ],
          torrentFile: Buffer.from(sampleTorrentFile()),
        })
        .returning()
        .get()
      const release = candidates()[0]!
      const match = animeEntry(SERIES, release.parsed, ['Quiet Harbor'])
      if (!('entry' in match))
        throw new Error(match.error)
      const pending = pendingOf({
        ...release,
        animeEpisode: animeProof(match.entry),
      })
      expect(
        claimAnimeTorrent(torrent, follow, pending)?.animeBinding?.fileIndex,
      ).toBeNull()
      getDb()
        .insert(followEpisodes)
        .values({
          followId: follow.id,
          ...episode,
          firstSeenAt: new Date(),
          torrentId: torrent.id,
          pending,
        })
        .run()

      setupMap(
        70008,
        changed ? 'Revised synthetic evidence' : 'Synthetic fixture',
      )
      await continueGrabs(followById)

      const resumed = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.id, torrent.id))
        .get()!
      if (changed) {
        expect(rows(follow.id)[0]).toMatchObject({
          torrentId: null,
          pending: null,
        })
        expect(resumed.selectedFiles).toBeNull()
        expect(planVideos(resumed, 'series')).toEqual([])
        expect(getDb().select().from(releaseBlocklist).all()).toEqual([])
        expect(claimAnimeTorrent(torrent, follow, pending)).toBeUndefined()
      }
      else {
        expect(resumed.selectedFiles).toEqual([1])
        expect(resumed.animeBinding).toMatchObject({ fileIndex: 1 })
        expect(planVideos(resumed, 'series')).toEqual([
          { fileIndex: 1, episode },
        ])
      }
    },
  )

  it('сохраняет ручную привязку, сделанную после проверки метаданных', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    const entered = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const ensure = storage.ensureSpaceFor
    const space = vi
      .spyOn(storage, 'ensureSpaceFor')
      .mockImplementationOnce(async (...args) => {
        entered.resolve()
        await resume.promise
        return ensure(...args)
      })
    const running = decideFollow(follow, candidates())

    try {
      await entered.promise
      const torrent = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.infoHash, SINGLE_HASH))
        .get()!
      expect(torrent.animeBinding).toMatchObject({ fileIndex: 0 })
      await setTorrentTitle(torrent, SERIES)
      resume.resolve()
      await running

      const current = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.id, torrent.id))
        .get()!
      expect(current).toMatchObject({
        matchStatus: 'user',
        selectedFiles: null,
      })
      expect(planVideos(current, 'series')).toEqual([])
      expect(rows(follow.id)[0]).toMatchObject({
        torrentId: null,
        pending: null,
      })
    }
    finally {
      resume.resolve()
      await running
      space.mockRestore()
    }
  })

  it('возвращает прежний выбор движка, если режим изменили во время POST', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    const entered = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const original = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      if (
        new URL(String(input)).pathname === '/torrents'
          && init?.method === 'POST'
      ) {
        entered.resolve()
        await resume.promise
      }
      return original(input, init)
    })

    const running = decideFollow(follow, candidates())
    try {
      await entered.promise
      getDb()
        .update(follows)
        .set({ mode: 'notify' })
        .where(eq(follows.id, follow.id))
        .run()
      resume.resolve()
      await running

      const torrent = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.infoHash, SINGLE_HASH))
        .get()!
      expect(torrent).toMatchObject({
        retention: 'cache',
        selectedFiles: null,
      })
      expect(enginePuts).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: `/torrents/${SINGLE_HASH}/files`,
            body: expect.objectContaining({ files: [] }),
          }),
        ]),
      )
      expect(rows(follow.id)[0]).toMatchObject({
        torrentId: null,
        pending: null,
      })
    }
    finally {
      resume.resolve()
      await running
    }
  })

  it('освобождает устаревшую привязку после начала загрузки и допускает свежую карту', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    await decideFollow(follow, candidates())

    const original = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.infoHash, SINGLE_HASH))
      .get()!
    expect(original.animeBinding).toMatchObject({ fileIndex: 0 })
    expect(rows(follow.id)[0]).toMatchObject({
      torrentId: original.id,
      fileIndex: 0,
      pending: null,
    })

    setupMap(70008, 'Revised synthetic evidence')
    live = [
      {
        ...liveOf(SINGLE_HASH, 4),
        fileProgress: [4],
        bytesWanted: 4,
        selected: [0],
      },
    ]
    await syncLibrary()
    await syncLibrary()

    const stale = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.id, original.id))
      .get()!
    expect(stale).toMatchObject({
      retention: 'cache',
      selectedFiles: null,
      animeBinding: original.animeBinding,
    })
    expect(rows(follow.id)[0]).toMatchObject({
      torrentId: null,
      fileIndex: null,
      pending: null,
    })
    expect(planVideos(stale, 'series')).toEqual([])

    await decideFollow(follow, candidates())
    const renewed = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.id, original.id))
      .get()!
    expect(renewed.animeBinding?.revision).not.toBe(
      original.animeBinding?.revision,
    )
    expect(renewed.selectedFiles).toEqual([0])
    expect(rows(follow.id)[0]).toMatchObject({
      torrentId: renewed.id,
      fileIndex: 0,
    })
  })

  it('восстанавливает выбор после сбоя компенсации даже без активного слежения', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    const entered = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const original = fetchMock.getMockImplementation()!
    let fail = true
    fetchMock.mockImplementation(async (input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/torrents' && init?.method === 'POST') {
        entered.resolve()
        await resume.promise
      }
      if (path.endsWith('/files') && init?.method === 'PUT' && fail)
        return new Response('temporarily unavailable', { status: 503 })
      return original(input, init)
    })

    const running = decideFollow(follow, candidates())
    try {
      await entered.promise
      const attempted = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.infoHash, SINGLE_HASH))
        .get()!
      expect(attempted.animeBinding).toMatchObject({
        fileIndex: 0,
        selectionPending: true,
      })
      getDb().delete(follows).where(eq(follows.id, follow.id)).run()
      resume.resolve()
      await running

      const unresolved = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.id, attempted.id))
        .get()!
      expect(unresolved.animeBinding?.selectionPending).toBe(true)
      const replacementFollow = following()
      const release = candidates()[0]!
      const replacement = pendingOf({
        ...release,
        animeEpisode: animeProof(unresolved.animeBinding!),
      })
      expect(
        claimAnimeTorrent(unresolved, replacementFollow, replacement),
      ).toBeUndefined()
      getDb().delete(follows).where(eq(follows.id, replacementFollow.id)).run()
      fail = false
      await followAutomation()

      const recovered = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.id, attempted.id))
        .get()!
      expect(recovered).toMatchObject({
        retention: 'cache',
        selectedFiles: null,
      })
      expect(recovered.animeBinding?.selectionPending).toBeUndefined()
      expect(enginePuts).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            body: expect.objectContaining({ files: [] }),
          }),
        ]),
      )
      const resumedFollow = following()
      expect(
        claimAnimeTorrent(recovered, resumedFollow, replacement)?.animeBinding?.followId,
      ).toBe(resumedFollow.id)
    }
    finally {
      resume.resolve()
      await running
    }
  })

  it('отключает чисто автоматическую закачку после удаления слежения до импорта', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    await decideFollow(follow, candidates())

    const original = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.infoHash, SINGLE_HASH))
      .get()!
    getDb().delete(follows).where(eq(follows.id, follow.id)).run()
    live = [
      {
        ...liveOf(SINGLE_HASH, 4),
        fileProgress: [4],
        bytesWanted: 4,
        selected: [0],
      },
    ]
    await syncLibrary()
    await syncLibrary()

    const stale = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.id, original.id))
      .get()!
    expect(stale).toMatchObject({
      retention: 'cache',
      selectedFiles: null,
      animeBinding: original.animeBinding,
    })
    expect(planVideos(stale, 'series')).toEqual([])
  })

  it('возвращает выбор, если владелец защитил группу во время освобождения устаревшей привязки', async () => {
    setupMap()
    metadata([video])
    const follow = following()
    await decideFollow(follow, candidates())
    const original = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.infoHash, SINGLE_HASH))
      .get()!
    const group = groupForTorrent(original.id)!
    const entered = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const engine = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      if (
        new URL(String(input)).pathname.endsWith('/files')
          && init?.method === 'PUT'
          && JSON.parse(String(init.body)).files.length === 0
      ) {
        entered.resolve()
        await resume.promise
      }
      return engine(input, init)
    })

    setupMap(70008, 'Revised synthetic evidence')
    live = [
      {
        ...liveOf(SINGLE_HASH, 4),
        fileProgress: [4],
        bytesWanted: 4,
        selected: [0],
      },
    ]
    const running = syncLibrary().then(() => syncLibrary())
    try {
      await entered.promise
      expect(protectGroup(group.id, true, group.revision)).toBeDefined()
      resume.resolve()
      await running

      expect(enginePuts.map(call => call.body)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ files: [] }),
          expect.objectContaining({ files: [0] }),
        ]),
      )
      expect(groupForTorrent(original.id)?.manualProtection).toBe(true)
      const protectedTorrent = getDb()
        .select()
        .from(torrents)
        .where(eq(torrents.id, original.id))
        .get()!
      expect(protectedTorrent).toMatchObject({
        retention: 'keep',
        selectedFiles: [0],
      })
      expect(protectedTorrent.animeBinding?.selectionPending).toBeUndefined()
      expect(rows(follow.id)[0]).toMatchObject({
        torrentId: null,
        fileIndex: null,
      })
    }
    finally {
      resume.resolve()
      await running
    }
  })

  it('v3 с лучшим качеством не заменяет уже размещённую каноническую серию', async () => {
    setupMap()
    libraryEpisodes(8)
    const follow = following()

    await decideFollow(
      follow,
      candidates('[ExampleGroup] Quiet Harbor - 025v3 [2160p WEB-DL] Original'),
    )

    expect(torrentDownloads).toBe(0)
    expect(
      getDb()
        .select()
        .from(mediaFiles)
        .where(eq(mediaFiles.titleId, SERIES))
        .all(),
    ).toEqual([expect.objectContaining({ ...episode, torrentId: null })])
  })

  it.each([
    { paths: ['[ExampleGroup] Quiet Harbor - 026 [1080p].mkv'] },
    { paths: [video, 'Another full episode.mkv'] },
    { paths: ['025.mkv'] },
    { paths: [`Season 7/${video}`] },
    { paths: [`Cour 2/${video}`] },
    { paths: ['S02E08 [OVA].mkv'] },
  ])('не запускает payload для неверных файлов: $paths', async ({ paths }) => {
    setupMap()
    metadata(paths)
    const follow = following()

    await decideFollow(follow, candidates())

    expect(torrentDownloads).toBe(1)
    const downloads = fetchMock.mock.calls.filter(
      ([input, init]) =>
        new URL(String(input)).pathname === '/torrents'
          && init?.method === 'POST',
    )
    expect(downloads).toEqual([])
    const torrent = getDb()
      .select()
      .from(torrents)
      .where(eq(torrents.infoHash, SINGLE_HASH))
      .get()
    expect(torrent).toMatchObject({
      animeBinding: { fileIndex: null },
      selectedFiles: null,
    })
    expect(rows(follow.id)[0]?.torrentId).toBeNull()
    expect(getDb().select().from(releaseBlocklist).all()).toEqual([])
  })

  it.each([
    { tmdbEpisodeId: 90008, raw: title, mode: 'download' as const },
    { tmdbEpisodeId: 70008, raw: title, mode: 'notify' as const },
    {
      tmdbEpisodeId: 70008,
      raw: '[DifferentGroup] Quiet Harbor - 025 [1080p]',
      mode: 'download' as const,
    },
    {
      tmdbEpisodeId: 70008,
      raw: 'Quiet Harbor S2 Part 2 - 08 [1080p]',
      mode: 'download' as const,
    },
  ])(
    'отказывает до захвата при неподтверждённой схеме или режиме: $raw $mode $tmdbEpisodeId',
    async ({ tmdbEpisodeId, raw, mode }) => {
      setupMap(tmdbEpisodeId)
      const follow = following({ mode })

      await decideFollow(follow, candidates(raw))

      expect(torrentDownloads).toBe(0)
      expect(rows(follow.id)).toEqual([])
    },
  )
})

describe('автоматика «Следить»', () => {
  it.each([
    { kind: 'series' as const, state: 'active' as const },
    { kind: 'series' as const, state: 'paused' as const },
    { kind: 'movie' as const, state: 'active' as const },
  ])(
    'переоценивает pending следующим поисковым проходом после смены профиля: $kind/$state',
    async ({ kind, state }) => {
      const now = new Date()
      const firstSeenAt = new Date(now.getTime() - HOUR_MS)
      const follow = insertFollow({
        kind,
        state,
        titleId: kind === 'movie' ? 'tmdb:movie:3001' : SERIES,
        startSeason: kind === 'movie' ? 0 : 2,
        startEpisode: kind === 'movie' ? 0 : 8,
        mode: 'notify',
        lastSearchAt: now,
        nextSearchAt: new Date(now.getTime() + DAY_MS),
      })
      getDb()
        .insert(followEpisodes)
        .values({
          followId: follow.id,
          season: follow.startSeason,
          episode: follow.startEpisode,
          firstSeenAt,
          waitUntil: new Date(now.getTime() + HOUR_MS),
          pending: { id: 'old', title: 'The.Paper.Lantern.720p', seeders: 1 },
        })
        .run()
      // nextSearchAt сам по себе не делает поиск due при недавнем lastSearchAt.
      getDb()
        .update(follows)
        .set({ nextSearchAt: null })
        .where(eq(follows.id, follow.id))
        .run()
      expect(await searchPass([followById(follow.id)!], now)).toBe(false)
      expect(indexerSearches).toBe(0)

      saveSourceProfile({ qualities: ['2160p', '1080p', '720p', 'SD'] })
      if (state === 'paused')
        updateFollow(follow.id, { state: 'active' })
      expect(await searchPass([followById(follow.id)!], now)).toBe(true)
      expect(indexerSearches).toBeGreaterThan(0)
      expect(followById(follow.id)!.lastSearchAt).toEqual(now)
      expect(rows(follow.id)[0]!.firstSeenAt).toEqual(firstSeenAt)
    },
  )

  it('завершающийся поиск не восстанавливает расписание после смены профиля', async () => {
    const follow = insertFollow({ mode: 'notify', audio: 'ru', waitHours: 0 })
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    const now = new Date()
    const spy = vi
      .spyOn(notify, 'announceWaiting')
      .mockImplementationOnce(async () => {
        saveSourceProfile({ qualities: ['2160p', '1080p', '720p', 'SD'] })
      })
    try {
      expect(await searchPass([follow], now)).toBe(true)
      expect(spy).toHaveBeenCalled()
      expect(followById(follow.id)).toMatchObject({
        lastSearchAt: null,
        nextSearchAt: null,
      })
      const next = new Date(now.getTime() + 60_000)
      expect(await searchPass([followById(follow.id)!], next)).toBe(true)
      expect(followById(follow.id)!.lastSearchAt).toEqual(next)
      expect(rows(follow.id).some(row => row.picked)).toBe(true)
    }
    finally {
      spy.mockRestore()
    }
  })

  it('после смены профиля не продолжает старую очередь pending', async () => {
    const follow = insertFollow({ mode: 'notify' })
    for (const episode of [1, 2]) {
      getDb()
        .insert(followEpisodes)
        .values({
          followId: follow.id,
          season: 2,
          episode,
          firstSeenAt: new Date(Date.now() - 2 * HOUR_MS),
          waitUntil: new Date(Date.now() - HOUR_MS),
          pending: {
            id: `candidate-${episode}`,
            indexerId: 'indexer-001',
            title: `Quiet.Harbor.S02E0${episode}.1080p.MVO`,
            seeders: 40,
          },
        })
        .run()
    }
    const spy = vi
      .spyOn(picks, 'pickCandidate')
      .mockImplementationOnce(async () => {
        saveSourceProfile({ qualities: ['2160p', '1080p', '720p', 'SD'] })
        return 'picked'
      })
    try {
      await grabPending(follow)
      expect(spy).toHaveBeenCalledTimes(1)
      expect(rows(follow.id).every(row => !row.pending)).toBe(true)
    }
    finally {
      spy.mockRestore()
    }
  })

  it.each(
    [
      { path: 'pending', outcome: 'file', changed: true },
      { path: 'pending', outcome: 'error', changed: true },
      { path: 'pending', outcome: 'empty', changed: true },
      { path: 'pending', outcome: 'ready', changed: true },
      { path: 'pending', outcome: 'live', changed: true },
      { path: 'pending', outcome: 'space', changed: true },
      { path: 'pending', outcome: 'no_space', changed: true },
      { path: 'pending', outcome: 'started', changed: true },
      { path: 'decision', outcome: 'file', changed: true },
      { path: 'decision', outcome: 'error', changed: true },
      { path: 'decision', outcome: 'empty', changed: true },
      { path: 'decision', outcome: 'ready', changed: true },
      { path: 'decision', outcome: 'live', changed: true },
      { path: 'decision', outcome: 'space', changed: true },
      { path: 'decision', outcome: 'no_space', changed: true },
      { path: 'decision', outcome: 'started', changed: true },
      { path: 'pending', outcome: 'file', changed: false },
      { path: 'decision', outcome: 'file', changed: false },
    ].flatMap(item => [
      { ...item, policy: false },
      ...(item.changed ? [{ ...item, policy: true }] : []),
    ]),
  )(
    'проверяет профиль при асинхронном захвате: $path/$outcome/changed=$changed',
    async ({ path, outcome, changed, policy }) => {
      const follow = insertFollow({ waitHours: 0, audio: 'ru' })
      const release = {
        id: 'delayed-candidate',
        title: PACK_TITLE,
        infoHash: PACK_HASH,
        link: {
          url: `https://a.indexer.example/download/${PACK_HASH}`,
          indexerId: getDb().select().from(indexers).get()!.id,
          indexerOrigin: 'https://a.indexer.example',
        },
        indexers: [],
        seeders: 40,
        size: 12 * GB,
        parsed: parseRelease(PACK_TITLE),
        match: { confidence: 'high' as const, issues: [] },
      }
      if (path === 'pending') {
        getDb()
          .insert(followEpisodes)
          .values({
            followId: follow.id,
            season: 2,
            episode: 1,
            firstSeenAt: new Date(Date.now() - 2 * HOUR_MS),
            waitUntil: new Date(Date.now() - HOUR_MS),
            pending: pendingOf(release),
          })
          .run()
      }
      const entered = Promise.withResolvers<void>()
      const resume = Promise.withResolvers<void>()
      const originalFetch = fetchMock.getMockImplementation()!
      const hasMetadata = [
        'ready',
        'live',
        'space',
        'no_space',
        'started',
      ].includes(outcome)
      const originalEnsureSpace = storage.ensureSpaceFor
      const spaceSpy
        = outcome === 'space' || outcome === 'no_space'
          ? vi
              .spyOn(storage, 'ensureSpaceFor')
              .mockImplementationOnce(async (...args) => {
                entered.resolve()
                await resume.promise
                if (outcome === 'no_space')
                  disk.free = 0
                return originalEnsureSpace(...args)
              })
          : undefined
      const originalAcquire = watch.acquire
      const spy
        = outcome === 'empty' || outcome === 'ready'
          ? vi
              .spyOn(watch, 'acquire')
              .mockImplementationOnce(async (...args) => {
                const torrent
                  = outcome === 'ready'
                    ? await originalAcquire(...args)
                    : undefined
                entered.resolve()
                await resume.promise
                return torrent
              })
          : undefined
      fetchMock.mockImplementation(async (input, init) => {
        if (
          (!hasMetadata
            && new URL(String(input)).pathname.startsWith('/download/'))
          || (outcome === 'live'
            && engineAdds.length > 0
            && new URL(String(input)).pathname === '/torrents'
            && (init?.method ?? 'GET') === 'GET')
          || (outcome === 'started'
            && new URL(String(input)).pathname === '/torrents'
            && init?.method === 'POST')
        ) {
          entered.resolve()
          await resume.promise
          if (outcome === 'error')
            return new Response('unavailable', { status: 503 })
        }
        return originalFetch(input, init)
      })
      try {
        const running
          = path === 'pending'
            ? grabPending(follow)
            : decideFollow(follow, [release])
        await entered.promise
        if (changed) {
          if (policy) {
            updateFollow(follow.id, {
              rules: { voicePolicy: { mode: 'only', studio: 'NewStudio' } },
            })
          }
          else {
            saveSourceProfile({ qualities: ['2160p', '1080p', '720p', 'SD'] })
          }
        }
        resume.resolve()
        await running

        if (changed && outcome !== 'started') {
          expect(
            rows(follow.id).every(row => !row.pending && !row.torrentId),
          ).toBe(true)
          // A completed acquire may keep metadata, but never selects files.
          expect(engineAdds).toHaveLength(hasMetadata ? 1 : 0)
          expect(enginePuts).toHaveLength(0)
          expect(getDb().select().from(torrents).all()).toHaveLength(
            hasMetadata ? 1 : 0,
          )
        }
        else {
          // Inspect and add are separate engine requests.
          expect(engineAdds).toHaveLength(2)
          expect(
            rows(follow.id).some(
              row => row.torrentId && row.fileIndex !== null,
            ),
          ).toBe(true)
        }
      }
      finally {
        resume.resolve()
        spy?.mockRestore()
        spaceSpy?.mockRestore()
      }
    },
  )

  it('не захватывает старое решение после смены профиля во время уведомления', async () => {
    const follow = insertFollow({
      waitHours: 0,
      mode: 'notify',
      audio: 'original',
    })
    const title = 'Quiet.Harbor.S02E01.2024.WEB-DL.1080p'
    const spy = vi
      .spyOn(notify, 'announceWaiting')
      .mockImplementationOnce(async () => {
        saveSourceProfile({ qualities: ['2160p', '1080p', '720p', 'SD'] })
      })
    try {
      await decideFollow(follow, [
        {
          id: 'candidate',
          title,
          indexers: [],
          seeders: 40,
          size: 2 * GB,
          parsed: parseRelease(title),
          match: { confidence: 'high', issues: [] },
        },
      ])
      expect(spy).toHaveBeenCalled()
      expect(
        rows(follow.id).every(
          row => !row.picked && !row.torrentId && !row.pending,
        ),
      ).toBe(true)
      expect(engineAdds).toHaveLength(0)
    }
    finally {
      spy.mockRestore()
    }
  })

  it.each(['notify', 'download'] as const)(
    'explicit any ignores old pins and type waiting in %s without auto-pinning',
    async (mode) => {
      libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
      items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]
      pinVoice(SERIES, 1, { studio: 'NewStudio' })
      const follow = insertFollow({ mode, voiceMode: 'any', waitHours: 24 })
      await followAutomation(new Date())
      expect(rows(follow.id)[0]?.pending).toBeNull()
      if (mode === 'notify') {
        expect(rows(follow.id)[0]?.picked?.studio).toBe('LostFilm')
        expect(getDb().select().from(torrents).all()).toEqual([])
      }
      else {
        expect(rows(follow.id)[0]?.torrentId).not.toBeNull()
      }
      expect(
        getDb()
          .select()
          .from(titleVoices)
          .all()
          .map(row => row.season),
      ).toEqual([1])
    },
  )

  it.each([0, 24])(
    'only never falls back at waitHours=%s despite conflicting pin',
    async (waitHours) => {
      libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
      items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]
      pinVoice(SERIES, 2, { studio: 'LostFilm' })
      const follow = insertFollow({
        mode: 'notify',
        voiceMode: 'only',
        voiceStudio: 'NewStudio',
        voiceStrict: true,
        waitHours,
      })
      await followAutomation(new Date())
      expect(rows(follow.id).every(row => !row.picked && !row.pending)).toBe(
        true,
      )
      expect(getDb().select().from(torrents).all()).toEqual([])
    },
  )

  it('ищет при включении и качает из пака только нужные серии своей студии', async () => {
    // Озвучка прошлого сезона переходит в новый
    pinVoice(SERIES, 1, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)

    const torrent = getDb().select().from(torrents).get()

    expect(indexerSearches).toBeGreaterThan(0)
    expect(torrent).toMatchObject({
      infoHash: PACK_HASH,
      titleId: SERIES,
      origin: 'follow',
      retention: 'keep',
      selectedFiles: [5, 6, 7],
    })
    expect(
      rows(follow.id).map(row => [row.episode, row.fileIndex, row.torrentId]),
    ).toEqual([
      [6, 5, torrent!.id],
      [7, 6, torrent!.id],
      [8, 7, torrent!.id],
    ])
    // Первая закачка закрепила студию за сезоном
    expect(
      getDb().select().from(titleVoices).where(eq(titleVoices.season, 2)).get(),
    ).toMatchObject({ studio: 'LostFilm' })
    // Пак сезона с адресом темы — отслеживаемая тема, сезон качается ею
    const topic = getDb().select().from(trackedTopics).get()

    expect(topic).toMatchObject({
      titleId: SERIES,
      detailsUrl: 'https://tracker.example/topic/aaaa',
      torrentId: torrent!.id,
      infoHash: PACK_HASH,
      season: 2,
      episodesTo: 8,
      episodesTotal: 12,
      refresh: null,
    })
    expect(getDb().select().from(followSeasons).get()).toMatchObject({
      season: 2,
      topicId: topic!.id,
    })
    expect(historyKinds(follow.id).sort()).toEqual([
      'found',
      'grabbed',
      'search',
    ])

    const saved = followById(follow.id)!

    expect(saved.lastSearchAt).toEqual(now)
    expect(saved.nextSearchAt!.getTime()).toBeGreaterThan(now.getTime())
    expect(
      (await followStates(saved))
        .filter(item => item.season === 2)
        .map(item => item.state),
    ).toEqual([
      ...Array.from({ length: 5 }).fill('in_library'),
      'downloading',
      'downloading',
      'downloading',
      ...Array.from({ length: 4 }).fill('upcoming'),
    ])
    // Своя студия — ни «ждём», ни «взяли другую»
    expect(inbox()).toEqual([])

    // Серии пака легли в библиотеку: одно сообщение на тайтл
    libraryEpisodes(6, 7, 8)
    await followAutomation(new Date(now.getTime() + 60_000))
    await followAutomation(new Date(now.getTime() + 120_000))

    expect(inbox()).toEqual([
      {
        kind: 'follow_downloaded',
        params: expect.objectContaining({
          titleId: SERIES,
          episodes: 'S2E6–E8',
          count: 3,
          studio: 'LostFilm',
          quality: '1080p',
        }),
      },
    ])
  })

  it('чужая студия ждёт окна, потом качается без нового поиска', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow({ voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)

    expect(getDb().select().from(torrents).all()).toEqual([])

    const [episode8] = rows(follow.id)

    expect(episode8).toMatchObject({
      episode: 8,
      firstSeenAt: now,
      waitUntil: new Date(now.getTime() + 24 * HOUR_MS),
      pending: expect.objectContaining({
        infoHash: SINGLE_HASH,
        studio: 'NewStudio',
      }),
    })
    // Ссылка индексатора в базе — шифртекстом
    expect(JSON.stringify(episode8!.pending)).not.toContain(
      'a.indexer.example/download',
    )
    expect(episode8!.decisions![0]).toMatchObject({
      verdict: 'pending',
      rejections: [
        expect.objectContaining({
          code: 'wait',
          params: expect.objectContaining({ studio: 'LostFilm' }),
        }),
      ],
    })

    expect(inbox()).toEqual([
      {
        kind: 'follow_waiting',
        params: expect.objectContaining({
          episodes: 'S2E8',
          studio: 'NewStudio',
          quality: '1080p',
          wait: { studio: 'LostFilm' },
          until: episode8!.waitUntil!.toISOString(),
        }),
      },
    ])

    const waiting = (await followStates(followById(follow.id)!)).find(
      item => item.episode === 8,
    )

    expect(waiting).toMatchObject({
      state: 'waiting',
      waitUntil: episode8!.waitUntil,
    })

    const searches = indexerSearches

    await grabPending(
      followById(follow.id)!,
      new Date(now.getTime() + 23 * HOUR_MS),
    )
    expect(getDb().select().from(torrents).all()).toEqual([])

    await grabPending(
      followById(follow.id)!,
      new Date(now.getTime() + 24 * HOUR_MS),
    )

    expect(indexerSearches).toBe(searches)
    expect(getDb().select().from(torrents).get()).toMatchObject({
      infoHash: SINGLE_HASH,
      origin: 'follow',
      selectedFiles: [0],
    })
    expect(rows(follow.id)[0]).toMatchObject({
      fileIndex: 0,
      pending: null,
      waitUntil: null,
    })
    // Чужая студия против студии из правил сезону не закрепляется
    expect(getDb().select().from(titleVoices).all()).toEqual([])
    expect(inbox().map(item => item.kind)).toEqual([
      'follow_waiting',
      'follow_other_voice',
    ])
    expect(inbox()[1]!.params).toMatchObject({
      episodes: 'S2E8',
      studio: 'NewStudio',
      own: 'LostFilm',
    })
  })

  it('целевой поиск без отложенного кандидата не подменяет его худшим', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow({ voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)

    // Индексатор больше не отдаёт отложенного: в ответе только 720p
    const worse = 'd'.repeat(40)

    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 720p | NewStudio',
        hash: worse,
        size: GB,
      },
    ]
    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + HOUR_MS))

    const [episode8] = rows(follow.id)

    expect(episode8).toMatchObject({
      waitUntil: new Date(now.getTime() + 24 * HOUR_MS),
      pending: expect.objectContaining({ infoHash: SINGLE_HASH }),
    })
    expect(
      episode8!.decisions!.map(item => [item.infoHash, item.verdict]),
    ).toEqual([
      [SINGLE_HASH, 'pending'],
      [worse, 'rejected'],
    ])
  })

  it('отложенный пак на несколько серий приходит в целевой поиск один раз', async () => {
    libraryEpisodes(1, 2, 3, 4, 5)

    const delayed = 'e'.repeat(40)

    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 1-8 из 12 (2024) WEB-DL 1080p | NewStudio',
        hash: delayed,
      },
    ]

    const follow = insertFollow({ voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)

    // Индексатор больше не отдаёт отложенного пака
    items = []
    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + HOUR_MS))

    const waiting = rows(follow.id)

    expect(waiting.map(row => [row.episode, row.pending?.infoHash])).toEqual([
      [6, delayed],
      [7, delayed],
      [8, delayed],
    ])

    for (const row of waiting) {
      expect(
        row
          .decisions!.filter(item => item.infoHash === delayed)
          .map(item => item.verdict),
      ).toEqual(['pending'])
    }
  })

  it.each([false, true])(
    'metadata wait revalidates policy; changed=%s',
    async (changed) => {
      libraryEpisodes(1, 2, 3, 4, 5, 6, 7)

      const follow = insertFollow({ voiceStudio: 'LostFilm' })
      const now = new Date()
      const magnet = `magnet:?xt=urn:btih:${SINGLE_HASH}`
      const torrent = getDb()
        .insert(torrents)
        .values({
          infoHash: SINGLE_HASH,
          name: SINGLE_HASH,
          source: 'magnet',
          magnet,
          status: 'resolving',
          origin: 'follow',
          titleId: SERIES,
        })
        .returning()
        .get()

      // Окно ожидания вышло, захват ждёт метаданные magnet
      getDb()
        .insert(followEpisodes)
        .values({
          followId: follow.id,
          season: 2,
          episode: 8,
          firstSeenAt: new Date(now.getTime() - 24 * HOUR_MS),
          torrentId: torrent.id,
          grabbedAt: now,
          pending: {
            id: 'magnet-candidate',
            indexerId: 'indexer-001',
            title:
              'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
            infoHash: SINGLE_HASH,
            magnet,
            seeders: 30,
            studio: 'NewStudio',
          },
        })
        .run()

      await continueGrabs(followById, now)
      expect(rows(follow.id)[0]!.fileIndex).toBeNull()

      inspected = single
      getDb()
        .update(torrents)
        .set({
          status: 'ready',
          name: single.name,
          torrentFile: Buffer.from(sampleTorrentFile()),
          pieceLength: single.pieceLength,
          files: single.files.map(file => ({
            path: file.path,
            size: file.length,
            padding: file.padding,
          })),
        })
        .where(eq(torrents.id, torrent.id))
        .run()

      if (changed) {
        updateFollow(follow.id, {
          rules: { voicePolicy: { mode: 'only', studio: 'LostFilm' } },
        })
      }
      await continueGrabs(followById, new Date(now.getTime() + 60_000))

      if (changed) {
        expect(rows(follow.id)[0]).toMatchObject({
          fileIndex: null,
          torrentId: null,
          pending: null,
        })
        expect(enginePuts).toHaveLength(0)
        return
      }
      expect(rows(follow.id)[0]).toMatchObject({ fileIndex: 0, pending: null })
      expect(getDb().select().from(titleVoices).all()).toEqual([])
    },
  )

  it('нет места — `no_space`, кандидат остаётся; место вернулось — качается', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    disk.free = 1 * GB

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)

    expect(rows(follow.id).map(row => row.stateNote)).toEqual([
      'no_space',
      'no_space',
      'no_space',
    ])
    expect(
      (await followStates(followById(follow.id)!))
        .filter(item => item.state === 'no_space')
        .map(item => item.episode),
    ).toEqual([6, 7, 8])

    disk.free = 512 * GB
    await grabPending(
      followById(follow.id)!,
      new Date(now.getTime() + 15 * 60_000),
    )

    expect(
      rows(follow.id).map(row => [row.stateNote, row.fileIndex]),
    ).toEqual([
      [null, 5],
      [null, 6],
      [null, 7],
    ])
  })

  it('зависшая раздача — в чёрный список, серии снова нужные, повторный поиск её не берёт', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow()
    const now = Date.now()

    await followAutomation(new Date(now))

    const torrent = getDb().select().from(torrents).get()!
    const state = new Map([[PACK_HASH, liveOf(PACK_HASH, 1 * GB)]])

    await checkStalled(state, followById, now)
    await checkStalled(state, followById, now + STALL_AFTER_MS - 1)
    expect(getDb().select().from(releaseBlocklist).all()).toEqual([])

    await checkStalled(state, followById, now + STALL_AFTER_MS)

    expect(getDb().select().from(releaseBlocklist).get()).toMatchObject({
      infoHash: PACK_HASH,
      reason: 'stalled',
      expiresAt: new Date(now + STALL_AFTER_MS + 7 * DAY_MS),
    })
    expect(
      rows(follow.id).map(row => [row.torrentId, row.fileIndex]),
    ).toEqual([
      [null, null],
      [null, null],
      [null, null],
    ])
    // Выбор снят: раздача вернулась в кэш
    expect(getDb().select().from(torrents).get()).toMatchObject({
      id: torrent.id,
      retention: 'cache',
      selectedFiles: null,
    })
    expect(enginePuts).toContainEqual({
      path: `/torrents/${PACK_HASH}/files`,
      body: { files: [], first: [], low: [] },
    })
    expect(requestedSearch(follow.id)).toBe('retry')
    expect(historyKinds(follow.id)).toContain('failed')

    // Повторный поиск находит ту же раздачу, но не берёт её
    clearSearchCache()

    const searches = indexerSearches

    await followAutomation(new Date(now + STALL_AFTER_MS + 60_000))

    expect(indexerSearches).toBeGreaterThan(searches)
    expect(requestedSearch(follow.id)).toBeUndefined()

    const episode6 = rows(follow.id)[0]!

    expect(episode6.torrentId).toBeNull()
    expect(episode6.decisions![0]).toMatchObject({
      infoHash: PACK_HASH,
      verdict: 'rejected',
      rejections: [expect.objectContaining({ code: 'blocklisted' })],
    })
  })

  it('нет места — следующая попытка не раньше чем через 15 минут', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    disk.free = 1 * GB

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)
    expect(rows(follow.id).map(row => row.stateNote)).toEqual([
      'no_space',
      'no_space',
      'no_space',
    ])

    const requests = indexerRequests

    await followAutomation(new Date(now.getTime() + 30_000))
    expect(indexerRequests).toBe(requests)

    disk.free = 512 * GB
    await followAutomation(new Date(now.getTime() + 16 * 60_000))
    expect(rows(follow.id).map(row => row.fileIndex)).toEqual([5, 6, 7])
  })

  it('в паке нет серий 7–8: качаются 1–6, под 7–8 та же раздача не берётся', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    items = [{ title: PACK_TITLE, hash: PARTIAL_HASH }]

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)

    expect(rows(follow.id).map(row => [row.episode, row.fileIndex])).toEqual([
      [1, 0],
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
      [6, 5],
      [7, null],
      [8, null],
    ])
    expect(getDb().select().from(releaseBlocklist).all()).toEqual([
      expect.objectContaining({
        infoHash: PARTIAL_HASH,
        releaseTitle: 'Quiet.Harbor.S02.1080p',
        detailsUrl: 'https://tracker.example/topic/cccc',
        reason: 'failed_check',
        episodes: ['2:7', '2:8'],
      }),
    ])

    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + 60_000))

    const episode7 = rows(follow.id)[6]!

    expect(episode7.torrentId).toBeNull()
    expect(episode7.decisions![0]).toMatchObject({
      infoHash: PARTIAL_HASH,
      verdict: 'rejected',
      rejections: [expect.objectContaining({ code: 'blocklisted' })],
    })
    expect(
      historyKinds(follow.id).filter(kind => kind === 'grabbed'),
    ).toHaveLength(1)
  })

  it('слежение остановили посреди прохода — раздача не добавляется', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow()

    onIndexerSearch = () =>
      getDb()
        .update(follows)
        .set({ state: 'paused' })
        .where(eq(follows.id, follow.id))
        .run()
    await followAutomation(new Date())

    expect(getDb().select().from(torrents).all()).toEqual([])
    expect(engineAdds).toEqual([])
  })

  it('слежение удалили посреди поиска — без ошибок и без раздачи', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow()
    const warn = vi.spyOn(logFor('catalog'), 'warn')

    onIndexerSearch = () =>
      getDb().delete(follows).where(eq(follows.id, follow.id)).run()

    try {
      await followAutomation(new Date())
      expect(warn).not.toHaveBeenCalled()
    }
    finally {
      warn.mockRestore()
    }

    expect(getDb().select().from(torrents).all()).toEqual([])
  })

  it('отложенный кандидат слежения, остановленного после начала прохода, не захватывается', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)

    const follow = insertFollow()
    const now = new Date()

    getDb()
      .insert(followEpisodes)
      .values({
        followId: follow.id,
        season: 2,
        episode: 8,
        firstSeenAt: new Date(now.getTime() - 2 * DAY_MS),
        pending: {
          id: 'single',
          title:
            'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
          infoHash: SINGLE_HASH,
          seeders: 30,
        },
        waitUntil: now,
      })
      .run()

    // Проход взял слежение до паузы
    const taken = followById(follow.id)!

    getDb()
      .update(follows)
      .set({ state: 'paused' })
      .where(eq(follows.id, follow.id))
      .run()
    await grabPending(taken, now)

    expect(getDb().select().from(torrents).all()).toEqual([])
  })

  it('«Это он» во время тика ждёт его: раздача берётся один раз', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow()
    const now = new Date()
    const unsure = getDb()
      .insert(followHistory)
      .values({
        followId: follow.id,
        titleId: SERIES,
        at: now,
        kind: 'unsure',
        season: 2,
        releaseTitle: PACK_TITLE,
        params: {
          issues: ['partialTitle'],
          candidate: {
            id: 'unsure-pack',
            title: PACK_TITLE,
            infoHash: PACK_HASH,
            seeders: 30,
          },
        },
      })
      .returning()
      .get()

    await Promise.all([followTick(now), confirmUnsure(unsure.id, now)])
    // Решение «Это он» идёт в фоне за тиком
    await underFollowLock(async () => {})

    expect(
      historyKinds(follow.id).filter(kind => kind === 'grabbed'),
    ).toHaveLength(1)
  })

  it('magnet кандидата хранится шифртекстом, старая запись с открытым читается', async () => {
    const magnet = `magnet:?xt=urn:btih:${SINGLE_HASH}&tr=https%3A%2F%2Ftracker.example%2Fannounce%3Fpasskey%3D0000`
    const title
      = 'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm'
    const candidate = pendingOf({
      id: 'magnet-release',
      title,
      indexers: [{ id: 'ix', name: 'Indexer A' }],
      magnet,
      infoHash: SINGLE_HASH,
      seeders: 30,
      parsed: parseRelease(title),
      match: { confidence: 'high', issues: [] },
    })

    expect(JSON.stringify(candidate)).not.toContain('tr=')
    expect(pendingMagnet(candidate)).toBe(magnet)

    // Запись прежней версии: magnet лежит открытым текстом
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)

    const follow = insertFollow()
    const now = new Date()

    inspected = single
    getDb()
      .insert(followEpisodes)
      .values({
        followId: follow.id,
        season: 2,
        episode: 8,
        firstSeenAt: new Date(now.getTime() - 2 * DAY_MS),
        pending: {
          id: 'old',
          title,
          magnet,
          seeders: 30,
          indexerId: 'indexer-001',
        },
        waitUntil: now,
      })
      .run()
    await grabPending(followById(follow.id)!, now)

    expect(getDb().select().from(torrents).get()?.magnet).toBe(magnet)
  })

  it.each(['notify', 'download'] as const)(
    'clears a pending %s candidate once its source disables automation',
    async (mode) => {
      libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
      const follow = insertFollow({ mode })
      const now = new Date()
      getDb()
        .insert(followEpisodes)
        .values({
          followId: follow.id,
          season: 2,
          episode: 8,
          firstSeenAt: new Date(now.getTime() - 2 * DAY_MS),
          waitUntil: now,
          pending: {
            id: 'pending-private',
            indexerId: 'indexer-001',
            title: EPISODE_8_TITLE,
            infoHash: SINGLE_HASH,
            seeders: 30,
          },
        })
        .run()
      getDb()
        .update(indexers)
        .set({ allowAutomation: false })
        .where(eq(indexers.id, 'indexer-001'))
        .run()
      try {
        await grabPending(followById(follow.id)!, now)
        expect(rows(follow.id)[0]).toMatchObject({
          pending: null,
          torrentId: null,
        })
        expect(engineAdds).toEqual([])
        expect(historyKinds(follow.id)).not.toContain('picked')
      }
      finally {
        getDb()
          .update(indexers)
          .set({ allowAutomation: true })
          .where(eq(indexers.id, 'indexer-001'))
          .run()
      }
    },
  )

  it('ссылка индексатора ответила 429 с Retry-After — фон не ходит к нему до срока', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
      },
    ]
    downloadFailure = new Response('slow down', {
      status: 429,
      headers: { 'Retry-After': '3600' },
    })

    insertFollow()

    const now = new Date()

    await followAutomation(now)

    const indexer = getDb().select().from(indexers).get()!
    expect(indexer.backoffUntil!.getTime()).toBeGreaterThan(
      now.getTime() + 50 * 60_000,
    )
    expect(indexer.retryAfterUntil).toEqual(indexer.backoffUntil)

    const requests = indexerRequests

    await followAutomation(new Date(now.getTime() + 20 * 60_000))
    expect(indexerRequests).toBe(requests)
  })

  it('слежение без тайтла в каталоге не занимает очередь поиска', async () => {
    const broken = insertFollow({ titleId: 'tmdb:tv:unknown' })
    const follow = insertFollow()
    const now = new Date()

    requestFollowSearch(broken.id)
    await followAutomation(now)
    await followAutomation(new Date(now.getTime() + 2 * 60_000))

    expect(followById(follow.id)!.lastSearchAt).not.toBeNull()
  })

  it('уборка истории не стирает «не нашли»: событие не повторяется', async () => {
    const follow = insertFollow({ startSeason: 1, lastSearchAt: new Date() })
    const states = await followStates(follow)

    expect(reportMissing(follow, states)).toHaveLength(8)

    const later = Date.now() + 60_000

    for (let chunk = 0; chunk < 11; chunk++) {
      getDb()
        .insert(followHistory)
        .values(
          Array.from({ length: 500 }, (_, index) => ({
            followId: follow.id,
            titleId: SERIES,
            at: new Date(later + chunk * 500 + index),
            kind: 'search' as const,
            params: {},
          })),
        )
        .run()
    }

    getDb()
      .insert(followHistory)
      .values(
        Array.from({ length: 300 }, (_, index) => ({
          followId: follow.id,
          titleId: SERIES,
          at: new Date(later - 1000 + index),
          kind: 'unsure' as const,
          releaseTitle: `Тихая гавань ${index} (2024) WEB-DL`,
          params: {},
        })),
      )
      .run()
    purgeHistory(new Date(later + 10_000))

    expect(reportMissing(follow, states)).toEqual([])
    // «Похоже, не уверены» уходят по общему лимиту
    expect(
      getDb()
        .select()
        .from(followHistory)
        .all()
        .filter(row => row.kind === 'unsure'),
    ).toEqual([])
  })

  it('во время паузы после `no_space` лента не скачивает `.torrent` снова', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    disk.free = 1 * GB

    insertFollow()

    const now = new Date()

    await followAutomation(now)

    const downloads = torrentDownloads

    // Лента индексатора приносит того же кандидата
    getDb().update(indexers).set({ checkStatus: 'ok' }).run()
    clearSearchCache()
    await followAutomation(new Date(now.getTime() + 60_000))

    expect(indexerSearches).toBeGreaterThan(1)
    expect(torrentDownloads).toBe(downloads)
  })

  it('раздача без infohash, запрещённая после добавления, узнаётся по странице', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
      },
    ]
    getDb()
      .insert(releaseBlocklist)
      .values({
        titleId: SERIES,
        infoHash: SINGLE_HASH,
        releaseTitle: single.name,
        reason: 'stalled',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + DAY_MS),
      })
      .run()

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)
    expect(torrentDownloads).toBe(1)

    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + 60_000))

    expect(torrentDownloads).toBe(1)
    expect(rows(follow.id)[0]!.decisions![0]).toMatchObject({
      verdict: 'rejected',
      rejections: [expect.objectContaining({ code: 'blocklisted' })],
    })
  })

  it('раздача без infohash под двумя показами: `.torrent` качается по разу на показ', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    // Одну раздачу показали дважды: другая страница и другое название
    items = [
      {
        title: EPISODE_8_TITLE,
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
        seeders: 40,
      },
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серия: 8 из 12 (2024) WEB-DL 1080p | LostFilm',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
        seeders: 30,
        page: 'https://tracker.example/topic/mirror',
      },
    ]
    getDb()
      .insert(releaseBlocklist)
      .values({
        titleId: SERIES,
        infoHash: SINGLE_HASH,
        releaseTitle: single.name,
        reason: 'failed_check',
        createdAt: new Date(),
      })
      .run()

    const follow = insertFollow()
    const now = new Date()

    for (const minute of [0, 1, 2, 3]) {
      clearSearchCache()
      requestFollowSearch(follow.id)
      await followAutomation(new Date(now.getTime() + minute * 60_000))
    }

    expect(torrentDownloads).toBe(2)
    expect(rows(follow.id)[0]!.decisions).toEqual([
      expect.objectContaining({ verdict: 'rejected' }),
      expect.objectContaining({ verdict: 'rejected' }),
    ])
  })

  it('тема обновилась на месте: запрет старой версии не переходит на новую без infohash', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    // Старая версия темы зависла; у новой адрес темы тот же, infohash нет
    getDb()
      .insert(releaseBlocklist)
      .values({
        titleId: SERIES,
        infoHash: PACK_HASH,
        detailsUrl: 'https://tracker.example/topic/bbbb',
        releaseTitle: 'Quiet.Harbor.S02.1080p',
        reason: 'stalled',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + DAY_MS),
      })
      .run()
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
      },
    ]

    const follow = insertFollow()

    await followAutomation(new Date())

    expect(rows(follow.id)[0]).toMatchObject({ episode: 8, fileIndex: 0 })
  })

  it('«Это он» при занятом замке отвечает сразу, решение — после тика', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)

    const follow = insertFollow()
    const indexer = getDb().select().from(indexers).get()!
    const now = new Date()
    const unsure = getDb()
      .insert(followHistory)
      .values({
        followId: follow.id,
        titleId: SERIES,
        at: now,
        kind: 'unsure',
        season: 2,
        releaseTitle: PACK_TITLE,
        params: {
          issues: ['partialTitle'],
          candidate: pendingOf({
            id: 'unsure-pack',
            title: PACK_TITLE,
            indexers: [{ id: indexer.id, name: indexer.name }],
            link: {
              url: `https://a.indexer.example/download/${PACK_HASH}`,
              indexerId: indexer.id,
              indexerOrigin: 'https://a.indexer.example',
            },
            infoHash: PACK_HASH,
            seeders: 30,
            parsed: parseRelease(PACK_TITLE),
            match: { confidence: 'high', issues: [] },
          }),
        },
      })
      .returning()
      .get()
    let release = () => {}
    const tick = underFollowLock(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        }),
    )

    expect(
      await Promise.race([
        confirmUnsure(unsure.id, now),
        new Promise(resolve => setTimeout(resolve, 500, 'waited')),
      ]),
    ).toBe('ok')
    expect(getDb().select().from(torrents).all()).toEqual([])

    release()
    await tick
    await underFollowLock(async () => {})

    expect(
      historyKinds(follow.id).filter(kind => kind === 'grabbed'),
    ).toHaveLength(1)
  })

  it('запрет раздачи без infohash — одна запись: снятие в панели снова её разрешает', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title: EPISODE_8_TITLE,
        hash: SINGLE_HASH,
        size: 1.5 * GB,
        noHash: true,
      },
    ]

    const created = new Date(Date.now() - 6 * DAY_MS)
    const expires = new Date(created.getTime() + 7 * DAY_MS)
    const block = getDb()
      .insert(releaseBlocklist)
      .values({
        titleId: SERIES,
        infoHash: SINGLE_HASH,
        releaseTitle: single.name,
        reason: 'stalled',
        createdAt: created,
        expiresAt: expires,
      })
      .returning()
      .get()
    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)

    // Срок запрета не продлился
    expect(getDb().select().from(releaseBlocklist).all()).toEqual([
      expect.objectContaining({ id: block.id, expiresAt: expires }),
    ])

    const removed = await app.inject({
      method: 'DELETE',
      url: `/api/follow/blocklist/${block.id}`,
      cookies: owner,
    })

    expect(removed.statusCode).toBe(200)

    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + 60_000))

    expect(rows(follow.id)[0]).toMatchObject({ episode: 8, fileIndex: 0 })
  })

  it('пак без infohash без части серий: под запрещённые серии `.torrent` снова не качается', async () => {
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    items = [{ title: PACK_TITLE, hash: PARTIAL_HASH, noHash: true }]

    const follow = insertFollow()
    const now = new Date()

    await followAutomation(now)
    expect(
      rows(follow.id).filter(row => row.fileIndex !== null),
    ).toHaveLength(6)

    const downloads = torrentDownloads

    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + 60_000))

    expect(torrentDownloads).toBe(downloads)
    expect(rows(follow.id)[6]!.decisions![0]).toMatchObject({
      verdict: 'rejected',
      rejections: [expect.objectContaining({ code: 'blocklisted' })],
    })
  })

  it('без действующих слежений никуда не ходит', async () => {
    insertFollow({ state: 'paused' })

    await followAutomation(new Date())

    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('язык озвучки', () => {
  beforeEach(() => {
    saveSourceProfile({ audioLanguages: ['ru'] })
  })
  const ENGLISH = 'Quiet.Harbor.S02E08.1080p.WEB-DL.x264'
  const RUSSIAN
    = 'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | LostFilm'

  afterEach(() => {
    deleteSetting('follow')
  })

  it('сервер на оригинале: английская раздача без дорожек берётся сразу', async () => {
    setServerAudio({ value: 'original', source: 'user' })
    pinVoice(SERIES, 1, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: ENGLISH, hash: SINGLE_HASH, size: 1.5 * GB }]

    // Слежение из прежней версии: язык не задан, решает сервер
    const follow = insertFollow({ voiceStudio: 'LostFilm' })

    await followAutomation(new Date())

    expect(getDb().select().from(torrents).get()).toMatchObject({
      infoHash: SINGLE_HASH,
      origin: 'follow',
    })
    expect(followById(follow.id)!.audio).toBeNull()
    expect(inbox().map(item => item.kind)).not.toContain(
      'follow_other_voice',
    )
  })

  it('свой язык ждёт окна, потом берётся оригинал, а не русская озвучка', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      { title: RUSSIAN, hash: PACK_HASH, size: 1.5 * GB, seeders: 900 },
      { title: ENGLISH, hash: SINGLE_HASH, size: 1.5 * GB },
    ]

    const follow = insertFollow({ audio: 'de', voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)

    expect(getDb().select().from(torrents).all()).toEqual([])

    const [episode8] = rows(follow.id)

    expect(episode8).toMatchObject({
      pending: expect.objectContaining({ infoHash: SINGLE_HASH }),
    })
    expect(
      episode8!.decisions!.map(item => [
        item.verdict,
        item.rejections.map(rejection => rejection.code),
      ]),
    ).toEqual([
      ['pending', ['wait']],
      ['rejected', ['no_language']],
    ])
    expect(inbox()[0]).toMatchObject({
      kind: 'follow_waiting',
      params: expect.objectContaining({ wait: { language: 'de' } }),
    })

    await grabPending(
      followById(follow.id)!,
      new Date(now.getTime() + 24 * HOUR_MS),
    )

    expect(getDb().select().from(torrents).get()).toMatchObject({
      infoHash: SINGLE_HASH,
    })
    // Студий в этом режиме нет: ни закрепления, ни «взяли другую»
    expect(getDb().select().from(titleVoices).all()).toEqual([])
    expect(inbox().map(item => item.kind)).toEqual(['follow_waiting'])
  })

  it('язык сервера сменился: отложенная чужая студия после окна не качается', async () => {
    saveFollowSettings({ audio: { value: 'ru', source: 'auto' } })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow({ voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)
    expect(rows(follow.id)[0]).toMatchObject({
      pending: expect.objectContaining({ infoHash: SINGLE_HASH }),
    })

    setServerAudio({ value: 'original', source: 'user' })

    expect(rows(follow.id)[0]).toMatchObject({
      firstSeenAt: now,
      pending: null,
      waitUntil: null,
    })
    expect(followById(follow.id)!.nextSearchAt).toBeNull()

    await followAutomation(new Date(now.getTime() + 24 * HOUR_MS))

    expect(getDb().select().from(torrents).all()).toEqual([])
  })

  it('пресет стал только русским: отложенный английский 720p после окна не качается', async () => {
    setServerAudio({ value: 'original', source: 'user' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title: 'Quiet.Harbor.S02E08.720p.WEB-DL.x264',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow({ requireRussian: true })
    const now = new Date()

    await followAutomation(now)
    expect(rows(follow.id)[0]).toMatchObject({
      pending: expect.objectContaining({ infoHash: SINGLE_HASH }),
    })

    saveSourceProfile({ audioLanguages: ['ru'] })
    await followAutomation(new Date(now.getTime() + 24 * HOUR_MS))

    expect(getDb().select().from(torrents).all()).toEqual([])
  })

  it('свой язык слежения сменился — отложенный кандидат снимается; тот же язык сервера — остаётся', async () => {
    setServerAudio({ value: 'original', source: 'user' })
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title: 'Quiet.Harbor.S02E08.720p.WEB-DL.x264',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow()

    await followAutomation(new Date())

    // Своё правило с тем же действующим языком решения не меняет
    updateFollow(follow.id, { rules: { audio: 'original' } })
    expect(rows(follow.id)[0]!.pending).not.toBeNull()

    updateFollow(follow.id, { rules: { audio: 'ru' } })
    expect(rows(follow.id)[0]).toMatchObject({
      pending: null,
      waitUntil: null,
    })
  })
})

describe('режим «Только уведомлять»', () => {
  function subscribe(followId: string) {
    const profile = getDb().select().from(profiles).get()!

    getDb()
      .insert(followProfiles)
      .values({ followId, profileId: profile.id })
      .run()
  }

  it('выбирает раздачу вместо закачки и сообщает один раз', async () => {
    pinVoice(SERIES, 1, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow({ mode: 'notify' })
    const now = new Date()

    await followAutomation(now)

    // Фон не качает `.torrent` и не трогает движок
    expect(torrentDownloads).toBe(0)
    expect(engineAdds).toEqual([])
    expect(getDb().select().from(torrents).all()).toEqual([])
    expect(getDb().select().from(trackedTopics).all()).toEqual([])
    expect(
      rows(follow.id).map(row => [
        row.episode,
        row.picked?.infoHash,
        row.pickedAt,
      ]),
    ).toEqual([
      [6, PACK_HASH, now],
      [7, PACK_HASH, now],
      [8, PACK_HASH, now],
    ])
    expect(
      getDb().select().from(titleVoices).where(eq(titleVoices.season, 2)).get(),
    ).toMatchObject({ studio: 'LostFilm' })
    expect(historyKinds(follow.id).sort()).toEqual([
      'found',
      'picked',
      'search',
    ])
    expect(
      (await followStates(followById(follow.id)!))
        .filter(item => item.season === 2)
        .slice(5, 8)
        .map(item => item.state),
    ).toEqual(['ready', 'ready', 'ready'])

    requestFollowSearch(follow.id)
    await followAutomation(new Date(now.getTime() + 60_000))
    const response = await app.inject({
      url: `/api/follows/${follow.id}/candidates?season=2&episode=8`,
      cookies: owner,
    })
    expect(response.statusCode).toBe(200)
    expect(response.json().items).toEqual([
      expect.objectContaining({
        id: rows(follow.id)[0]!.picked!.id,
        infoHash: PACK_HASH,
        verdict: 'rejected',
        rejections: [
          {
            code: 'not_better',
            type: 'permanent',
            params: { current: 'picked' },
          },
        ],
      }),
    ])
    expect(
      rows(follow.id).every(
        row => row.picked?.infoHash === PACK_HASH && !row.torrentId,
      ),
    ).toBe(true)
    expect(torrentDownloads).toBe(0)
    expect(engineAdds).toEqual([])
    await followAutomation(new Date(now.getTime() + 120_000))

    expect(inbox()).toEqual([
      {
        kind: 'follow_ready',
        params: expect.objectContaining({
          titleId: SERIES,
          episodes: 'S2E6–E8',
          count: 3,
          studio: 'LostFilm',
          quality: '1080p',
        }),
      },
    ])
  })

  it('чужая студия ждёт окна; своя потом подменяет выбор без закачки', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [
      {
        title:
          'Тихая гавань / Quiet Harbor / Сезон: 2 / Серии: 8 из 12 (2024) WEB-DL 1080p | NewStudio',
        hash: SINGLE_HASH,
        size: 1.5 * GB,
      },
    ]

    const follow = insertFollow({ mode: 'notify', voiceStudio: 'LostFilm' })
    const now = new Date()

    await followAutomation(now)
    expect(rows(follow.id)[0]).toMatchObject({ picked: null })

    const after = new Date(now.getTime() + 24 * HOUR_MS)

    await grabPending(followById(follow.id)!, after)

    expect(rows(follow.id)[0]).toMatchObject({
      pending: null,
      waitUntil: null,
      pickedAt: after,
      picked: expect.objectContaining({ studio: 'NewStudio' }),
    })

    items = [{ title: EPISODE_8_TITLE, hash: PARTIAL_HASH, size: 1.5 * GB }]
    clearSearchCache()
    requestFollowSearch(follow.id)
    await followAutomation(new Date(after.getTime() + HOUR_MS))

    expect(rows(follow.id)[0]).toMatchObject({
      // Срок апгрейда — от первого выбора
      pickedAt: after,
      picked: expect.objectContaining({
        infoHash: PARTIAL_HASH,
        studio: 'LostFilm',
      }),
    })
    expect(torrentDownloads).toBe(0)
    expect(historyKinds(follow.id)).toContain('upgraded')
    expect(inbox().map(item => item.kind)).toEqual([
      'follow_waiting',
      'follow_other_voice',
      'follow_ready',
      'follow_upgraded',
    ])
  })

  it('переключение на «Скачивать новые» качает готовые серии без поиска', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]

    // Без окна: выбор сразу
    const follow = insertFollow({ mode: 'notify', waitHours: 0 })
    const now = new Date()

    await followAutomation(now)
    await followAutomation(new Date(now.getTime() + 60_000))
    expect(rows(follow.id)[0]!.picked).toBeTruthy()

    const searches = indexerSearches

    updateFollow(follow.id, { rules: { mode: 'download' } })
    // Форма панели присылает окно при любой правке: готовые серии оно не
    // откладывает
    updateFollow(follow.id, { rules: { waitHours: 48 } })
    await grabPending(
      followById(follow.id)!,
      new Date(now.getTime() + 120_000),
    )

    expect(indexerSearches).toBe(searches)
    expect(getDb().select().from(torrents).get()).toMatchObject({
      infoHash: SINGLE_HASH,
      origin: 'follow',
      selectedFiles: [0],
    })
    expect(rows(follow.id)[0]).toMatchObject({
      picked: null,
      fileIndex: 0,
      notifiedAt: null,
    })
  })

  it('follow-ready cancels before adding a torrent when rules change during downloadTorrent', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]
    const follow = insertFollow({ mode: 'notify', waitHours: 0 })
    await followAutomation(new Date())
    const entered = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const originalFetch = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      if (new URL(String(input)).pathname.startsWith('/download/')) {
        entered.resolve()
        await resume.promise
      }
      return originalFetch(input, init)
    })
    const opening = openPick(SERIES, {
      season: 2,
      episode: 8,
      intent: 'follow-ready',
    })
    const outcome = expect(opening).rejects.toMatchObject({
      kind: 'follow_pick_unavailable',
    })
    await entered.promise
    updateFollow(follow.id, {
      rules: { voicePolicy: { mode: 'only', studio: 'NewStudio' } },
    })
    resume.resolve()
    await outcome
    expect(getDb().select().from(torrents).all()).toEqual([])
    expect(engineAdds).toHaveLength(0)
    expect(enginePuts).toHaveLength(0)
  })

  it('follow-ready does not return a stale pick after acquire changes rules', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]
    const follow = insertFollow({ mode: 'notify', waitHours: 0 })
    await followAutomation(new Date())
    const original = watch.acquire
    const spy = vi
      .spyOn(watch, 'acquire')
      .mockImplementationOnce(async (...args) => {
        const result = await original(...args)
        updateFollow(follow.id, {
          rules: { voicePolicy: { mode: 'only', studio: 'NewStudio' } },
        })
        return result
      })
    try {
      await expect(
        openPick(SERIES, { season: 2, episode: 8, intent: 'follow-ready' }),
      ).rejects.toMatchObject({ kind: 'follow_pick_unavailable' })
      expect(rows(follow.id)[0]?.picked).toBeNull()
      expect(enginePuts).toHaveLength(0)
    }
    finally {
      spy.mockRestore()
    }
  })

  it('«Смотреть» добавляет выбор стримом; серии нет в файлах — выбор снимается', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]

    // Без окна: выбор сразу
    const follow = insertFollow({ mode: 'notify', waitHours: 0 })

    await followAutomation(new Date())

    const opened = await openPick(SERIES, { season: 2, episode: 8 })

    expect(opened.status).toBe('ready')
    expect(getDb().select().from(torrents).get()).toMatchObject({
      id: opened.torrentId,
      infoHash: SINGLE_HASH,
      titleId: SERIES,
      origin: 'search',
      retention: 'cache',
    })
    await expect(openPick(SERIES, { season: 2, episode: 7 })).rejects.toThrow(
      PickError,
    )

    // Раздача выбора на деле без восьмой серии
    getDb()
      .update(followEpisodes)
      .set({
        picked: pendingOf({
          id: 'partial',
          title: PACK_TITLE,
          infoHash: PARTIAL_HASH,
          link: {
            url: `https://a.indexer.example/download/${PARTIAL_HASH}`,
            indexerId: getDb().select().from(indexers).get()!.id,
            indexerOrigin: 'https://a.indexer.example',
          },
          indexers: [],
          seeders: 5,
          parsed: parseRelease(PACK_TITLE),
          match: { confidence: 'high', issues: [] },
        }),
      })
      .where(eq(followEpisodes.followId, follow.id))
      .run()

    await expect(
      openPick(SERIES, { season: 2, episode: 8 }),
    ).rejects.toMatchObject({ kind: 'not_playable' })
    expect(rows(follow.id)[0]).toMatchObject({ picked: null, pickedAt: null })
    expect(getDb().select().from(releaseBlocklist).get()).toMatchObject({
      infoHash: PARTIAL_HASH,
      reason: 'failed_check',
    })
    expect(followById(follow.id)!.nextSearchAt).toBeNull()
  })

  it('раздача пака без метаданных снимает выбор у всех его серий', async () => {
    libraryEpisodes(1, 2, 3, 4, 5)
    pinVoice(SERIES, 1, { studio: 'LostFilm' })
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow({ mode: 'notify' })

    await followAutomation(new Date())
    expect(rows(follow.id).filter(row => row.picked)).toHaveLength(3)

    getDb()
      .insert(torrents)
      .values({
        infoHash: PACK_HASH,
        name: 'Quiet.Harbor.S02.1080p',
        source: 'magnet',
        status: 'failed',
      })
      .run()
    settlePicks(followById(follow.id)!)

    expect(rows(follow.id).map(row => row.picked)).toEqual([
      null,
      null,
      null,
    ])
    expect(getDb().select().from(releaseBlocklist).get()).toMatchObject({
      infoHash: PACK_HASH,
      reason: 'stalled',
      episodes: null,
    })
    expect(followById(follow.id)!.nextSearchAt).toBeNull()
  })

  it('«Продолжить»: новая серия — после самой дальней, начатая — не новость', async () => {
    pinVoice(SERIES, 1, { studio: 'LostFilm' })
    libraryEpisodes(1, 2, 3, 4, 5)
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]

    const follow = insertFollow({ mode: 'notify' })
    const profile = getDb().select().from(profiles).get()!

    subscribe(follow.id)
    await followAutomation(new Date())

    const point = (episode: number, position: number) =>
      getDb()
        .insert(titleProgress)
        .values({
          profileId: profile.id,
          titleId: SERIES,
          season: 2,
          episode,
          position,
          duration: 3000,
          watchedAt: isWatched(position, 3000) ? new Date() : null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            titleProgress.profileId,
            titleProgress.titleId,
            titleProgress.season,
            titleProgress.episode,
          ],
          set: {
            position,
            watchedAt: isWatched(position, 3000) ? new Date() : null,
          },
        })
        .run()

    // Седьмую досмотрели, шестую пропустили — новая только восьмая
    point(7, 2990)
    expect(followNewEpisodes(profile.id).get(SERIES)).toMatchObject({
      season: 2,
      episode: 8,
    })

    // Восьмую начали — это уже «Продолжить», а не новость
    point(8, 600)
    expect(followNewEpisodes(profile.id).has(SERIES)).toBe(false)
  })

  it('новая серия — в «Продолжить» с колокольчиком', async () => {
    libraryEpisodes(1, 2, 3, 4, 5, 6, 7)
    items = [{ title: EPISODE_8_TITLE, hash: SINGLE_HASH, size: 1.5 * GB }]

    // Без окна: выбор сразу
    const follow = insertFollow({ mode: 'notify', waitHours: 0 })

    subscribe(follow.id)
    await followAutomation(new Date())

    const res = await app.inject({
      url: '/api/home/continue?language=ru-RU',
      cookies: owner,
    })

    expect(res.statusCode).toBe(200)
    expect(res.json().items).toEqual([
      expect.objectContaining({
        id: SERIES,
        season: 2,
        episode: 8,
        position: 0,
        next: true,
        file: null,
        followNewEpisode: true,
      }),
    ])
  })
})

describe('operational follow diagnostics', () => {
  const marker = 'PRIVATE_DIAGNOSTIC_MARKER'
  let logDir = ''
  let output: string[] = []
  function events(event: string) {
    return queryLogs({ level: 'debug', limit: 500 }).entries.filter(
      entry => entry.context?.event === event,
    )
  }
  async function assertSafeReport() {
    await closeLogFiles()
    const file = readFileSync(join(logDir, 'torsher.log'), 'utf8')
    const ring = queryLogs({ level: 'debug', limit: 500 }).entries
    expect(output.join('')).not.toContain(marker)
    expect(file).not.toContain(marker)
    expect(JSON.stringify(ring)).not.toContain(marker)
    const projected = file
      .trim()
      .split('\n')
      .map(line =>
        projectRecord(JSON.parse(line), Date.now(), LOG_RETENTION_MS),
      )
    expect(JSON.stringify(projected)).not.toContain(marker)
    for (const entry of ring.filter(entry =>
      entry.context?.event?.toString().startsWith('follow.'),
    )) {
      const report = projectRingEntry(entry, Date.now(), LOG_RETENTION_MS)
      expect(report.kind).toBe('event')
      expect(projected).toContainEqual(report)
    }
    return projected
  }
  beforeEach(() => {
    setSetting('userActionDiagnostics', false)
    saveFollowSettings({ searchesPerHour: 20 })
    logDir = mkdtempSync(join(tmpdir(), 'torsher-follow-diag-'))
    output = []
    installLogger(
      createLogger({
        level: 'debug',
        logsDir: logDir,
        stdout: { write: line => output.push(line) },
      }),
    )
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    await closeLogFiles()
    installLogger(pino({ level: 'silent' }))
    rmSync(logDir, { recursive: true, force: true })
  })
  it('summarizes real per-season quality and language rejections without candidate params', async () => {
    const follow = insertFollow({ audio: 'ru', qualityPreset: 'best' })
    items = [
      {
        title: `${PACK_TITLE.replace('1080p', '2160p')} | ${marker}`,
        hash: PACK_HASH,
      },
      {
        title: PACK_TITLE.replace('| LostFilm', `| ENG | ${marker}`),
        hash: SINGLE_HASH,
      },
    ]
    expect(await searchPass([follow], new Date())).toBe(true)
    const entry = events('follow.search')[0]!
    expect(entry.message).toBe(
      'Follow search: 0 planned actions, 0 pending, 2 rejected',
    )
    expect(entry.context).toMatchObject({
      followId: follow.id,
      titleId: SERIES,
      season: 2,
      episodes: 8,
      found: 2,
      indexers: 1,
      failed: 0,
      cached: false,
      network: true,
    })
    expect(entry.context?.reasons).toContain('quality:1')
    expect(entry.context?.reasons).toContain('no_russian:1')
    expect(projectRingEntry(entry, Date.now(), LOG_RETENTION_MS)).toMatchObject(
      {
        kind: 'event',
        value: {
          facts: {
            reasons: expect.arrayContaining([
              { code: 'quality', count: 1 },
              { code: 'no_russian', count: 1 },
            ]),
          },
        },
      },
    )
    expect(events('follow.grabbed')).toHaveLength(0)
    await assertSafeReport()
  })
  it('does not count the same waiting candidate as a rejected verdict', async () => {
    const follow = insertFollow({ audio: 'ru' })
    items = [
      {
        title: `${PACK_TITLE.replace('1080p', '720p')} | ${marker}`,
        hash: PACK_HASH,
      },
    ]
    expect(await searchPass([follow], new Date())).toBe(true)
    expect(events('follow.search')[0]!.context).toMatchObject({
      toGrab: 0,
      pending: 8,
      rejected: 0,
      episodes: 8,
    })
    expect(events('follow.search')[0]!.context?.reasons).toContain('wait:1')
    expect(events('follow.grabbed')).toHaveLength(0)
    await assertSafeReport()
  })
  it('confirms actual download start separately from the plan with diagnostics disabled', async () => {
    const follow = insertFollow({ audio: 'ru' })
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    items = [{ title: `${PACK_TITLE} | ${marker}`, hash: PACK_HASH }]
    expect(await searchPass([follow], new Date())).toBe(true)
    const grabbed = events('follow.grabbed')[0]!
    expect(events('follow.grabbed')).toHaveLength(1)
    expect(grabbed.context).toMatchObject({
      titleId: SERIES,
      followId: follow.id,
      infoHash: PACK_HASH,
      season: 2,
      episodes: '1,2,3,4,5,6,7,8',
      episodeCount: 8,
      episodesTruncated: false,
    })
    expect(getDb().select().from(torrents).get()!.selectedFiles).toHaveLength(
      8,
    )
    expect(events('follow.search')[0]!.context).toMatchObject({
      toGrab: 1,
      pending: 0,
      rejected: 0,
    })
    expect(queryLogs({ q: SERIES }).entries).toContainEqual(grabbed)
    expect(events('follow.choice')).toHaveLength(0)
    await assertSafeReport()
  })
  it('keeps a planned action separate from no-space and uses the existing direct download admission', async () => {
    const follow = insertFollow({ audio: 'ru' })
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    items = [{ title: `${PACK_TITLE} | ${marker}`, hash: PACK_HASH }]
    disk.free = 0
    expect(await searchPass([follow], new Date())).toBe(true)
    expect(events('follow.grabbed')).toHaveLength(0)
    expect(events('storage.insufficient_space')[0]!.context).toMatchObject({
      kind: 'download',
      shortage: 'no_space',
    })
    expect(rows(follow.id).every(row => row.stateNote === 'no_space')).toBe(
      true,
    )
    expect(events('follow.search')[0]!.context?.toGrab).toBe(1)
    await assertSafeReport()
  })
  it('reports cached decision work without claiming another physical search', async () => {
    const follow = insertFollow({ audio: 'ru' })
    items = [{ title: PACK_TITLE.replace('1080p', '720p'), hash: PACK_HASH }]
    const now = new Date()
    await searchPass([follow], now)
    const searches = indexerSearches
    getDb()
      .update(follows)
      .set({ lastSearchAt: null, nextSearchAt: null })
      .where(eq(follows.id, follow.id))
      .run()
    await searchPass(
      [followById(follow.id)!],
      new Date(now.getTime() + 60_000),
    )
    expect(indexerSearches).toBe(searches)
    expect(events('follow.search')[0]!.context).toMatchObject({
      cached: true,
      network: false,
      episodes: 8,
      modeAtSearchStart: 'download',
    })
    await assertSafeReport()
  })
  it('never labels a notify pick as a started download', async () => {
    const follow = insertFollow({ audio: 'ru', mode: 'notify' })
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    await searchPass([follow], new Date())
    expect(events('follow.search')[0]!.context).toMatchObject({
      modeAtSearchStart: 'notify',
      toGrab: 1,
    })
    expect(rows(follow.id).some(row => !!row.picked)).toBe(true)
    expect(events('follow.grabbed')).toHaveLength(0)
    await assertSafeReport()
  })
  it('does not claim a decision for paused, removed or no-wanted follows', async () => {
    const follow = insertFollow({ audio: 'ru' })
    items = [{ title: PACK_TITLE, hash: PACK_HASH }]
    onIndexerSearch = () =>
      getDb()
        .update(follows)
        .set({ state: 'paused' })
        .where(eq(follows.id, follow.id))
        .run()
    expect(await searchPass([follow], new Date())).toBe(false)
    expect(events('follow.search')).toHaveLength(0)
    expect(events('follow.grabbed')).toHaveLength(0)
    onIndexerSearch = undefined
    getDb().delete(follows).where(eq(follows.id, follow.id)).run()
    const next = insertFollow({ startEpisode: 99, mode: 'notify' })
    requestFollowSearch(next.id)
    await searchPass([next], new Date())
    expect(events('follow.search')).toHaveLength(0)
  })
  it('records missing-title postponement only after the guarded schedule update', async () => {
    const follow = insertFollow({ titleId: 'tmdb:tv:9999' })
    requestFollowSearch(follow.id)
    const now = new Date()
    expect(await searchPass([follow], now)).toBe(false)
    expect(events('follow.postponed')[0]!.context).toMatchObject({
      titleId: follow.titleId,
      followId: follow.id,
      reason: 'title_missing',
      until: new Date(now.getTime() + HOUR_MS).toISOString(),
    })
    expect(followById(follow.id)!.nextSearchAt).toEqual(
      new Date(now.getTime() + HOUR_MS),
    )
    await assertSafeReport()
  })
  it('does not report postponement when the existing lastSearchAt guard rejects the schedule update', async () => {
    const follow = insertFollow({ titleId: 'tmdb:tv:9999' })
    requestFollowSearch(follow.id)
    const now = new Date()
    const newer = new Date(now.getTime() + 1234)
    const original = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      if (new URL(String(input)).pathname === '/3/tv/9999') {
        getDb()
          .update(follows)
          .set({ lastSearchAt: newer, nextSearchAt: null })
          .where(eq(follows.id, follow.id))
          .run()
      }
      return original(input, init)
    })
    expect(await searchPass([follow], now)).toBe(false)
    expect(followById(follow.id)!.nextSearchAt).toBeNull()
    expect(events('follow.postponed')).toHaveLength(0)
  })
  it('throttles manual paused-indexer polling without clearing the pending request', async () => {
    const follow = insertFollow()
    const now = new Date()
    getDb()
      .update(indexers)
      .set({ backoffUntil: new Date(now.getTime() + HOUR_MS) })
      .run()
    requestFollowSearch(follow.id)
    for (let i = 0; i < 3; i++) {
      expect(
        await searchPass(
          [followById(follow.id)!],
          new Date(now.getTime() + i * 30000),
        ),
      ).toBe(false)
    }
    expect(events('follow.postponed')).toHaveLength(1)
    expect(events('follow.postponed')[0]!.context?.reason).toBe(
      'indexers_paused',
    )
    expect(requestedSearch(follow.id)).toBe('manual')
    expect(indexerSearches).toBe(0)
    await assertSafeReport()
  })
  it('only names not-released when existing upcoming episode facts prove it', async () => {
    const follow = insertFollow({ startEpisode: 9 })
    expect(await searchPass([follow], new Date())).toBe(false)
    expect(events('follow.postponed')[0]!.context?.reason).toBe('not_released')
    expect(indexerSearches).toBe(0)
    await assertSafeReport()
  })
  it('does not spam logs while budget, startup or viewer work defer polling', async () => {
    const follow = insertFollow()
    const now = new Date()
    resetFollowSearch(now.getTime())
    for (let i = 0; i < 3; i++)
      expect(await searchPass([follow], now)).toBe(false)
    resetFollowSearch(0)
    const { asViewerSearch } = await import('../sources/search.ts')
    await asViewerSearch(async () => {
      for (let i = 0; i < 3; i++)
        expect(await searchPass([follow], now)).toBe(false)
    })
    saveFollowSettings({ searchesPerHour: 0 })
    for (let i = 0; i < 3; i++)
      expect(await searchPass([follow], now)).toBe(false)
    expect(
      queryLogs({ q: SERIES }).entries.filter(entry =>
        entry.context?.event?.toString().startsWith('follow.'),
      ),
    ).toEqual([])
  })
  it('retains the title context of an unskippable acquire error without mutating a frozen Error', async () => {
    const follow = insertFollow({ audio: 'ru' })
    const candidate = pendingOf({
      ...parseReleaseForDiagnostic(),
      id: 'f'.repeat(16),
    } as Parameters<typeof pendingOf>[0])
    getDb()
      .insert(followEpisodes)
      .values({
        followId: follow.id,
        season: 2,
        episode: 8,
        firstSeenAt: new Date(Date.now() - 2 * DAY_MS),
        waitUntil: new Date(0),
        pending: candidate,
      })
      .run()
    const failure = Object.freeze(
      new Error(`${marker} https://remote.example/path`, {
        cause: new Error(marker),
      }),
    )
    vi.spyOn(watch, 'acquire').mockRejectedValueOnce(failure)
    await followTick(new Date())
    expect(events('follow.tick_failed')).toHaveLength(1)
    expect(events('follow.tick_failed')[0]!.context).toMatchObject({
      titleId: SERIES,
      followId: follow.id,
      errorKind: 'unknown',
    })
    expect(Object.isFrozen(failure)).toBe(true)
    await assertSafeReport()
  })
  it('sanitizes the confirmed-feed decision catch while preserving its async result', async () => {
    const follow = insertFollow({ audio: 'ru', waitHours: 0 })
    pinVoice(SERIES, 2, { studio: 'LostFilm' })
    const now = new Date()
    const candidate = pendingOf({
      ...parseReleaseForDiagnostic(),
      id: 'e'.repeat(16),
    } as Parameters<typeof pendingOf>[0])
    const history = getDb()
      .insert(followHistory)
      .values({
        followId: follow.id,
        titleId: SERIES,
        at: now,
        kind: 'unsure',
        season: 2,
        releaseTitle: candidate.title,
        params: { candidate },
      })
      .returning()
      .get()
    const failure = Object.freeze(
      new Error(`${marker} https://remote.example/path`, {
        cause: new Error(marker),
      }),
    )
    vi.spyOn(watch, 'acquire').mockRejectedValueOnce(failure)
    expect(await confirmUnsure(history.id, now)).toBe('ok')
    await underFollowLock(async () => {})
    const warning = queryLogs({ level: 'debug' }).entries.find(
      entry => entry.message === 'Follow confirmed release decision failed',
    )
    expect(warning?.context).toMatchObject({
      titleId: SERIES,
      followId: follow.id,
      errorKind: 'unknown',
    })
    expect(events('follow.grabbed')).toHaveLength(0)
    await assertSafeReport()
  })

  function parseReleaseForDiagnostic() {
    return {
      title: EPISODE_8_TITLE,
      infoHash: SINGLE_HASH,
      seeders: 30,
      indexers: [{ id: 'indexer-001', name: marker }],
      parsed: parseRelease(EPISODE_8_TITLE),
      match: { confidence: 'high', issues: [] },
    }
  }
})

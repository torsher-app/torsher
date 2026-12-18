import { historySource } from '../services/sources/history.ts'
import { Buffer } from 'node:buffer'
import { stat as statFile } from 'node:fs/promises'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  continuationFor,
  meaningfulProgress,
} from '../services/sources/continuation.ts'
import type { TorrentFileEntry } from '../db/schema.ts'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { eq } from 'drizzle-orm'
import { liveState } from '../services/engine/fixtures/index.ts'
import { setEngineDown, setEngineReady } from '../services/engine/index.ts'
import { createApp } from '../app.ts'
import { ACCESS_TOKEN_COOKIE } from '../config.ts'
import { libraryProbeKey } from '../services/library/playedSource.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  cycleProgress,
  libraries,
  libraryFolders,
  libraryHiddenProfiles,
  mediaFiles,
  metaCache,
  mineTitlePreferences,
  profileTitles,
  rewatchCycles,
  titleProgress,
  torrents,
  users,
} from '../db/schema.ts'
import {
  freezeLibraryProgress,
  getTitleProgress,
  lastVoiceOfSeason,
  markWatched,
  moveFileProgress,
  relinkTitleProgress,
  rememberChoice,
  rememberVoice,
  saveTitleProgress,
} from '../services/sources/progress.ts'
import { CONTINUE_MAX_AGE_DAYS } from '../services/sources/continue.ts'
import {
  episodeFileIn,
  nextAiredEpisode,
  resumeTarget,
} from '../services/sources/resume.ts'
import { isWatched } from '../services/torrents/playback.ts'
import {
  emptyList,
  movie,
  season,
  tvOngoing,
} from '../services/tmdb/fixtures/index.ts'
import { signToken } from '../utils/token.ts'

vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>()
  return { ...fs, stat: vi.fn(fs.stat) }
})

const probeFrames = vi.hoisted(() => new Map())
vi.mock('../services/media/probe.ts', async original => ({
  ...(await original<typeof import('../services/media/probe.ts')>()),
  peekMediaProbe: (key: string) => probeFrames.get(key),
}))
const freshEpisodes = vi.hoisted(() => new Map())
vi.mock('../services/follow/badges.ts', async original => ({
  ...(await original<typeof import('../services/follow/badges.ts')>()),
  followNewEpisodes: () => freshEpisodes,
}))

const app = createApp()
const fetchMock = vi.fn<typeof fetch>()
const owner = { [ACCESS_TOKEN_COOKIE]: signToken('owner', 'user_access') }
// Идущий сериал: первый сезон вышел целиком (8), из второго — 4 серии
const SERIES = 'tmdb:tv:2000'
const MOVIE = 'tmdb:movie:603'
const EPISODE = 52 * 60
const DAY_MS = 24 * 60 * 60 * 1000

let profileId = ''
let tmdbDown = false

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function packFiles(seasonNumber: number, count: number): TorrentFileEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    path: `Long.Orbit.S0${seasonNumber}/Long.Orbit.S0${seasonNumber}E0${i + 1}.1080p.mkv`,
    size: 2_000_000_000,
    padding: false,
  }))
}

function addTorrent(id: string, name: string, files: TorrentFileEntry[]) {
  getDb()
    .insert(torrents)
    .values({
      id,
      infoHash: id.padEnd(40, '0'),
      name,
      source: 'magnet',
      status: 'ready',
      titleId: SERIES,
      files,
      pieceLength: 4_194_304,
    })
    .run()
}

function watched(
  titleId: string,
  seasonNumber: number,
  episode: number,
  position: number,
  updatedAt = new Date(),
  torrentId = 's2',
  fileIndex = episode - 1,
) {
  getDb()
    .insert(titleProgress)
    .values({
      profileId,
      titleId,
      season: seasonNumber,
      episode,
      position,
      duration: EPISODE,
      torrentId,
      fileIndex,
      // Как пишет плеер: отметка — по порогу досмотра
      watchedAt: isWatched(position, EPISODE) ? updatedAt : null,
      updatedAt,
    })
    .run()
}

async function continueItems(search = '') {
  const res = await app.inject({
    url: `/api/home/continue${search}`,
    cookies: owner,
  })

  expect(res.statusCode).toBe(200)

  return res.json().items
}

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

  const profiles = await app.inject({ url: '/api/profiles', cookies: owner })

  profileId = profiles.json().currentId
})

beforeEach(() => {
  probeFrames.clear()
  freshEpisodes.clear()
  tmdbDown = false
  getDb().delete(rewatchCycles).run()
  getDb().delete(mineTitlePreferences).run()
  getDb().delete(titleProgress).run()
  getDb().delete(profileTitles).run()
  getDb().delete(torrents).run()
  getDb().delete(metaCache).run()
  addTorrent('s1', 'Long.Orbit.S01.1080p.WEB-DL', packFiles(1, 8))
  addTorrent('s2', 'Long.Orbit.S02.1080p.WEB-DL', packFiles(2, 4))
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))

    if (tmdbDown)
      return json({ status_message: 'down' }, 500)

    if (url.pathname === '/3/tv/2000')
      return json(tvOngoing)

    if (url.pathname === '/3/tv/2000/season/2')
      return json(season)

    if (url.pathname === '/3/movie/603')
      return json(movie)

    return json(emptyList)
  })
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('TMDB_ACCESS_TOKEN', 'test-token')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('nextAiredEpisode', () => {
  const seasons = [
    { number: 1, airedEpisodeCount: 8 },
    { number: 2, airedEpisodeCount: 4 },
    { number: 3, airedEpisodeCount: 0 },
  ]

  it('следующая в сезоне, потом первая следующего', () => {
    expect(nextAiredEpisode(seasons, { season: 1, episode: 3 })).toEqual({
      season: 1,
      episode: 4,
    })
    expect(nextAiredEpisode(seasons, { season: 1, episode: 8 })).toEqual({
      season: 2,
      episode: 1,
    })
  })

  it('невышедших серий нет, просмотренные пропускаются', () => {
    expect(
      nextAiredEpisode(seasons, { season: 2, episode: 4 }),
    ).toBeUndefined()
    expect(
      nextAiredEpisode(
        seasons,
        { season: 2, episode: 1 },
        ref => ref.episode === 2,
      ),
    ).toEqual({ season: 2, episode: 3 })
  })
})

describe('get /api/home/continue', () => {
  it.each([
    {
      titleId: MOVIE,
      season: 0,
      episode: 0,
      position: 461.012,
      duration: 1800,
    },
    {
      titleId: SERIES,
      season: 2,
      episode: 1,
      position: 600,
      duration: EPISODE,
    },
  ])(
    'continues imported progress without server-local source refs: $titleId',
    async (point) => {
      saveTitleProgress(
        {
          profileId,
          titleId: point.titleId,
          season: point.season,
          episode: point.episode,
        },
        { ...point, torrentId: 's2', fileIndex: 0 },
      )
      const exported = await app.inject({
        method: 'POST',
        url: '/api/transfer/export',
        cookies: owner,
        payload: { scope: 'profile', profileId },
      })
      expect(exported.statusCode).toBe(200)
      const document = exported.json()
      expect(document.progress[0]).not.toHaveProperty('torrentId')
      expect(document.progress[0]).not.toHaveProperty('mediaFileId')
      getDb().delete(titleProgress).run()
      const uploaded = await app.inject({
        method: 'POST',
        url: `/api/profiles/${profileId}/imports`,
        cookies: owner,
        payload: {
          files: [
            {
              name: 'progress.json',
              data: Buffer.from(exported.body).toString('base64'),
            },
          ],
        },
      })
      expect(uploaded.statusCode).toBe(202)
      const applied = await app.inject({
        method: 'POST',
        url: `/api/profiles/${profileId}/imports/${uploaded.json().id}/apply`,
        cookies: owner,
        payload: { conflicts: 'newer' },
      })
      expect(applied.statusCode).toBe(200)
      const stored = getDb().select().from(titleProgress).get()!
      expect(stored).toMatchObject({
        position: point.position,
        torrentId: null,
        fileIndex: null,
        mediaFileId: null,
      })
      const res = await app.inject({
        url: `/api/titles/${point.titleId}/progress`,
        cookies: owner,
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().last).toMatchObject({
        position: point.position,
        duration: point.duration,
        watched: false,
      })
      expect(res.json().resume).toMatchObject({
        position: point.position,
        duration: point.duration,
        next: false,
        file: null,
        mediaFileId: null,
      })
      expect(await continueItems()).toEqual([
        expect.objectContaining({
          id: point.titleId,
          position: point.position,
          next: false,
          file: null,
        }),
      ])
      const home = await app.inject({ url: '/api/home', cookies: owner })
      expect(home.statusCode).toBe(200)
      expect(home.json().rows[0]).toMatchObject({
        id: 'continue',
        items: [
          expect.objectContaining({
            id: point.titleId,
            position: point.position,
          }),
        ],
      })
      expect(
        await resumeTarget('someone-else', point.titleId, async () => []),
      ).toBeUndefined()
      // Reading and resolving history must not rewrite the imported checkpoint.
      expect(getDb().select().from(titleProgress).get()).toEqual(stored)
    },
  )

  it('keeps source-free watched marks out of playback history', async () => {
    markWatched({ profileId, titleId: SERIES, season: 2, episode: 1 }, true)
    const res = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })
    expect(res.json()).toMatchObject({ last: null, resume: null })
    expect(await continueItems()).toEqual([])
  })

  it('advances completed source-free episodes but does not resume completed movies', async () => {
    const now = new Date()
    getDb()
      .insert(titleProgress)
      .values([
        {
          profileId,
          titleId: SERIES,
          season: 2,
          episode: 1,
          position: EPISODE,
          duration: EPISODE,
          watchedAt: now,
          updatedAt: now,
        },
        {
          profileId,
          titleId: MOVIE,
          season: 0,
          episode: 0,
          position: 1800,
          duration: 1800,
          watchedAt: now,
          updatedAt: now,
        },
      ])
      .run()
    const items = await continueItems()
    expect(items).toEqual([
      expect.objectContaining({
        id: SERIES,
        season: 2,
        episode: 2,
        position: 0,
        next: true,
        file: null,
      }),
    ])
    const film = await app.inject({
      url: `/api/titles/${MOVIE}/progress`,
      cookies: owner,
    })
    expect(film.json()).toMatchObject({
      resume: null,
      last: { position: 1800, watched: true },
    })
  })

  it('keeps old source-free progress off Home without losing title resume', async () => {
    getDb()
      .insert(titleProgress)
      .values({
        profileId,
        titleId: MOVIE,
        season: 0,
        episode: 0,
        position: 461.012,
        duration: 1800,
        updatedAt: new Date(Date.now() - (CONTINUE_MAX_AGE_DAYS + 1) * DAY_MS),
      })
      .run()
    expect(await continueItems()).toEqual([])
    const film = await app.inject({
      url: `/api/titles/${MOVIE}/progress`,
      cookies: owner,
    })
    expect(film.json().resume).toMatchObject({
      position: 461.012,
      next: false,
    })
  })

  it('отвечает 401 без входа', async () => {
    const res = await app.inject({ url: '/api/home/continue' })

    expect(res.statusCode).toBe(401)
  })

  it('начатая серия: позиция, кадр, название и файл раздачи', async () => {
    watched(SERIES, 2, 1, 600)

    expect(await continueItems('?language=ru-RU')).toEqual([
      expect.objectContaining({
        id: SERIES,
        kind: 'series',
        title: 'Долгая орбита',
        season: 2,
        episode: 1,
        episodeTitle: 'Пробуждение',
        image: '/api/img/w300/still1.jpg',
        position: 600,
        duration: EPISODE,
        next: false,
        file: { torrentId: 's2', fileIndex: 0 },
      }),
    ])
  })

  it('does not reuse hidden library origins from resume or season history', async () => {
    const db = getDb()
    const library = db
      .insert(libraries)
      .values({ name: 'Private', kind: 'video' })
      .returning()
      .get()
    const folder = db
      .insert(libraryFolders)
      .values({ libraryId: library.id, path: '/private' })
      .returning()
      .get()
    const first = db
      .insert(mediaFiles)
      .values({
        folderId: folder.id,
        relPath: 'S02E01.mkv',
        size: 100,
        mtime: new Date(),
        torrentId: 's2',
        fileIndex: 0,
      })
      .returning()
      .get()

    const progress = async () =>
      (
        await app.inject({
          url: `/api/titles/${SERIES}/progress`,
          cookies: owner,
        })
      ).json()
    const point = (position: number) =>
      saveTitleProgress(
        {
          profileId,
          titleId: SERIES,
          season: 2,
          episode: 1,
        },
        {
          position,
          duration: EPISODE,
          torrentId: 's2',
          fileIndex: 0,
          mediaFileId: first.id,
        },
      )
    const hide = () =>
      db
        .insert(libraryHiddenProfiles)
        .values({ libraryId: library.id, profileId })
        .run()
    hide()
    for (const position of [600, EPISODE]) {
      point(position)
      const expected = {
        season: 2,
        episode: position === EPISODE ? 2 : 1,
        file: null,
        mediaFileId: null,
      }
      expect((await continueItems())[0]).toMatchObject(expected)
      expect(await progress()).toMatchObject({
        resume: expected,
        seasonReleases: [],
      })
    }

    // Независимая, более старая история того же сезона остаётся доступной.
    addTorrent('other', 'Show.S02', packFiles(2, 3))
    watched(SERIES, 2, 3, 600, new Date(Date.now() - DAY_MS), 'other', 2)
    expect((await progress()).seasonReleases).toMatchObject([
      { torrentId: 'other', episodes: [1, 2, 3] },
    ])

    // Вторая серия в другой скрытой папке того же пака. Первая при этом видна.
    db.delete(libraryHiddenProfiles)
      .where(eq(libraryHiddenProfiles.libraryId, library.id))
      .run()
    const other = db
      .insert(libraries)
      .values({ name: 'Other', kind: 'video' })
      .returning()
      .get()
    const hidden = db
      .insert(libraryFolders)
      .values({ libraryId: other.id, path: '/other' })
      .returning()
      .get()
    db.insert(libraryHiddenProfiles)
      .values({ libraryId: other.id, profileId })
      .run()
    db.insert(mediaFiles)
      .values({
        folderId: hidden.id,
        relPath: 'S02E02.mkv',
        size: 100,
        mtime: new Date(),
        torrentId: 's2',
        fileIndex: 1,
      })
      .run()
    expect((await continueItems())[0]).toMatchObject({
      episode: 2,
      file: { torrentId: 'other', fileIndex: 1 },
    })
    expect(await progress()).toMatchObject({
      resume: { episode: 2, file: { torrentId: 'other', fileIndex: 1 } },
      seasonReleases: [{ torrentId: 's2', episodes: [1, 3, 4] }],
    })
  })

  it.each([1, 2])(
    'uses the available copy of E02 when file index %i is hidden',
    async (hiddenIndex) => {
      const db = getDb()
      const first = packFiles(2, 1)[0]!
      const files = [
        first,
        { ...first, path: 'A.S02E02.mkv' },
        { ...first, path: 'B.S02E02.mkv' },
      ]
      db.update(torrents)
        .set({ titleId: SERIES, files })
        .where(eq(torrents.id, 's2'))
        .run()
      const library = db
        .insert(libraries)
        .values({ name: 'Private', kind: 'video' })
        .returning()
        .get()
      const folder = db
        .insert(libraryFolders)
        .values({ libraryId: library.id, path: '/versions' })
        .returning()
        .get()
      db.insert(libraryHiddenProfiles)
        .values({ libraryId: library.id, profileId })
        .run()
      db.insert(mediaFiles)
        .values({
          folderId: folder.id,
          relPath: files[hiddenIndex]!.path,
          size: files[hiddenIndex]!.size,
          mtime: new Date(),
          torrentId: 's2',
          fileIndex: hiddenIndex,
        })
        .run()
      watched(SERIES, 2, 1, EPISODE)
      const availableIndex = hiddenIndex === 1 ? 2 : 1
      const expected = {
        season: 2,
        episode: 2,
        file: { torrentId: 's2', fileIndex: availableIndex },
      }
      expect((await continueItems())[0]).toMatchObject(expected)
      const progress = await app.inject({
        url: `/api/titles/${SERIES}/progress`,
        cookies: owner,
      })
      expect(progress.json()).toMatchObject({
        resume: expected,
        seasonReleases: [{ torrentId: 's2', episodes: [1, 2] }],
      })
      const response = await app.inject({
        url: `/api/titles/${SERIES}/files/s2`,
        cookies: owner,
      })
      expect(response.statusCode).toBe(200)
      expect(
        response
          .json()
          .files.map((file: { fileIndex: number }) => file.fileIndex)
          .sort(),
      ).toEqual([0, availableIndex])
    },
  )

  it('досмотренная серия ведёт к следующей из той же раздачи', async () => {
    watched(SERIES, 2, 1, EPISODE - 30)

    expect(await continueItems()).toEqual([
      expect.objectContaining({
        season: 2,
        episode: 2,
        position: 0,
        next: true,
        file: { torrentId: 's2', fileIndex: 1 },
      }),
    ])
  })

  it('после досмотра находит полностью скачанный файл следующей серии из другой раздачи', async () => {
    watched(SERIES, 1, 8, EPISODE, new Date(), 's1', 7)
    getDb()
      .update(torrents)
      .set({ titleId: SERIES })
      .where(eq(torrents.id, 's2'))
      .run()

    const [card] = await continueItems()
    expect(card).toMatchObject({
      id: SERIES,
      season: 2,
      episode: 1,
      next: true,
      file: null,
    })
    const url = `/api/titles/${card.id}/library?season=${card.season}&episode=${card.episode}`
    setEngineReady('http://127.0.0.1:4000')
    const size = packFiles(2, 1)[0]!.size
    try {
      for (const bytes of [size - 1, size]) {
        fetchMock.mockResolvedValueOnce(
          json([
            {
              ...liveState,
              infoHash: 's2'.padEnd(40, '0'),
              fileProgress: [bytes, size],
            },
          ]),
        )
        const res = await app.inject({ url, cookies: owner })
        expect(res.statusCode).toBe(200)
        expect(res.json()).toEqual(
          bytes < size
            ? { files: [] }
            : {
                files: [],
                downloadedFile: { torrentId: 's2', fileIndex: 0 },
              },
        )
      }
    }
    finally {
      setEngineDown('stopped')
    }
  })

  it.each([
    ['Show.S02E01', 'video.mkv', 100, false, true],
    ['Show.S02E01', 'video.mkv', 99, false, false],
    ['Show.S02E01', 'video.mkv', 100, true, false],
    ['Show.S02E01', 'Season 1/video.mkv', 100, false, false],
    ['Show.S02E01', 'Show.S02E02/video.mkv', 100, false, false],
    ['Show.S02E01', 'Show.S01.mkv', 100, false, false],
    ['Show.S02E01', 'Show.S02E02.mkv', 100, false, false],
    ['Show.S02E01-02', 'video.mkv', 100, false, false],
  ] as const)(
    'single episode %s, %s, bytes %i, held %s',
    async (name, path, bytes, held, available) => {
      const db = getDb()
      db.update(torrents)
        .set({
          titleId: SERIES,
          name,
          files: [
            { path: 'padding.mkv', padding: true, size: 100 },
            { path, padding: false, size: 100 },
            { path: 'Sample.mkv', padding: false, size: 100 },
          ],
        })
        .where(eq(torrents.id, 's2'))
        .run()
      if (held) {
        const library = db
          .insert(libraries)
          .values({ name: 'Held', kind: 'video' })
          .returning()
          .get()
        const folder = db
          .insert(libraryFolders)
          .values({ libraryId: library.id, path: '/held' })
          .returning()
          .get()
        db.insert(mediaFiles)
          .values({
            folderId: folder.id,
            relPath: path,
            size: 100,
            mtime: new Date(),
            torrentId: 's2',
            fileIndex: 1,
            state: 'missing',
          })
          .run()
      }
      setEngineReady('http://127.0.0.1:4000')
      try {
        fetchMock.mockResolvedValueOnce(
          json([
            {
              ...liveState,
              infoHash: 's2'.padEnd(40, '0'),
              fileProgress: [100, bytes, 100],
            },
          ]),
        )
        const res = await app.inject({
          url: `/api/titles/${SERIES}/library?season=2&episode=1`,
          cookies: owner,
        })
        expect(res.statusCode).toBe(200)
        expect(res.json().downloadedFile).toEqual(
          available ? { torrentId: 's2', fileIndex: 1 } : undefined,
        )
      }
      finally {
        setEngineDown('stopped')
      }
    },
  )

  it('конец сезона — первая серия следующего, раздачу ещё искать', async () => {
    watched(SERIES, 1, 8, EPISODE, new Date(), 's1', 7)

    expect(await continueItems()).toEqual([
      expect.objectContaining({
        season: 2,
        episode: 1,
        next: true,
        file: null,
      }),
    ])
  })

  it('отмеченная с карточки серия пропускается', async () => {
    watched(SERIES, 2, 1, EPISODE)
    markWatched({ profileId, titleId: SERIES, season: 2, episode: 2 }, true)

    expect(await continueItems()).toEqual([
      expect.objectContaining({ season: 2, episode: 3 }),
    ])
  })

  it('короткий повторный запуск просмотренной серии ряд не откатывает', async () => {
    watched(SERIES, 2, 1, EPISODE, new Date(Date.now() - 60_000))
    saveTitleProgress(
      { profileId, titleId: SERIES, season: 2, episode: 1 },
      { position: 10, duration: EPISODE, torrentId: 's2', fileIndex: 0 },
    )

    expect(await continueItems()).toEqual([
      expect.objectContaining({ season: 2, episode: 2, next: true }),
    ])
  })

  it('пересмотр с места просмотренной серии продолжается', async () => {
    watched(SERIES, 2, 1, EPISODE, new Date(Date.now() - 60_000))
    saveTitleProgress(
      { profileId, titleId: SERIES, season: 2, episode: 1 },
      { position: 900, duration: EPISODE, torrentId: 's2', fileIndex: 0 },
    )

    expect(await continueItems()).toEqual([
      expect.objectContaining({
        season: 2,
        episode: 1,
        position: 900,
        next: false,
      }),
    ])
  })

  it('без вышедших серий и досмотренного фильма тайтла в ряду нет', async () => {
    watched(SERIES, 2, 4, EPISODE)
    watched(MOVIE, 0, 0, 7900, new Date(), 's1', 0)

    expect(await continueItems()).toEqual([])
  })

  it('фильм, остановленный на титрах, из ряда уходит', async () => {
    watched(MOVIE, 0, 0, EPISODE - 5 * 60, new Date(), 's1', 0)

    expect(await continueItems()).toEqual([])
  })

  it('фильм в первых 5% в ряд не попадает', async () => {
    watched(MOVIE, 0, 0, 120, new Date(), 's1', 0)

    expect(await continueItems()).toEqual([])
  })

  it('серия в первых 5% — в ряду с начала', async () => {
    watched(SERIES, 2, 1, 120)

    expect(await continueItems()).toEqual([
      expect.objectContaining({
        season: 2,
        episode: 1,
        position: 0,
        next: false,
      }),
    ])
  })

  it('свежие первыми, «Сериалы» без фильмов', async () => {
    watched(SERIES, 2, 1, 600, new Date(Date.now() - 2 * DAY_MS))
    watched(MOVIE, 0, 0, 1200, new Date(Date.now() - DAY_MS), 's1', 0)

    const all = await continueItems()

    expect(all.map((item: { id: string }) => item.id)).toEqual([MOVIE, SERIES])
    expect(all[0]).toMatchObject({
      season: null,
      episode: null,
      image: '/api/img/w780/tlm8UkiQsitc8rSuIAscQDCnP8d.jpg',
    })
    expect(
      (await continueItems('?mode=series')).map(
        (item: { id: string }) => item.id,
      ),
    ).toEqual([SERIES])
  })

  it('«Брошено» убирает тайтл, новый просмотр возвращает', async () => {
    watched(SERIES, 2, 1, 600, new Date(Date.now() - 60_000))

    const drop = await app.inject({
      method: 'PATCH',
      url: `/api/titles/${SERIES}/mine`,
      cookies: owner,
      payload: { dropped: true },
    })

    expect(drop.statusCode).toBe(200)
    expect(await continueItems()).toEqual([])

    getDb().delete(titleProgress).run()
    watched(SERIES, 2, 1, 900, new Date(Date.now() + 60_000))

    expect(await continueItems()).toEqual([
      expect.objectContaining({ id: SERIES, position: 900 }),
    ])
  })

  it('тайтл без просмотров дольше 16 недель — только в «Моё», ряд даёт число', async () => {
    watched(SERIES, 2, 1, 600)
    watched(
      MOVIE,
      0,
      0,
      1200,
      new Date(Date.now() - (CONTINUE_MAX_AGE_DAYS + 1) * DAY_MS),
      's1',
      0,
    )

    const res = await app.inject({
      url: '/api/home/continue',
      cookies: owner,
    })

    expect(res.json()).toMatchObject({ items: [{ id: SERIES }], total: 2 })

    const mine = await app.inject({
      url: '/api/mine/items?section=continue',
      cookies: owner,
    })

    expect(mine.json().items.map((item: { id: string }) => item.id)).toEqual([
      SERIES,
      MOVIE,
    ])

    // В «Сериалах» — число сериалов; у «Библиотеки» раздела-двойника нет
    const series = await app.inject({
      url: '/api/home/continue?mode=series',
      cookies: owner,
    })

    expect(series.json()).toMatchObject({ items: [{ id: SERIES }], total: 1 })

    const library = await app.inject({
      url: '/api/home/continue?mode=library',
      cookies: owner,
    })

    expect(library.json()).not.toHaveProperty('total')
  })

  it('всё в ряду — без числа', async () => {
    watched(SERIES, 2, 1, 600)

    const res = await app.inject({
      url: '/api/home/continue',
      cookies: owner,
    })

    expect(res.json().items).toHaveLength(1)
    expect(res.json()).not.toHaveProperty('total')
  })

  it('чужой профиль прогресса не видит', async () => {
    watched(SERIES, 2, 1, 600)

    expect(
      await resumeTarget('someone-else', SERIES, async () => []),
    ).toBeUndefined()
  })
})

describe('get /api/home', () => {
  it('«Продолжить» — первым рядом', async () => {
    watched(SERIES, 2, 1, 600)

    const res = await app.inject({ url: '/api/home', cookies: owner })

    expect(res.statusCode).toBe(200)
    expect(res.json().rows[0]).toMatchObject({
      id: 'continue',
      kind: 'continue',
      title: 'home.rows.continue',
    })
  })

  it('без сети отдаёт «Продолжить» из кэша', async () => {
    watched(SERIES, 2, 1, 600)
    await continueItems()
    tmdbDown = true

    const res = await app.inject({ url: '/api/home', cookies: owner })

    expect(res.statusCode).toBe(200)
    expect(res.json().rows.map((row: { id: string }) => row.id)).toEqual([
      'continue',
    ])
  })
})

describe('get /api/titles/:id/progress', () => {
  it('resume — следующая серия после досмотренной', async () => {
    watched(SERIES, 2, 1, EPISODE)

    const res = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })

    expect(res.json().resume).toMatchObject({
      season: 2,
      episode: 2,
      position: 0,
      duration: null,
      next: true,
      file: { torrentId: 's2', fileIndex: 1 },
      mediaFileId: null,
    })
  })
})

describe('get /api/titles/:id/up-next', () => {
  function upNext(search: string, id = SERIES) {
    return app.inject({
      url: `/api/titles/${id}/up-next${search}`,
      cookies: owner,
    })
  }

  it('следующая серия с кадром и файлом в этой раздаче', async () => {
    const res = await upNext('?season=2&episode=1&torrentId=s2&language=ru-RU')

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({
      next: {
        season: 2,
        episode: 2,
        title: 'Эпизод 2',
        file: { torrentId: 's2', fileIndex: 1 },
      },
    })
  })

  it('из другой раздачи файла нет, после последней вышедшей — null', async () => {
    expect((await upNext('?season=1&episode=8&torrentId=s1')).json()).toEqual({
      next: expect.objectContaining({ season: 2, episode: 1, file: null }),
    })
    expect((await upNext('?season=2&episode=4')).json()).toEqual({
      next: null,
    })
  })

  it('фильм — 404, неверный номер — 400', async () => {
    expect((await upNext('?season=1&episode=1', MOVIE)).statusCode).toBe(404)
    expect((await upNext('?season=0&episode=1')).statusCode).toBe(400)
  })
})

describe('follow news does not replace the resume target', () => {
  beforeEach(() => {
    freshEpisodes.set(SERIES, {
      season: 1,
      episode: 7,
      at: new Date(),
      file: { torrentId: 's1', fileIndex: 6 },
    })
  })

  it('continues E5 after watched E4 even with fresh E7', async () => {
    watched(SERIES, 1, 4, EPISODE, new Date(), 's1')
    const [card] = await continueItems()
    expect(card).toMatchObject({
      season: 1,
      episode: 5,
      file: { torrentId: 's1', fileIndex: 4 },
      followUpdate: { season: 1, episode: 7 },
    })
    expect(card.followNewEpisode).toBeUndefined()
  })

  it('resumes unfinished E4, while showing news of E7', async () => {
    watched(SERIES, 1, 4, 1000, new Date(), 's1')
    expect((await continueItems())[0]).toMatchObject({
      season: 1,
      episode: 4,
      position: 1000,
      file: { torrentId: 's1', fileIndex: 3 },
    })
  })

  it('skips explicitly watched E5 and E6', async () => {
    watched(SERIES, 1, 4, EPISODE, new Date(), 's1')
    for (const episode of [5, 6])
      markWatched({ profileId, titleId: SERIES, season: 1, episode }, true)
    expect((await continueItems())[0]).toMatchObject({ season: 1, episode: 7 })
  })

  it('keeps the fresh episode fallback without playback history', async () => {
    expect((await continueItems())[0]).toMatchObject({
      season: 1,
      episode: 7,
      followNewEpisode: true,
    })
  })

  it('does not substitute fresh when the catalog is unavailable', async () => {
    watched(SERIES, 1, 4, EPISODE, new Date(), 's1')
    tmdbDown = true
    expect(await continueItems()).toEqual([])
  })
})

describe('continuation preference preserves factual history', () => {
  it('keeps meaningful HD after a short SD opening, with exact per-file dimensions', async () => {
    addTorrent('sd', 'Long.Orbit.S01.SD', packFiles(1, 8))
    watched(SERIES, 1, 4, EPISODE, new Date(Date.now() - 1000), 's1')
    watched(SERIES, 1, 7, 4.636, new Date(), 'sd')
    probeFrames.set(`${'s1'.padEnd(40, '0')}:3`, {
      video: { width: 1920, height: 800 },
    })
    probeFrames.set(`${'s1'.padEnd(40, '0')}:6`, {
      video: { width: 720, height: 304 },
    })
    const result = await app.inject({
      url: `/api/titles/${SERIES}/progress?season=1&episode=5`,
      cookies: owner,
    })
    expect(result.statusCode).toBe(200)
    expect(result.json()).toMatchObject({
      resume: { episode: 7, file: { torrentId: 'sd', fileIndex: 6 } },
      seasonReleases: [{ season: 1, torrentId: 'sd' }],
      continuation: {
        target: { season: 1, episode: 5 },
        preferredTorrent: { torrentId: 's1', fileIndex: 4 },
        baseline: {
          file: { kind: 'torrent', torrentId: 's1', fileIndex: 3 },
          video: { width: 1920, height: 800, basis: 'probe' },
        },
      },
    })
    probeFrames.delete(`${'s1'.padEnd(40, '0')}:3`)
    expect(
      (await continuationFor(profileId, SERIES, { season: 1, episode: 5 }))
        .baseline
        ?.video,
    ).toBeNull()
  })

  it('uses a previous season only as the baseline, never as the target source', async () => {
    watched(SERIES, 1, 8, EPISODE, new Date(), 's1')
    expect(
      await continuationFor(profileId, SERIES, { season: 2, episode: 1 }),
    ).toMatchObject({
      preferredTorrent: null,
      baseline: { file: { kind: 'torrent', torrentId: 's1', fileIndex: 7 } },
    })
  })

  it('reads only a fresh probe of the exact visible library file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'continuation-'))
    try {
      writeFileSync(join(dir, 'episode.mkv'), 'fixture')
      const info = statSync(join(dir, 'episode.mkv'))
      const db = getDb()
      const library = db
        .insert(libraries)
        .values({ name: 'Test', kind: 'video' })
        .returning()
        .get()
      const folder = db
        .insert(libraryFolders)
        .values({ libraryId: library.id, path: dir })
        .returning()
        .get()
      const file = db
        .insert(mediaFiles)
        .values({
          folderId: folder.id,
          relPath: 'episode.mkv',
          size: info.size,
          mtime: info.mtime,
          inode: info.ino,
          probeKey: `${info.size}:${info.mtimeMs}`,
          probe: {
            duration: EPISODE,
            container: 'mkv',
            video: {
              index: 0,
              codec: 'h264',
              profile: null,
              width: 1920,
              height: 1080,
              hdr: false,
              highBitDepth: false,
              frameRate: 24,
              interlaced: false,
              bitrate: null,
              pixelAspect: 1,
            },
            audio: [],
            subtitles: [],
          },
        })
        .returning()
        .get()
      db.insert(titleProgress)
        .values({
          profileId,
          titleId: SERIES,
          season: 1,
          episode: 4,
          position: 200,
          duration: EPISODE,
          mediaFileId: file.id,
        })
        .run()
      // These older files must not be read once the newest meaningful source
      // already resolves both preference and baseline.
      for (let episode = 10; episode < 60; episode++) {
        const old = db
          .insert(mediaFiles)
          .values({
            folderId: folder.id,
            relPath: `old-${episode}.mkv`,
            size: 1,
            mtime: info.mtime,
          })
          .returning()
          .get()
        db.insert(titleProgress)
          .values({
            profileId,
            titleId: SERIES,
            season: 1,
            episode,
            position: 200,
            duration: EPISODE,
            mediaFileId: old.id,
            updatedAt: new Date(0),
          })
          .run()
      }
      vi.mocked(statFile).mockClear()
      const target = { season: 1, episode: 5 }
      expect(
        (await continuationFor(profileId, SERIES, target)).baseline,
      ).toMatchObject({
        file: { kind: 'library', mediaFileId: file.id },
        video: { width: 1920, height: 1080, basis: 'probe' },
      })
      expect(vi.mocked(statFile)).toHaveBeenCalledTimes(1)
      const history = getDb()
        .select()
        .from(titleProgress)
        .where(eq(titleProgress.mediaFileId, file.id))
        .get()!
      expect(await historySource(history)).toMatchObject({
        quality: '1080p',
        torrentId: null,
      })
      db.update(mediaFiles)
        .set({ inode: info.ino + 1 })
        .where(eq(mediaFiles.id, file.id))
        .run()
      expect(
        (await continuationFor(profileId, SERIES, target)).baseline?.video,
      ).toBeNull()
      expect(await historySource(history)).toMatchObject({ quality: null })
      db.update(mediaFiles)
        .set({ inode: info.ino })
        .where(eq(mediaFiles.id, file.id))
        .run()
      writeFileSync(join(dir, 'episode.mkv'), 'changed fixture')
      expect(
        (await continuationFor(profileId, SERIES, target)).baseline?.video,
      ).toBeNull()
      expect(await historySource(history)).toMatchObject({ quality: null })
      db.insert(libraryHiddenProfiles)
        .values({ libraryId: library.id, profileId })
        .run()
      expect(
        (await continuationFor(profileId, SERIES, target)).baseline,
      ).toBeNull()
      expect(await historySource(history)).toBeNull()
    }
    finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

it('requires known positive duration for the five-percent preference', () => {
  expect(
    meaningfulProgress({ position: 50, duration: 1000, watchedAt: null }),
  ).toBe(true)
  expect(
    meaningfulProgress({ position: 49.99, duration: 1000, watchedAt: null }),
  ).toBe(false)
  for (const duration of [null, 0, -1]) {
    expect(
      meaningfulProgress({ position: 100, duration, watchedAt: null }),
    ).toBe(false)
  }
  expect(
    meaningfulProgress({ position: 0, duration: null, watchedAt: new Date() }),
  ).toBe(true)
})

// Two full runs exercise HTTP, SQLite and disk logs; the budget is records/bytes,
// not wall time on a shared CI runner. Keep all 720 checkpoints in each run.
it('keeps 720 checkpoint commits unchanged with bounded two-hour diagnostic output', async () => {
  const { createLogger, installLogger, closeLogFiles }
    = await import('../services/logs/index.ts')
  const { setSetting } = await import('../services/settings/index.ts')
  const { default: pino } = await import('pino')
  const dir = mkdtempSync(join(tmpdir(), 'diagnostic-budget-'))
  const lines: string[] = []
  const start = new Date('2026-11-05T00:00:00Z').getTime()
  vi.useFakeTimers({ toFake: ['Date'] })
  installLogger(
    createLogger({
      level: 'info',
      logsDir: dir,
      stdout: {
        write: (line: string) => {
          lines.push(String(line))
          return true
        },
      },
    }),
  )
  const plain = (value: unknown) =>
    JSON.parse(
      JSON.stringify(value, (key, entry) =>
        key === 'decisionId' ? undefined : entry),
    )
  async function run(enabled: boolean) {
    setSetting('userActionDiagnostics', enabled)
    getDb().delete(titleProgress).run()
    const responses: unknown[] = []
    for (let i = 1; i <= 720; i++) {
      vi.setSystemTime(start + i * 10_000)
      const saved = await app.inject({
        method: 'PUT',
        url: '/api/watch-state',
        cookies: owner,
        headers: { 'x-torsher-save-reason': 'checkpoint' },
        payload: {
          torrentId: 's2',
          fileIndex: 0,
          position: i * 10,
          duration: 10_800,
          title: { id: SERIES, season: 2, episode: 1 },
        },
      })
      expect(saved.statusCode).toBe(200)
      responses.push(saved.json())
      // Ten real Home reads, twenty actual title-progress actions, forty client summaries.
      if (i % 72 === 0)
        responses.push(plain(await continueItems()))
      if (i % 36 === 0) {
        const result = await app.inject({
          url: `/api/titles/${SERIES}/progress`,
          cookies: owner,
        })
        expect(result.statusCode).toBe(200)
        responses.push(plain(result.json()))
        const next = await app.inject({
          url: `/api/titles/${SERIES}/up-next?season=2&episode=1&torrentId=s2`,
          cookies: owner,
        })
        expect(next.statusCode).toBe(200)
        responses.push(next.json())
      }
      if (i % 18 === 0) {
        const seq = i / 18
        const response = await app.inject({
          method: 'POST',
          url: '/api/diagnostics/events',
          cookies: owner,
          payload: {
            schemaVersion: 1,
            deviceId: null,
            profileId,
            events: [
              {
                event: 'progress.result',
                eventId: `budget-session:${seq}`,
                clientSessionId: 'budget-session',
                clientSeq: seq,
                clientTime: new Date().toISOString(),
                elapsedMs: i * 10_000,
                outcome: 'accepted',
                position: i * 10,
                duration: 10_800,
                reason: 'checkpoint',
              },
            ],
          },
        })
        expect(response.statusCode).toBe(200)
        expect(response.json().accepted).toHaveLength(enabled ? 1 : 0)
      }
    }
    expect(getDb().select().from(titleProgress).get()?.position).toBe(7200)
    return responses
  }
  try {
    const disabled = await run(false)
    lines.length = 0
    expect(await run(true)).toEqual(disabled)
    const info = lines
      .flatMap(line => line.trim().split('\n'))
      .map(line => JSON.parse(line))
      .filter(row => row.level === 30)
    expect(info.length).toBeGreaterThanOrEqual(160)
    expect(info.length).toBeLessThanOrEqual(500)
    expect(Buffer.byteLength(lines.join(''))).toBeLessThanOrEqual(1024 * 1024)
    expect(
      info.filter(row => row.event === 'progress.file_saved'),
    ).toHaveLength(0)
    expect(
      info.filter(
        row =>
          row.event === 'request.completed'
          && row.operationId === 'putWatchState',
      ),
    ).toHaveLength(0)
  }
  finally {
    await closeLogFiles()
    installLogger(pino({ level: 'silent' }))
    setSetting('userActionDiagnostics', true)
    vi.useRealTimers()
    rmSync(dir, { recursive: true, force: true })
  }
}, 20_000)

it('summarizes watched skips in the same next-episode traversal', async () => {
  const { episodeSkips } = await import('../services/diagnostics/episodes.ts')
  const { nextEpisodeFor } = await import('../services/sources/resume.ts')
  const skips = episodeSkips()
  watched(SERIES, 2, 2, EPISODE, new Date())
  watched(SERIES, 2, 3, EPISODE, new Date())
  const next = nextEpisodeFor(
    profileId,
    SERIES,
    [{ number: 2, airedEpisodeCount: 4 }],
    { season: 2, episode: 1 },
    skips,
  )
  expect(next).toEqual({ season: 2, episode: 4 })
  expect(skips).toEqual({
    total: 2,
    truncated: false,
    ranges: [{ season: 2, from: 2, to: 3, reason: 'watched' }],
  })
})

it('keeps critical saves and titleless file checkpoints observable', async () => {
  const { createLogger, installLogger, closeLogFiles, queryLogs }
    = await import('../services/logs/index.ts')
  const { setSetting } = await import('../services/settings/index.ts')
  const { default: pino } = await import('pino')
  const dir = mkdtempSync(join(tmpdir(), 'diagnostic-critical-'))
  installLogger(
    createLogger({
      level: 'info',
      logsDir: dir,
      stdout: { write: () => true },
    }),
  )
  setSetting('userActionDiagnostics', true)
  try {
    for (const reason of ['pause', 'exit', 'next', 'source_switch']) {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/watch-state',
        cookies: owner,
        headers: { 'x-torsher-save-reason': reason },
        payload: {
          torrentId: 's2',
          fileIndex: 0,
          position: 250,
          duration: EPISODE,
          title: { id: SERIES, season: 2, episode: 1 },
        },
      })
      expect(response.statusCode).toBe(200)
      expect(
        queryLogs({ q: 'progress.saved' }).entries.some(
          entry => entry.context?.saveReason === reason,
        ),
      ).toBe(true)
      expect(
        queryLogs({ q: 'request.completed' }).entries.some(
          entry => entry.context?.saveReason === reason,
        ),
      ).toBe(true)
    }
    const response = await app.inject({
      method: 'PUT',
      url: '/api/watch-state',
      cookies: owner,
      headers: { 'x-torsher-save-reason': 'checkpoint' },
      payload: {
        torrentId: 's2',
        fileIndex: 1,
        position: 250,
        duration: EPISODE,
      },
    })
    expect(response.statusCode).toBe(200)
    expect(
      queryLogs({ q: 'progress.file_saved' }).entries.some(
        entry => entry.context?.fileIndex === 1,
      ),
    ).toBe(true)
    const failure = await app.inject({
      method: 'PUT',
      url: '/api/watch-state',
      cookies: owner,
      headers: { 'x-torsher-save-reason': 'checkpoint' },
      payload: { torrentId: 'missing', fileIndex: 0, position: 250 },
    })
    expect(failure.statusCode).toBe(404)
    expect(
      queryLogs({ q: 'request.completed' }).entries.some(
        entry => entry.context?.statusCode === 404,
      ),
    ).toBe(true)
  }
  finally {
    await closeLogFiles()
    installLogger(pino({ level: 'silent' }))
    rmSync(dir, { recursive: true, force: true })
  }
})

it('records unavailable preference skips from actual file checks', async () => {
  const { createLogger, installLogger, closeLogFiles, queryLogs }
    = await import('../services/logs/index.ts')
  const { default: pino } = await import('pino')
  const dir = mkdtempSync(join(tmpdir(), 'diagnostic-preference-'))
  installLogger(
    createLogger({
      level: 'info',
      logsDir: dir,
      stdout: { write: () => true },
    }),
  )
  try {
    watched(SERIES, 2, 2, 500, new Date(), 's2')
    getDb()
      .update(torrents)
      .set({ status: 'failed' })
      .where(eq(torrents.id, 's2'))
      .run()
    const result = await continuationFor(profileId, SERIES, {
      season: 2,
      episode: 3,
    })
    expect(result.baseline).toBeNull()
    const entry = queryLogs({ q: 'continuation.preference' }).entries[0]!
    expect(JSON.parse(entry.details!)).toMatchObject({
      unavailable: {
        total: 1,
        truncated: false,
        ranges: [{ season: 2, from: 2, to: 2, reason: 'unavailable' }],
      },
      selectionHistory: 'unavailable',
    })
  }
  finally {
    await closeLogFiles()
    installLogger(pino({ level: 'silent' }))
    rmSync(dir, { recursive: true, force: true })
  }
})

it('отметка тайтла скрывает обычный Continue, прямой resume и новые follow-серии без изменения эпизодов', async () => {
  watched(SERIES, 2, 1, 600)
  freshEpisodes.set(SERIES, {
    season: 2,
    episode: 2,
    at: new Date(),
    torrentId: 's2',
    fileIndex: 1,
  })
  expect(
    await resumeTarget(profileId, SERIES, async () => [
      { number: 2, airedEpisodeCount: 4 },
    ]),
  ).toBeDefined()
  getDb()
    .insert(profileTitles)
    .values({ profileId, titleId: SERIES, watchedMarkedAt: new Date() })
    .run()
  expect(
    await resumeTarget(profileId, SERIES, async () => [
      { number: 2, airedEpisodeCount: 4 },
    ]),
  ).toBeUndefined()
  expect(await continueItems()).toEqual([])
  const progress = await app.inject({
    url: `/api/titles/${SERIES}/progress`,
    cookies: owner,
  })
  expect(progress.statusCode).toBe(200)
  expect(progress.json().resume).toBeNull()
  expect(getDb().select().from(titleProgress).all()).toMatchObject([
    { season: 2, episode: 1, position: 600, watchedAt: null },
  ])
  // Явно выбранную серию можно смотреть: общий writer снимает только aggregate.
  saveTitleProgress(
    { profileId, titleId: SERIES, season: 2, episode: 2 },
    { position: 30, duration: EPISODE, torrentId: 's2', fileIndex: 1 },
  )
  expect(
    await resumeTarget(profileId, SERIES, async () => [
      { number: 2, airedEpisodeCount: 4 },
    ]),
  ).toMatchObject({ season: 2, episode: 2 })
})

describe('last-file history metadata', () => {
  it('uses the exact SD probe, not an aggregate HD frame or a later unplayed choice', async () => {
    watched(SERIES, 1, 4, EPISODE, new Date(Date.now() - 1000), 's1')
    watched(SERIES, 1, 5, 0, new Date(), 's2')
    getDb()
      .update(torrents)
      .set({ videoWidth: 1920, videoHeight: 1080 })
      .where(eq(torrents.id, 's1'))
      .run()
    probeFrames.set(`${'s1'.padEnd(40, '0')}:3`, {
      video: { width: 640, height: 360 },
    })
    const result = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })
    expect(result.statusCode).toBe(200)
    expect(result.json()).toMatchObject({
      last: {
        episode: 4,
        source: { torrentId: 's1', quality: 'SD', voice: null },
      },
      seasonReleases: [{ torrentId: 's2', quality: '1080p' }],
    })
  })

  it('uses only the selected filename without a probe, leaving unknown quality unknown', async () => {
    getDb()
      .update(torrents)
      .set({
        files: [
          {
            path: 'Mixed.1080p/Mixed.S01E01.720p.mkv',
            size: 1,
            padding: false,
          },
          { path: 'Mixed.1080p/Mixed.S01E02.mkv', size: 200, padding: false },
        ],
        videoWidth: 1920,
        videoHeight: 1080,
      })
      .where(eq(torrents.id, 's1'))
      .run()
    watched(SERIES, 1, 1, 50, new Date(), 's1', 0)
    let result = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })
    expect(result.json().last.source.quality).toBe('720p')
    watched(SERIES, 1, 2, 50, new Date(Date.now() + 1000), 's1', 1)
    result = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })
    expect(result.json().last.source.quality).toBeNull()
    getDb().delete(torrents).where(eq(torrents.id, 's1')).run()
    result = await app.inject({
      url: `/api/titles/${SERIES}/progress`,
      cookies: owner,
    })
    expect(result.json().last.source).toBeNull()
  })
})

it('freezes legacy played identity before same-episode choice and torrent replacement without changing resume preferences', async () => {
  watched(SERIES, 1, 1, 120, new Date(), 's1', 0)
  const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
  probeFrames.set(`${'s1'.padEnd(40, '0')}:0`, {
    video: { width: 640, height: 360 },
  })
  rememberChoice(ref, {
    torrentId: 's2',
    fileIndex: 0,
    voice: { studio: 'Choice B' },
  })
  expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
    torrentId: 's1',
    quality: 'SD',
    voice: null,
  })
  expect(lastVoiceOfSeason(profileId, SERIES, 1)).toEqual({
    studio: 'Choice B',
  })
  expect(getTitleProgress(ref)?.torrentId).toBe('s2')
  relinkTitleProgress('s2', 's1', new Map([[0, 1]]))
  moveFileProgress(
    { torrentId: 's1', fileIndex: 1 },
    { torrentId: 's2', fileIndex: 1 },
  )
  expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
    torrentId: 's1',
    quality: 'SD',
  })
  probeFrames.set(`${'s1'.padEnd(40, '0')}:0`, {
    video: { width: 3840, height: 2160 },
  })
  expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
    quality: 'SD',
  })
  getDb().delete(torrents).where(eq(torrents.id, 's1')).run()
  expect(await historySource(getTitleProgress(ref)!)).toBeNull()
})

it('keeps source-free imported history unknown after a new choice or voice until playback', async () => {
  const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
  getDb()
    .insert(titleProgress)
    .values({ ...ref, position: 100, duration: EPISODE })
    .run()
  rememberChoice(ref, { torrentId: 's2', fileIndex: 0 })
  rememberVoice(
    ref,
    { studio: 'Unplayed B' },
    { torrentId: 's2', fileIndex: 0 },
  )
  expect(await historySource(getTitleProgress(ref)!)).toBeNull()
  expect(getTitleProgress(ref)?.playedSource).toEqual({ kind: 'unknown' })
  saveTitleProgress(ref, {
    position: 150,
    duration: EPISODE,
    torrentId: 's2',
    fileIndex: 0,
  })
  expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
    torrentId: 's2',
    voice: null,
  })
  expect(getTitleProgress(ref)?.voiceStudio).toBe('Unplayed B')
})

it.each([false, true])(
  'keeps library quality immutable through same-ID content replacement; legacy=%s',
  async (legacy) => {
    const dir = mkdtempSync(join(tmpdir(), 'torsher-played-source-'))
    try {
      const path = join(dir, 'episode.mkv')
      writeFileSync(path, 'old content')
      const info = statSync(path)
      const library = getDb()
        .insert(libraries)
        .values({ kind: 'video', name: 'History fixture' })
        .returning()
        .get()
      const folder = getDb()
        .insert(libraryFolders)
        .values({ libraryId: library.id, path: dir })
        .returning()
        .get()
      const file = getDb()
        .insert(mediaFiles)
        .values({
          folderId: folder.id,
          relPath: 'episode.mkv',
          size: info.size,
          mtime: info.mtime,
          probeKey: `${info.size}:${info.mtimeMs}`,
          probe: { video: { width: 640, height: 360 } } as never,
        })
        .returning()
        .get()
      const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
      if (legacy) {
        getDb()
          .insert(titleProgress)
          .values({
            ...ref,
            position: 100,
            duration: EPISODE,
            mediaFileId: file.id,
          })
          .run()
      }
      else {
        saveTitleProgress(ref, {
          position: 100,
          duration: EPISODE,
          mediaFileId: file.id,
          torrentId: null,
          fileIndex: null,
        })
      }
      if (legacy)
        freezeLibraryProgress(file.id)
      const playedAt = getTitleProgress(ref)!.updatedAt
      rememberVoice(
        ref,
        { studio: 'Pending B' },
        { torrentId: 's2', fileIndex: 0, mediaFileId: null },
      )
      expect(getTitleProgress(ref)!.updatedAt).toEqual(playedAt)
      saveTitleProgress(ref, {
        position: 110,
        duration: EPISODE,
        mediaFileId: file.id,
        torrentId: null,
        fileIndex: null,
      })
      expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
        torrentId: null,
        quality: 'SD',
        voice: null,
      })
      expect(getTitleProgress(ref)?.torrentId).toBe('s2')
      writeFileSync(path, 'new content with a new probe')
      const changed = statSync(path)
      getDb()
        .update(mediaFiles)
        .set({
          size: changed.size,
          mtime: changed.mtime,
          probeKey: `${changed.size}:${changed.mtimeMs}`,
          probe: { video: { width: 3840, height: 2160 } } as never,
        })
        .where(eq(mediaFiles.id, file.id))
        .run()
      expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
        torrentId: null,
        quality: 'SD',
      })
      getDb()
        .insert(libraryHiddenProfiles)
        .values({ libraryId: library.id, profileId })
        .run()
      expect(await historySource(getTitleProgress(ref)!)).toBeNull()
      getDb()
        .delete(libraryHiddenProfiles)
        .where(eq(libraryHiddenProfiles.libraryId, library.id))
        .run()
      getDb().delete(mediaFiles).where(eq(mediaFiles.id, file.id)).run()
      expect(await historySource(getTitleProgress(ref)!)).toBeNull()
      saveTitleProgress(ref, {
        position: 120,
        duration: EPISODE,
        torrentId: 's2',
        fileIndex: 0,
      })
      expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
        torrentId: 's2',
        voice: null,
      })
      expect(getTitleProgress(ref)?.voiceStudio).toBe('Pending B')
    }
    finally {
      rmSync(dir, { recursive: true, force: true })
    }
  },
)

it('does not turn a manual watched mark into played history through an unplayed source choice', async () => {
  const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
  markWatched(ref, true)
  rememberChoice(ref, {
    torrentId: 's2',
    fileIndex: 0,
    voice: { studio: 'Unplayed voice' },
  })
  expect(await historySource(getTitleProgress(ref)!)).toBeNull()
  const response = await app.inject({
    url: `/api/titles/${SERIES}/progress`,
    cookies: owner,
  })
  expect(response.json().last).toBeNull()
  saveTitleProgress(ref, {
    position: 100,
    duration: EPISODE,
    torrentId: 's2',
    fileIndex: 0,
  })
  markWatched(ref, true)
  expect(await historySource(getTitleProgress(ref)!)).toMatchObject({
    torrentId: 's2',
  })
})

it.each([
  ['100:2000.456', '1080p'],
  ['100:2000.75', '1080p'],
  ['100:1999.9412', '1080p'],
  ['100:2001.456', null],
  ['101:2000.456', null],
  ['unrelated', null],
] as const)(
  'captures only a probe matching stored library metadata (key=%s)',
  (probeKey, quality) => {
    const library = getDb()
      .insert(libraries)
      .values({ kind: 'video', name: 'Stored metadata' })
      .returning()
      .get()
    const folder = getDb()
      .insert(libraryFolders)
      .values({ libraryId: library.id, path: '/unmounted/synthetic-library' })
      .returning()
      .get()
    const file = getDb()
      .insert(mediaFiles)
      .values({
        folderId: folder.id,
        relPath: 'episode.mkv',
        size: 100,
        mtime: new Date(2000),
        probeKey,
        probe: { video: { width: 1920, height: 1080 } } as never,
      })
      .returning()
      .get()
    const row = saveTitleProgress(
      { profileId, titleId: SERIES, season: 1, episode: 1 },
      {
        position: 100,
        duration: EPISODE,
        mediaFileId: file.id,
        torrentId: null,
        fileIndex: null,
      },
    )
    expect(row.playedSource).toMatchObject({
      kind: 'library',
      mediaFileId: file.id,
      quality,
    })
  },
)

it.each(['torrent', 'library'] as const)(
  'keeps two direct %s checkpoints free of the previous source voice',
  (kind) => {
    const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
    rememberChoice(ref, {
      torrentId: 's1',
      fileIndex: 0,
      voice: { studio: 'Voice A' },
    })
    saveTitleProgress(ref, {
      position: 100,
      duration: EPISODE,
      torrentId: 's1',
      fileIndex: 0,
    })
    const source
      = kind === 'torrent'
        ? { torrentId: 's2', fileIndex: 0, mediaFileId: null }
        : {
            torrentId: null,
            fileIndex: null,
            mediaFileId: 'direct-alternate-library-file',
          }
    const first = saveTitleProgress(ref, {
      ...source,
      position: 110,
      duration: EPISODE,
    })
    expect(first.playedSource).toMatchObject({ kind, voice: null })
    const second = saveTitleProgress(ref, {
      ...source,
      position: 120,
      duration: EPISODE,
    })
    expect(second.playedSource).toMatchObject({ kind, voice: null })
    expect(second).toMatchObject({ voiceStudio: null, voiceType: null })
  },
)

it('preserves factual probe quality through cache eviction for the same torrent version', () => {
  const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
  const source = { torrentId: 's1', fileIndex: 0 }
  probeFrames.set(`${'s1'.padEnd(40, '0')}:0`, {
    video: { width: 3840, height: 2160 },
  })
  const first = saveTitleProgress(ref, {
    ...source,
    position: 100,
    duration: EPISODE,
  })
  expect(first.playedSource).toMatchObject({ quality: '2160p' })
  probeFrames.clear()
  const second = saveTitleProgress(ref, {
    ...source,
    position: 110,
    duration: EPISODE,
  })
  expect(second.playedSource).toMatchObject({ quality: '2160p' })
})

it('does not transfer frozen quality to new library bytes under the same media ID', () => {
  const library = getDb()
    .insert(libraries)
    .values({ kind: 'video', name: 'Content identity' })
    .returning()
    .get()
  const folder = getDb()
    .insert(libraryFolders)
    .values({ libraryId: library.id, path: '/unmounted/content-identity' })
    .returning()
    .get()
  const file = getDb()
    .insert(mediaFiles)
    .values({
      folderId: folder.id,
      relPath: 'episode.mkv',
      size: 100,
      inode: 1,
      mtime: new Date(2000),
      probeKey: '100:2000.4',
      probe: { video: { width: 3840, height: 2160 } } as never,
    })
    .returning()
    .get()
  const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
  const source = { mediaFileId: file.id, torrentId: null, fileIndex: null }
  const first = saveTitleProgress(ref, {
    ...source,
    position: 100,
    duration: EPISODE,
  })
  expect(first.playedSource).toMatchObject({ quality: '2160p' })
  getDb()
    .update(mediaFiles)
    .set({ probe: null, probeKey: null })
    .where(eq(mediaFiles.id, file.id))
    .run()
  const unchanged = saveTitleProgress(ref, {
    ...source,
    position: 105,
    duration: EPISODE,
  })
  expect(unchanged.playedSource).toMatchObject({ quality: '2160p' })
  getDb()
    .update(mediaFiles)
    .set({ inode: 2, mtime: new Date(3000), probe: null, probeKey: null })
    .where(eq(mediaFiles.id, file.id))
    .run()
  const second = saveTitleProgress(ref, {
    ...source,
    position: 110,
    duration: EPISODE,
  })
  expect(second.playedSource).toMatchObject({ quality: null })
})

it('captures externally replaced library bytes before the checkpoint transaction without requiring a scan', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'torsher-external-history-'))
  try {
    const path = join(dir, 'episode.mkv')
    writeFileSync(path, 'old')
    const old = statSync(path)
    const library = getDb()
      .insert(libraries)
      .values({ kind: 'video', name: 'External replacement', watch: false })
      .returning()
      .get()
    const folder = getDb()
      .insert(libraryFolders)
      .values({ libraryId: library.id, path: dir })
      .returning()
      .get()
    const file = getDb()
      .insert(mediaFiles)
      .values({
        folderId: folder.id,
        relPath: 'episode.mkv',
        size: old.size,
        inode: old.ino,
        mtime: old.mtime,
        titleId: SERIES,
        season: 1,
        episode: 1,
        probeKey: `${old.size}:${old.mtimeMs}`,
        probe: { video: { width: 640, height: 360 } } as never,
      })
      .returning()
      .get()
    const ref = { profileId, titleId: SERIES, season: 1, episode: 1 }
    saveTitleProgress(ref, {
      position: 100,
      duration: EPISODE,
      mediaFileId: file.id,
      torrentId: null,
      fileIndex: null,
    })
    writeFileSync(path, 'externally replaced, larger bytes')
    const current = statSync(path)
    // Playback already prepared the exact current file; no scan updates media_files.
    probeFrames.set(libraryProbeKey(file.id, current), {
      video: { width: 3840, height: 2160 },
    })
    const response = await app.inject({
      method: 'PUT',
      url: '/api/watch-state',
      cookies: owner,
      payload: { mediaFileId: file.id, position: 110, duration: EPISODE },
    })
    expect(response.statusCode).toBe(200)
    expect(getTitleProgress(ref)?.playedSource).toMatchObject({
      kind: 'library',
      quality: '2160p',
      contentKey: `library:${current.ino}:${current.size}:${current.mtimeMs}`,
    })
    expect(
      getDb().select().from(mediaFiles).where(eq(mediaFiles.id, file.id)).get()?.size,
    ).toBe(old.size)
    writeFileSync(
      path,
      'another external replacement without a prepared probe, still no scan',
    )
    const unknown = await app.inject({
      method: 'PUT',
      url: '/api/watch-state',
      cookies: owner,
      payload: { mediaFileId: file.id, position: 120, duration: EPISODE },
    })
    expect(unknown.statusCode).toBe(200)
    expect(getTitleProgress(ref)?.playedSource).toMatchObject({
      quality: null,
    })
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

it('uses the partial index to freeze only matching legacy library progress', () => {
  const rows = getDb()
    .$client
    .prepare(
      'EXPLAIN QUERY PLAN SELECT * FROM title_progress WHERE media_file_id = ? AND played_source IS NULL',
    )
    .all('synthetic-media') as { detail: string }[]
  expect(rows.map(row => row.detail).join(' ')).toContain(
    'title_progress_unfrozen_media_idx',
  )
})

it('opts into cycle-aware Home Continue while preserving legacy rows and following', async () => {
  const db = getDb()
  const now = new Date()
  const versioned = `?personalContinue=1&expectedProfileId=${profileId}`
  watched(MOVIE, 0, 0, 600)
  freshEpisodes.set(SERIES, {
    season: 2,
    episode: 4,
    at: now,
    file: { torrentId: 's2', fileIndex: 3 },
  })
  const before = await continueItems()
  const withPersonal = await continueItems(versioned)
  expect(withPersonal).toEqual(before)
  expect(before).toMatchObject([
    { id: SERIES, season: 2, episode: 4, followNewEpisode: true },
    { id: MOVIE, position: 600 },
  ])

  db.update(torrents)
    .set({ titleId: SERIES })
    .where(eq(torrents.id, 's2'))
    .run()
  const cycle = db
    .insert(rewatchCycles)
    .values({
      profileId,
      titleId: SERIES,
      startSeason: 2,
      startEpisode: 1,
      targetSeason: 2,
      targetEpisode: 1,
      state: 'active',
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get()
  db.insert(cycleProgress)
    .values({
      profileId,
      cycleId: cycle.id,
      season: 2,
      episode: 1,
      position: 420,
      duration: EPISODE,
      source: { kind: 'torrent', infoHash: 's2'.padEnd(40, '0'), fileIndex: 0 },
      voiceStudio: 'Fixture studio',
      voiceType: 'MVO',
      updatedAt: now,
    })
    .run()
  db.insert(mineTitlePreferences)
    .values({
      profileId,
      titleId: MOVIE,
      continuation: 'hidden',
      updatedAt: now,
    })
    .run()

  const expected = [
    {
      id: SERIES,
      season: 2,
      episode: 1,
      position: 420,
      duration: EPISODE,
      next: false,
      cycleId: cycle.id,
      cycleVoiceStudio: 'Fixture studio',
      cycleVoiceType: 'MVO',
      file: { torrentId: 's2', fileIndex: 0 },
    },
  ]
  expect(await continueItems(versioned)).toMatchObject(expected)
  const home = await app.inject({
    url: `/api/home${versioned}`,
    cookies: owner,
  })
  expect(home.statusCode, home.body).toBe(200)
  expect(
    home.json().rows.find((row: { id: string }) => row.id === 'continue')?.items,
  ).toMatchObject(expected)
  expect(await continueItems()).toMatchObject(before)

  db.update(mineTitlePreferences)
    .set({ continuation: 'paused' })
    .where(eq(mineTitlePreferences.titleId, MOVIE))
    .run()
  db.update(rewatchCycles)
    .set({ state: 'paused' })
    .where(eq(rewatchCycles.id, cycle.id))
    .run()
  expect(await continueItems(versioned)).toMatchObject([
    { id: SERIES, episode: 4, followNewEpisode: true },
  ])
  watched(SERIES, 2, 2, 700)
  db.update(rewatchCycles)
    .set({ state: 'ended' })
    .where(eq(rewatchCycles.id, cycle.id))
    .run()
  const ended = await continueItems(versioned)
  expect(ended).toMatchObject([{ id: SERIES, episode: 2, position: 700 }])
  expect(ended[0]).not.toHaveProperty('cycleId')

  const foreign = await app.inject({
    url: '/api/home/continue?personalContinue=1&expectedProfileId=another-profile',
    cookies: owner,
  })
  expect(foreign.statusCode).toBe(409)
  expect(foreign.json()).toEqual({ kind: 'profileChanged' })
})

it('fills an opt-in row past unusable following candidates and hidden progress candidates', async () => {
  const db = getDb()
  const now = Date.now()
  const personal = `?personalContinue=1&expectedProfileId=${profileId}`
  const original = fetchMock.getMockImplementation()!
  fetchMock.mockImplementation((input, init) => {
    if (new URL(String(input)).pathname.startsWith('/3/tv/80'))
      return Promise.resolve(json({ status_message: 'not found' }, 404))
    return original(input, init)
  })
  for (let i = 0; i < 20; i++) {
    freshEpisodes.set(`tmdb:tv:${80000 + i}`, {
      season: 2,
      episode: 1,
      at: new Date(now + 2000 + i),
    })
  }
  freshEpisodes.set(SERIES, { season: 2, episode: 4, at: new Date(now) })
  for (let i = 0; i < 40; i++) {
    const titleId = `tmdb:movie:${80100 + i}`
    watched(titleId, 0, 0, 500, new Date(now + i))
    db.insert(mineTitlePreferences)
      .values({
        profileId,
        titleId,
        continuation: i % 2 ? 'paused' : 'hidden',
        updatedAt: new Date(now + i),
      })
      .run()
  }
  watched(MOVIE, 0, 0, 600, new Date(now - 60000))
  expect(await continueItems(personal)).toMatchObject([
    { id: SERIES, episode: 4, followNewEpisode: true },
    { id: MOVIE, position: 600 },
  ])
})

describe('legacy unbound torrent continuation', () => {
  const ref = () => ({ profileId, titleId: SERIES, season: 2, episode: 2 })
  it('restores only a relation already recorded in this profile history', () => {
    getDb()
      .update(torrents)
      .set({ titleId: null })
      .where(eq(torrents.id, 's2'))
      .run()
    expect(episodeFileIn('s2', ref())).toBeNull()
    watched(SERIES, 2, 1, EPISODE)
    expect(episodeFileIn('s2', ref())).toEqual({
      torrentId: 's2',
      fileIndex: 1,
    })
    expect(
      episodeFileIn('s2', { ...ref(), profileId: 'another-profile' }),
    ).toBeNull()
    expect(
      episodeFileIn('s2', { ...ref(), titleId: 'tmdb:tv:999999' }),
    ).toBeNull()
  })
  it('never uses old history to override a different current title binding', () => {
    watched(SERIES, 2, 1, EPISODE)
    getDb()
      .update(torrents)
      .set({ titleId: 'tmdb:tv:999999' })
      .where(eq(torrents.id, 's2'))
      .run()
    expect(episodeFileIn('s2', ref())).toBeNull()
  })
})

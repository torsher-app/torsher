import { knownTitleTorrents } from '../services/sources/known.ts'
import { downloadingHomeRow } from '../services/library/home.ts'
import { createSession, stopSession } from '../services/media/index.ts'
import {
  MaintenanceBusyError,
  withReplacementExclusive,
} from '../services/libraryMaintenance/admission.ts'
import { Buffer } from 'node:buffer'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import { ACCESS_TOKEN_COOKIE, PROFILE_COOKIE } from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  libraries,
  libraryFolders,
  libraryHiddenProfiles,
  mediaFiles,
  profiles,
  torrents,
  torrentUpdates,
} from '../db/schema.ts'
import { defaultProfile } from '../services/profiles/index.ts'
import { createOwner } from '../services/users/index.ts'
import { signToken } from '../utils/token.ts'
import {
  bindSessionProfile,
  sessionAccessible,
} from '../services/profiles/playbackAccess.ts'
import type { PlaybackSession } from '../services/media/index.ts'

vi.mock('../services/media/tools.ts', () => ({
  mediaTools: async () => ({ status: 'missing' }),
}))
vi.mock('../services/engine/index.ts', async original => ({
  ...(await original<typeof import('../services/engine/index.ts')>()),
  openStream: vi.fn(
    async (_hash, _index, range) =>
      new Response('video', {
        status: range ? 206 : 200,
        headers: { 'content-length': '5' },
      }),
  ),
}))

const mockLiveTorrents = vi.hoisted(() =>
  vi.fn<() => Promise<Map<string, any>>>(),
)

vi.mock('../services/torrents/index.ts', async (original) => {
  const actual
    = await original<typeof import('../services/torrents/index.ts')>()
  mockLiveTorrents.mockImplementation(actual.liveTorrents)
  return {
    ...actual,
    prepareStream: vi.fn(async torrent => torrent),
    liveTorrents: mockLiveTorrents,
  }
})

vi.mock('../services/mine/cards.ts', async (original) => {
  const actual = await original<typeof import('../services/mine/cards.ts')>()
  return {
    ...actual,
    cardsOf: vi.fn(async (ids: string[]) =>
      ids.map(id => ({
        id,
        kind: 'movie' as const,
        title: `Title ${id}`,
        originalTitle: null,
        year: 2025,
        poster: null,
      })),
    ),
  }
})

const app = createApp()
let owner: Record<string, string>
let profileId: string
const TITLE = 'tmdb:tv:999901'
const ID = 'manual-known'
beforeAll(async () => {
  await migrateDb()
  const user = createOwner({ username: 'Owner', passwordHash: 'x' })
  owner = { [ACCESS_TOKEN_COOKIE]: signToken(user.id, 'user_access') }
  profileId = defaultProfile()!.id
  getDb()
    .insert(torrents)
    .values({
      id: ID,
      infoHash: 'a'.repeat(40),
      name: 'Quiet.Harbor.S01.1080p',
      source: 'file',
      status: 'ready',
      titleId: TITLE,
      torrentFile: Buffer.from('private metadata'),
      magnet: 'magnet:?private=secret',
      files: [
        { path: 'Quiet.Harbor.S01E01E02.mkv', size: 100, padding: false },
        { path: 'Quiet.Harbor.S02E01.mkv', size: 200, padding: false },
        { path: 'Unknown.mkv', size: 100, padding: false },
      ],
    })
    .run()
})
afterAll(async () => {
  await app.close()
  vi.restoreAllMocks()
})
function known(query = '') {
  return app.inject({
    url: `/api/titles/${TITLE}/torrents${query}`,
    cookies: owner,
  })
}
describe('known title torrents viewer API', () => {
  it('lists pre-existing incomplete torrents without indexers, fake history or engine calls', async () => {
    const response = await known()
    expect(response.statusCode).toBe(200)
    expect(response.json().items).toHaveLength(1)
    expect(response.json().items[0]).toMatchObject({
      torrentId: ID,
      retention: 'cache',
      needsReload: true,
      targetFileIndex: null,
    })
    expect(response.body).not.toContain('private')
    expect(response.body).not.toContain('infoHash')
    expect(response.body).not.toContain('magnet')
  })
  it('resolves exact episodes inside ranges and leaves unknown files for explicit selection', async () => {
    const exact = (await known('?season=1&episode=2')).json().items[0]
    expect(exact.targetFileIndex).toBe(0)
    expect(exact.files[0].episodeTo).toBe(2)
    const unknown = (await known('?season=1&episode=9')).json().items[0]
    expect(unknown.targetFileIndex).toBeNull()
    expect(unknown.files).toEqual([])
    expect((await known('?season=0&episode=1')).statusCode).toBe(200)
    expect((await known('?season=0')).statusCode).toBe(400)
  })
  it('rejects exact selection after the torrent is relinked to another title', async () => {
    const result = await app.inject({
      method: 'POST',
      url: '/api/playback',
      cookies: owner,
      payload: {
        torrentId: ID,
        fileIndex: 0,
        title: { id: 'tmdb:tv:999902', season: 1, episode: 1 },
      },
    })
    expect(result.statusCode).toBe(404)
  })
  it('checks hidden file access in listing, playback, raw streams and previously opened sessions', async () => {
    const db = getDb()
    const library = db
      .insert(libraries)
      .values({ kind: 'video', managed: true, name: 'Hidden' })
      .returning()
      .get()
    const folder = db
      .insert(libraryFolders)
      .values({ libraryId: library.id, path: '/tmp/manual-hidden' })
      .returning()
      .get()
    db.insert(mediaFiles)
      .values({
        folderId: folder.id,
        relPath: 'Quiet.Harbor.mkv',
        size: 100,
        mtime: new Date(),
        torrentId: ID,
        fileIndex: 0,
      })
      .run()
    db.insert(libraryHiddenProfiles)
      .values({ libraryId: library.id, profileId })
      .run()
    expect(
      (await known('?season=1&episode=1')).json().items[0]?.targetFileIndex,
    ).not.toBe(0)
    const playback = await app.inject({
      method: 'POST',
      url: '/api/playback',
      cookies: owner,
      payload: { torrentId: ID, fileIndex: 0 },
    })
    expect(playback.statusCode).toBe(404)
    const stream = await app.inject({
      url: `/api/stream/${ID}/0`,
      cookies: owner,
    })
    expect(stream.statusCode).toBe(404)
    const torrent = db
      .select()
      .from(torrents)
      .where(eq(torrents.id, ID))
      .get()!
    const session = { torrent, library: null, fileIndex: 0 } as PlaybackSession
    bindSessionProfile(session, profileId)
    expect(sessionAccessible(session, profileId)).toBe(false)
    db.delete(libraryHiddenProfiles).run()
    expect(sessionAccessible(session, profileId)).toBe(true)
  })
  it('does not permit an age-restricted profile to use a known torrent as a bypass', async () => {
    const db = getDb()
    db.insert(profiles)
      .values({
        id: 'restricted-viewer',
        name: 'Kids',
        color: 'blue',
        ageLimit: 12,
      })
      .run()
    const result = await app.inject({
      url: `/api/titles/${TITLE}/torrents`,
      cookies: { ...owner, [PROFILE_COOKIE]: 'restricted-viewer' },
    })
    expect(result.statusCode).toBe(404)
  })
  it('lets a real playback session make Range reconnects while a clean accepted update waits', async () => {
    const db = getDb()
    const torrent = db
      .select()
      .from(torrents)
      .where(eq(torrents.id, ID))
      .get()!
    const log: Parameters<typeof createSession>[0]['log'] = {
      info: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      child: (_bindings: unknown) => log,
    }
    const session = createSession({
      subject: 'owner',
      torrent,
      fileIndex: 0,
      fileName: 'Quiet.Harbor.mkv',
      preference: {},
      log,
    })
    await session.ready
    db.insert(torrentUpdates)
      .values({
        id: 'waiting-update',
        oldTorrentId: ID,
        nextTorrentId: 'future',
        oldInfoHash: torrent.infoHash,
        nextInfoHash: 'c'.repeat(40),
        titleId: TITLE,
        status: 'waiting',
      })
      .run()
    await expect(
      withReplacementExclusive(
        'manual:waiting-update',
        [{ torrentId: ID }],
        async () => {},
      ),
    ).rejects.toThrow(MaintenanceBusyError)
    const range = await app.inject({
      url: `/api/stream/${ID}/0`,
      cookies: owner,
      headers: { range: 'bytes=0-4' },
    })
    expect(range.statusCode).toBe(206)
    expect(range.body).toBe('video')
    await stopSession(session.id)
    await expect(
      withReplacementExclusive(
        'manual:waiting-update',
        [{ torrentId: ID }],
        async () => {},
      ),
    ).resolves.toBeUndefined()
    db.delete(torrentUpdates).run()
  })
  it('preserves unrestricted unbound raw title context without implicitly linking or exposing it as known', async () => {
    const db = getDb()
    const torrent = db
      .insert(torrents)
      .values({
        id: 'legacy-raw',
        infoHash: 'd'.repeat(40),
        name: 'Home.Clip',
        source: 'file',
        status: 'ready',
        torrentFile: Buffer.from('synthetic'),
        files: [{ path: 'Home.Clip.mkv', size: 100, padding: false }],
      })
      .returning()
      .get()
    const title = { id: 'tmdb:tv:999903', season: 5, episode: 8 }
    const request = {
      method: 'POST' as const,
      url: '/api/playback',
      payload: { torrentId: torrent.id, fileIndex: 0, title },
    }
    const result = await app.inject({ ...request, cookies: owner })
    expect(result.statusCode).toBe(200)
    await app.inject({
      method: 'DELETE',
      url: `/api/playback/${result.json().sessionId}`,
      cookies: owner,
    })
    expect(
      db.select().from(torrents).where(eq(torrents.id, torrent.id)).get()?.titleId,
    ).toBeNull()
    expect(
      (
        await app.inject({
          url: `/api/titles/${title.id}/torrents`,
          cookies: owner,
        })
      ).json().items,
    ).toEqual([])
    db.insert(profiles)
      .values({
        id: 'legacy-restricted',
        name: 'Kids',
        color: 'blue',
        ageLimit: 12,
      })
      .run()
    expect(
      (
        await app.inject({
          ...request,
          cookies: { ...owner, [PROFILE_COOKIE]: 'legacy-restricted' },
        })
      ).statusCode,
    ).toBe(404)
    const library = db
      .insert(libraries)
      .values({ kind: 'video', name: 'Unavailable raw' })
      .returning()
      .get()
    const folder = db
      .insert(libraryFolders)
      .values({ libraryId: library.id, path: '/tmp/legacy-raw-hidden' })
      .returning()
      .get()
    db.insert(mediaFiles)
      .values({
        folderId: folder.id,
        relPath: 'Home.Clip.mkv',
        size: 100,
        mtime: new Date(),
        state: 'missing',
        torrentId: torrent.id,
        fileIndex: 0,
      })
      .run()
    expect((await app.inject({ ...request, cookies: owner })).statusCode).toBe(
      404,
    )
  })
  it('returns release metadata, size, seasons and live download progress for known torrents and libraryDownloading row', async () => {
    const db = getDb()
    const movieId = 'tmdb:movie:999904'
    const active = db
      .insert(torrents)
      .values({
        id: 'manual-active-movie',
        infoHash: 'e'.repeat(40),
        name: 'Active.Film.2025.1080p.WEB-DL.LostFilm',
        source: 'file',
        status: 'ready',
        titleId: movieId,
        retention: 'keep',
        inEngine: true,
        selectedFiles: [0],
        files: [{ path: 'Active.Film.2025.mkv', size: 1000, padding: false }],
      })
      .returning()
      .get()
    const live = new Map([
      [
        active.infoHash,
        {
          infoHash: active.infoHash,
          name: active.name,
          dir: '/downloads',
          paused: false,
          selected: [0],
          firstFiles: [],
          lowFiles: [],
          bytesTotal: 1000,
          bytesCompleted: 450,
          bytesWanted: 1000,
          wantedCompleted: 450,
          downloadSpeed: 100,
          uploadSpeed: 0,
          peers: { connected: 2, found: 5, seeders: 1 },
          uploaded: 0,
          fileProgress: [450],
          high: [],
          queued: false,
          seeding: false,
          badPieces: 0,
        },
      ],
    ])
    const res = knownTitleTorrents(profileId, movieId, undefined, live)
    expect(res.items[0]).toMatchObject({
      torrentId: active.id,
      quality: '1080p',
      voice: { studio: 'LostFilm' },
      size: 1000,
      fileCount: 1,
      seasons: [],
      downloading: true,
      downloadProgress: 0.45,
      targetFileIndex: 0,
    })

    // Guest cannot see libraryDownloading row; paused torrents are excluded from active downloading
    const prevLive = mockLiveTorrents.getMockImplementation()
    mockLiveTorrents.mockResolvedValue(live)
    try {
      expect(
        await downloadingHomeRow('library', 'ru-RU', profileId, false),
      ).toEqual([])
      expect(
        await downloadingHomeRow('movies', 'ru-RU', profileId, true),
      ).toEqual([])
      expect(
        await downloadingHomeRow('all', 'ru-RU', profileId, true),
      ).toMatchObject([{ id: 'libraryDownloading', items: [{ id: movieId }] }])
      expect(
        await downloadingHomeRow('library', 'ru-RU', profileId, true),
      ).toMatchObject([{ id: 'libraryDownloading', items: [{ id: movieId }] }])

      const pausedLive = new Map([
        [active.infoHash, { ...live.get(active.infoHash)!, paused: true }],
      ])
      expect(
        knownTitleTorrents(profileId, movieId, undefined, pausedLive).items[0],
      ).toMatchObject({
        downloading: false,
        downloadProgress: null,
      })
      mockLiveTorrents.mockResolvedValue(pausedLive)
      expect(await downloadingHomeRow('all', 'ru-RU', profileId, true)).toEqual(
        [],
      )

      // Placing phase (completed bytesWanted, not yet in mediaFiles) remains in libraryDownloading
      const placingLive = new Map([
        [
          active.infoHash,
          {
            ...live.get(active.infoHash)!,
            paused: false,
            bytesCompleted: 1000,
            wantedCompleted: 1000,
          },
        ],
      ])
      mockLiveTorrents.mockResolvedValue(placingLive)
      expect(
        await downloadingHomeRow('all', 'ru-RU', profileId, true),
      ).toMatchObject([{ id: 'libraryDownloading', items: [{ id: movieId }] }])
    }
    finally {
      if (prevLive)
        mockLiveTorrents.mockImplementation(prevLive)
      db.delete(torrents).where(eq(torrents.id, active.id)).run()
    }
  })
})

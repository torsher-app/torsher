import { Buffer } from 'node:buffer'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import { ACCESS_TOKEN_COOKIE, GUEST_TOKEN_COOKIE } from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  libraries,
  libraryFolders,
  mediaFiles,
  notifications,
  torrents,
} from '../db/schema.ts'
import { startDownload } from '../services/sources/download.ts'
import { itemId } from '../services/jellyfin/library.ts'
import { reconcileGuestRequests } from '../services/guestRequests/index.ts'
import { playableMediaFile } from '../services/library/folders.ts'
import { createOwner } from '../services/users/index.ts'
import { hashPassword } from '../utils/password.ts'
import { signToken } from '../utils/token.ts'

vi.mock('../services/tmdb/index.ts', async original => ({
  ...(await original<Record<string, unknown>>()),
  getTitle: vi.fn(async (id: string) => ({
    id,
    title: 'Test catalog title',
    status: id === 'tmdb:tv:702' ? 'inProduction' : 'ended',
    seasons: [{ number: 1, episodeCount: 2, airedEpisodeCount: 2 }],
  })),
  getSeason: vi.fn(async () => ({
    episodes: [
      { number: 1, airDate: '2010-01-01' },
      { number: 2, airDate: '2010-01-02' },
    ],
  })),
}))

vi.mock('../services/sources/download.ts', async original => ({
  ...(await original<typeof import('../services/sources/download.ts')>()),
  startDownload: vi.fn<typeof startDownload>(),
}))

const app = createApp()
let owner: Record<string, string>
let directory: string
const prefix = '/api/guest-requests'

beforeAll(async () => {
  await migrateDb()
  const user = createOwner({
    username: 'Request owner',
    passwordHash: await hashPassword('test-password'),
  })
  owner = { [ACCESS_TOKEN_COOKIE]: signToken(user.id, 'user_access') }
  directory = await mkdtemp(join(tmpdir(), 'torsher-tested-guest-'))
  vi.stubEnv('LIBRARY_PATH', directory)
  await writeFile(join(directory, 'test-video.mp4'), 'media fixture')
  getDb()
    .insert(libraries)
    .values([
      { id: 'granted', name: 'Fixtures', kind: 'video', managed: true },
      { id: 'ungranted', name: 'Hidden fixtures', kind: 'video' },
    ])
    .run()
  getDb()
    .insert(libraryFolders)
    .values([
      { id: 'granted-folder', libraryId: 'granted', path: directory },
      { id: 'ungranted-folder', libraryId: 'ungranted', path: directory },
    ])
    .run()
  getDb()
    .insert(mediaFiles)
    .values([
      {
        id: 'granted-file',
        folderId: 'granted-folder',
        relPath: 'test-video.mp4',
        size: 13,
        mtime: new Date(),
        titleId: 'tmdb:movie:501',
        matchStatus: 'matched',
      },
      {
        id: 'ungranted-file',
        folderId: 'ungranted-folder',
        relPath: 'test-video.mp4',
        size: 13,
        mtime: new Date(),
        titleId: 'tmdb:movie:502',
        matchStatus: 'matched',
      },
    ])
    .run()
})

afterAll(async () => {
  await app.close()
  vi.unstubAllEnvs()
  await rm(directory, { recursive: true, force: true })
})

async function guest(
  username: string,
  libraryIds = ['granted'],
  canRequest = true,
) {
  const invite = await app.inject({
    method: 'POST',
    url: '/api/guests/invitations',
    cookies: owner,
    payload: { libraryIds, ageLimit: null, canRequest },
  })
  expect(invite.statusCode).toBe(201)
  const response = await app.inject({
    method: 'POST',
    url: '/api/guests/invitations/accept',
    payload: {
      token: invite.json().token,
      username,
      password: 'test-password',
    },
  })
  expect(response.statusCode).toBe(200)
  return {
    profileId: response.json().profileId as string,
    cookies: {
      [GUEST_TOKEN_COOKIE]: response.cookies.find(
        item => item.name === GUEST_TOKEN_COOKIE,
      )!.value,
    },
  }
}

function requestMovie(id: number, cookies: Record<string, string>) {
  return app.inject({
    method: 'POST',
    url: prefix,
    cookies,
    payload: { titleId: `tmdb:movie:${id}`, language: 'en-US' },
  })
}

it('limits new requests per account without blocking the existing library', async () => {
  const { cookies, profileId } = await guest('Quota guest')
  const duplicate = await Promise.all([
    requestMovie(101, cookies),
    requestMovie(101, cookies),
  ])
  expect(duplicate.map(item => item.statusCode)).toEqual([200, 200])
  expect(duplicate[0]!.json().id).toBe(duplicate[1]!.json().id)
  expect(
    getDb()
      .select()
      .from(notifications)
      .all()
      .filter(row => row.kind === 'guest_request_created'),
  ).toHaveLength(1)

  for (const id of [102, 103, 104, 105])
    expect((await requestMovie(id, cookies)).statusCode).toBe(200)
  const limit = await requestMovie(106, cookies)
  expect(limit.statusCode).toBe(429)
  expect(limit.json().message).toBe('request_limit')
  expect(playableMediaFile('granted-file', profileId)?.file.id).toBe(
    'granted-file',
  )
  expect(playableMediaFile('ungranted-file', profileId)).toBeUndefined()
  expect(
    (
      await app.inject({ url: '/api/titles/tmdb:movie:501/library', cookies })
    ).json().files,
  ).toHaveLength(1)
})

it('keeps decisions and sources owner-only and hides other guests’ history', async () => {
  const first = await guest('Request guest one')
  const second = await guest('Request guest two', [], false)
  const created = await requestMovie(111, first.cookies)
  expect(created.statusCode).toBe(200)
  const { id } = created.json()
  expect(
    (await app.inject({ url: prefix, cookies: second.cookies })).json(),
  ).toEqual({ items: [] })
  expect(
    (
      await app.inject({
        method: 'DELETE',
        url: `${prefix}/${id}`,
        cookies: second.cookies,
      })
    ).statusCode,
  ).toBe(404)
  expect(
    (
      await app.inject({
        method: 'POST',
        url: `${prefix}/owner/${id}/decline`,
        cookies: first.cookies,
      })
    ).statusCode,
  ).toBe(401)
  expect(
    (
      await app.inject({
        url: '/api/titles/tmdb:movie:111/sources',
        cookies: first.cookies,
      })
    ).statusCode,
  ).toBe(401)
  expect(
    (
      await app.inject({
        method: 'POST',
        url: '/api/playback',
        cookies: first.cookies,
        payload: { torrentId: 'other-file', fileIndex: 0 },
      })
    ).statusCode,
  ).toBe(404)
  expect(
    (
      await app.inject({
        method: 'POST',
        url: `${prefix}/owner/${id}/decline`,
        cookies: owner,
      })
    ).statusCode,
  ).toBe(200)
  expect(
    (await app.inject({ url: prefix, cookies: first.cookies })).json().items[0]
      .state,
  ).toBe('declined')
})

it('reconciles a request with newly readable media and preserves the decision if the file is removed', async () => {
  const { cookies } = await guest('Library guest')
  const requested = await requestMovie(601, cookies)
  expect(requested.statusCode).toBe(200)
  getDb()
    .insert(mediaFiles)
    .values({
      id: 'fulfilled-file',
      folderId: 'granted-folder',
      relPath: 'fulfilled.mp4',
      size: 13,
      mtime: new Date(),
      titleId: 'tmdb:movie:601',
      matchStatus: 'matched',
    })
    .run()
  const list = async () =>
    (await app.inject({ url: prefix, cookies })).json().items[0]
  expect(await list()).toMatchObject({ state: 'pending', available: false })
  const path = join(directory, 'fulfilled.mp4')
  await writeFile(path, 'media fixture')
  await reconcileGuestRequests()
  expect(await list()).toMatchObject({ state: 'fulfilled', available: true })
  await rm(path)
  expect(await list()).toMatchObject({ state: 'fulfilled', available: false })
})

it('isolates opt-in Jellyfin credentials and serves only granted byte ranges until logout', async () => {
  const { cookies, profileId } = await guest('Protocol guest')
  const login = (prefix = '') =>
    app.inject({
      method: 'POST',
      url: `${prefix}/Users/AuthenticateByName`,
      payload: { Username: 'Protocol guest', Pw: 'test-password' },
    })
  try {
    vi.stubEnv('GUEST_JELLYFIN_ENABLED', 'false')
    expect((await login()).statusCode).toBe(400)
    expect((await login('/emby')).statusCode).toBe(400)
    vi.stubEnv('GUEST_JELLYFIN_ENABLED', 'true')
    const response = await login('/emby')
    expect(response.statusCode, response.body).toBe(200)
    const token = response.json().AccessToken as string
    const headers = { 'X-Emby-Token': token, 'range': 'bytes=0-4' }
    expect((await app.inject({ url: '/Users/Me', headers })).json().Id).toBe(
      profileId.replaceAll('-', ''),
    )
    expect(
      (
        await app.inject({
          url: '/Users/Me',
          headers: { 'X-Emby-Token': cookies[GUEST_TOKEN_COOKIE]! },
        })
      ).statusCode,
    ).toBe(401)
    expect(
      (
        await app.inject({
          url: '/api/guests/me',
          cookies: { [GUEST_TOKEN_COOKIE]: token },
        })
      ).statusCode,
    ).toBe(401)
    const views = await app.inject({
      url: '/emby/Items?Recursive=true',
      headers,
    })
    const ids = views.json().Items.map((item: { Id: string }) => item.Id)
    expect(ids).toContain(itemId('Movie', 'granted', 'tmdb:movie:501'))
    expect(ids).not.toContain(itemId('Movie', 'ungranted', 'tmdb:movie:502'))
    expect(JSON.stringify(views.json())).not.toContain('Hidden fixtures')
    const url = `/emby/Videos/${itemId('Movie', 'granted', 'tmdb:movie:501')}/stream`
    const access = await app.inject({ url, headers })
    expect(access.statusCode, access.body).toBe(206)
    expect(access.body).toBe('media')
    expect(
      (
        await app.inject({
          url: `/emby/Videos/${itemId('Movie', 'ungranted', 'tmdb:movie:502')}/stream`,
          headers,
        })
      ).statusCode,
    ).toBe(404)
    expect(
      (await app.inject({ method: 'POST', url: '/Sessions/Logout', headers }))
        .statusCode,
    ).toBe(204)
    expect((await app.inject({ url, headers })).statusCode).toBe(401)
  }
  finally {
    vi.stubEnv('GUEST_JELLYFIN_ENABLED', 'false')
  }
})

it('confirms the exact completed-season selection and can retry the same persisted choice', async () => {
  const viewer = await guest('Season requester')
  const requested = (titleId: string) =>
    app.inject({
      method: 'POST',
      url: prefix,
      cookies: viewer.cookies,
      payload: { titleId, season: 1, language: 'en-US' },
    })
  expect((await requested('tmdb:tv:0701')).statusCode).toBe(400)
  expect((await requested('tmdb:tv:702')).json().message).toBe(
    'season_not_complete',
  )
  const accepted = await requested('tmdb:tv:701')
  expect(accepted.statusCode).toBe(200)
  expect(accepted.json().episodes).toEqual([1, 2])

  const torrent = getDb()
    .insert(torrents)
    .values({
      titleId: 'tmdb:tv:701',
      infoHash: '1'.repeat(40),
      name: 'Fixture Show S01-S02',
      source: 'file',
      status: 'ready',
      isPrivate: true,
      torrentFile: Buffer.from('fixture metadata'),
      files: ['S01E01', 'S01E02', 'S02E01'].map((name, index) => ({
        path: `Fixture.Show.${name}.mkv`,
        size: 1000 * (index + 1),
        padding: false,
      })),
    })
    .returning()
    .get()
  const action = (kind: 'preview' | 'start', payload: object) =>
    app.inject({
      method: 'POST',
      url: `${prefix}/owner/${accepted.json().id}/${kind}`,
      cookies: owner,
      payload,
    })
  const bad = await action('preview', { torrentId: torrent.id, files: [2] })
  expect(bad.statusCode, bad.body).toBe(400)
  expect(bad.json().message).toBe('request_source_mismatch')
  const selected = { torrentId: torrent.id, files: [0] }
  const response = await action('preview', selected)
  expect(response.statusCode, response.body).toBe(200)
  const preview = response.json()
  expect(preview).toMatchObject({
    maxBytes: 6000,
    folderId: 'granted-folder',
    fullDownload: true,
  })
  const approve = {
    ...selected,
    folderId: preview.folderId,
    maxBytes: preview.maxBytes,
    targetRevision: preview.targetRevision,
  }
  expect(
    (await action('start', { ...approve, files: [1] })).json().message,
  ).toBe('request_source_changed')
  const submit = vi.mocked(startDownload)
  submit.mockRejectedValueOnce(new Error('Fixture engine response was lost'))
  expect((await action('start', approve)).statusCode).toBe(500)
  expect(
    (await app.inject({ url: prefix, cookies: viewer.cookies })).json().items[0]
      .state,
  ).toBe('approved')
  const different = (
    await action('preview', { torrentId: torrent.id, files: [1] })
  ).json()
  expect(
    (
      await action('start', {
        ...approve,
        files: [1],
        targetRevision: different.targetRevision,
      })
    ).json().message,
  ).toBe('request_review_required')

  submit.mockResolvedValueOnce({
    status: 'started',
    torrentId: torrent.id,
    files: 1,
    bytes: 1000,
  })
  const retry = await action('start', approve)
  expect(retry.statusCode, retry.body).toBe(200)
  expect(retry.json().state).toBe('approved')
  expect(submit).toHaveBeenCalledTimes(2)
  expect(submit.mock.calls.map(([, files]) => files)).toEqual([[0], [0]])
})

it('attaches an existing download on an owner decision without starting it again', async () => {
  const { cookies } = await guest('Observer guest')
  const created = await requestMovie(801, cookies)
  const id = created.json().id as string
  const torrent = getDb()
    .insert(torrents)
    .values({
      titleId: 'tmdb:movie:801',
      infoHash: '2'.repeat(40),
      name: 'Movie fixture',
      source: 'file',
      status: 'ready',
      retention: 'keep',
      selectedFiles: [0],
      files: [{ path: 'Movie.fixture.mkv', size: 1000, padding: false }],
    })
    .returning()
    .get()
  const queue = (
    await app.inject({ url: `${prefix}/owner`, cookies: owner })
  ).json().items as Array<{ id: string }>
  expect(queue.find(row => row.id === id)).toMatchObject({
    hasExistingDownload: true,
  })
  const url = `${prefix}/owner/${id}/observe`
  expect((await app.inject({ method: 'POST', url, cookies })).statusCode).toBe(
    401,
  )
  const calls = vi.mocked(startDownload).mock.calls.length
  const observed = await app.inject({ method: 'POST', url, cookies: owner })
  expect(observed.statusCode, observed.body).toBe(200)
  expect(observed.json().state).toBe('approved')
  expect(
    (await app.inject({ method: 'POST', url, cookies: owner })).json().state,
  ).toBe('approved')
  expect(vi.mocked(startDownload).mock.calls.length).toBe(calls)

  const path = join(directory, 'observed.mp4')
  await writeFile(path, 'media fixture')
  getDb()
    .insert(mediaFiles)
    .values({
      folderId: 'granted-folder',
      relPath: 'observed.mp4',
      size: 13,
      mtime: new Date(),
      titleId: 'tmdb:movie:801',
      matchStatus: 'matched',
      torrentId: torrent.id,
      fileIndex: 0,
    })
    .run()
  await reconcileGuestRequests()
  expect(
    (await app.inject({ url: prefix, cookies })).json().items[0],
  ).toMatchObject({
    state: 'fulfilled',
    available: true,
  })
})

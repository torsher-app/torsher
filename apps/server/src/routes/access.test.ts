import { speedtestDeps } from '../services/speedtest/index.ts'
import type { HTTPMethods } from 'fastify'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import {
  ACCESS_TOKEN_COOKIE,
  DEVICE_TOKEN_COOKIE,
  GUEST_TOKEN_COOKIE,
} from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import { users } from '../db/schema.ts'
import { setEngineDown } from '../services/engine/index.ts'
import { createOwner } from '../services/users/index.ts'
import { signToken } from '../utils/token.ts'
import { defaultProfile } from '../services/profiles/index.ts'

// Каждый маршрут API помечен явно: публичный, витрина (сессия владельца или
// токен устройства) или панель (только владелец). Новый маршрут без пометки
// здесь считается панелью — тест упадёт, если он открыт без входа или если
// витрине нужен роут, закрытый от устройства
const PUBLIC = new Set([
  'GET /api/health',
  'GET /api/about',
  'GET /api/img/:size/:file',
  'GET /api/auth/setup',
  'POST /api/auth/signup',
  'POST /api/auth/signin',
  'POST /api/auth/refresh',
  'POST /api/auth/logout',
  'POST /api/devices/pairing',
  'GET /api/devices/pairing/:secret',
  'POST /api/guests/invitations/accept',
  'POST /api/guests/reset/accept',
  'POST /api/guests/signin',
  'POST /api/guests/signout',
  'POST /api/guests/pairing',
  'POST /api/guests/pairing/claim',
])

const GUEST_ONLY = new Set([
  'GET /api/guest-requests',
  'POST /api/guest-requests',
  'DELETE /api/guest-requests/:id',
  'GET /api/guests/me',
  'GET /api/guests/me/devices',
  'DELETE /api/guests/me/devices/:deviceId',
  'POST /api/guests/pairing/confirm',
])

const WATCH_TOGETHER_VIEWER = [
  'POST /api/watch-together/rooms',
  'POST /api/watch-together/join',
  'POST /api/watch-together/join/status',
  'POST /api/watch-together/admission',
  'POST /api/watch-together/invitation',
  'POST /api/watch-together/status',
  'POST /api/watch-together/clock',
  'POST /api/watch-together/command',
  'POST /api/watch-together/report',
  'POST /api/watch-together/leave',
  'POST /api/watch-together/kick',
  'GET /api/watch-together/:roomEpoch/:memberId/events',
]

const GUEST_VIEWER = new Set([
  ...WATCH_TOGETHER_VIEWER,
  'GET /api/catalog/search',
  'GET /api/catalog/titles/:id',
  'GET /api/catalog/titles/:id/seasons/:number',
  'GET /api/catalog/titles/:id/extras',
  'GET /api/catalog/people/:id',
  'GET /api/catalog/discover',
  'GET /api/catalog/genres',
  'GET /api/catalog/trending',
  'GET /api/catalog/backdrops',
  'GET /api/hls/:id/main.m3u8',
  'GET /api/hls/:id/:segment',
  'GET /api/home',
  'GET /api/home/continue',
  'GET /api/library/files/:id/stream',
  'GET /api/library/files/:id/thumb',
  'GET /api/library/home',
  'GET /api/library/home/videos',
  'GET /api/mine',
  'GET /api/mine/items',
  'GET /api/mine/v1/bootstrap',
  'GET /api/mine/v1/section-counts',
  'GET /api/mine/v1/title/:titleId',
  'PATCH /api/mine/v1/title/:titleId',
  'PUT /api/mine/v1/title/:titleId/seen',
  'GET /api/mine/v1/watched',
  'POST /api/playback',
  'GET /api/playback/:id',
  'DELETE /api/playback/:id',
  'PUT /api/playback/:id/preferences',
  'POST /api/playback/:id/error',
  'GET /api/playback/:id/subtitles/:trackId',
  'PUT /api/playback/:id/subtitles/:trackId/offset',
  'PUT /api/profiles/current/player',
  'GET /api/titles/:id/progress',
  'GET /api/titles/:id/up-next',
  'GET /api/titles/:id/library',
  'PUT /api/titles/:id/watched',
  'GET /api/titles/:id/mine',
  'PATCH /api/titles/:id/mine',
  'PUT /api/watch-state',
])

const VIEWER = new Set([
  ...WATCH_TOGETHER_VIEWER,
  'POST /api/speedtest/internet',
  'GET /api/speedtest/internet/:id',
  'POST /api/speedtest/internet/:id/heartbeat',
  'DELETE /api/speedtest/internet/:id',
  'POST /api/speedtest/local',
  'GET /api/speedtest/local/:id/latency',
  'GET /api/speedtest/local/:id/download',
  'DELETE /api/speedtest/local/:id',
  'GET /api/diagnostics',
  'POST /api/diagnostics/events',
  'GET /api/home',
  'GET /api/home/continue',
  'GET /api/home/addon-rows',
  'GET /api/catalog/search',
  'GET /api/catalog/trending',
  'GET /api/catalog/backdrops',
  'GET /api/catalog/discover',
  'GET /api/catalog/genres',
  'GET /api/catalog/titles/:id',
  'GET /api/catalog/titles/:id/extras',
  'GET /api/catalog/titles/:id/seasons/:number',
  'GET /api/catalog/people/:id',
  'GET /api/titles/:id/sources',
  'GET /api/titles/:id/addon-sources',
  'POST /api/titles/:id/addon-sources/play',
  'GET /api/titles/:id/usenet-sources',
  'GET /api/titles/:id/usenet-jobs',
  'POST /api/titles/:id/usenet-jobs',
  'PUT /api/titles/:id/voice',
  'POST /api/titles/:id/watch',
  'GET /api/titles/:id/progress',
  'GET /api/titles/:id/up-next',
  'POST /api/titles/:id/open',
  'GET /api/titles/:id/files/:torrentId',
  'GET /api/titles/:id/torrents',
  'GET /api/titles/:id/download',
  'GET /api/titles/:id/library',
  'POST /api/titles/:id/download',
  'DELETE /api/titles/:id/download',
  'POST /api/titles/:id/keep',
  'PUT /api/titles/:id/watched',
  'GET /api/titles/:id/mine',
  'PATCH /api/titles/:id/mine',
  'GET /api/titles/:id/follow',
  'GET /api/titles/:id/follow/voices',
  'PUT /api/titles/:id/follow',
  'DELETE /api/titles/:id/follow',
  'POST /api/titles/:id/follow/open',
  'GET /api/schedule',
  'GET /api/mine',
  'GET /api/mine/items',
  'GET /api/mine/v1/bootstrap',
  'GET /api/mine/v1/section-counts',
  'PUT /api/mine/v1/start-section',
  'GET /api/mine/v1/diary',
  'GET /api/mine/v1/diary/months',
  'POST /api/mine/v1/diary',
  'PATCH /api/mine/v1/diary/:entryId',
  'DELETE /api/mine/v1/diary/:entryId',
  'GET /api/mine/v1/overview',
  'GET /api/mine/v1/title/:titleId',
  'PATCH /api/mine/v1/title/:titleId',
  'PUT /api/mine/v1/title/:titleId/seen',
  'POST /api/mine/v1/title/:titleId/cycles',
  'PATCH /api/mine/v1/cycles/:cycleId',
  'GET /api/mine/v1/continue',
  'GET /api/mine/v1/watched',
  'GET /api/mine/v1/recommendations',
  'GET /api/mine/v1/recommendation-exclusions',
  'GET /api/mine/shared-watchlist/profiles',
  'GET /api/mine/shared-watchlist/:partnerId',
  'GET /api/mine/shared-watchlist/:partnerId/access',
  'PUT /api/mine/shared-watchlist/:partnerId/permission',
  'DELETE /api/mine/shared-watchlist/:partnerId/permission',
  'PUT /api/collections/:id/titles/:titleId',
  'DELETE /api/collections/:id/titles/:titleId',
  'POST /api/playback',
  'GET /api/playback/viewing-attempt',
  'GET /api/playback/:id',
  'PUT /api/playback/:id/preferences',
  'DELETE /api/playback/:id',
  'POST /api/playback/:id/error',
  'POST /api/playback/:id/observation',
  'GET /api/playback/:id/subtitles/:trackId',
  'POST /api/playback/:id/subtitles/search',
  'POST /api/playback/:id/subtitles/apply',
  'DELETE /api/playback/:id/subtitles/:trackId',
  'PUT /api/playback/:id/subtitles/:trackId/offset',
  'GET /api/hls/:id/main.m3u8',
  'GET /api/hls/:id/:segment',
  'PUT /api/watch-state',
  'GET /api/stream/:torrentId/:fileIndex',
  'GET /api/stream/addon/:id',
  'GET /api/library/files/:id/stream',
  'GET /api/library/files/:id/thumb',
  'GET /api/library/home',
  'GET /api/library/home/videos',
  'GET /api/torrents/:id',
  'GET /api/torrents/:id/stats',
  'PUT /api/torrents/:id/title',
  'GET /api/profiles',
  'POST /api/profiles/:id/select',
  'PUT /api/profiles/current/player',
])

// Роуты потока: токен из адреса вместо cookie (`requireStream`)
const STREAM = [
  'GET /api/stream/:torrentId/:fileIndex',
  'GET /api/stream/addon/:id',
  'GET /api/library/files/:id/stream',
  'GET /api/hls/:id/main.m3u8',
  'GET /api/hls/:id/:segment',
]

const app = createApp()
const routes: { method: HTTPMethods, url: string }[] = []

app.addHook('onRoute', (route) => {
  const methods = Array.isArray(route.method) ? route.method : [route.method]

  for (const method of methods) {
    if (method !== 'HEAD' && route.url.startsWith('/api'))
      routes.push({ method, url: route.url })
  }
})

let device: Record<string, string>
let deviceId: string
let owner: Record<string, string>
let ownerId: string
let guest: Record<string, string>

function keyOf(route: { method: string, url: string }) {
  return `${route.method} ${route.url}`
}

function inject(
  route: { method: HTTPMethods, url: string },
  cookies: Record<string, string>,
) {
  return app.inject({
    method: route.method,
    url: route.url.replace(/:\w+/g, '0'),
    cookies,
  })
}

beforeAll(async () => {
  vi.spyOn(speedtestDeps, 'fetch').mockRejectedValue(
    new Error('External speedtest network is disabled in access tests'),
  )
  await migrateDb()
  // Без движка роуты раздач отвечают сразу, а не ждут его
  setEngineDown('stopped')
  await app.ready()

  const user = createOwner({
    username: 'Owner',
    passwordHash: 'x',
  })

  ownerId = user.id
  owner = { [ACCESS_TOKEN_COOKIE]: signToken(user.id, 'user_access') }

  const started = await app.inject({
    method: 'POST',
    url: '/api/devices/pairing',
    payload: {},
  })

  await app.inject({
    method: 'POST',
    url: '/api/devices/pairing/confirm',
    cookies: owner,
    payload: { code: started.json().code, name: 'TV' },
  })

  const approved = await app.inject({
    url: `/api/devices/pairing/${started.json().secret}`,
  })
  const cookie = approved.cookies.find(
    item => item.name === DEVICE_TOKEN_COOKIE,
  )

  device = { [DEVICE_TOKEN_COOKIE]: cookie!.value }
  deviceId = (await app.inject({ url: '/api/devices', cookies: owner })).json().items[0].id

  const invitation = await app.inject({
    method: 'POST',
    url: '/api/guests/invitations',
    cookies: owner,
    payload: { libraryIds: [], ageLimit: null, canRequest: false },
  })
  const signedIn = await app.inject({
    method: 'POST',
    url: '/api/guests/invitations/accept',
    payload: {
      token: invitation.json().token,
      username: 'Guest',
      password: 'fixture-password',
    },
  })
  expect(signedIn.statusCode).toBe(200)
  guest = {
    [GUEST_TOKEN_COOKIE]: signedIn.cookies.find(
      cookie => cookie.name === GUEST_TOKEN_COOKIE,
    )!.value,
  }
})

function streamUrl(key: string, token: string) {
  return `${key.split(' ')[1]!.replace(/:\w+/g, '0')}?token=${token}`
}

afterAll(async () => {
  await app.close()
  vi.restoreAllMocks()
})

describe('доступ к маршрутам API', () => {
  it('списки ссылаются только на существующие маршруты', () => {
    const known = new Set(routes.map(keyOf))

    for (const key of [...PUBLIC, ...VIEWER, ...GUEST_ONLY, ...GUEST_VIEWER])
      expect(known.has(key), key).toBe(true)
  })

  it('без входа открыты только публичные маршруты', async () => {
    for (const route of routes) {
      if (PUBLIC.has(keyOf(route)))
        continue

      expect((await inject(route, {})).statusCode, keyOf(route)).toBe(401)
    }
  })

  it('токен устройства открывает витрину и не открывает панель', async () => {
    for (const route of routes) {
      const key = keyOf(route)

      if (PUBLIC.has(key))
        continue

      const status = (await inject(route, device)).statusCode

      if (VIEWER.has(key))
        expect(status, key).not.toBe(401)
      else expect(status, key).toBe(401)
    }
  })

  it('владелец проходит везде, кроме маршрутов своей сессии гостя', async () => {
    for (const route of routes) {
      const key = keyOf(route)
      if (PUBLIC.has(key))
        continue

      const status = (await inject(route, owner)).statusCode
      if (GUEST_ONLY.has(key))
        expect(status, key).toBe(401)
      else expect(status, key).not.toBe(401)
    }
  })

  it('гостевой аккаунт открывает только явно разрешённые маршруты', async () => {
    for (const route of routes) {
      const key = keyOf(route)
      if (PUBLIC.has(key))
        continue

      const status = (await inject(route, guest)).statusCode
      if (GUEST_ONLY.has(key) || GUEST_VIEWER.has(key))
        expect(status, key).not.toBe(401)
      else expect(status, key).toBe(401)
    }
  })
})

describe('токены потока и сессии', () => {
  it('токен потока устройства открывает роуты потока', async () => {
    const token = signToken(`device:${deviceId}`, 'stream')

    for (const key of STREAM) {
      const res = await app.inject({ url: streamUrl(key, token) })

      expect(res.statusCode, key).not.toBe(401)
    }
  })

  it('owner stream tokens require a valid profile claim', async () => {
    for (const key of STREAM) {
      expect(
        (
          await app.inject({
            url: streamUrl(key, signToken(ownerId, 'stream')),
          })
        ).statusCode,
      ).toBe(401)
      expect(
        (
          await app.inject({
            url: streamUrl(key, signToken(ownerId, 'stream', 0, 'missing')),
          })
        ).statusCode,
      ).toBe(401)
      expect(
        (
          await app.inject({
            url: streamUrl(
              key,
              signToken(ownerId, 'stream', 0, defaultProfile().id),
            ),
          })
        ).statusCode,
      ).not.toBe(401)
    }
  })

  it('access и refresh в адресе потока не принимаются', async () => {
    for (const purpose of ['user_access', 'user_refresh'] as const) {
      const token = signToken(ownerId, purpose)

      for (const key of STREAM) {
        const res = await app.inject({ url: streamUrl(key, token) })

        expect(res.statusCode, `${purpose} ${key}`).toBe(401)
      }
    }
  })

  it('токен потока в access-cookie не открывает панель', async () => {
    const res = await app.inject({
      url: '/api/users/me',
      cookies: { [ACCESS_TOKEN_COOKIE]: signToken(ownerId, 'stream') },
    })

    expect(res.statusCode).toBe(401)
  })

  it('access с устаревшей версией сессий — 401', async () => {
    const stale = {
      [ACCESS_TOKEN_COOKIE]: signToken(ownerId, 'user_access', 0),
    }
    const db = getDb()

    db.update(users)
      .set({ sessionVersion: 1 })
      .where(eq(users.id, ownerId))
      .run()

    try {
      expect(
        (await app.inject({ url: '/api/users/me', cookies: stale })).statusCode,
      ).toBe(401)
      expect(
        (await app.inject({ url: '/api/profiles', cookies: stale })).statusCode,
      ).toBe(401)
    }
    finally {
      db.update(users)
        .set({ sessionVersion: 0 })
        .where(eq(users.id, ownerId))
        .run()
    }
  })
})

import type { InjectOptions } from 'fastify'
import { eq } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import { createApp } from '../app.ts'
import {
  ACCESS_TOKEN_COOKIE,
  config,
  DEVICE_TOKEN_COOKIE,
  GUEST_TOKEN_COOKIE,
} from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  devices,
  guestAccounts,
  metaCache,
  profiles,
  profileTitles,
  sharedWatchlistPermissions,
  users,
} from '../db/schema.ts'
import { hashToken, selectDeviceProfile } from '../services/devices/index.ts'
import * as profileService from '../services/profiles/index.ts'
import { storeMetaCache } from '../services/tmdb/cache.ts'
import { titleDetailsCacheKey } from '../services/tmdb/certification.ts'
import { hashPassword } from '../utils/password.ts'
import { signToken } from '../utils/token.ts'

const app = createApp()
const owner = { [ACCESS_TOKEN_COOKIE]: signToken('owner', 'user_access') }
const a = 'profile-a'
const b = 'profile-b'
const c = 'profile-c'
const pin = '1234'
let pinHash: string

beforeAll(async () => {
  expect(config.databasePath).toBe(':memory:')
  await migrateDb()
  getDb()
    .insert(users)
    .values({ id: 'owner', username: 'Owner', passwordHash: 'fixture' })
    .run()
  pinHash = await hashPassword(pin)
  await app.ready()
})

beforeEach(() => {
  const db = getDb()
  db.delete(devices).run()
  db.delete(guestAccounts).run()
  db.delete(profiles).run()
  db.delete(metaCache).run()
  db.insert(profiles)
    .values([
      { id: a, name: 'A', color: 'blue', position: 0 },
      { id: b, name: 'B', color: 'blue', position: 1 },
      { id: c, name: 'C', color: 'blue', position: 2 },
    ])
    .run()
  profileService.resetPinAttempts()
})

afterEach(() => vi.restoreAllMocks())
afterAll(async () => app.close())

function device(profileId: string | null, id = 'tv') {
  const token = `fixture-token-${id}`
  getDb()
    .insert(devices)
    .values({
      id,
      name: id,
      type: 'tv',
      tokenHash: hashToken(token),
      profileId,
    })
    .run()
  return { [DEVICE_TOKEN_COOKIE]: token }
}

function api(
  path: string,
  cookie: Record<string, string>,
  expectedProfileId = a,
  options: InjectOptions = {},
) {
  return app.inject({
    method: 'GET',
    url: `/api/mine/shared-watchlist/${path}`,
    cookies: cookie,
    query: { expectedProfileId },
    ...options,
  })
}

function allow(
  cookie: Record<string, string>,
  source: string,
  partner: string,
  value = pin,
) {
  return api(`${partner}/permission`, cookie, source, {
    method: 'PUT',
    query: {},
    payload: { expectedProfileId: source, pin: value },
  })
}

function protect(id: string) {
  getDb().update(profiles).set({ pinHash }).where(eq(profiles.id, id)).run()
}

function movie(
  id: number,
  title: string,
  profileIds = [a, b],
  language = 'en-US',
  certification = 'G',
) {
  for (const profileId of profileIds) {
    getDb()
      .insert(profileTitles)
      .values({
        profileId,
        titleId: `tmdb:movie:${id}`,
        watchlistAt: new Date(),
      })
      .onConflictDoNothing()
      .run()
  }
  storeMetaCache(
    titleDetailsCacheKey({ type: 'movie', tmdbId: id }, language),
    {
      id,
      title,
      release_date: '2021-02-14',
      release_dates: {
        results: [
          {
            iso_3166_1: language === 'ru-RU' ? 'RU' : 'US',
            release_dates: [{ certification }],
          },
        ],
      },
    },
  )
}

it('opens an unprotected pair and returns only ordered movie intersections', async () => {
  const tv = device(a)
  movie(2, 'The same title')
  movie(1, 'The same title')
  movie(3, 'A film only A saved', [a])
  movie(4, 'A film only B saved', [b])
  movie(5, 'Another film')
  getDb()
    .insert(profileTitles)
    .values([
      { profileId: a, titleId: 'tmdb:tv:1', watchlistAt: new Date() },
      { profileId: b, titleId: 'tmdb:tv:1', watchlistAt: new Date() },
      { profileId: a, titleId: 'tmdb:movie:00001', watchlistAt: new Date() },
      { profileId: b, titleId: 'tmdb:movie:00001', watchlistAt: new Date() },
    ])
    .run()

  const response = await api(b, tv)
  expect(response.statusCode).toBe(200)
  expect(response.headers['cache-control']).toBe('no-store')
  expect(response.json()).toEqual({
    allowed: true,
    canGrant: false,
    canRevoke: false,
    needsPartnerPermission: false,
    policyVersion: expect.any(String),
    items: [
      { id: 'tmdb:movie:5', title: 'Another film', year: 2021 },
      { id: 'tmdb:movie:1', title: 'The same title', year: 2021 },
      { id: 'tmdb:movie:2', title: 'The same title', year: 2021 },
    ],
  })
  expect((await api(`${b}/access`, tv)).json()).toEqual({
    allowed: true,
    policyVersion: response.json().policyVersion,
  })
  expect((await api(c, tv)).json().items).toEqual([])
})

it('requires only the protected direction for mixed pairs and keeps grants attached to the pair', async () => {
  const tv = device(a)
  const otherTv = device(b, 'other-tv')
  protect(a)
  movie(1, 'A shared film')

  expect((await api(b, tv)).json()).toEqual({
    allowed: false,
    canGrant: true,
    canRevoke: false,
    needsPartnerPermission: false,
    items: [],
  })
  expect((await api(a, otherTv, b)).json()).toMatchObject({
    allowed: false,
    needsPartnerPermission: true,
    items: [],
  })
  expect((await allow(tv, a, b, '1111')).json()).toMatchObject({
    kind: 'wrong_pin',
  })
  expect((await allow(tv, a, b)).statusCode).toBe(204)
  const granted = await api(a, otherTv, b)
  expect(granted.json()).toMatchObject({
    allowed: true,
    items: [{ id: 'tmdb:movie:1' }],
  })
  expect((await api(c, tv)).json()).toMatchObject({
    allowed: false,
    items: [],
  })
  expect((await allow(tv, a, b)).statusCode).toBe(204)
  expect((await api(a, otherTv, b)).json().policyVersion).toBe(
    granted.json().policyVersion,
  )
  expect(
    (await api(`${b}/permission`, tv, a, { method: 'DELETE' })).statusCode,
  ).toBe(204)
  expect((await api(a, otherTv, b)).json()).toMatchObject({
    allowed: false,
    items: [],
  })
  expect((await allow(tv, a, b)).statusCode).toBe(204)
  expect((await api(a, otherTv, b)).json().policyVersion).not.toBe(
    granted.json().policyVersion,
  )
})

it('requires both protected directions and clears both when either PIN changes', async () => {
  const tv = device(a)
  const otherTv = device(b, 'other-tv')
  protect(a)
  protect(b)
  movie(1, 'A shared film')

  expect((await allow(tv, a, b)).statusCode).toBe(204)
  expect((await api(b, tv)).json()).toMatchObject({
    allowed: false,
    canRevoke: true,
    needsPartnerPermission: true,
    items: [],
  })
  expect((await allow(otherTv, b, a)).statusCode).toBe(204)
  expect((await api(b, tv)).json()).toMatchObject({ allowed: true })
  expect((await api(a, otherTv, b)).json()).toMatchObject({ allowed: true })

  await profileService.setPin(b, '4567')
  expect(getDb().select().from(sharedWatchlistPermissions).all()).toEqual([])
  expect((await api(b, tv)).json()).toMatchObject({
    allowed: false,
    canGrant: true,
    canRevoke: false,
    needsPartnerPermission: true,
    items: [],
  })
  await profileService.setPin(b, null)
  expect((await api(b, tv)).json()).toMatchObject({
    allowed: false,
    canGrant: true,
    needsPartnerPermission: false,
  })
  await profileService.setPin(a, null)
  expect((await api(b, tv)).json()).toMatchObject({ allowed: true })
})

it('binds requests to the explicit household actor and keeps guests out of discovery', async () => {
  const tv = device(a)
  const fallback = device(null, 'fallback')
  getDb()
    .insert(guestAccounts)
    .values({
      profileId: c,
      username: 'Guest',
      usernameKey: 'guest',
      passwordHash: 'fixture',
      createdAt: new Date(),
      active: false,
    })
    .run()

  expect((await api('profiles', tv)).json()).toEqual({
    profiles: [{ id: b, name: 'B', hasPin: false }],
    count: 0,
    policyVersion: expect.any(String),
  })
  expect((await api('profiles', owner)).json()).toEqual({ profiles: [] })
  expect((await api('profiles', fallback)).json()).toEqual({ profiles: [] })
  expect(
    (await api('profiles', { [GUEST_TOKEN_COOKIE]: 'fixture' })).statusCode,
  ).toBe(401)
  expect((await api(b, fallback)).statusCode).toBe(409)
  expect((await api(a, tv, b)).statusCode).toBe(409)
  expect((await api(a, tv)).statusCode).toBe(409)
  expect((await api(c, tv)).statusCode).toBe(409)
  expect(
    (
      await api(b, tv, a, {
        headers: { origin: 'https://other.example' },
      })
    ).statusCode,
  ).toBe(403)
  expect(
    (
      await api(b, tv, a, {
        query: { expectedProfileId: a, arbitrary: 'value' },
      })
    ).statusCode,
  ).toBe(400)
})

it('uses the stricter age limit and rejects wrong or malformed higher-priority age metadata', async () => {
  const tv = device(a)
  getDb()
    .update(profiles)
    .set({ ageLimit: 12 })
    .where(eq(profiles.id, b))
    .run()
  movie(1, 'Known', [a, b], 'ru-RU', '6+')
  movie(2, 'Equal limit', [a, b], 'ru-RU', '12+')
  movie(3, 'Unknown RU', [a, b], 'ru-RU', 'UNRATED')
  movie(3, 'Known US')
  movie(4, 'Valid US but wrong RU movie ID')
  movie(5, 'Valid US but corrupt RU JSON')
  const key = (tmdbId: number) =>
    titleDetailsCacheKey({ type: 'movie', tmdbId }, 'ru-RU')
  storeMetaCache(key(4), {
    id: 8,
    title: 'Wrong',
    release_dates: { results: [] },
  })
  getDb()
    .insert(metaCache)
    .values({ key: key(5), json: '{', fetchedAt: new Date() })
    .run()

  const before = await api(b, tv)
  expect(before.json().items).toEqual([
    { id: 'tmdb:movie:1', title: 'Known', year: 2021 },
  ])
  getDb()
    .update(profiles)
    .set({ ageLimit: null })
    .where(eq(profiles.id, b))
    .run()
  expect((await api(`${b}/access`, tv)).json().policyVersion).not.toBe(
    before.json().policyVersion,
  )
  expect((await api(b, tv)).json().items).toHaveLength(5)
})

it.each(['switch', 'revoke'] as const)(
  'rejects a late grant after %s',
  async (action) => {
    const tv = device(a)
    const otherTv = device(a, 'other-tv')
    protect(a)
    const started = Promise.withResolvers<void>()
    const verification = Promise.withResolvers<boolean>()
    vi.spyOn(profileService, 'verifyPin').mockImplementationOnce(() => {
      started.resolve()
      return verification.promise
    })
    const pending = allow(tv, a, b)
    await started.promise

    if (action === 'switch') {
      selectDeviceProfile('tv', b)
      selectDeviceProfile('tv', a)
    }
    else {
      expect(
        (await api(`${b}/permission`, otherTv, a, { method: 'DELETE' }))
          .statusCode,
      ).toBe(204)
    }
    verification.resolve(true)

    expect((await pending).statusCode).toBe(409)
    expect((await api(b, tv)).json()).toMatchObject({
      allowed: false,
      items: [],
    })
  },
)

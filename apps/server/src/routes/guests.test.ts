import { eq } from 'drizzle-orm'
import { beforeAll, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import {
  ACCESS_TOKEN_COOKIE,
  DEVICE_TOKEN_COOKIE,
  GUEST_TOKEN_COOKIE,
  PROFILE_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import { guestAccounts, guestInvitations, libraries } from '../db/schema.ts'
import { guestAccessibleLibraryIds } from '../services/guests/index.ts'
import { createOwner } from '../services/users/index.ts'
import { hashPassword } from '../utils/password.ts'
import { signToken } from '../utils/token.ts'

const app = createApp()
const password = 'password123'
const prefix = '/api/guests'
const policy = {
  ageLimit: 12,
  libraryIds: ['shared-library'],
  canRequest: true,
}
let owner: Record<string, string>

beforeAll(async () => {
  await migrateDb()
  const user = createOwner({
    username: 'Owner',
    passwordHash: await hashPassword(password),
  })
  owner = { [ACCESS_TOKEN_COOKIE]: signToken(user.id, 'user_access') }
  getDb()
    .insert(libraries)
    .values([
      { id: 'shared-library', name: 'Shared', kind: 'video' },
      { id: 'other-library', name: 'Private', kind: 'home' },
    ])
    .run()
})

function post(path: string, payload = {}, cookies?: Record<string, string>) {
  return app.inject({
    method: 'POST',
    url: `${prefix}${path}`,
    payload,
    cookies,
  })
}

async function invite() {
  const response = await post('/invitations', policy, owner)
  expect(response.statusCode).toBe(201)
  return response.json<{ id: string, token: string }>()
}

async function accept(token: string, username: string) {
  return post('/invitations/accept', { token, username, password })
}

async function newGuest(username: string) {
  const { token } = await invite()
  const response = await accept(token, username)
  expect(response.statusCode).toBe(200)
  const cookie = response.cookies.find(
    item => item.name === GUEST_TOKEN_COOKIE,
  )!
  return {
    body: response.json<{ id: string, profileId: string }>(),
    cookies: { [GUEST_TOKEN_COOKIE]: cookie.value },
  }
}

it('accepts one invitation once and binds a guest cookie to an isolated profile', async () => {
  const { id, token } = await invite()
  const [one, two] = await Promise.all([
    post(
      '/invitations/accept',
      { token, username: 'Alice', password },
      {
        ...owner,
        [DEVICE_TOKEN_COOKIE]: 'other-device',
        [PROFILE_COOKIE]: 'other-profile',
        [REFRESH_TOKEN_COOKIE]: 'old-refresh',
      },
    ),
    accept(token, 'Bob'),
  ])
  const successful = [one, two].find(
    response => response.statusCode === 200,
  )!
  expect([one.statusCode, two.statusCode].sort()).toEqual([200, 401])
  const cookie = successful.cookies.find(
    item => item.name === GUEST_TOKEN_COOKIE,
  )!
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' })
  expect(successful.headers['cache-control']).toBe('no-store')

  if (successful === one) {
    for (const name of [
      ACCESS_TOKEN_COOKIE,
      REFRESH_TOKEN_COOKIE,
      DEVICE_TOKEN_COOKIE,
      PROFILE_COOKIE,
    ]) {
      expect(
        successful.cookies.find(cookie => cookie.name === name)?.value,
      ).toBe('')
    }
  }
  const guest = successful.json()
  expect(guest).toMatchObject({
    kind: 'browser',
    canRequest: true,
    profile: { id: guest.profileId, ageLimit: 12, hasPin: false },
  })
  expect(guestAccessibleLibraryIds(guest.profileId)).toEqual([
    'shared-library',
  ])
  const row = getDb()
    .select()
    .from(guestInvitations)
    .where(eq(guestInvitations.id, id))
    .get()
  expect(row?.usedAt).toBeInstanceOf(Date)
  expect(row?.tokenHash).not.toEqual(token)
  const accounts = await app.inject({ url: prefix, cookies: owner })
  expect(accounts.json()).toMatchObject({
    accounts: [{ id: guest.id, libraryIds: ['shared-library'] }],
    invitations: [{ id, status: 'accepted' }],
  })
  expect(accounts.body).not.toContain(token)
  expect(accounts.body).not.toContain('passwordHash')
  expect(accounts.body).not.toContain('tokenHash')
  const cookies = { [GUEST_TOKEN_COOKIE]: cookie.value }
  expect((await app.inject({ url: prefix, cookies })).statusCode).toBe(401)
  expect((await app.inject({ url: '/api/users/me', cookies })).statusCode).toBe(
    401,
  )
  expect(
    (
      await app.inject({
        url: '/api/users/me',
        cookies: { [ACCESS_TOKEN_COOKIE]: cookie.value },
      })
    ).statusCode,
  ).toBe(401)
  const profiles = await app.inject({
    url: '/api/profiles',
    cookies: { ...owner, [PROFILE_COOKIE]: guest.profileId },
  })
  expect(profiles.json().items).toHaveLength(1)
  expect(profiles.json().currentId).not.toBe(guest.profileId)
  expect(
    (
      await app.inject({
        method: 'POST',
        url: `/api/profiles/${guest.profileId}/select`,
        payload: {},
        cookies: owner,
      })
    ).statusCode,
  ).toBe(404)
})

it('normalizes usernames across owner and guest without consuming the invitation on collision', async () => {
  const { token } = await invite()
  expect((await accept(token, ' ｏｗｎｅｒ ')).json()).toEqual({
    message: 'guest_username_taken',
  })
  expect((await accept(token, 'CaseTest')).statusCode).toBe(200)
  const conflict = await app.inject({
    method: 'PUT',
    url: '/api/users/me/username',
    cookies: owner,
    payload: { username: 'casETest', currentPassword: password },
  })
  expect(conflict.statusCode).toBe(409)
  expect(conflict.json()).toEqual({ message: 'guest_username_taken' })
})

it('claims a guest TV only once and only from an active confirmed browser', async () => {
  const { body, cookies } = await newGuest('Viewer')
  const pairing = await post('/pairing')
  const { code, secret } = pairing.json<{ code: string, secret: string }>()
  expect((await post('/pairing/claim', { secret })).json()).toEqual({
    status: 'pending',
  })
  expect((await post('/pairing/confirm', { code }, owner)).statusCode).toBe(
    401,
  )
  expect((await post('/pairing/confirm', { code }, cookies)).statusCode).toBe(
    200,
  )
  expect((await post('/pairing/confirm', { code }, cookies)).statusCode).toBe(
    404,
  )
  const [one, two] = await Promise.all([
    post('/pairing/claim', { secret }),
    post('/pairing/claim', { secret }),
  ])
  expect([one.statusCode, two.statusCode].sort()).toEqual([200, 404])
  const tv = [one, two].find(response => response.statusCode === 200)!
  const tvCookie = tv.cookies.find(
    cookie => cookie.name === GUEST_TOKEN_COOKIE,
  )!
  const tvCookies = { [GUEST_TOKEN_COOKIE]: tvCookie.value }
  const me = await app.inject({ url: `${prefix}/me`, cookies: tvCookies })
  expect(me.json()).toMatchObject({ kind: 'tv', profileId: body.profileId })

  const next = (await post('/pairing')).json<{
    code: string
    secret: string
  }>()
  expect(
    (await post('/pairing/confirm', { code: next.code }, tvCookies)).statusCode,
  ).toBe(403)
  expect(
    (await post('/pairing/confirm', { code: next.code }, cookies)).statusCode,
  ).toBe(200)
  expect((await post('/signout', {}, cookies)).statusCode).toBe(200)
  expect(
    (await post('/pairing/claim', { secret: next.secret })).statusCode,
  ).toBe(404)
  expect(
    (
      await app.inject({
        method: 'DELETE',
        url: `${prefix}/${body.id}/devices`,
        cookies: owner,
      })
    ).statusCode,
  ).toBe(200)
  expect(
    (await app.inject({ url: `${prefix}/me`, cookies: tvCookies })).statusCode,
  ).toBe(401)
})

it('changes grants without cross-account access and invalidates old sessions during reset', async () => {
  const { body, cookies } = await newGuest('ResetUser')
  const other = await newGuest('AnotherViewer')
  const { devices } = (
    await app.inject({
      url: `${prefix}/me/devices`,
      cookies: other.cookies,
    })
  ).json<{ devices: { id: string }[] }>()
  const foreignDevice = await app.inject({
    method: 'DELETE',
    url: `${prefix}/me/devices/${devices[0]!.id}`,
    cookies,
  })
  expect(foreignDevice.statusCode).toBe(404)
  expect(
    (await app.inject({ url: `${prefix}/me`, cookies: other.cookies }))
      .statusCode,
  ).toBe(200)

  const revoked = await app.inject({
    method: 'PUT',
    url: `${prefix}/${body.id}`,
    payload: { ...policy, libraryIds: [], canRequest: false },
    cookies: owner,
  })
  expect(revoked.statusCode).toBe(200)
  expect(guestAccessibleLibraryIds(body.profileId)).toEqual([])
  expect(
    (await app.inject({ url: `${prefix}/me`, cookies })).json().canRequest,
  ).toBe(false)

  const reset = await post(`/${body.id}/reset`, {}, owner)
  expect(reset.statusCode).toBe(201)
  const { token } = reset.json<{ token: string }>()
  expect((await app.inject({ url: `${prefix}/me`, cookies })).statusCode).toBe(
    401,
  )
  expect(
    (await post('/signin', { username: 'ResetUser', password })).statusCode,
  ).toBe(401)

  const response = await post('/reset/accept', {
    token,
    password: 'new-password123',
  })
  expect(response.statusCode).toBe(200)
  expect(response.json().profileId).toBe(body.profileId)
  expect(
    (await post('/reset/accept', { token, password: 'new-password123' }))
      .statusCode,
  ).toBe(401)
  expect(
    (
      await post('/signin', {
        username: 'ResetUser',
        password: 'new-password123',
      })
    ).statusCode,
  ).toBe(200)
  expect((await post(`/${body.id}/disable`, {}, owner)).statusCode).toBe(200)
  expect(
    getDb()
      .select()
      .from(guestAccounts)
      .where(eq(guestAccounts.id, body.id))
      .get()
      ?.active,
  ).toBe(false)
})

it('allows owner to confirm a guest TV pairing and respects account state', async () => {
  const { body, cookies } = await newGuest('OwnerPairedGuest')
  const pairing = await post('/pairing')
  const { code, secret } = pairing.json<{ code: string, secret: string }>()

  expect((await post(`/${body.id}/pairing/confirm`, { code })).statusCode).toBe(
    401,
  )
  expect(
    (await post(`/${body.id}/pairing/confirm`, { code }, cookies)).statusCode,
  ).toBe(401)
  expect(
    (await post('/missing-guest/pairing/confirm', { code }, owner)).statusCode,
  ).toBe(404)

  expect(
    (
      await post(
        `/${body.id}/pairing/confirm`,
        { code: code.toLowerCase() },
        owner,
      )
    ).statusCode,
  ).toBe(200)
  expect(
    (await post(`/${body.id}/pairing/confirm`, { code }, owner)).statusCode,
  ).toBe(404)

  const claimed = await post('/pairing/claim', { secret })
  expect(claimed.statusCode).toBe(200)
  expect(claimed.json()).toEqual({ status: 'paired' })
  const tvCookie = claimed.cookies.find(
    item => item.name === GUEST_TOKEN_COOKIE,
  )!
  const me = await app.inject({
    url: `${prefix}/me`,
    cookies: { [GUEST_TOKEN_COOKIE]: tvCookie.value },
  })
  expect(me.statusCode).toBe(200)
  expect(me.json()).toMatchObject({ kind: 'tv', profileId: body.profileId })

  const invalidated = (await post('/pairing')).json<{
    code: string
    secret: string
  }>()
  expect(
    (
      await post(
        `/${body.id}/pairing/confirm`,
        { code: invalidated.code },
        owner,
      )
    ).statusCode,
  ).toBe(200)
  expect(
    (
      await app.inject({
        method: 'DELETE',
        url: `${prefix}/${body.id}/devices`,
        cookies: owner,
      })
    ).statusCode,
  ).toBe(200)
  expect(
    (await post('/pairing/claim', { secret: invalidated.secret })).statusCode,
  ).toBe(404)

  const disabledPairing = (await post('/pairing')).json<{
    code: string
    secret: string
  }>()
  expect(
    (
      await post(
        `/${body.id}/pairing/confirm`,
        { code: disabledPairing.code },
        owner,
      )
    ).statusCode,
  ).toBe(200)
  expect((await post(`/${body.id}/disable`, {}, owner)).statusCode).toBe(200)
  expect(
    (await post('/pairing/claim', { secret: disabledPairing.secret }))
      .statusCode,
  ).toBe(404)
  expect(
    (
      await post(
        `/${body.id}/pairing/confirm`,
        { code: disabledPairing.code },
        owner,
      )
    ).statusCode,
  ).toBe(404)
})

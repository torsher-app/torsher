import type { PlaybackWebhookEvent } from './playbackWebhooks.ts'
import { randomUUID } from 'node:crypto'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import { createApp } from '../../app.ts'
import { ACCESS_TOKEN_COOKIE } from '../../config.ts'
import { getDb, migrateDb } from '../../db/index.ts'
import { devices, notificationChannels } from '../../db/schema.ts'
import { signToken } from '../../utils/token.ts'
import { netResolveDeps } from '../net/index.ts'
import { trustedHttpDeps } from '../net/trustedHttp.ts'
import { createOwner } from '../users/index.ts'
import { getChannel } from './channels/store.ts'
import {
  closePlaybackWebhooks,
  playbackWebhookEpoch,
  publishPlaybackWebhook,
} from './playbackWebhooks.ts'

const app = createApp()
const base = '/api/notifications/channels'
const endpoint = 'http://home.example:8123/api/webhook/test-secret'
const privateIp = ['192.168.10.8']
let cookies: Record<string, string>
let deviceId: string

beforeAll(async () => {
  await migrateDb()
  const owner = createOwner({ username: 'Owner', passwordHash: 'x' })
  cookies = { [ACCESS_TOKEN_COOKIE]: signToken(owner.id, 'user_access') }
  deviceId = getDb()
    .insert(devices)
    .values({ name: 'Living room', type: 'tv', tokenHash: randomUUID() })
    .returning()
    .get()
    .id
})
beforeEach(() => {
  getDb().delete(notificationChannels).run()
})
afterEach(() => {
  closePlaybackWebhooks()
  vi.restoreAllMocks()
})
afterAll(() => app.close())

function input(confirmation?: string, url = endpoint) {
  return {
    kind: 'webhook',
    name: 'Living room',
    enabled: true,
    language: 'en_US',
    config: { url },
    playback: { deviceId, confirmation },
    events: ['downloads'],
    includeWarnings: false,
    notifyResolved: false,
  }
}

function preview(url = endpoint, id?: string) {
  return app.inject({
    method: 'POST',
    url: `${base}/playback/preview`,
    cookies,
    payload: { id, url },
  })
}

async function createEnabled(url = endpoint) {
  const confirmed = await preview(url)
  expect(confirmed.statusCode).toBe(200)
  const { confirmation } = confirmed.json<{ confirmation: string }>()
  const created = await app.inject({
    method: 'POST',
    url: base,
    cookies,
    payload: input(confirmation, url),
  })
  expect(created.statusCode).toBe(201)
  const { id } = created.json<{ id: string }>()
  const enabled = await toggle(id, true)
  expect(enabled.statusCode).toBe(200)
  return id
}

function toggle(id: string, enabled: boolean) {
  return app.inject({
    method: 'PATCH',
    url: `${base}/${id}`,
    cookies,
    payload: { enabled },
  })
}

function event(type: PlaybackWebhookEvent['event'] = 'playback.started') {
  return {
    version: 1,
    event: type,
    eventId: randomUUID(),
    occurredAt: new Date().toISOString(),
    deviceId,
    sessionId: randomUUID(),
    state: {
      playing: true,
      validUntil: new Date(Date.now() + 40_000).toISOString(),
    },
  } satisfies PlaybackWebhookEvent
}

it('previews without a POST, binds confirmation to the full secret address, and requires explicit enable', async () => {
  const dns = vi
    .spyOn(netResolveDeps, 'routeAddresses')
    .mockResolvedValue(privateIp)
  const wire = vi.spyOn(trustedHttpDeps, 'send')
  const denied = await app.inject({
    method: 'POST',
    url: `${base}/playback/preview`,
    payload: { url: endpoint },
  })
  expect(denied.statusCode).toBe(401)
  expect(dns).not.toHaveBeenCalled()

  const checked = await preview()
  expect(checked.body).not.toContain('test-secret')
  expect(checked.json()).toMatchObject({ addresses: privateIp })
  const { confirmation } = checked.json<{ confirmation: string }>()
  expect(wire).not.toHaveBeenCalled()
  const changed = await app.inject({
    method: 'POST',
    url: base,
    cookies,
    payload: input(confirmation, `${endpoint}-changed`),
  })
  expect(changed.statusCode).toBe(422)

  const result = await app.inject({
    method: 'POST',
    url: base,
    cookies,
    payload: input(confirmation),
  })
  expect(result.statusCode).toBe(201)
  expect(result.json()).toMatchObject({
    enabled: false,
    events: [],
    secrets: ['url'],
    config: { mode: 'playback', deviceId, approvalRequired: false },
  })
  expect(result.body).not.toContain('test-secret')
  expect(result.body).not.toContain(privateIp[0])
  expect(getChannel(result.json().id)?.config.url).not.toContain('test-secret')
  expect(playbackWebhookEpoch(deviceId)).toBeUndefined()
})

it('rejects loopback and playback mode conversion on a normal channel', async () => {
  expect((await preview('http://127.0.0.1:8123')).statusCode).toBe(422)
  const normal = await app.inject({
    method: 'POST',
    url: base,
    cookies,
    payload: {
      ...input(),
      playback: undefined,
      config: { url: 'https://receiver.example/hook' },
    },
  })
  expect(normal.statusCode).toBe(201)
  const id = normal.json().id
  const dns = vi
    .spyOn(netResolveDeps, 'routeAddresses')
    .mockResolvedValue(privateIp)
  expect((await preview(endpoint, id)).statusCode).toBe(404)
  expect(dns).not.toHaveBeenCalled()
  expect(
    (
      await app.inject({
        method: 'PUT',
        url: `${base}/${id}`,
        cookies,
        payload: input(),
      })
    ).statusCode,
  ).toBe(422)
})

it('sends only allowed payload fields and filters other devices and stale events', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(privateIp)
  const close = vi.fn(async () => {})
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockResolvedValue({
      response: new Response(null, { status: 204 }),
      destroy: close,
    })
  const id = await createEnabled()
  publishPlaybackWebhook({ ...event(), deviceId: randomUUID() })
  publishPlaybackWebhook({
    ...event(),
    occurredAt: new Date(Date.now() - 31_000).toISOString(),
  })
  const sent = {
    ...event(),
    filePath: '/private/video',
    state: { ...event().state, profile: 'private' },
  }
  publishPlaybackWebhook(sent)
  await expect.poll(() => getChannel(id)?.lastSentAt).toBeInstanceOf(Date)
  expect(wire).toHaveBeenCalledTimes(1)
  expect(wire.mock.calls[0]?.[0].href).toBe(endpoint)
  expect(wire.mock.calls[0]?.[1]).toEqual(privateIp)
  const body = JSON.parse(String(wire.mock.calls[0]?.[2].body))
  expect(Object.keys(body).sort()).toEqual([
    'deviceId',
    'event',
    'eventId',
    'occurredAt',
    'sessionId',
    'state',
    'version',
  ])
  expect(Object.keys(body.state).sort()).toEqual(['playing', 'validUntil'])
  expect(close).toHaveBeenCalledOnce()
})

it('blocks a moved LAN address before connecting and stops retaining the device epoch on disable', async () => {
  const dns = vi
    .spyOn(netResolveDeps, 'routeAddresses')
    .mockResolvedValue(privateIp)
  const send = vi.spyOn(trustedHttpDeps, 'send')
  const id = await createEnabled()
  const epoch = playbackWebhookEpoch(deviceId)
  expect(epoch).toBeDefined()

  dns.mockResolvedValue(['192.168.10.9'])
  publishPlaybackWebhook(event())
  await expect
    .poll(() => getChannel(id)?.lastError?.kind)
    .toBe('address_changed')
  expect(send).not.toHaveBeenCalled()

  expect(playbackWebhookEpoch(deviceId)).toBeUndefined()
  dns.mockResolvedValue(privateIp)
  publishPlaybackWebhook(event())
  expect((await toggle(id, true)).statusCode).toBe(422)
  expect(send).not.toHaveBeenCalled()

  const checked = await preview(endpoint, id)
  const { confirmation } = checked.json<{ confirmation: string }>()
  const changed = await app.inject({
    method: 'PUT',
    url: `${base}/${id}`,
    cookies,
    payload: input(confirmation),
  })
  expect(changed.statusCode).toBe(200)
  expect((await toggle(id, true)).statusCode).toBe(200)
  expect(playbackWebhookEpoch(deviceId)).not.toBe(epoch)
})

it('aborts in-flight delivery, drops its backlog, and ignores its result after disabling', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(privateIp)
  let signal: AbortSignal | undefined
  let finish: (() => void) | undefined
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async (_url, _addresses, init) => {
      signal = init.signal
      await new Promise<void>(resolve => (finish = resolve))
      return {
        response: new Response(null, { status: 202 }),
        destroy: async () => {},
      }
    })
  const id = await createEnabled()
  publishPlaybackWebhook(event())
  await expect.poll(() => signal).toBeDefined()
  publishPlaybackWebhook(event('playback.completed'))
  await toggle(id, false)
  expect(signal?.aborted).toBe(true)
  finish?.()
  await new Promise(resolve => setImmediate(resolve))
  expect(wire).toHaveBeenCalledOnce()
  expect(getChannel(id)?.lastSentAt).toBeNull()
})

it('sends an explicit test without playback state and exposes only status', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(privateIp)
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockResolvedValue({
      response: new Response(null, { status: 202 }),
      destroy: async () => {},
    })
  const id = await createEnabled()
  const result = await app.inject({
    method: 'POST',
    url: `${base}/${id}/test`,
    cookies,
  })
  expect(result.json()).toEqual({ ok: true, status: 202 })
  const body = JSON.parse(String(wire.mock.calls[0]?.[2].body))
  expect(Object.keys(body).sort()).toEqual([
    'event',
    'eventId',
    'occurredAt',
    'version',
  ])
  expect(body.event).toBe('webhook.test')
})

it('shares the global connection slots fairly when earlier destinations have a backlog', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(privateIp)
  const release = new Map<string, () => void>()
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async (url, _addresses, init) => {
      await new Promise<void>((resolve) => {
        release.set(url.pathname, resolve)
        init.signal.addEventListener('abort', () => resolve(), { once: true })
      })
      return {
        response: new Response(null, { status: 204 }),
        destroy: async () => {},
      }
    })

  for (let index = 0; index < 5; index++)
    await createEnabled(`${endpoint}-${index}`)

  publishPlaybackWebhook(event())
  await expect.poll(() => wire.mock.calls.length).toBe(4)
  publishPlaybackWebhook(event('playback.completed'))
  release.get(wire.mock.calls[0]![0].pathname)?.()
  await expect.poll(() => wire.mock.calls[4]?.[0].href).toBe(`${endpoint}-4`)
})

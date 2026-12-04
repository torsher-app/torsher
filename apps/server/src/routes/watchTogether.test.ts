import { mkdtemp, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { FastifyRequest } from 'fastify'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import {
  ACCESS_TOKEN_COOKIE,
  GUEST_TOKEN_COOKIE,
  PROFILE_COOKIE,
} from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  libraries,
  libraryFolders,
  mediaFiles,
  profiles,
} from '../db/schema.ts'
import {
  acceptGuestInvitation,
  issueGuestInvitation,
  updateGuestPolicy,
} from '../services/guests/index.ts'
import { libraryProbeKey } from '../services/library/playedSource.ts'
import { createSession, stopAllSessions } from '../services/media/sessions.ts'
import { defaultProfile } from '../services/profiles/index.ts'
import { bindSessionProfile } from '../services/profiles/playbackAccess.ts'
import { createOwner } from '../services/users/index.ts'
import { WatchTogetherRegistry } from '../services/watchTogether/registry.ts'
import type { RoomPlaybackBinding } from '../services/watchTogether/registry.ts'
import { hashPassword } from '../utils/password.ts'
import { signToken } from '../utils/token.ts'

const app = createApp()
const prefix = '/api/watch-together'
const clientId = 'a'.repeat(32)
const otherClientId = 'b'.repeat(32)
const allowedPolicy = {
  libraryIds: ['watch-library'],
  ageLimit: null,
  canRequest: false,
}
const deniedPolicy = { ...allowedPolicy, libraryIds: ['other-library'] }
let directory = ''
let path = ''
let ownerId = ''
let owner: Record<string, string>
let allowed: Awaited<ReturnType<typeof guest>>
let denied: Awaited<ReturnType<typeof guest>>

async function guest(username: string, policy = allowedPolicy) {
  const invite = issueGuestInvitation(policy)
  const session = await acceptGuestInvitation({
    token: invite.token,
    username,
    password: 'test-password',
  })
  return {
    accountId: session.row.accountId,
    cookies: { [GUEST_TOKEN_COOKIE]: session.token },
  }
}

beforeAll(async () => {
  await migrateDb()
  directory = await mkdtemp(join(tmpdir(), 'torsher-watch-together-'))
  path = join(directory, 'film.mp4')
  await writeFile(path, 'room media fixture')
  vi.stubEnv('LIBRARY_PATH', directory)
  const user = createOwner({
    username: 'Room owner',
    passwordHash: await hashPassword('test-password'),
  })
  ownerId = user.id
  owner = { [ACCESS_TOKEN_COOKIE]: signToken(user.id, 'user_access') }
  getDb()
    .insert(libraries)
    .values([
      {
        id: 'watch-library',
        name: 'Room fixture',
        kind: 'video',
        managed: true,
      },
      { id: 'other-library', name: 'Another library', kind: 'video' },
    ])
    .run()
  getDb()
    .insert(libraryFolders)
    .values({ id: 'watch-folder', libraryId: 'watch-library', path: directory })
    .run()
  const info = await stat(path)
  getDb()
    .insert(mediaFiles)
    .values({
      id: 'watch-file',
      folderId: 'watch-folder',
      relPath: 'film.mp4',
      size: info.size,
      mtime: new Date(info.mtimeMs),
      titleId: 'tmdb:movie:501',
      matchStatus: 'matched',
    })
    .run()
  allowed = await guest('Room guest')
  denied = await guest('Guest without library', deniedPolicy)
})

afterAll(async () => {
  await app.close()
  await stopAllSessions()
  vi.unstubAllEnvs()
  await rm(directory, { recursive: true, force: true })
})

function post(
  route: string,
  payload: Record<string, unknown>,
  cookies = owner,
  headers?: Record<string, string>,
) {
  return app.inject({
    method: 'POST',
    url: prefix + route,
    payload,
    cookies,
    headers,
  })
}

async function newSession() {
  const info = await stat(path)
  const session = createSession({
    subject: ownerId,
    fileIndex: 0,
    fileName: 'film.mp4',
    addonSubtitles: true,
    preference: {},
    library: { id: 'watch-file', path, size: info.size },
    log: app.log,
  })
  bindSessionProfile(session, defaultProfile().id)
  await session.ready
  session.media = {
    container: 'mp4',
    video: null,
    audio: [],
    subtitles: [],
    duration: 123,
  }
  expect(session.playedEvidence?.probeKey).toBe(
    libraryProbeKey('watch-file', info),
  )
  return session
}

async function newRoom() {
  const session = await newSession()
  const response = await post('/rooms', {
    sessionId: session.id,
    positionSec: 6,
  })
  expect(response.statusCode).toBe(200)
  return response.json<{
    binding: RoomPlaybackBinding
    source: { mediaFileId: string }
    invitation: { code: string, token: string }
  }>()
}

it('requires a viewer before running validation and rejects an explicit foreign origin', async () => {
  expect((await post('/rooms', {}, {})).statusCode).toBe(401)
  const foreign = await post('/rooms', {}, owner, {
    origin: 'https://other.invalid',
  })
  expect(foreign.statusCode).toBe(403)
  expect(foreign.headers['access-control-allow-origin']).toBeUndefined()
})

it('isolates membership and invitation queries to the admitted profile and permitted file', async () => {
  const session = await newSession()
  const stolen = await post(
    '/rooms',
    { sessionId: session.id, positionSec: 6 },
    allowed.cookies,
  )
  expect(stolen.statusCode).toBe(404)
  const room = await newRoom()
  try {
    expect(room.source).toEqual({
      mediaFileId: 'watch-file',
      title: { id: 'tmdb:movie:501' },
      durationSec: 123,
    })
    expect(
      (await post('/join', { code: room.invitation.code }, allowed.cookies))
        .statusCode,
    ).toBe(400)
    const unknown = await post(
      '/join',
      { clientId, token: 'z'.repeat(22) },
      denied.cookies,
    )
    const forbidden = await post(
      '/join',
      { clientId, token: room.invitation.token },
      denied.cookies,
    )
    expect(unknown.statusCode).toBe(404)
    expect(forbidden.statusCode).toBe(404)
    expect(forbidden.json()).toEqual(unknown.json())
    expect(
      (await post('/status', { binding: room.binding }, allowed.cookies))
        .statusCode,
    ).toBe(404)

    const joined = await post(
      '/join',
      { clientId, code: room.invitation.code },
      allowed.cookies,
    )
    expect(joined.statusCode).toBe(200)
    const { requestId } = joined.json<{ requestId: string }>()
    expect(
      (await post('/join/status', { requestId }, allowed.cookies)).statusCode,
    ).toBe(400)
    const retry = await post(
      '/join',
      { clientId, code: room.invitation.code },
      allowed.cookies,
    )
    expect(retry.json()).toEqual({ requestId })
    const otherJoin = await post(
      '/join',
      { clientId: otherClientId, code: room.invitation.code },
      allowed.cookies,
    )
    expect(otherJoin.statusCode).toBe(404)
    expect(otherJoin.json()).toEqual({ message: 'room_unavailable' })
    expect(
      (
        await post('/join/status', { requestId, clientId }, allowed.cookies)
      ).json(),
    ).toEqual({ status: 'pending' })
    expect(
      (
        await post(
          '/join/status',
          { requestId, clientId: otherClientId },
          allowed.cookies,
        )
      ).statusCode,
    ).toBe(404)
    expect(
      (await post('/join/status', { requestId, clientId }, denied.cookies))
        .statusCode,
    ).toBe(404)

    const action = { binding: room.binding, requestId, admit: true }
    const race = await Promise.all([
      post('/admission', action),
      post('/admission', action),
    ])
    expect(race.map(response => response.statusCode).sort()).toEqual([
      200,
      404,
    ])
    const admitted = await post(
      '/join/status',
      { requestId, clientId },
      allowed.cookies,
    )
    const state = admitted.json<{
      status: string
      state: { binding: RoomPlaybackBinding }
    }>()
    expect(state.status).toBe('admitted')
    expect(state.state.binding.roomEpoch).toBe(room.binding.roomEpoch)
    const otherAdmitted = await post(
      '/join/status',
      { requestId, clientId: otherClientId },
      allowed.cookies,
    )
    expect(otherAdmitted.statusCode).toBe(404)
    expect(otherAdmitted.json()).toEqual({ message: 'room_unavailable' })
    expect(
      (
        await post('/join/status', { requestId, clientId }, allowed.cookies)
      ).json(),
    ).toMatchObject({
      status: 'admitted',
      state: { binding: state.state.binding },
    })
    expect(admitted.json().state.snapshot.members).toMatchObject([
      { role: 'host', name: 'Room owner' },
      { role: 'participant', name: 'Room guest' },
    ])
    expect(
      (
        await post(
          '/invitation',
          { binding: state.state.binding },
          allowed.cookies,
        )
      ).statusCode,
    ).toBe(404)
    expect(
      (
        await post(
          '/command',
          {
            binding: state.state.binding,
            action: 'play',
            commandId: 'guest-play',
            controlVersion: 0,
          },
          allowed.cookies,
        )
      ).statusCode,
    ).toBe(404)
    expect(
      (
        await post('/kick', {
          binding: room.binding,
          targetMemberId: state.state.binding.memberId,
        })
      ).statusCode,
    ).toBe(200)
    expect(
      (await post('/status', { binding: state.state.binding }, allowed.cookies))
        .statusCode,
    ).toBe(404)
  }
  finally {
    await post('/leave', { binding: room.binding })
  }
})

it('invalidates rotated invitations and rechecks file access when the host admits a request', async () => {
  const room = await newRoom()
  try {
    const changed = await post('/invitation', { binding: room.binding })
    expect(changed.statusCode).toBe(200)
    const { token } = changed.json<{ token: string }>()
    expect(
      (
        await post(
          '/join',
          { clientId, token: room.invitation.token },
          allowed.cookies,
        )
      ).statusCode,
    ).toBe(404)
    const joined = await post('/join', { clientId, token }, allowed.cookies)
    expect(joined.statusCode).toBe(200)
    const { requestId } = joined.json<{ requestId: string }>()
    updateGuestPolicy(allowed.accountId, deniedPolicy)
    expect(
      (
        await post('/admission', {
          binding: room.binding,
          requestId,
          admit: true,
        })
      ).statusCode,
    ).toBe(404)
    expect(
      (await post('/join/status', { requestId, clientId }, allowed.cookies))
        .statusCode,
    ).toBe(404)
  }
  finally {
    updateGuestPolicy(allowed.accountId, allowedPolicy)
    await post('/leave', { binding: room.binding })
  }
})

it('invalidates the old lease when the same browser changes its profile', async () => {
  const room = await newRoom()
  const selected = getDb()
    .insert(profiles)
    .values({ name: 'Other profile', color: 'violet' })
    .returning()
    .get()
  const changed = { ...owner, [PROFILE_COOKIE]: selected.id }
  expect(
    (await post('/status', { binding: room.binding }, changed)).statusCode,
  ).toBe(404)
  expect((await post('/status', { binding: room.binding })).statusCode).toBe(
    404,
  )
})

it('closes the room on a same-ID file replacement before admitting an interested guest', async () => {
  const room = await newRoom()
  const joined = await post(
    '/join',
    { clientId, token: room.invitation.token },
    allowed.cookies,
  )
  const { requestId } = joined.json<{ requestId: string }>()
  const changed = join(directory, 'new-film.mp4')
  await writeFile(changed, 'replacement revision')
  await rename(changed, path)
  expect(
    (
      await post('/admission', {
        binding: room.binding,
        requestId,
        admit: true,
      })
    ).statusCode,
  ).toBe(404)
  expect((await post('/status', { binding: room.binding })).statusCode).toBe(
    404,
  )
})

it('invalidates a room binding only from the active playback generation', async () => {
  const request = {
    userId: ownerId,
    profileId: defaultProfile().id,
    deviceId: null,
    cookies: owner,
  } as FastifyRequest
  const registry = new WatchTogetherRegistry()
  try {
    const session = await newSession()
    const { binding } = await registry.create(request, session.id, 5)
    const unused = registry.playbackAccess(request, binding)!
    unused.invalidate()
    expect(unused.current()).toBe(true)

    const old = registry.playbackAccess(request, binding)!
    expect(old.activate()).toBe(1)
    const replacement = registry.playbackAccess(request, binding)!
    expect(replacement.activate()).toBe(2)
    old.invalidate()
    expect(old.current()).toBe(false)
    expect(replacement.current()).toBe(true)

    replacement.invalidate()
    expect(replacement.current()).toBe(false)
    expect(replacement.signal.aborted).toBe(true)
    expect(registry.playbackAccess(request, binding)).toBeUndefined()
  }
  finally {
    registry.close()
  }
})

it('extends presence only once per received pulse and reconnects with a new transport identity', async () => {
  const address = await app.listen({ host: '127.0.0.1', port: 0 })
  const now = performance.now()
  let elapsed = 0
  const clock = vi
    .spyOn(performance, 'now')
    .mockImplementation(() => now + elapsed)
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  const controller = new AbortController()

  async function connect(binding: RoomPlaybackBinding) {
    const { roomEpoch, memberId, instanceId } = binding
    const response = await fetch(
      `${address}${prefix}/${roomEpoch}/${memberId}/events?instanceId=${instanceId}`,
      {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${owner[ACCESS_TOKEN_COOKIE]}`,
        },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(2500)]),
      },
    )
    expect(response.status).toBe(200)
    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    return async (kind: 'snapshot' | 'pulse') => {
      while (!buffer.includes('\n\n')) {
        const chunk = await reader.read()
        if (chunk.done)
          throw new Error('Stream closed before the expected event')
        buffer += decoder.decode(chunk.value, { stream: true })
      }
      const end = buffer.indexOf('\n\n')
      const [event, data] = buffer.slice(0, end).split('\n')
      buffer = buffer.slice(end + 2)
      expect(event).toBe(`event: ${kind}`)
      return JSON.parse(data!.slice('data: '.length))
    }
  }

  try {
    const { binding } = await newRoom()
    const read = await connect(binding)
    const initial = await read('snapshot')
    elapsed = 5000
    vi.advanceTimersByTime(5000)
    const { pulseId } = await read('pulse')
    expect((await post('/status', { binding, pulseId })).statusCode).toBe(200)

    elapsed = 13_000
    vi.advanceTimersByTime(5000)
    const replay = await post('/status', { binding, pulseId })
    expect(replay.json().snapshot.members[0].status).toBe('preparing')

    elapsed = 17_001
    vi.advanceTimersByTime(250)
    const expired = await post('/status', { binding, pulseId })
    expect(expired.json().snapshot.members[0].status).toBe('disconnected')

    const newReader = await connect(binding)
    const reconnected = await newReader('snapshot')
    expect(reconnected.connectionId).not.toBe(initial.connectionId)
    expect(reconnected.phase).toBe('paused')
    expect(reconnected.members[0].status).toBe('catchingUp')
    expect((await post('/leave', { binding })).statusCode).toBe(200)
  }
  finally {
    controller.abort()
    clock.mockRestore()
    vi.useRealTimers()
  }
})

it('scopes a room stream token to its playback and preserves ordinary authorized Range', async () => {
  const { binding, source } = await newRoom()
  try {
    let result = await app.inject({
      method: 'POST',
      url: '/api/playback',
      payload: { mediaFileId: source.mediaFileId, room: binding },
      cookies: owner,
    })
    expect(result.statusCode).toBe(200)
    let media = result.json()
    await vi.waitFor(async () => {
      if (media.status !== 'ready') {
        result = await app.inject({
          method: 'GET',
          url: `/api/playback/${media.sessionId}`,
          cookies: owner,
        })
        expect(result.statusCode).toBe(200)
        media = result.json()
        expect(media.status).toBe('ready')
      }
    })
    expect(media.externalUrl).toBeNull()
    expect(media.roomMediaGeneration).toBe(1)
    const stream = new URL(media.streamUrl, 'http://127.0.0.1')
    const scoped = stream.pathname + stream.search
    const range = { range: 'bytes=0-3' }
    expect((await app.inject({ url: scoped, headers: range })).statusCode).toBe(
      206,
    )
    stream.searchParams.delete('playback')
    expect(
      (
        await app.inject({
          url: stream.pathname + stream.search,
          headers: range,
        })
      ).statusCode,
    ).toBe(404)

    expect((await post('/leave', { binding })).statusCode).toBe(200)
    expect((await app.inject({ url: scoped, headers: range })).statusCode).toBe(
      401,
    )
    const solo = await app.inject({
      url: stream.pathname,
      headers: range,
      cookies: owner,
    })
    expect(solo.statusCode).toBe(206)
    expect(solo.rawPayload).toHaveLength(4)
  }
  finally {
    await post('/leave', { binding })
  }
})

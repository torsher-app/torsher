import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import type { FastifyReply, FastifyRequest } from 'fastify'
import {
  streamSubjectOf,
  viewerStillOnProfile,
} from '../../middleware/auth.ts'
import { createRateLimiter } from '../../utils/rateLimit.ts'
import {
  resolveRoomSource,
  roomSourceAllowed,
  roomSourceCurrent,
  roomSourceOfPlayback,
  roomSourceVisible,
  viewerOf,
} from './access.ts'
import type { RoomSource, RoomViewer } from './access.ts'
import { logFor } from '../logs/index.ts'
import { openRoomEvents } from './events.ts'
import { WatchTogetherRoom } from './room.ts'

const INVITE_MS = 10 * 60 * 1000
const REQUEST_MS = 60_000
const PRESENCE_MS = 12_000
const RECONNECT_MS = 30_000
const CHECK_MS = 1000
const TICK_MS = 250
const ROOM_LIMIT = 16
const REQUEST_LIMIT = 4
const PULSE_LIMIT = 3

declare module 'fastify' {
  interface FastifyInstance {
    watchTogether: WatchTogetherRegistry
  }
}

export interface RoomPlaybackBinding {
  roomEpoch: string
  memberId: string
  instanceId: string
}

type RoomCommand = Parameters<WatchTogetherRoom['command']>[1]
type RoomReport = Parameters<WatchTogetherRoom['report']>[1] & {
  connectionId: string
}

interface Lease {
  viewer: RoomViewer
  binding: RoomPlaybackBinding
  connectionId: string
  mediaGeneration: number
  expiry: AbortController
  deadline: number
  reconnectUntil?: number
  opened: boolean
  connecting: number
  transport?: { close?: () => void, pulses: Set<string> }
}

interface Join {
  entry: Room
  viewer: RoomViewer
  requestId: string
  clientId: string
  expiresAt: number
  admitted?: Lease
}

interface Invitation {
  code: string
  hash: string
  expiresAt: number
}

interface Room {
  state: WatchTogetherRoom
  host: Lease
  source: RoomSource
  members: Map<string, Lease>
  requests: Map<string, Join>
  invite?: Invitation
}

export class WatchTogetherError extends Error {
  readonly status: 404 | 409 | 429

  constructor(status: WatchTogetherError['status'], message: string) {
    super(message)
    this.status = status
  }
}

function unavailable(): never {
  throw new WatchTogetherError(404, 'room_unavailable')
}

function full(): never {
  throw new WatchTogetherError(409, 'room_capacity')
}

function hash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function matches(request: FastifyRequest, viewer: RoomViewer) {
  return (
    viewer.profileId === request.profileId
    && viewer.subject === streamSubjectOf(request)
    && viewerStillOnProfile(request, viewer.profileId)
  )
}

function actor(lease: Lease) {
  return { ...lease.binding, connectionId: lease.connectionId }
}

function leaseFor(
  state: WatchTogetherRoom,
  viewer: RoomViewer,
  memberId: string,
  instanceId: string,
  connectionId: string,
): Lease {
  return {
    viewer,
    binding: { roomEpoch: state.roomEpoch, memberId, instanceId },
    connectionId,
    mediaGeneration: 0,
    expiry: new AbortController(),
    deadline: performance.now() + PRESENCE_MS,
    opened: false,
    connecting: 0,
  }
}

function memberIdentity(viewer: RoomViewer) {
  return {
    memberId: randomUUID(),
    profileId: viewer.profileId,
    name: viewer.name,
    instanceId: randomUUID(),
    connectionId: randomUUID(),
  }
}

export class WatchTogetherRegistry {
  private readonly rooms = new Map<string, Room>()
  private readonly profiles = new Map<string, Lease>()
  private readonly requests = new Map<string, Join>()
  private readonly requestedProfiles = new Map<string, Join>()
  private readonly subjects = createRateLimiter({ limit: 5, windowMs: 60_000 })
  private readonly addresses = createRateLimiter({
    limit: 30,
    windowMs: 60_000,
  })

  private timer?: ReturnType<typeof setInterval>
  private checking = false
  private nextCheck = 0
  private closed = false

  async create(
    request: FastifyRequest,
    sessionId: string,
    positionSec: number,
  ) {
    if (this.closed)
      unavailable()
    const viewer = viewerOf(request)
    if (!viewer)
      unavailable()
    const source = await roomSourceOfPlayback(viewer, sessionId)
    if (this.closed || !source || !matches(request, viewer))
      unavailable()
    if (this.profiles.has(viewer.profileId) || this.rooms.size >= ROOM_LIMIT)
      full()

    const identity = memberIdentity(viewer)
    const state = new WatchTogetherRoom({
      host: identity,
      durationSec: source.durationSec,
      initialPositionSec: positionSec,
    })
    const host = leaseFor(
      state,
      viewer,
      identity.memberId,
      identity.instanceId,
      identity.connectionId,
    )
    const room: Room = {
      state,
      host,
      source,
      members: new Map([[identity.memberId, host]]),
      requests: new Map(),
    }
    this.rooms.set(state.roomEpoch, room)
    this.profiles.set(viewer.profileId, host)
    this.startTimer()
    return { ...this.memberState(room, host), invitation: this.rotate(room) }
  }

  async join(
    request: FastifyRequest,
    credential: ({ code: string } | { token: string }) & { clientId: string },
  ) {
    const viewer = viewerOf(request)
    if (!viewer)
      unavailable()
    const acceptedAddress = this.addresses.hit(request.ip)
    const acceptedSubject = this.subjects.hit(viewer.subject)
    if (!acceptedAddress || !acceptedSubject)
      throw new WatchTogetherError(429, 'room_try_later')

    const now = performance.now()
    const hashedToken
      = 'token' in credential ? hash(credential.token) : undefined
    const room = [...this.rooms.values()].find(
      ({ invite }) =>
        !!invite
        && invite.expiresAt > now
        && ('code' in credential
          ? invite.code === credential.code
          : invite.hash === hashedToken),
    )
    const invite = room?.invite
    if (
      !room
      || !invite
      || !(await roomSourceAllowed(room.source, viewer))
      || !(await this.validateFile(room))
      || room.invite !== invite
      || performance.now() >= invite.expiresAt
      || !matches(request, viewer)
      || !roomSourceVisible(room.source, viewer)
    ) {
      unavailable()
    }
    const pending = this.requestedProfiles.get(viewer.profileId)
    if (pending && pending.expiresAt <= performance.now()) {
      this.removeRequest(pending)
    }
    else if (
      pending?.entry === room
      && pending.viewer.subject === viewer.subject
      && pending.clientId === credential.clientId
    ) {
      this.subjects.reset(viewer.subject)
      return { requestId: pending.requestId }
    }
    else if (pending) {
      unavailable()
    }
    if (
      this.profiles.has(viewer.profileId)
      || room.requests.size >= REQUEST_LIMIT
    ) {
      unavailable()
    }

    const join: Join = {
      entry: room,
      viewer,
      requestId: randomUUID(),
      clientId: credential.clientId,
      expiresAt: performance.now() + REQUEST_MS,
    }
    this.requests.set(join.requestId, join)
    this.requestedProfiles.set(viewer.profileId, join)
    room.requests.set(join.requestId, join)
    this.subjects.reset(viewer.subject)
    return { requestId: join.requestId }
  }

  async joinStatus(
    request: FastifyRequest,
    requestId: string,
    clientId: string,
  ) {
    const join = this.requests.get(requestId)
    if (
      !join
      || join.clientId !== clientId
      || join.expiresAt <= performance.now()
      || !matches(request, join.viewer)
      || !roomSourceVisible(join.entry.source, join.viewer)
      || !(await this.validateFile(join.entry))
      || this.requests.get(requestId) !== join
      || join.expiresAt <= performance.now()
      || !matches(request, join.viewer)
      || !roomSourceVisible(join.entry.source, join.viewer)
    ) {
      unavailable()
    }
    if (!join.admitted)
      return { status: 'pending' as const }
    if (!this.leaseCurrent(join.entry, join.admitted))
      unavailable()
    return {
      status: 'admitted' as const,
      state: this.memberState(join.entry, join.admitted),
    }
  }

  async admission(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    requestId: string,
    admit: boolean,
  ) {
    const { room, member } = this.member(request, binding, true)
    const join = room.requests.get(requestId)
    const connectionId = member.connectionId
    if (!join || join.expiresAt <= performance.now())
      unavailable()
    if (!admit) {
      this.removeRequest(join)
      return this.memberState(room, member)
    }
    if (
      !(await roomSourceAllowed(room.source, join.viewer))
      || !(await this.validateFile(room))
      || room.requests.get(requestId) !== join
      || join.expiresAt <= performance.now()
      || !matches(request, member.viewer)
      || !this.leaseCurrent(room, member)
      || member.connectionId !== connectionId
      || member.reconnectUntil !== undefined
      || !roomSourceVisible(room.source, join.viewer)
    ) {
      unavailable()
    }
    if (this.profiles.has(join.viewer.profileId))
      full()
    const identity = memberIdentity(join.viewer)
    if (!room.state.admit(identity))
      full()
    const admitted = leaseFor(
      room.state,
      join.viewer,
      identity.memberId,
      identity.instanceId,
      identity.connectionId,
    )
    this.profiles.set(join.viewer.profileId, admitted)
    room.members.set(admitted.binding.memberId, admitted)
    room.requests.delete(requestId)
    join.admitted = admitted
    return this.memberState(room, member)
  }

  invitation(request: FastifyRequest, binding: RoomPlaybackBinding) {
    return this.rotate(this.member(request, binding, true).room)
  }

  status(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    pulseId?: string,
  ) {
    const { room, member } = this.member(request, binding, false, true)
    if (pulseId && member.transport?.pulses.delete(pulseId)) {
      member.transport.pulses.clear()
      member.deadline = performance.now() + PRESENCE_MS
    }
    return this.memberState(room, member)
  }

  clock(request: FastifyRequest, binding: RoomPlaybackBinding, t1: number) {
    const { room } = this.member(request, binding, false, true)
    return { roomEpoch: room.state.roomEpoch, t1, t2: performance.now() }
  }

  command(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    command: RoomCommand,
  ) {
    const { room, member } = this.member(request, binding, true)
    const result = room.state.command(actor(member), command)
    if (result.kind === 'conflict' || result.kind === 'accepted')
      return result
    unavailable()
  }

  report(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    report: RoomReport,
  ) {
    const { room, member } = this.member(request, binding)
    if (
      !member.mediaGeneration
      || !member.transport
      || member.connectionId !== report.connectionId
    ) {
      return { accepted: false }
    }
    return { accepted: room.state.report(actor(member), report) }
  }

  leave(request: FastifyRequest, binding: RoomPlaybackBinding) {
    const { room, member } = this.member(request, binding, false, true)
    this.removeMember(room, member)
    return { message: 'ok' }
  }

  kick(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    targetMemberId: string,
  ) {
    const { room, member } = this.member(request, binding, true)
    const target = room.members.get(targetMemberId)
    if (!target || target === member)
      unavailable()
    this.removeMember(room, target)
    return { message: 'ok' }
  }

  async connect(
    request: FastifyRequest,
    reply: FastifyReply,
    binding: RoomPlaybackBinding,
  ) {
    const { room, member } = this.member(request, binding, false, true)
    const intent = ++member.connecting
    if (
      !(await this.validateFile(room))
      || !matches(request, member.viewer)
      || !this.leaseCurrent(room, member)
      || intent !== member.connecting
    ) {
      unavailable()
    }
    if (reply.raw.destroyed || reply.raw.writableEnded)
      return reply

    const previous = member.transport
    if (member.opened || member.reconnectUntil !== undefined) {
      const connectionId = randomUUID()
      if (!room.state.reconnect(binding, connectionId))
        unavailable()
      member.connectionId = connectionId
    }
    member.opened = true
    member.deadline = performance.now() + PRESENCE_MS
    member.reconnectUntil = undefined
    const transport: NonNullable<Lease['transport']> = { pulses: new Set() }
    member.transport = transport
    previous?.close?.()
    transport.close = openRoomEvents(
      reply,
      room.state,
      () => {
        if (member.transport === transport)
          this.disconnect(room, member)
      },
      (pulseId) => {
        transport.pulses.add(pulseId)
        if (transport.pulses.size > PULSE_LIMIT)
          transport.pulses.delete(transport.pulses.values().next().value!)
      },
      member.connectionId,
    )
    return reply
  }

  playbackAccess(request: FastifyRequest, binding: RoomPlaybackBinding) {
    const room = this.rooms.get(binding.roomEpoch)
    const member = room?.members.get(binding.memberId)
    if (
      !room
      || !member
      || member.binding.instanceId !== binding.instanceId
      || !matches(request, member.viewer)
      || !this.leaseCurrent(room, member)
    ) {
      return undefined
    }

    const initialGeneration = member.mediaGeneration
    let generation: number | undefined
    const current = () =>
      this.leaseCurrent(room, member)
      && member.mediaGeneration === (generation ?? initialGeneration)
    return {
      source: room.source,
      key: member.binding.memberId,
      signal: member.expiry.signal,
      current,
      invalidate: () => {
        if (generation !== undefined && current())
          this.removeMember(room, member)
      },
      activate: () => {
        if (generation !== undefined)
          return current() ? generation : undefined
        if (!current() || !matches(request, member.viewer))
          return undefined
        generation = room.state.replaceMedia(actor(member), initialGeneration)
        if (generation !== undefined)
          member.mediaGeneration = generation
        return generation
      },
    }
  }

  close(): void {
    this.closed = true
    for (const room of this.rooms.values()) this.closeRoom(room)
    clearInterval(this.timer)
    this.timer = undefined
  }

  private member(
    request: FastifyRequest,
    binding: RoomPlaybackBinding,
    hostOnly = false,
    allowGrace = false,
  ) {
    const room = this.rooms.get(binding.roomEpoch)
    const member = room?.members.get(binding.memberId)
    if (
      !room
      || !member
      || member.binding.instanceId !== binding.instanceId
      || (hostOnly && member !== room.host)
      || member.viewer.subject !== streamSubjectOf(request)
    ) {
      unavailable()
    }
    if (!matches(request, member.viewer)) {
      // A new HTTP request can observe a profile switch while the old SSE request still holds the old cookie.
      if (
        request.profileId !== member.viewer.profileId
        && viewerStillOnProfile(request, request.profileId)
      ) {
        this.removeMember(room, member)
      }
      unavailable()
    }
    this.advance(room, performance.now())
    if (
      !this.leaseCurrent(room, member)
      || (!allowGrace && member.reconnectUntil !== undefined)
    ) {
      unavailable()
    }
    return { room, member }
  }

  private leaseCurrent(room: Room, member: Lease) {
    return (
      !member.expiry.signal.aborted
      && this.rooms.get(room.state.roomEpoch) === room
      && room.members.get(member.binding.memberId) === member
      && (member.reconnectUntil === undefined
        || performance.now() < member.reconnectUntil)
      && roomSourceVisible(room.source, member.viewer)
    )
  }

  private memberState(room: Room, member: Lease) {
    const { mediaFileId, title, durationSec } = room.source
    return {
      binding: member.binding,
      connectionId: member.connectionId,
      source: { mediaFileId, title, durationSec },
      snapshot: room.state.snapshot(),
      pending:
        member === room.host
          ? [...room.requests.values()].map(({ requestId, viewer }) => ({
              requestId,
              name: viewer.name,
            }))
          : [],
    }
  }

  private rotate(room: Room) {
    let code: string
    do {
      code = String(randomInt(1_000_000)).padStart(6, '0')
    } while (
      [...this.rooms.values()].some(entry => entry.invite?.code === code)
    )
    const token = randomBytes(16).toString('base64url')
    room.invite = {
      code,
      hash: hash(token),
      expiresAt: performance.now() + INVITE_MS,
    }
    return { code, token, expiresInSec: INVITE_MS / 1000 }
  }

  private async validateFile(room: Room) {
    const current = await roomSourceCurrent(room.source)
    if (!current)
      this.closeRoom(room)
    return current && this.rooms.get(room.state.roomEpoch) === room
  }

  private removeRequest(join: Join) {
    this.requests.delete(join.requestId)
    if (this.requestedProfiles.get(join.viewer.profileId) === join)
      this.requestedProfiles.delete(join.viewer.profileId)
    join.entry.requests.delete(join.requestId)
  }

  private disconnect(room: Room, member: Lease) {
    const transport = member.transport
    member.transport = undefined
    if (member.reconnectUntil === undefined && !member.expiry.signal.aborted) {
      member.reconnectUntil = performance.now() + RECONNECT_MS
      room.state.disconnect(actor(member))
    }
    transport?.close?.()
  }

  private retire(room: Room, member: Lease) {
    if (member.expiry.signal.aborted)
      return
    member.expiry.abort()
    const transport = member.transport
    member.transport = undefined
    transport?.close?.()
    room.members.delete(member.binding.memberId)
    this.profiles.delete(member.viewer.profileId)
    const join = this.requestedProfiles.get(member.viewer.profileId)
    if (join?.admitted === member)
      this.removeRequest(join)
  }

  private removeMember(room: Room, member: Lease) {
    if (member === room.host) {
      this.closeRoom(room)
      return
    }
    this.retire(room, member)
    room.state.leave(actor(member))
  }

  private closeRoom(room: Room) {
    if (!this.rooms.delete(room.state.roomEpoch))
      return
    room.state.close()
    for (const member of room.members.values()) this.retire(room, member)
    for (const join of room.requests.values()) this.removeRequest(join)
    if (!this.rooms.size) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private advance(room: Room, now: number) {
    room.state.advance()
    if (room.state.closed) {
      this.closeRoom(room)
      return
    }
    for (const member of room.members.values()) {
      if (!room.state.hasMember(member.binding.memberId))
        this.retire(room, member)
      else if (member.reconnectUntil === undefined && now >= member.deadline)
        this.disconnect(room, member)
    }
  }

  private startTimer() {
    if (this.timer)
      return
    this.timer = setInterval(() => {
      const now = performance.now()
      for (const room of this.rooms.values()) this.advance(room, now)
      for (const join of this.requests.values()) {
        if (join.expiresAt <= now)
          this.removeRequest(join)
      }
      if (!this.checking && now >= this.nextCheck) {
        this.nextCheck = now + CHECK_MS
        this.checking = true
        void this.checkRooms().finally(() => {
          this.checking = false
        })
      }
    }, TICK_MS)
    this.timer.unref()
  }

  private async checkRooms() {
    await Promise.all(
      [...this.rooms.values()].map(async (room) => {
        try {
          if (!(await this.validateFile(room)))
            return
          // All viewers share the same fresh file row. Grants still run per viewer.
          const file = resolveRoomSource(room.source)
          if (!file) {
            this.closeRoom(room)
            return
          }
          for (const member of room.members.values()) {
            if (!roomSourceVisible(room.source, member.viewer, file))
              this.removeMember(room, member)
          }
        }
        catch {
          logFor('server').warn('Watch Together access check failed')
          this.closeRoom(room)
        }
      }),
    )
  }
}

export function roomPlaybackAccess(
  request: FastifyRequest,
  binding: RoomPlaybackBinding,
) {
  return request.server.watchTogether?.playbackAccess(request, binding)
}

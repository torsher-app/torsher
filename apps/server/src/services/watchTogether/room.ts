import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'

const ROOM_LIFETIME_MS = 8 * 60 * 60 * 1000
const PREPARATION_MS = 15_000
const RECONNECT_MS = 30_000
const STALL_MS = 1000
const REPEATED_STALL_MS = 60_000
const READY_TOLERANCE_SEC = 0.35
const MAX_MEMBERS = 4
const MAX_COMMAND_RECEIPTS = 64

type RoomPhase = 'paused' | 'preparing' | 'playing' | 'closed'
type MemberStatus
  = 'preparing' | 'ready' | 'buffering' | 'catchingUp' | 'disconnected'

interface MemberIdentity {
  memberId: string
  instanceId: string
}

type RoomActor = MemberIdentity & {
  roomEpoch: string
  connectionId: string
}

type AdmittedMember = MemberIdentity & {
  profileId: string
  connectionId: string
  name?: string
}

type Member = AdmittedMember & {
  status: MemberStatus
  participating: boolean
  mediaGeneration: number
  reportSequence: number
  rttMs: number
  disconnectedUntilMs?: number
  stalledAtMs?: number
  causedWait?: true
  localRecoveryUntilMs?: number
}

type Command = {
  commandId: string
  controlVersion: number
} & ({ action: 'play' | 'pause' } | { action: 'seek', positionSec: number })

interface AcceptedCommand {
  kind: 'accepted'
  controlVersion: number
}
type CommandResult
  = | AcceptedCommand
    | { kind: 'conflict', snapshot: RoomSnapshot }
    | { kind: 'unavailable' | 'invalid' }

type Report = {
  mediaGeneration: number
  preparationGeneration: number
  sequence: number
} & (
  | { status: 'catchingUp' | 'buffering' }
  | {
    status: 'ready'
    actualPositionSec: number
    hasUsableBuffer: boolean
    canPlay: boolean
    rttMs: number
  }
)

export interface RoomSnapshot {
  roomEpoch: string
  stateVersion: number
  controlVersion: number
  preparationGeneration: number
  phase: RoomPhase
  anchorPositionSec: number
  anchorServerTimeMs: number
  durationSec: number
  members: {
    memberId: string
    role: 'host' | 'participant'
    status: MemberStatus
    name?: string
  }[]
}

function admitted(member: AdmittedMember, participating: boolean): Member {
  return {
    ...member,
    participating,
    status: participating ? 'preparing' : 'catchingUp',
    mediaGeneration: 0,
    reportSequence: -1,
    rttMs: 0,
  }
}

/** Internal room state. The caller verifies viewer access and the file revision before mapping an actor. */
export class WatchTogetherRoom {
  readonly roomEpoch = randomUUID()
  private readonly now: () => number
  private readonly hostId: string
  private readonly durationSec: number
  private readonly expiresAtMs: number
  private readonly members = new Map<string, Member>()
  private readonly commands = new Map<
    string,
    { signature: string, controlVersion: number }
  >()

  private readonly subscribers = new Set<(snapshot: RoomSnapshot) => void>()
  private stateVersion = 0
  private controlVersion = 0
  private preparationGeneration = 0
  private phase: RoomPhase = 'paused'
  private anchorPositionSec: number
  private anchorServerTimeMs: number
  private preparationDeadlineMs = 0

  constructor(options: {
    host: AdmittedMember
    initialPositionSec: number
    durationSec: number
    now?: () => number
  }) {
    if (
      !Number.isFinite(options.durationSec)
      || options.durationSec <= 0
      || !Number.isFinite(options.initialPositionSec)
    ) {
      throw new RangeError('Invalid source timeline')
    }
    this.now = options.now ?? (() => performance.now())
    this.durationSec = options.durationSec
    this.hostId = options.host.memberId
    this.anchorPositionSec = this.clamp(options.initialPositionSec)
    this.anchorServerTimeMs = this.now()
    this.expiresAtMs = this.anchorServerTimeMs + ROOM_LIFETIME_MS
    this.members.set(this.hostId, admitted(options.host, true))
  }

  snapshot(): RoomSnapshot {
    return {
      roomEpoch: this.roomEpoch,
      stateVersion: this.stateVersion,
      controlVersion: this.controlVersion,
      preparationGeneration: this.preparationGeneration,
      phase: this.phase,
      anchorPositionSec: this.anchorPositionSec,
      anchorServerTimeMs: this.anchorServerTimeMs,
      durationSec: this.durationSec,
      members: Array.from(this.members.values(), member => ({
        memberId: member.memberId,
        ...(member.name === undefined ? {} : { name: member.name }),
        role: member.memberId === this.hostId ? 'host' : 'participant',
        status: member.status,
      })),
    }
  }

  get closed(): boolean {
    return this.phase === 'closed'
  }

  hasMember(memberId: string): boolean {
    return this.members.has(memberId)
  }

  subscribe(listener: (snapshot: RoomSnapshot) => void): () => void {
    this.subscribers.add(listener)
    listener(this.snapshot())
    return () => this.subscribers.delete(listener)
  }

  admit(member: AdmittedMember): boolean {
    this.advance()
    if (
      this.phase === 'closed'
      || this.members.size >= MAX_MEMBERS
      || this.members.has(member.memberId)
      || [...this.members.values()].some(
        slot => slot.profileId === member.profileId,
      )
    ) {
      return false
    }
    this.members.set(member.memberId, admitted(member, false))
    this.publish()
    return true
  }

  command(actor: RoomActor, command: Command): CommandResult {
    const now = this.now()
    this.advanceAt(now)
    if (actor.memberId !== this.hostId || !this.connectedMember(actor))
      return { kind: 'unavailable' }
    if (
      !command.commandId
      || command.commandId.length > 128
      || (command.action === 'seek' && !Number.isFinite(command.positionSec))
    ) {
      return { kind: 'invalid' }
    }

    const position = command.action === 'seek' ? command.positionSec : null
    const signature = JSON.stringify([
      command.controlVersion,
      command.action,
      position,
    ])
    const receipt = this.commands.get(command.commandId)
    if (receipt?.signature === signature)
      return { kind: 'accepted', controlVersion: receipt.controlVersion }
    if (receipt || command.controlVersion !== this.controlVersion)
      return { kind: 'conflict', snapshot: this.snapshot() }

    switch (command.action) {
      case 'play':
        if (this.phase === 'paused')
          this.prepare(this.anchorPositionSec, now)
        break
      case 'pause':
        if (this.phase !== 'paused')
          this.pause(this.positionAt(now), now)
        break
      case 'seek':
        if (this.phase === 'paused')
          this.pause(command.positionSec, now)
        else this.prepare(command.positionSec, now)
        break
    }
    const controlVersion = ++this.controlVersion
    this.commands.set(command.commandId, { signature, controlVersion })
    if (this.commands.size > MAX_COMMAND_RECEIPTS)
      this.commands.delete(this.commands.keys().next().value!)
    this.publish()
    return { kind: 'accepted', controlVersion }
  }

  report(actor: RoomActor, report: Report): boolean {
    const now = this.now()
    this.advanceAt(now)
    const member = this.connectedMember(actor)
    if (
      !member
      || report.mediaGeneration !== member.mediaGeneration
      || report.preparationGeneration !== this.preparationGeneration
      || !Number.isSafeInteger(report.sequence)
      || report.sequence <= member.reportSequence
    ) {
      return false
    }
    member.reportSequence = report.sequence

    const previousStatus = member.status
    switch (report.status) {
      case 'ready':
        if (
          !report.hasUsableBuffer
          || !report.canPlay
          || !Number.isFinite(report.actualPositionSec)
          || report.actualPositionSec < 0
          || report.actualPositionSec > this.durationSec
          || Math.abs(report.actualPositionSec - this.positionAt(now))
          > READY_TOLERANCE_SEC
          || !Number.isFinite(report.rttMs)
          || report.rttMs < 0
        ) {
          return false
        }
        member.status = 'ready'
        member.participating = true
        member.stalledAtMs = undefined
        member.rttMs = report.rttMs
        if (member.causedWait) {
          member.causedWait = undefined
          member.localRecoveryUntilMs = now + REPEATED_STALL_MS
        }
        break
      case 'catchingUp':
        this.catchUp(member)
        break
      case 'buffering':
        if (member.participating) {
          member.status = 'buffering'
          if (this.phase === 'playing')
            member.stalledAtMs ??= now
        }
        break
    }

    const transportChanged = this.resolvePreparation(now)
    if (previousStatus !== member.status || transportChanged)
      this.publish()
    return true
  }

  replaceMedia(
    actor: RoomActor,
    expectedGeneration: number,
  ): number | undefined {
    const now = this.now()
    this.advanceAt(now)
    const member = this.connectedMember(actor)
    if (!member || member.mediaGeneration !== expectedGeneration)
      return undefined
    member.mediaGeneration++
    member.reportSequence = -1
    this.catchUp(member)
    this.resolvePreparation(now)
    this.publish()
    return member.mediaGeneration
  }

  disconnect(actor: RoomActor): boolean {
    const now = this.now()
    this.advanceAt(now)
    const member = this.connectedMember(actor)
    if (!member)
      return false
    member.status = 'disconnected'
    member.participating = false
    member.stalledAtMs = undefined
    member.disconnectedUntilMs = now + RECONNECT_MS
    if (member.memberId === this.hostId)
      this.pauseForHostLoss(now)
    else this.resolvePreparation(now)
    this.publish()
    return true
  }

  reconnect(
    identity: MemberIdentity & { roomEpoch: string },
    connectionId: string,
  ): boolean {
    const now = this.now()
    this.advanceAt(now)
    const member = this.members.get(identity.memberId)
    if (
      this.phase === 'closed'
      || identity.roomEpoch !== this.roomEpoch
      || !member
      || member.instanceId !== identity.instanceId
      || member.connectionId === connectionId
    ) {
      return false
    }
    const replacesConnectedHost
      = member.memberId === this.hostId && member.status !== 'disconnected'
    member.connectionId = connectionId
    member.disconnectedUntilMs = undefined
    member.reportSequence = -1
    this.catchUp(member)
    if (replacesConnectedHost)
      this.pauseForHostLoss(now)
    else this.resolvePreparation(now)
    this.publish()
    return true
  }

  leave(actor: RoomActor): boolean {
    const now = this.now()
    this.advanceAt(now)
    const member = this.matchingMember(actor)
    if (!member)
      return false
    if (member.memberId === this.hostId) {
      this.finish(now)
    }
    else {
      this.members.delete(member.memberId)
      this.resolvePreparation(now)
    }
    this.publish()
    return true
  }

  close(): void {
    if (this.phase !== 'closed') {
      this.finish(this.now())
      this.publish()
    }
  }

  /** Drives deadlines from the registry's clock without allocating per-room timers. */
  advance(): void {
    this.advanceAt(this.now())
  }

  private advanceAt(now: number): void {
    if (this.phase === 'closed')
      return

    if (
      now >= this.expiresAtMs
      || now >= (this.members.get(this.hostId)?.disconnectedUntilMs ?? Infinity)
    ) {
      this.finish(now)
      this.publish()
      return
    }

    let changed = false
    for (const member of this.members.values()) {
      if (now >= (member.disconnectedUntilMs ?? Infinity)) {
        this.members.delete(member.memberId)
        changed = true
      }
    }

    if (this.advancePlaying(now))
      changed = true
    if (this.resolvePreparation(now) || changed)
      this.publish()
  }

  private advancePlaying(now: number): boolean {
    if (this.phase !== 'playing')
      return false

    const endsAt
      = this.anchorServerTimeMs
        + (this.durationSec - this.anchorPositionSec) * 1000
    const stalls = [...this.members.values()]
      .flatMap(member =>
        member.stalledAtMs === undefined
          ? []
          : [
              {
                member,
                deadline:
                  Math.max(member.stalledAtMs, this.anchorServerTimeMs)
                  + STALL_MS,
              },
            ],
      )
      .sort((a, b) => a.deadline - b.deadline)
    let changed = false
    for (const { member, deadline } of stalls) {
      if (deadline > now || deadline >= endsAt)
        break
      if (
        member.memberId !== this.hostId
        && deadline < (member.localRecoveryUntilMs ?? 0)
      ) {
        this.catchUp(member)
        changed = true
        continue
      }
      member.causedWait = true
      this.prepare(this.positionAt(deadline), now)
      member.status = 'buffering'
      this.controlVersion++
      return true
    }
    if (now < endsAt)
      return changed
    this.finish(now)
    return true
  }

  private resolvePreparation(now: number): boolean {
    if (this.phase !== 'preparing')
      return false

    const pending = [...this.members.values()].filter(
      member =>
        (member.participating || member.memberId === this.hostId)
        && member.status !== 'ready',
    )
    if (pending.length && now < this.preparationDeadlineMs)
      return false

    for (const member of pending) this.catchUp(member)
    if (this.members.get(this.hostId)?.status !== 'ready') {
      this.pause(this.anchorPositionSec, now)
    }
    else {
      const highestRtt = Math.max(
        ...[...this.members.values()]
          .filter(member => member.status === 'ready')
          .map(member => member.rttMs),
      )
      const leadMs = Math.min(2000, Math.max(500, 2 * highestRtt + 150))
      this.phase = 'playing'
      this.anchorServerTimeMs = now + leadMs
    }
    this.controlVersion++
    return true
  }

  private prepare(position: number, now: number): void {
    this.retarget('preparing', position, now)
    this.preparationDeadlineMs = now + PREPARATION_MS
  }

  private pause(position: number, now: number): void {
    this.retarget('paused', position, now)
  }

  private pauseForHostLoss(now: number): void {
    this.pause(this.positionAt(now), now)
    this.controlVersion++
  }

  private retarget(
    phase: 'paused' | 'preparing',
    position: number,
    now: number,
  ): void {
    this.phase = phase
    this.anchorPositionSec = this.clamp(position)
    this.anchorServerTimeMs = now
    this.preparationGeneration++
    for (const member of this.members.values()) {
      if (member.participating)
        member.status = 'preparing'
      member.stalledAtMs = undefined
    }
  }

  private catchUp(member: Member): void {
    member.status = 'catchingUp'
    member.participating = false
    member.stalledAtMs = undefined
  }

  private finish(now: number): void {
    this.pause(this.positionAt(now), now)
    this.phase = 'closed'
    this.controlVersion++
    this.members.clear()
    this.commands.clear()
  }

  private matchingMember(actor: RoomActor): Member | undefined {
    if (this.phase === 'closed' || actor.roomEpoch !== this.roomEpoch)
      return undefined
    const member = this.members.get(actor.memberId)
    if (
      member?.instanceId === actor.instanceId
      && member.connectionId === actor.connectionId
    ) {
      return member
    }
  }

  private connectedMember(actor: RoomActor): Member | undefined {
    const member = this.matchingMember(actor)
    return member?.status !== 'disconnected' ? member : undefined
  }

  private positionAt(now: number): number {
    return this.clamp(
      this.anchorPositionSec
      + (this.phase === 'playing'
        ? Math.max(0, now - this.anchorServerTimeMs) / 1000
        : 0),
    )
  }

  private clamp(position: number): number {
    return Math.max(0, Math.min(this.durationSec, position))
  }

  private publish(): void {
    this.stateVersion++
    if (!this.subscribers.size)
      return
    const snapshot = this.snapshot()
    for (const subscriber of this.subscribers) subscriber(snapshot)
  }
}

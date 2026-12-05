import { randomUUID } from 'node:crypto'
import type { PlaybackObservationInput } from '../dto/playback.ts'
import type { PlaybackWebhookEvent } from './notifications/playbackWebhooks.ts'

const LEASE_MS = 45_000
const CHECK_MS = 5_000
const SNAPSHOT_MS = 20_000
const DEVICE_LIMIT = 16
const ACTIVE_LIMIT = 128
const RECEIPT_LIMIT = 512
const RECEIPT_MS = 120_000

type Report = PlaybackObservationInput
type State = PlaybackWebhookEvent['state']
type Reason = PlaybackWebhookEvent['reason']
type Event = PlaybackWebhookEvent['event']

export interface ObservationViewer {
  deviceId: string
  profileId: string
  epoch: string
}

export interface ObservationGrant extends ObservationViewer {
  streamId: string
  mediaKey: string
  canAccess: () => boolean
  generation: string
  priorGeneration?: string
  closed?: 'expired' | 'terminal' | 'superseded'
  terminal?: { playerId: string, sequence: number }
}

interface Observation {
  id: string
  grant: ObservationGrant
  playerId: string
  sequence: number
  phase: 'playing' | 'paused'
  until: number
}

interface Receipt {
  sessionId?: string
  streamId: string
  playerId: string
  sequence: number
  viewer: ObservationViewer
  expiresAt: number
}

function sameViewer(a: ObservationViewer, b: ObservationViewer) {
  return (
    a.deviceId === b.deviceId
    && a.profileId === b.profileId
    && a.epoch === b.epoch
  )
}

interface ObservationDependencies {
  epoch: (deviceId: string) => string | undefined
  publish: (event: PlaybackWebhookEvent) => void
  now?: () => number
}

export class PlaybackObservations {
  private readonly active = new Map<string, Observation>()
  private readonly byStream = new Map<string, Observation>()
  private readonly receipts = new Map<string, Receipt>()
  private readonly snapshotAt = new Map<string, number>()
  private timer?: ReturnType<typeof setInterval>
  private lastTimestamp = 0
  private nextSweep = 0

  private readonly deps: ObservationDependencies

  constructor(deps: ObservationDependencies) {
    this.deps = deps
  }

  close() {
    clearInterval(this.timer)
    this.timer = undefined
    this.active.clear()
    this.byStream.clear()
    this.receipts.clear()
    this.snapshotAt.clear()
    this.nextSweep = 0
  }

  private now() {
    return this.deps.now?.() ?? Date.now()
  }

  private usable(grant: ObservationGrant) {
    return this.deps.epoch(grant.deviceId) === grant.epoch && grant.canAccess()
  }

  private state(deviceId: string, now: number): State {
    let until = 0
    for (const observation of this.active.values()) {
      if (
        observation.grant.deviceId === deviceId
        && observation.phase === 'playing'
        && observation.until > now
        && this.usable(observation.grant)
      ) {
        until = Math.max(until, observation.until)
      }
    }
    return {
      playing: until > now,
      validUntil: until > now ? new Date(until).toISOString() : null,
    }
  }

  private publish(
    deviceId: string,
    event: Event,
    now: number,
    sessionId?: string,
    reason?: Reason,
  ) {
    const state = this.state(deviceId, now)
    if (state.playing)
      this.snapshotAt.set(deviceId, now)
    else this.snapshotAt.delete(deviceId)

    this.lastTimestamp = Math.max(now, this.lastTimestamp + 1)
    this.deps.publish({
      version: 1,
      event,
      eventId: randomUUID(),
      occurredAt: new Date(this.lastTimestamp).toISOString(),
      deviceId,
      ...(sessionId && { sessionId }),
      ...(reason && { reason }),
      state,
    })
  }

  private remove(observation: Observation) {
    this.active.delete(observation.id)
    this.byStream.delete(observation.grant.streamId)
  }

  private renew(grant: ObservationGrant) {
    grant.priorGeneration = grant.generation
    grant.generation = randomUUID()
    grant.closed = undefined
    grant.terminal = undefined
    return { renewGeneration: grant.generation }
  }

  private rememberTerminal(
    grant: ObservationGrant,
    report: Report,
    now: number,
    sessionId?: string,
  ) {
    grant.closed = 'terminal'
    grant.terminal = { playerId: report.playerId, sequence: report.sequence }
    this.receipts.set(grant.generation, {
      viewer: grant,
      streamId: grant.streamId,
      playerId: report.playerId,
      sequence: report.sequence,
      sessionId,
      expiresAt: now + RECEIPT_MS,
    })
    while (this.receipts.size > RECEIPT_LIMIT)
      this.receipts.delete(this.receipts.keys().next().value!)
  }

  sweep(now = this.now()) {
    this.nextSweep = now + CHECK_MS
    const lost = new Set<string>()
    const expired: Observation[] = []
    for (const observation of this.active.values()) {
      const { grant } = observation
      if (!this.usable(grant)) {
        grant.closed = 'superseded'
        this.remove(observation)
        lost.add(grant.deviceId)
      }
      else if (observation.until <= now) {
        grant.closed = 'expired'
        this.remove(observation)
        expired.push(observation)
      }
    }

    for (const observation of expired) {
      this.publish(
        observation.grant.deviceId,
        'playback.stopped',
        now,
        observation.id,
        'timeout',
      )
    }

    for (const [deviceId, at] of this.snapshotAt) {
      if (lost.has(deviceId) || now - at >= SNAPSHOT_MS)
        this.publish(deviceId, 'playback.state', now)
    }

    for (const [generation, receipt] of this.receipts) {
      if (receipt.expiresAt <= now)
        this.receipts.delete(generation)
    }

    if (!this.active.size && !this.receipts.size) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private schedule() {
    this.timer ??= setInterval(() => this.sweep(), CHECK_MS)
    this.timer.unref()
  }

  report(
    streamId: string,
    viewer: ObservationViewer,
    report: Report,
    /** Present only for an authorized, ready and accessible stream. */
    liveGrant?: ObservationGrant,
  ): { sessionId?: string, renewGeneration?: string } | undefined {
    const now = this.now()
    const active = this.byStream.get(streamId)
    if (now >= this.nextSweep || (active && active.until <= now))
      this.sweep(now)
    const receipt = this.receipts.get(report.generation)
    if (receipt) {
      if (
        !sameViewer(receipt.viewer, viewer)
        || receipt.streamId !== streamId
        || receipt.playerId !== report.playerId
      ) {
        return undefined
      }
      if (report.sequence === receipt.sequence)
        return { sessionId: receipt.sessionId }
    }

    const terminal = report.state === 'stopped' || report.state === 'completed'
    const current = this.byStream.get(streamId)
    const grant = liveGrant ?? (terminal ? current?.grant : undefined)
    if (!grant || !sameViewer(grant, viewer) || !this.usable(grant))
      return undefined

    // A replay of the same element after EOF still has its original stream.
    // Ask for fresh proof on a new generation, even if its receipt aged out.
    const replay
      = grant.closed === 'terminal'
        && report.state === 'playing'
        && grant.terminal?.playerId === report.playerId
        && report.sequence > grant.terminal.sequence
    if (
      liveGrant
      && report.generation === grant.generation
      && (grant.closed === 'expired' || replay)
    ) {
      return this.renew(grant)
    }
    if (!grant.closed && grant.priorGeneration === report.generation)
      return { renewGeneration: grant.generation }
    if (grant.closed || grant.generation !== report.generation)
      return undefined
    grant.priorGeneration = undefined

    if (current) {
      if (
        current.playerId !== report.playerId
        || current.sequence > report.sequence
      ) {
        return undefined
      }
      if (current.sequence === report.sequence)
        return { sessionId: current.id }
      current.sequence = report.sequence

      if (report.state === 'stopped' || report.state === 'completed') {
        this.remove(current)
        this.rememberTerminal(grant, report, now, current.id)
        this.publish(
          viewer.deviceId,
          report.state === 'completed'
            ? 'playback.completed'
            : 'playback.stopped',
          now,
          current.id,
          report.reason,
        )
      }
      else {
        current.until = now + LEASE_MS
        if (current.phase !== report.state) {
          current.phase = report.state
          this.publish(
            viewer.deviceId,
            report.state === 'paused' ? 'playback.paused' : 'playback.resumed',
            now,
            current.id,
          )
        }
      }
      return { sessionId: current.id }
    }

    if (terminal) {
      // A stop can overtake the first positive POST on another connection.
      this.rememberTerminal(grant, report, now)
      this.schedule()
      return {}
    }
    if (report.state !== 'playing')
      return {}

    // The first acknowledgement can be lost. The player instance survives an
    // explicit handoff, so its ID and the authorized material can recover it.
    const previousId
      = report.previousSessionId && this.active.has(report.previousSessionId)
        ? report.previousSessionId
        : undefined
    const previous = Array.from(this.active.values()).find(
      item =>
        (!previousId || item.id === previousId)
        && item.playerId === report.playerId
        && sameViewer(item.grant, viewer)
        && item.grant.mediaKey === grant.mediaKey
        && item.until > now
        && this.usable(item.grant),
    )
    if (previous) {
      if (previous.sequence >= report.sequence)
        return undefined

      previous.grant.closed = 'superseded'
      this.byStream.delete(previous.grant.streamId)
      previous.grant = grant
      previous.until = now + LEASE_MS
      previous.sequence = report.sequence
      this.byStream.set(streamId, previous)
      if (previous.phase === 'paused') {
        previous.phase = 'playing'
        this.publish(viewer.deviceId, 'playback.resumed', now, previous.id)
      }
      return { sessionId: previous.id }
    }

    if (
      this.active.size >= ACTIVE_LIMIT
      || Array.from(this.active.values()).filter(
        item => item.grant.deviceId === viewer.deviceId,
      ).length >= DEVICE_LIMIT
    ) {
      return {}
    }

    const observation: Observation = {
      id: randomUUID(),
      grant,
      playerId: report.playerId,
      sequence: report.sequence,
      phase: 'playing',
      until: now + LEASE_MS,
    }
    this.active.set(observation.id, observation)
    this.byStream.set(streamId, observation)
    this.schedule()
    this.publish(viewer.deviceId, 'playback.started', now, observation.id)
    return { sessionId: observation.id }
  }
}

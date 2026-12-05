import { randomUUID } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import type { PlaybackObservationInput } from '../dto/playback.ts'
import type { PlaybackWebhookEvent } from './notifications/playbackWebhooks.ts'
import { PlaybackObservations } from './playbackObservation.ts'
import type { ObservationGrant } from './playbackObservation.ts'

const viewers = {
  living: { deviceId: 'living', profileId: 'home', epoch: 'subscription-a' },
  bedroom: { deviceId: 'bedroom', profileId: 'home', epoch: 'subscription-b' },
}

let cleanup: (() => void) | undefined
afterEach(() => cleanup?.())

function fixture() {
  let now = Date.parse('2026-12-05T18:00:00Z')
  const publish = vi.fn<(event: PlaybackWebhookEvent) => void>()
  const keys = new Map(
    Object.values(viewers).map(v => [v.deviceId, v.epoch]),
  )
  const service = new PlaybackObservations({
    now: () => now,
    epoch: id => keys.get(id),
    publish,
  })
  cleanup = () => service.close()

  return {
    service,
    publish,
    keys,
    move: (ms: number) => {
      now += ms
    },
  }
}

function grant(
  viewer = viewers.living,
  mediaKey = 'same-title-and-episode',
): ObservationGrant {
  return {
    ...viewer,
    streamId: randomUUID(),
    generation: randomUUID(),
    mediaKey,
    canAccess: () => true,
  }
}

function player() {
  const playerId = randomUUID()
  return (
    target: ObservationGrant,
    sequence: number,
    state: PlaybackObservationInput['state'] = 'playing',
    previousSessionId?: string,
  ) => ({
    playerId,
    generation: target.generation,
    sequence,
    state,
    previousSessionId,
    ...(state === 'stopped' && { reason: 'user_exit' as const }),
  })
}

it('aggregates only live playing views of that device and emits one terminal per view', () => {
  const { service, publish } = fixture()
  const a = grant()
  const b = grant()
  const c = grant(viewers.bedroom)
  const one = player()
  const two = player()
  const three = player()

  expect(service.report(a.streamId, a, one(a, 1, 'paused'), a)).toEqual({})
  expect(publish).not.toHaveBeenCalled()

  const first = service.report(a.streamId, a, one(a, 2), a)
  const second = service.report(b.streamId, b, two(b, 1), b)
  const other = service.report(c.streamId, c, three(c, 1), c)
  expect(
    new Set([first?.sessionId, second?.sessionId, other?.sessionId]).size,
  ).toBe(3)
  expect(service.report(a.streamId, a, one(a, 2), a)).toEqual(first)
  expect(publish).toHaveBeenCalledTimes(3)

  service.report(a.streamId, a, one(a, 3, 'paused'), a)
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.paused',
      sessionId: first?.sessionId,
      state: expect.objectContaining({ playing: true }),
    }),
  )
  const terminal = two(b, 2, 'completed')
  // An authenticated terminal is still accepted after the stream was closed.
  service.report(b.streamId, b, terminal)
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.completed',
      sessionId: second?.sessionId,
      state: { playing: false, validUntil: null },
    }),
  )
  expect(service.report(b.streamId, b, terminal)).toEqual(second)
  expect(publish).toHaveBeenCalledTimes(5)
  service.report(a.streamId, a, one(a, 4), a)
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.resumed',
      sessionId: first?.sessionId,
    }),
  )
})

it('preserves a matching logical ID across a transport replacement and rejects stale reports', () => {
  const { service, publish } = fixture()
  const old = grant()
  const next = grant()
  const nextEpisode = grant(viewers.living, 'different-episode')
  const tab = player()
  const previous = service.report(old.streamId, old, tab(old, 1), old)
  expect(
    service.report(
      next.streamId,
      next,
      tab(next, 2, 'playing', previous?.sessionId),
      next,
    ),
  ).toEqual(previous)
  expect(
    service.report(old.streamId, old, tab(old, 3, 'stopped'), old),
  ).toBeUndefined()
  expect(
    service.report(next.streamId, viewers.bedroom, tab(next, 3), next),
  ).toBeUndefined()
  expect(publish).toHaveBeenCalledTimes(1)
  expect(
    service.report(
      nextEpisode.streamId,
      nextEpisode,
      tab(nextEpisode, 4, 'playing', previous?.sessionId),
      nextEpisode,
    )?.sessionId,
  ).not.toBe(previous?.sessionId)
})

it('rebinds after a lost start acknowledgement and releases the state on the new stream pause', () => {
  const { service, publish } = fixture()
  const original = grant()
  const replacement = grant()
  const tab = player()

  // The server accepted start, but the client never received the logical ID.
  service.report(original.streamId, original, tab(original, 1), original)
  const logicalId = publish.mock.calls[0]?.[0].sessionId
  expect(logicalId).toBeTruthy()
  expect(
    service.report(
      replacement.streamId,
      replacement,
      tab(replacement, 2),
      replacement,
    ),
  ).toEqual({ sessionId: logicalId })
  expect(
    service.report(original.streamId, original, tab(original, 3), original),
  ).toBeUndefined()
  service.report(
    replacement.streamId,
    replacement,
    tab(replacement, 3, 'paused'),
    replacement,
  )

  expect(
    publish.mock.calls.map(([event]) => [
      event.event,
      event.sessionId,
      event.state.playing,
    ]),
  ).toEqual([
    ['playback.started', logicalId, true],
    ['playback.paused', logicalId, false],
  ])
})

it('expires with absolute freshness, rejects old leases and starts a fresh generation only on proof', () => {
  const { service, move, publish, keys } = fixture()
  const target = grant()
  const tab = player()
  const report = tab(target, 1)
  const previous = service.report(target.streamId, target, report, target)
  move(25_000)
  service.sweep()
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.state',
      state: { playing: true, validUntil: '2026-12-05T18:00:45.000Z' },
    }),
  )
  expect(service.report(target.streamId, target, report, target)).toEqual(
    previous,
  )
  move(20_000)
  service.sweep()
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.stopped',
      reason: 'timeout',
      state: { playing: false, validUntil: null },
    }),
  )
  const renewed = service.report(target.streamId, target, report, target)
  expect(renewed?.renewGeneration).toEqual(target.generation)
  expect(service.report(target.streamId, target, report, target)).toEqual(
    renewed,
  )
  expect(publish).toHaveBeenCalledTimes(3)
  expect(
    service.report(target.streamId, target, tab(target, 2), target),
  ).not.toEqual(previous)
  keys.delete(target.deviceId)
  service.sweep()
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: 'playback.state',
      state: { playing: false, validUntil: null },
    }),
  )
  keys.set(target.deviceId, 'after-reenable')
  expect(
    service.report(
      target.streamId,
      { ...target, epoch: 'after-reenable' },
      tab(target, 3),
      target,
    ),
  ).toBeUndefined()
})

it('prevents a terminal that overtakes startup from reopening the same generation', () => {
  const { service, publish } = fixture()
  const target = grant()
  const tab = player()
  expect(
    service.report(target.streamId, target, tab(target, 2, 'stopped'), target),
  ).toEqual({})
  expect(
    service.report(target.streamId, target, tab(target, 1), target),
  ).toBeUndefined()
  expect(publish).not.toHaveBeenCalled()
})

it('requires fresh proof to replay the same live transport after the completion receipt expires', () => {
  const { service, move, publish } = fixture()
  const target = grant()
  const tab = player()
  const start = service.report(target.streamId, target, tab(target, 1), target)
  service.report(target.streamId, target, tab(target, 2, 'completed'), target)
  move(121_000)
  const replay = tab(target, 3)
  expect(service.report(target.streamId, target, replay, target)).toEqual({
    renewGeneration: target.generation,
  })
  expect(service.report(target.streamId, target, replay, target)).toEqual({
    renewGeneration: target.generation,
  })
  expect(publish.mock.calls.map(([message]) => message.event)).toEqual([
    'playback.started',
    'playback.completed',
  ])
  expect(
    service.report(target.streamId, target, tab(target, 4), target)?.sessionId,
  ).not.toBe(start?.sessionId)
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({ event: 'playback.started' }),
  )
})

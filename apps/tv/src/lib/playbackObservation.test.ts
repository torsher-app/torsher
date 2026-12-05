import { expect, it, vi } from 'vitest'
import type {
  PlaybackObservationInput,
  PlaybackObservationResponse,
} from '@torsher/api-client'
import {
  playbackObservation,
  stagePlaybackObservation,
  takePlaybackObservation,
} from './playbackObservation.ts'

function fixture() {
  let now = 0
  const send = vi
    .fn<
    (
      id: string,
      report: PlaybackObservationInput,
      signal: AbortSignal,
    ) => Promise<PlaybackObservationResponse>
  >()
    .mockResolvedValue({ sessionId: 'logical-id' })
  const observer = playbackObservation(
    () => true,
    send,
    () => now,
  )
  observer.begin({ sessionId: 'stream', observationGeneration: 'generation' })
  return {
    send,
    observer,
    jump: (ms: number) => {
      now += ms
    },
  }
}

async function settle() {
  for (let i = 0; i < 10; i++) await Promise.resolve()
}

it('starts on motion, distinguishes explicit confirmation from suspend, and coalesces refreshes', async () => {
  const { send, observer, jump } = fixture()
  observer.motion(14)
  observer.discontinuity()
  observer.motion(58)
  expect(send).not.toHaveBeenCalled()
  observer.motion(58.25)
  await settle()
  expect(send.mock.calls.map(([, report]) => report.state)).toEqual([
    'playing',
  ])
  observer.requestPause()
  observer.suspend()
  observer.confirmPause()
  expect(send).toHaveBeenCalledTimes(1)

  observer.requestPause()
  observer.confirmPause()
  await settle()
  expect(send.mock.calls.map(([, report]) => report.state)).toEqual([
    'playing',
    'paused',
  ])
  jump(15_000)
  observer.tickPaused()
  await settle()
  expect(send).toHaveBeenCalledTimes(3)
  observer.suspend()
  jump(15_000)
  observer.tickPaused()
  expect(send).toHaveBeenCalledTimes(3)
  observer.motion(58.25)
  observer.motion(58.5)
  expect(send.mock.calls.map(([, report]) => report.state)).toEqual([
    'playing',
    'paused',
    'paused',
    'playing',
  ])
})

it('preserves the player and logical ID across a one-shot handoff, rejecting a different viewer', async () => {
  const { observer, send } = fixture()
  observer.motion(1)
  observer.motion(2)
  await settle()
  const ticket = stagePlaybackObservation('viewer-a:material', observer)
  expect(ticket).toBeTruthy()
  expect(takePlaybackObservation(ticket, 'viewer-a:material')).toBe(observer)
  expect(takePlaybackObservation(ticket, 'viewer-a:material')).toBeUndefined()
  const foreign = stagePlaybackObservation('viewer-a:material', observer)
  expect(takePlaybackObservation(foreign, 'viewer-b:material')).toBeUndefined()

  observer.begin({
    sessionId: 'other-stream',
    observationGeneration: 'other-generation',
  })
  observer.motion(12)
  observer.motion(12.25)
  expect(send.mock.calls[1]).toEqual([
    'other-stream',
    expect.objectContaining({ previousSessionId: 'logical-id', sequence: 2 }),
    expect.any(AbortSignal),
  ])
  expect(send.mock.calls[1]?.[1].playerId).toBe(
    send.mock.calls[0]?.[1].playerId,
  )
})

it('requires new position samples after renewal and finishes without waiting for acknowledgements', async () => {
  const { observer, send } = fixture()
  send.mockResolvedValueOnce({ renewGeneration: 'fresh-generation' })
  observer.motion(2)
  observer.motion(3)
  await settle()
  observer.motion(4)
  expect(send).toHaveBeenCalledTimes(1)
  observer.motion(5)
  expect(send.mock.calls[1]?.[1].generation).toBe('fresh-generation')
  observer.end('completed')
  observer.end('user_exit')
  await settle()
  expect(send.mock.calls.map(([, report]) => report.state)).toEqual([
    'playing',
    'playing',
    'completed',
  ])
})

import type { RoomEntry, RoomSnapshot } from '../lib/watchTogether.ts'
import { effectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { inviteUrl } from '../lib/watchTogether.ts'
import { useWatchTogether } from './useWatchTogether.ts'

const api = vi.hoisted(() => ({
  postWatchTogetherClock: vi.fn(),
  postWatchTogetherStatus: vi.fn(),
  postWatchTogetherReport: vi.fn(),
  postWatchTogetherLeave: vi.fn(),
}))
vi.mock('../api.ts', () => ({ api: { watchTogether: api } }))

it('uses the supplied showcase address and puts only the invitation in its fragment', () => {
  expect(
    inviteUrl(
      'room+code',
      ' https://showcase.example/tv/?key=private#/library ',
    ),
  ).toBe('https://showcase.example/tv/#/watch-together?invite=room%2Bcode')
  expect(inviteUrl('room', 'http://showcase.example:8080')).toBe(
    'http://showcase.example:8080/#/watch-together?invite=room',
  )
  expect(
    inviteUrl('room', 'https://owner:secret@showcase.example'),
  ).toBeUndefined()
  expect(inviteUrl('room', 'ftp://showcase.example')).toBeUndefined()
  expect(inviteUrl('room', '')).toBeUndefined()
})

class Events extends EventTarget {
  static streams: Events[] = []
  onerror?: () => void
  readonly close = vi.fn()

  constructor() {
    super()
    Events.streams.push(this)
  }

  send(snapshot: RoomSnapshot, connectionId = 'original') {
    this.dispatchEvent(
      new MessageEvent('snapshot', {
        data: JSON.stringify({ ...snapshot, connectionId }),
      }),
    )
  }
}

const scope = effectScope(true)

function setup(
  anchor: number,
  position: number,
  seekDelay = 0,
  phase: RoomSnapshot['phase'] = 'playing',
) {
  const snapshot: RoomSnapshot = {
    roomEpoch: 'room',
    stateVersion: 1,
    controlVersion: 1,
    preparationGeneration: 1,
    phase,
    durationSec: 1000,
    anchorPositionSec: anchor,
    anchorServerTimeMs: 0,
    members: [
      { memberId: 'viewer', role: 'participant', status: 'catchingUp' },
    ],
  }
  const entry: RoomEntry = {
    connectionId: 'original',
    binding: { roomEpoch: 'room', memberId: 'viewer', instanceId: 'instance' },
    source: {
      mediaFileId: 'file',
      title: { id: 'tmdb:movie:1' },
      durationSec: 1000,
    },
    snapshot,
    pending: [],
  }
  let latest = snapshot
  const seeks: number[] = []
  const el = {
    paused: true,
    ended: false,
    seeking: false,
    playbackRate: 1,
    HAVE_METADATA: 1,
    HAVE_FUTURE_DATA: 3,
    readyState: 4,
    get currentTime() {
      return position
    },
    set currentTime(target: number) {
      seeks.push(target)
      if (!seekDelay) {
        position = target
        return
      }
      el.seeking = true
      el.readyState = 2
      setTimeout(() => {
        position = target
        el.seeking = false
        el.readyState = 4
      }, seekDelay)
    },
    play: vi.fn(async () => {
      el.paused = false
    }),
    pause: vi.fn(() => {
      el.paused = true
    }),
  }
  api.postWatchTogetherClock.mockImplementation(async () => {
    const now = performance.now()
    return { roomEpoch: 'room', t1: now, t2: now }
  })
  api.postWatchTogetherStatus.mockImplementation(async () => ({
    ...entry,
    snapshot: latest,
  }))
  const controller = scope.run(() =>
    useWatchTogether(
      entry,
      () => ({
        element: el as unknown as HTMLVideoElement,
        generation: 1,
        sourceTime: time => time,
        mediaTime: time => time,
        clockReady: true,
        seekOnly: false,
      }),
      () => {},
    ),
  )!
  controller.start()
  const send = (value: RoomSnapshot, connectionId?: string) => {
    latest = value
    Events.streams.at(-1)!.send(value, connectionId)
  }
  send(snapshot)
  return { controller, el, seeks, snapshot, send }
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'performance',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
    ],
  })
  vi.stubGlobal('EventSource', Events)
  vi.stubGlobal('document', { hidden: false })
  vi.resetAllMocks()
  api.postWatchTogetherReport.mockResolvedValue({ accepted: true })
  api.postWatchTogetherLeave.mockResolvedValue({})
  Events.streams = []
})

afterEach(() => {
  vi.clearAllTimers()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it.each([0, 600])(
  'catches up from %s seconds while a seek takes 600 ms',
  async (position) => {
    const { controller, el, seeks } = setup(120, position, 600)
    await vi.advanceTimersByTimeAsync(1700)
    expect(seeks[0]).toBeGreaterThan(120)
    expect(el.play).toHaveBeenCalled()
    controller.leave()
  },
)

it('allows time for a replacement stream to deliver its first snapshot', async () => {
  const { controller, snapshot, send } = setup(0, 0, 0, 'paused')
  await vi.advanceTimersByTimeAsync(13_700)
  expect(Events.streams).toHaveLength(2)
  expect(Events.streams[1]!.close).not.toHaveBeenCalled()
  send({ ...snapshot, stateVersion: 2 }, 'new')
  await vi.advanceTimersByTimeAsync(200)
  expect(controller.disconnected.value).toBe(false)
  controller.leave()
})

it('ignores a rejected play from before a new pause', async () => {
  const { controller, el, snapshot, send } = setup(0, 0, 0, 'paused')
  let reject!: (error: Error) => void
  el.play.mockImplementationOnce(
    () =>
      new Promise((_resolve, fail) => {
        reject = fail
      }),
  )
  await vi.advanceTimersByTimeAsync(100)
  send({
    ...snapshot,
    phase: 'playing',
    stateVersion: 2,
    controlVersion: 2,
    members: [{ memberId: 'viewer', role: 'participant', status: 'ready' }],
  })
  await vi.advanceTimersByTimeAsync(100)
  expect(el.play).toHaveBeenCalled()
  send({
    ...snapshot,
    phase: 'paused',
    stateVersion: 3,
    controlVersion: 3,
    preparationGeneration: 2,
  })
  reject(new DOMException('Interrupted', 'AbortError'))
  await vi.advanceTimersByTimeAsync(100)
  expect(controller.needsGesture.value).toBe(false)
  expect(el.paused).toBe(true)
  controller.leave()
})

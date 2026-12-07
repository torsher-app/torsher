import type { RoomEntry, RoomSnapshot } from '../lib/watchTogether.ts'
import { effectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { INITIAL_SNAPSHOT } from '../lib/nativeVideo.ts'
import type { PlayerSnapshot } from '../lib/nativeVideo.ts'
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
  durationSec = 1000,
) {
  const snapshot: RoomSnapshot = {
    roomEpoch: 'room',
    stateVersion: 1,
    controlVersion: 1,
    preparationGeneration: 1,
    phase,
    durationSec,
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
      durationSec,
    },
    snapshot,
    pending: [],
  }
  let latest = snapshot
  const seeks: number[] = []
  const media: {
    generation: number
    clockReady: boolean
    clockOffset: number
    seekOnly: boolean
    webosMse?: boolean
    native?: PlayerSnapshot | null
    nativeSeekLimit?: number
  } = {
    generation: 1,
    clockReady: true,
    clockOffset: 0,
    seekOnly: false,
  }
  const rate = vi.fn()
  const unavailable = vi.fn()
  let playbackRate = 1
  const el = {
    paused: true,
    ended: false,
    seeking: false,
    get playbackRate() {
      return playbackRate
    },
    set playbackRate(value: number) {
      rate(value)
      playbackRate = value
    },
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
        ...media,
        sourceTime: time => Math.max(0, time - media.clockOffset),
        mediaTime: time => Math.max(0, time + media.clockOffset),
      }),
      () => {},
      unavailable,
    ),
  )!
  controller.start()
  const send = (value: RoomSnapshot, connectionId?: string) => {
    latest = value
    Events.streams.at(-1)!.send(value, connectionId)
  }
  send(snapshot)
  return {
    controller,
    el,
    media,
    rate,
    seeks,
    snapshot,
    send,
    unavailable,
    position: (value: number) => {
      position = value
    },
  }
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

it('queues catching up without a clock and requires fresh readiness after a native visibility round trip', async () => {
  const { controller, el, media } = setup(0, 0)
  media.native = { ...INITIAL_SNAPSHOT, foreground: true }
  let ready!: () => void
  api.postWatchTogetherReport.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        ready = () => resolve({ accepted: true })
      }),
  )
  await vi.advanceTimersByTimeAsync(100)
  expect(
    api.postWatchTogetherReport.mock.calls.map(([report]) => report.status),
  ).toEqual(['ready'])
  media.native.foreground = false
  controller.visibilityChanged()
  media.native.foreground = true
  api.postWatchTogetherClock.mockReturnValue(new Promise(() => {}))
  controller.visibilityChanged()
  ready()
  await vi.advanceTimersByTimeAsync(500)

  expect(
    api.postWatchTogetherReport.mock.calls.map(([report]) => report.status),
  ).toEqual(['ready', 'catchingUp'])
  expect(api.postWatchTogetherReport.mock.calls[1]?.[0].sequence).toBe(2)
  expect(el.play).not.toHaveBeenCalled()
  controller.leave()
})

it('does not let a delayed play pause a newer launch after returning from the background', async () => {
  const { controller, el, media } = setup(0, 0)
  media.native = { ...INITIAL_SNAPSHOT, foreground: true }
  let play!: () => void
  el.play.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        play = () => {
          el.paused = false
          resolve()
        }
      }),
  )
  await vi.advanceTimersByTimeAsync(200)
  expect(el.play).toHaveBeenCalledTimes(1)
  media.native.foreground = false
  controller.visibilityChanged()
  media.native.foreground = true
  media.native.time = 0.3
  controller.visibilityChanged()
  await vi.advanceTimersByTimeAsync(200)
  expect(el.play).toHaveBeenCalledTimes(2)
  play()
  await vi.advanceTimersByTimeAsync(100)
  expect(el.paused).toBe(false)
  controller.leave()
})

it('uses document and native visibility together and checks presence on the effective return', async () => {
  const { controller, el, media } = setup(0, 0)
  media.native = { ...INITIAL_SNAPSHOT, foreground: true }
  await vi.advanceTimersByTimeAsync(200)
  vi.stubGlobal('document', { hidden: true })
  controller.visibilityChanged()
  media.native.foreground = false
  controller.visibilityChanged()
  vi.stubGlobal('document', { hidden: false })
  controller.visibilityChanged()
  await vi.advanceTimersByTimeAsync(200)
  expect(el.play).toHaveBeenCalledTimes(1)
  expect(api.postWatchTogetherStatus).toHaveBeenCalledTimes(1)

  media.native.foreground = true
  media.native.time = 0.5
  controller.visibilityChanged()
  await vi.advanceTimersByTimeAsync(200)
  expect(el.play).toHaveBeenCalledTimes(2)
  expect(api.postWatchTogetherStatus).toHaveBeenCalledTimes(2)
  controller.leave()
})

it('refreshes presence after an in-flight response when playback fails', async () => {
  const { controller, snapshot } = setup(0, 0)
  await controller.presence()
  api.postWatchTogetherStatus.mockClear()
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  api.postWatchTogetherStatus
    .mockImplementationOnce(async () => {
      await pending
      return { snapshot, pending: [] }
    })
    .mockResolvedValueOnce({
      snapshot: { ...snapshot, stateVersion: 2, members: [] },
      pending: [],
    })

  void controller.presence()
  const stillActive = controller.confirmActive()
  expect(api.postWatchTogetherStatus).toHaveBeenCalledTimes(1)
  release()

  await expect(stillActive).resolves.toBe(false)
  expect(api.postWatchTogetherStatus).toHaveBeenCalledTimes(2)
  expect(controller.ended.value).toBe(true)
})

it('keeps a small webOS playback lag and leads the moving clock on a larger correction', async () => {
  const { controller, media, position, seeks, rate, snapshot, send } = setup(
    100,
    100,
  )
  media.seekOnly = true
  media.webosMse = true
  send({
    ...snapshot,
    stateVersion: 2,
    members: snapshot.members.map(member => ({ ...member, status: 'ready' })),
  })
  let lag = 0
  const progress = setInterval(() => {
    position(100 + performance.now() / 1000 - lag)
  }, 50)

  await vi.advanceTimersByTimeAsync(1000)
  lag = 0.5
  await vi.advanceTimersByTimeAsync(4000)
  expect(seeks).toEqual([])

  lag = 1.2
  await vi.advanceTimersByTimeAsync(1500)
  expect(seeks).toHaveLength(1)
  expect(seeks[0]).toBeGreaterThan(106.5)
  expect(rate).not.toHaveBeenCalled()
  clearInterval(progress)
  controller.leave()
})

it('starts the unconfirmed clock deadline again for the replacement source and leaves once', async () => {
  const { controller, media, unavailable } = setup(0, 0, 0, 'paused')
  media.clockReady = false
  await vi.advanceTimersByTimeAsync(10_000)
  media.generation++
  controller.mediaChanged()
  await vi.advanceTimersByTimeAsync(10_000)
  expect(unavailable).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(5_100)
  expect(unavailable).toHaveBeenCalledTimes(1)
  expect(controller.ended.value).toBe(true)
  expect(api.postWatchTogetherLeave).toHaveBeenCalledTimes(1)
  controller.leave()
  expect(api.postWatchTogetherLeave).toHaveBeenCalledTimes(1)
})

it('starts waiting for the clock only when the current source provides metadata', async () => {
  const { controller, el, media, snapshot, send, unavailable } = setup(
    0,
    0,
    0,
    'paused',
  )
  el.readyState = 0
  media.clockReady = false
  await vi.advanceTimersByTimeAsync(16_000)
  expect(unavailable).not.toHaveBeenCalled()

  send(snapshot, 'after-metadata')
  el.readyState = el.HAVE_METADATA
  await vi.advanceTimersByTimeAsync(15_000)
  expect(unavailable).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(100)
  expect(unavailable).toHaveBeenCalledTimes(1)
  controller.leave()
})

it('does not count the time spent in the background against the clock deadline', async () => {
  const { controller, media, snapshot, send, unavailable } = setup(
    0,
    0,
    0,
    'paused',
  )
  media.clockReady = false
  media.native = { ...INITIAL_SNAPSHOT, foreground: true }
  await vi.advanceTimersByTimeAsync(10_000)
  media.native.foreground = false
  controller.visibilityChanged()
  send(snapshot)
  await vi.advanceTimersByTimeAsync(10_000)
  send(snapshot)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(unavailable).not.toHaveBeenCalled()

  media.native.foreground = true
  controller.visibilityChanged()
  await vi.advanceTimersByTimeAsync(5000)
  expect(unavailable).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(100)
  expect(unavailable).toHaveBeenCalledTimes(1)
  controller.leave()
})

it('keeps strict 1× and checkpoints only confirmed native movement for the active source', async () => {
  const { controller, media, position, rate } = setup(0, 0)
  media.seekOnly = true
  media.native = {
    ...INITIAL_SNAPSHOT,
    foreground: true,
    playing: true,
    time: 0,
  }
  await vi.advanceTimersByTimeAsync(500)
  position(0.7)
  await vi.advanceTimersByTimeAsync(500)
  expect(controller.canCheckpoint()).toBe(false)
  expect(rate).not.toHaveBeenCalled()
  media.native.time = 1.3
  await vi.advanceTimersByTimeAsync(500)
  expect(controller.canCheckpoint()).toBe(true)
  expect(controller.observedPosition()).toBe(1.3)
  media.generation++
  expect(controller.canCheckpoint()).toBe(false)
  controller.leave()
})

it('keeps the last confirmed position through a regular pause and invalidates it on a new seek', async () => {
  const { controller, position, snapshot, send } = setup(0, 0)
  await vi.advanceTimersByTimeAsync(500)
  position(1)
  await vi.advanceTimersByTimeAsync(500)
  expect(controller.canCheckpoint()).toBe(true)
  send({
    ...snapshot,
    phase: 'paused',
    anchorPositionSec: 1,
    anchorServerTimeMs: 1000,
    stateVersion: 2,
    preparationGeneration: 2,
  })
  expect(controller.canCheckpoint()).toBe(true)
  await vi.advanceTimersByTimeAsync(100)
  expect(controller.observedPosition()).toBe(1)
  send({
    ...snapshot,
    phase: 'paused',
    anchorPositionSec: 20,
    stateVersion: 3,
    preparationGeneration: 3,
  })
  expect(controller.canCheckpoint()).toBe(false)
  controller.leave()
})

it('seeks past native HLS preroll before reporting a zero source anchor ready', async () => {
  const { controller, media, seeks } = setup(0, 0, 0, 'paused')
  media.clockOffset = 2
  media.native = { ...INITIAL_SNAPSHOT, foreground: true, time: 0 }
  await vi.advanceTimersByTimeAsync(100)

  expect(seeks).toEqual([2])
  expect(api.postWatchTogetherReport).not.toHaveBeenCalled()

  media.native.time = 2
  await vi.advanceTimersByTimeAsync(100)
  expect(api.postWatchTogetherReport).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ status: 'ready', actualPositionSec: 0 }),
  )
  controller.leave()
})

it('does not report ready from a Media3 clock whose paused frame misses the sync budget', async () => {
  const { controller, media, unavailable } = setup(
    64.2,
    66.2,
    0,
    'paused',
    100,
  )
  media.clockOffset = 2
  media.native = {
    ...INITIAL_SNAPSHOT,
    foreground: true,
    time: 66.2,
    frameTime: 68,
  }
  await vi.advanceTimersByTimeAsync(100)

  expect(unavailable).toHaveBeenCalledOnce()
  expect(api.postWatchTogetherReport).not.toHaveBeenCalled()
  controller.leave()
})

it.each([
  [99.6, 99.499, false],
  [99.8, 99.499, true],
  [99.9, 99.499, true],
  [99.6, 97.999, true],
])(
  'handles native preparation at %s with a confirmed bound of %s',
  async (anchor, bound, fails) => {
    const { controller, media, unavailable } = setup(
      anchor,
      bound,
      0,
      'paused',
      100,
    )
    media.native = { ...INITIAL_SNAPSHOT, foreground: true, time: bound }
    media.nativeSeekLimit = bound
    await vi.advanceTimersByTimeAsync(100)

    expect(unavailable).toHaveBeenCalledTimes(fails ? 1 : 0)
    expect(api.postWatchTogetherReport).toHaveBeenCalledTimes(fails ? 0 : 1)
    controller.leave()
  },
)

it('leaves normal native playback at EOF to the room clock', async () => {
  const { controller, el, media, unavailable } = setup(
    97,
    97,
    0,
    'playing',
    100,
  )
  media.native = { ...INITIAL_SNAPSHOT, foreground: true, time: 97 }
  media.nativeSeekLimit = 97.999
  await vi.advanceTimersByTimeAsync(200)
  expect(el.play).toHaveBeenCalled()

  media.native.time = 97.999
  el.ended = true
  el.readyState = 2
  await vi.advanceTimersByTimeAsync(2000)
  expect(unavailable).not.toHaveBeenCalled()
  expect(
    api.postWatchTogetherReport.mock.calls.map(([report]) => report.status),
  ).toEqual(['ready'])
  controller.leave()
})

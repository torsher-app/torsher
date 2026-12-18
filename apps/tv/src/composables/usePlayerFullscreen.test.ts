import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePlayerFullscreen } from './usePlayerFullscreen.ts'

interface FakeDocument extends EventTarget {
  fullscreenEnabled?: boolean
  fullscreenElement?: Element | null
  exitFullscreen?: () => Promise<void> | void
  webkitFullscreenEnabled?: boolean
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
  documentElement?: HTMLElement
}

function createFakeDocument(
  overrides: Partial<FakeDocument> = {},
): FakeDocument {
  return Object.assign(new EventTarget(), {
    fullscreenEnabled: true,
    fullscreenElement: null as Element | null,
    exitFullscreen: vi.fn<() => Promise<void>>(),
    ...overrides,
  })
}

function stubMatchMedia(coarse: boolean) {
  vi.stubGlobal('window', {
    matchMedia: vi.fn((query: string) => ({
      matches: coarse && query === '(pointer: coarse)',
    })),
  })
}

let scope: ReturnType<typeof effectScope> | undefined

beforeEach(() => {
  stubMatchMedia(false)
})

afterEach(() => {
  scope?.stop()
  scope = undefined
  vi.unstubAllGlobals()
})

it('stays disabled and attaches no listeners when enabled is false (TV shells)', async () => {
  const doc = createFakeDocument()
  const addDocListener = vi.spyOn(doc, 'addEventListener')
  vi.stubGlobal('document', doc)

  const requestFullscreen = vi.fn()
  const target = ref({ requestFullscreen } as unknown as HTMLElement)
  const video = ref(new EventTarget() as unknown as HTMLVideoElement)
  const addVideoListener = vi.spyOn(video.value, 'addEventListener')

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: false }),
  )!

  expect(fs.supported.value).toBe(false)
  expect(fs.active.value).toBe(false)
  expect(addDocListener).not.toHaveBeenCalled()
  expect(addVideoListener).not.toHaveBeenCalled()

  await fs.toggle()
  expect(requestFullscreen).not.toHaveBeenCalled()
})

it('enters and exits standard Element Fullscreen and tracks fullscreenchange', async () => {
  const doc = createFakeDocument()
  vi.stubGlobal('document', doc)

  const targetEl = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('fullscreenchange'))
    }),
  } as unknown as HTMLElement

  doc.exitFullscreen = vi.fn(async () => {
    doc.fullscreenElement = null
    doc.dispatchEvent(new Event('fullscreenchange'))
  })

  const target = ref(targetEl)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  expect(fs.supported.value).toBe(true)
  expect(fs.active.value).toBe(false)

  await fs.toggle()
  expect(targetEl.requestFullscreen).toHaveBeenCalledTimes(1)
  expect(fs.active.value).toBe(true)

  await fs.toggle()
  expect(doc.exitFullscreen).toHaveBeenCalledTimes(1)
  expect(fs.active.value).toBe(false)
})

it('supports webkit-prefixed Element Fullscreen', async () => {
  const doc = createFakeDocument({
    fullscreenEnabled: undefined,
    fullscreenElement: undefined,
    exitFullscreen: undefined,
    webkitFullscreenEnabled: true,
    webkitFullscreenElement: null,
  })
  vi.stubGlobal('document', doc)

  const targetEl = {
    webkitRequestFullscreen: vi.fn(async () => {
      doc.webkitFullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('webkitfullscreenchange'))
    }),
  } as unknown as HTMLElement

  doc.webkitExitFullscreen = vi.fn(async () => {
    doc.webkitFullscreenElement = null
    doc.dispatchEvent(new Event('webkitfullscreenchange'))
  })

  const target = ref(targetEl)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  expect(fs.supported.value).toBe(true)

  await fs.toggle()
  expect(fs.active.value).toBe(true)

  await fs.exit()
  expect(doc.webkitExitFullscreen).toHaveBeenCalledTimes(1)
  expect(fs.active.value).toBe(false)
})

it('reports unsupported when fullscreenEnabled is false and video fallback is absent', () => {
  const doc = createFakeDocument({ fullscreenEnabled: false })
  vi.stubGlobal('document', doc)

  const target = ref({ requestFullscreen: vi.fn() } as unknown as HTMLElement)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  expect(fs.supported.value).toBe(false)
})

it('falls back to iOS video webkitEnterFullscreen when Element Fullscreen is unavailable', async () => {
  const doc = createFakeDocument({ fullscreenEnabled: false })
  vi.stubGlobal('document', doc)

  const videoTarget = Object.assign(new EventTarget(), {
    webkitSupportsFullscreen: true,
    webkitDisplayingFullscreen: false,
    webkitEnterFullscreen: vi.fn(),
    webkitExitFullscreen: vi.fn(),
  })

  videoTarget.webkitEnterFullscreen.mockImplementation(() => {
    videoTarget.webkitDisplayingFullscreen = true
    videoTarget.dispatchEvent(new Event('webkitbeginfullscreen'))
  })
  videoTarget.webkitExitFullscreen.mockImplementation(() => {
    videoTarget.webkitDisplayingFullscreen = false
    videoTarget.dispatchEvent(new Event('webkitendfullscreen'))
  })

  const target = ref({} as HTMLElement)
  const video = ref(videoTarget as unknown as HTMLVideoElement)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  expect(fs.supported.value).toBe(true)
  expect(fs.active.value).toBe(false)

  await fs.toggle()
  expect(videoTarget.webkitEnterFullscreen).toHaveBeenCalledTimes(1)
  expect(fs.active.value).toBe(true)

  await fs.toggle()
  expect(videoTarget.webkitExitFullscreen).toHaveBeenCalledTimes(1)
  expect(fs.active.value).toBe(false)
})

it('locks landscape orientation on coarse pointer and unlocks on button or Escape exit', async () => {
  stubMatchMedia(true)
  const lock = vi.fn(async () => {})
  const unlock = vi.fn()
  vi.stubGlobal('screen', { orientation: { lock, unlock } })

  const doc = createFakeDocument()
  vi.stubGlobal('document', doc)

  const targetEl = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('fullscreenchange'))
    }),
  } as unknown as HTMLElement

  doc.exitFullscreen = vi.fn(async () => {
    doc.fullscreenElement = null
    doc.dispatchEvent(new Event('fullscreenchange'))
  })

  const target = ref(targetEl)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  // Enter and exit via toggle()
  await fs.toggle()
  expect(lock).toHaveBeenCalledWith('landscape')
  expect(unlock).not.toHaveBeenCalled()

  await fs.toggle()
  expect(unlock).toHaveBeenCalledTimes(1)

  // Enter and exit via external Escape / fullscreenchange
  await fs.toggle()
  expect(lock).toHaveBeenCalledTimes(2)

  doc.fullscreenElement = null
  doc.dispatchEvent(new Event('fullscreenchange'))
  await nextTick()
  expect(fs.active.value).toBe(false)
  expect(unlock).toHaveBeenCalledTimes(2)
})

it('ignores orientation.lock rejection quietly on mobile', async () => {
  stubMatchMedia(true)
  const lock = vi.fn(async () => {
    throw new Error('Orientation lock not supported')
  })
  const unlock = vi.fn()
  vi.stubGlobal('screen', { orientation: { lock, unlock } })

  const doc = createFakeDocument()
  vi.stubGlobal('document', doc)

  const targetEl = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('fullscreenchange'))
    }),
  } as unknown as HTMLElement

  const target = ref(targetEl)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  await expect(fs.toggle()).resolves.toBeUndefined()
  expect(fs.active.value).toBe(true)
  expect(unlock).not.toHaveBeenCalled()
})

it('does not call screen.orientation.lock on desktop (fine pointer)', async () => {
  stubMatchMedia(false)
  const lock = vi.fn(async () => {})
  const unlock = vi.fn()
  vi.stubGlobal('screen', { orientation: { lock, unlock } })

  const doc = createFakeDocument()
  vi.stubGlobal('document', doc)

  const targetEl = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('fullscreenchange'))
    }),
  } as unknown as HTMLElement

  const target = ref(targetEl)
  const video = ref<HTMLVideoElement | undefined>(undefined)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  await fs.toggle()
  expect(lock).not.toHaveBeenCalled()
  await fs.exit()
  expect(unlock).not.toHaveBeenCalled()
})

it('exits fullscreen, unlocks orientation and removes listeners on scope dispose', async () => {
  stubMatchMedia(true)
  const lock = vi.fn(async () => {})
  const unlock = vi.fn()
  vi.stubGlobal('screen', { orientation: { lock, unlock } })

  const doc = createFakeDocument()
  const removeDocListener = vi.spyOn(doc, 'removeEventListener')
  vi.stubGlobal('document', doc)

  const targetEl = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = targetEl as unknown as Element
      doc.dispatchEvent(new Event('fullscreenchange'))
    }),
  } as unknown as HTMLElement
  const videoEl = new EventTarget() as unknown as HTMLVideoElement
  const removeVideoListener = vi.spyOn(videoEl, 'removeEventListener')

  const target = ref(targetEl)
  const video = ref(videoEl)

  scope = effectScope()
  const fs = scope.run(() =>
    usePlayerFullscreen({ target, video, enabled: true }),
  )!

  await fs.toggle()
  expect(fs.active.value).toBe(true)

  scope.stop()
  scope = undefined

  expect(removeDocListener).toHaveBeenCalledWith(
    'fullscreenchange',
    expect.any(Function),
  )
  expect(removeDocListener).toHaveBeenCalledWith(
    'webkitfullscreenchange',
    expect.any(Function),
  )
  expect(removeVideoListener).toHaveBeenCalledWith(
    'webkitbeginfullscreen',
    expect.any(Function),
  )
  expect(removeVideoListener).toHaveBeenCalledWith(
    'webkitendfullscreen',
    expect.any(Function),
  )
  expect(doc.exitFullscreen).toHaveBeenCalledTimes(1)
  expect(unlock).toHaveBeenCalledTimes(1)
})

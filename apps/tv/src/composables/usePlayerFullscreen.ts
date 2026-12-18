import type { Ref } from 'vue'
import { computed, onScopeDispose, ref, watch } from 'vue'

interface WebkitDocument extends Document {
  webkitFullscreenEnabled?: boolean
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void
}

interface WebkitVideoElement extends HTMLVideoElement {
  webkitSupportsFullscreen?: boolean
  webkitDisplayingFullscreen?: boolean
  webkitEnterFullscreen?: () => void
  webkitExitFullscreen?: () => void
}

interface ScreenOrientationLike {
  lock?: (orientation: 'landscape') => Promise<void>
  unlock?: () => void
}

interface UsePlayerFullscreenOptions {
  target: Ref<HTMLElement | undefined>
  video: Ref<HTMLVideoElement | undefined>
  enabled: boolean
}

function getDocument(): WebkitDocument | undefined {
  return typeof document !== 'undefined'
    ? (document as WebkitDocument)
    : undefined
}

function getFullscreenElement(doc: WebkitDocument): Element | null {
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

function getElementRequester(
  el: HTMLElement | undefined,
): (() => Promise<void> | void) | undefined {
  if (!el)
    return undefined

  const candidate = el as WebkitElement
  if (typeof candidate.requestFullscreen === 'function')
    return () => candidate.requestFullscreen()
  if (typeof candidate.webkitRequestFullscreen === 'function')
    return () => candidate.webkitRequestFullscreen!()
  return undefined
}

function canUseElementFullscreen(
  doc: WebkitDocument | undefined,
  target: HTMLElement | undefined,
): boolean {
  if (!doc)
    return false

  const enabledFlag = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled
  if (enabledFlag === false)
    return false

  return Boolean(getElementRequester(target ?? doc.documentElement))
}

function canUseVideoFullscreen(video: HTMLVideoElement | undefined): boolean {
  if (!video)
    return false

  const candidate = video as WebkitVideoElement
  return (
    typeof candidate.webkitEnterFullscreen === 'function'
    && candidate.webkitSupportsFullscreen !== false
  )
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return false

  return window.matchMedia('(pointer: coarse)').matches
}

function getScreenOrientation(): ScreenOrientationLike | undefined {
  if (typeof screen === 'undefined')
    return undefined

  return (screen as Screen & { orientation?: ScreenOrientationLike })
    .orientation
}

/**
 * Полноэкранный режим для браузерного плеера (`platform === 'web'`).
 * На мобильных при входе через Element Fullscreen пробует заблокировать ландшафт
 * и всегда снимает блокировку при любом выходе.
 */
export function usePlayerFullscreen(options: UsePlayerFullscreenOptions) {
  const active = ref(false)
  let orientationLocked = false

  const supported = computed(() => {
    if (!options.enabled)
      return false

    const doc = getDocument()
    return (
      canUseElementFullscreen(doc, options.target.value)
      || canUseVideoFullscreen(options.video.value)
    )
  })

  function readActive(): boolean {
    if (!options.enabled)
      return false

    const doc = getDocument()
    if (doc && getFullscreenElement(doc))
      return true

    const video = options.video.value as WebkitVideoElement | undefined
    return Boolean(video?.webkitDisplayingFullscreen)
  }

  function unlockOrientation() {
    if (!orientationLocked)
      return

    orientationLocked = false
    const orientation = getScreenOrientation()
    if (typeof orientation?.unlock === 'function') {
      try {
        orientation.unlock()
      }
      catch {}
    }
  }

  function sync() {
    active.value = readActive()
  }

  watch(active, (isActive, wasActive) => {
    if (wasActive && !isActive)
      unlockOrientation()
  })

  async function lockLandscapeOnMobile() {
    if (!isCoarsePointer())
      return

    const orientation = getScreenOrientation()
    if (typeof orientation?.lock !== 'function')
      return

    try {
      await orientation.lock('landscape')
      // Если пользователь уже вышел из полноэкранного режима, пока lock ждал ответа,
      // сразу снимаем блокировку, чтобы не запереть экран в ландшафте
      if (readActive() || active.value) {
        orientationLocked = true
      }
      else if (typeof orientation.unlock === 'function') {
        try {
          orientation.unlock()
        }
        catch {}
      }
    }
    catch {}
  }

  async function enter() {
    if (!options.enabled)
      return

    const doc = getDocument()
    const target = options.target.value ?? doc?.documentElement
    const request = canUseElementFullscreen(doc, target)
      ? getElementRequester(target)
      : undefined

    if (request) {
      try {
        await Promise.resolve(request())
        sync()
        await lockLandscapeOnMobile()
      }
      catch {}
      return
    }

    const video = options.video.value as WebkitVideoElement | undefined
    if (canUseVideoFullscreen(video)) {
      try {
        video!.webkitEnterFullscreen!()
        sync()
      }
      catch {}
    }
  }

  async function exit() {
    unlockOrientation()

    if (!options.enabled)
      return

    const doc = getDocument()
    if (doc && getFullscreenElement(doc)) {
      try {
        if (typeof doc.exitFullscreen === 'function')
          await Promise.resolve(doc.exitFullscreen())
        else if (typeof doc.webkitExitFullscreen === 'function')
          await Promise.resolve(doc.webkitExitFullscreen())
      }
      catch {}
    }

    const video = options.video.value as WebkitVideoElement | undefined
    if (
      video?.webkitDisplayingFullscreen
      && typeof video.webkitExitFullscreen === 'function'
    ) {
      try {
        video.webkitExitFullscreen()
      }
      catch {}
    }

    sync()
  }

  async function toggle() {
    if (!options.enabled)
      return

    if (active.value || readActive())
      await exit()
    else await enter()
  }

  if (options.enabled) {
    const doc = getDocument()
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('fullscreenchange', sync)
      doc.addEventListener('webkitfullscreenchange', sync)
    }

    watch(
      options.video,
      (el, _prev, onCleanup) => {
        if (!el || typeof el.addEventListener !== 'function')
          return

        const onBegin = () => {
          active.value = true
        }
        const onEnd = () => {
          active.value = readActive()
        }

        el.addEventListener('webkitbeginfullscreen', onBegin)
        el.addEventListener('webkitendfullscreen', onEnd)
        onCleanup(() => {
          if (typeof el.removeEventListener === 'function') {
            el.removeEventListener('webkitbeginfullscreen', onBegin)
            el.removeEventListener('webkitendfullscreen', onEnd)
          }
        })
      },
      { immediate: true },
    )

    sync()

    onScopeDispose(() => {
      if (doc && typeof doc.removeEventListener === 'function') {
        doc.removeEventListener('fullscreenchange', sync)
        doc.removeEventListener('webkitfullscreenchange', sync)
      }
      void exit()
    })
  }

  return {
    supported,
    active,
    toggle,
    exit,
  }
}

import type { NativeVideoState, PlayerSnapshot } from '../lib/nativeVideo.ts'
import type { PlayerCommand } from './android.ts'
import type { Ref } from 'vue'
import { shallowRef } from 'vue'
import {
  applySnapshot,
  currentTimeOf,
  INITIAL_SNAPSHOT,
  seekingOf,
} from '../lib/nativeVideo.ts'
import {
  hasWatchTogetherBridge,
  onPlayerState,
  postPlayer,
} from './android.ts'

const observedSources = new WeakMap<HTMLVideoElement, PlayerSnapshot>()
const sourceLoaders = new WeakMap<
  HTMLVideoElement,
  (url: string, hls?: boolean) => void
>()
const clockOffsets = new WeakMap<HTMLVideoElement, Ref<number | undefined>>()
let nextSourceId = 0

/** Only Media3 snapshots for the currently attached source may prove playback. */
export function nativePlaybackSnapshot(el: HTMLVideoElement) {
  return observedSources.get(el)
}

export function nativeClockOffset(el: HTMLVideoElement) {
  return clockOffsets.get(el)?.value
}

export function setNativeVideoSource(
  el: HTMLVideoElement,
  url: string,
  hls: boolean,
) {
  const load = sourceLoaders.get(el)
  if (load)
    load(url, hls)
  else el.src = url
}

interface AudioTrackLike {
  id: string
  kind: string
  label: string
  language: string
  enabled: boolean
}

function timeRanges(start: number, end: number): TimeRanges {
  const empty = end <= start

  return {
    length: empty ? 0 : 1,
    start: () => start,
    end: () => end,
  }
}

/**
 * Подменяет `<video>` экрана плеера нативным плеером оболочки: свойства и
 * методы, которые читает витрина, уходят в мост, а события Media3 приходят
 * настоящими событиями элемента. Шаблон и обработчики плеера не меняются.
 * Возвращает отключение.
 */
export function attachNativeVideo(el: HTMLVideoElement): () => void {
  const state: NativeVideoState = {
    snapshot: INITIAL_SNAPSHOT,
    receivedAt: performance.now(),
    paused: true,
  }
  let source = ''
  let sourceId: string | undefined
  let nextSeekId = 0
  let rate = 1
  let defaultRate = 1
  let audioTracks: AudioTrackLike[] = []

  const send = (command: PlayerCommand) => postPlayer(command)
  const clockOffset = shallowRef<number>()
  clockOffsets.set(el, clockOffset)

  function loadSource(value: string, hls?: boolean) {
    source = value ? new URL(value, location.href).href : ''
    sourceId = source ? String(++nextSourceId) : undefined
    observedSources.delete(el)
    clockOffset.value = undefined
    state.snapshot = INITIAL_SNAPSHOT
    state.receivedAt = performance.now()
    state.pendingSeek = undefined
    state.pendingSeekId = undefined
    state.paused = true
    if (hasWatchTogetherBridge)
      rate = 1
    audioTracks = []
    if (source)
      send({ type: 'player.load', url: source, sourceId, ...(hls && { hls }) })
  }
  sourceLoaders.set(el, loadSource)

  function tracksOf(snapshot: PlayerSnapshot) {
    return snapshot.audio.map((track, index): AudioTrackLike => ({
      id: String(index),
      kind: 'main',
      label: track.label ?? '',
      language: track.language ?? '',
      get enabled() {
        return state.snapshot.audio[index]?.enabled ?? false
      },
      // Плеер витрины включает нужную дорожку и выключает остальные
      set enabled(value: boolean) {
        if (value)
          send({ type: 'player.audio', index })
      },
    }))
  }

  const own: PropertyDescriptorMap = {
    src: {
      get: () => source,
      set: (value: string) => loadSource(value),
    },
    currentSrc: { get: () => source },
    currentTime: {
      get: () => currentTimeOf(state, performance.now()),
      set: (value: number) => {
        state.pendingSeek = value
        state.pendingSeekId = hasWatchTogetherBridge ? ++nextSeekId : undefined
        send({ type: 'player.seek', time: value, seekId: state.pendingSeekId })
      },
    },
    duration: { get: () => state.snapshot.duration ?? Number.NaN },
    paused: { get: () => state.paused },
    ended: { get: () => state.snapshot.ended },
    seeking: { get: () => seekingOf(state) },
    readyState: {
      get: () =>
        seekingOf(state)
          ? Math.min(2, state.snapshot.readyState)
          : state.snapshot.readyState,
    },
    buffered: {
      get: () =>
        state.pendingSeek !== undefined || seekingOf(state)
          ? timeRanges(0, 0)
          : timeRanges(
              currentTimeOf(state, performance.now()),
              state.snapshot.buffered,
            ),
    },
    playbackRate: {
      get: () => rate,
      set: (value: number) => {
        if (hasWatchTogetherBridge && rate === value)
          return
        rate = value
        send({ type: 'player.rate', rate: value })
      },
    },
    defaultPlaybackRate: {
      get: () => defaultRate,
      set: (value: number) => {
        defaultRate = value
      },
    },
    error: { get: () => state.snapshot.error },
    audioTracks: { get: () => audioTracks },
    textTracks: { get: () => [] },
    play: {
      value: () => {
        state.paused = false
        send({ type: 'player.play' })
        return Promise.resolve()
      },
    },
    pause: {
      value: () => {
        state.paused = true
        send({ type: 'player.pause' })
      },
    },
    // Без `src` и `load()` плеер витрины отпускает поток — нативный тоже
    load: {
      value: () => {
        if (!source)
          send({ type: 'player.stop' })
      },
    },
    removeAttribute: {
      value: (name: string) => {
        if (name === 'src')
          loadSource('')
        HTMLElement.prototype.removeAttribute.call(el, name)
      },
    },
  }

  for (const [name, descriptor] of Object.entries(own))
    Object.defineProperty(el, name, { configurable: true, ...descriptor })

  onPlayerState((snapshot) => {
    if (
      (hasWatchTogetherBridge || snapshot.sourceId)
      && snapshot.sourceId !== sourceId
    ) {
      return
    }

    const previous = state.snapshot
    if (sourceId && snapshot.sourceId === sourceId)
      observedSources.set(el, snapshot)
    clockOffset.value = snapshot.tsOffset ?? undefined

    applySnapshot(state, snapshot, performance.now())

    if (
      snapshot.audio.length !== audioTracks.length
      || snapshot.events.includes('emptied')
    ) {
      audioTracks = tracksOf(snapshot)
    }

    for (const name of snapshot.events) {
      if (name !== 'seeked' || state.pendingSeekId === undefined)
        el.dispatchEvent(new Event(name))
    }
    if (previous.foreground !== snapshot.foreground)
      el.dispatchEvent(new Event('nativevisibilitychange'))
    if (previous.tsOffset !== snapshot.tsOffset)
      el.dispatchEvent(new Event('nativeclockchange'))
  })

  // Видео рисуется под страницей: фон плеера и страницы прозрачный
  document.documentElement.classList.add('native-video')

  return () => {
    onPlayerState(undefined)
    observedSources.delete(el)
    sourceLoaders.delete(el)
    clockOffsets.delete(el)
    send({ type: 'player.stop' })
    document.documentElement.classList.remove('native-video')

    for (const name of Object.keys(own))
      delete (el as unknown as Record<string, unknown>)[name]
  }
}

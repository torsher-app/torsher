import type { DiagnosticMediaSnapshot } from '@torsher/api-client'
import type Hls from 'hls.js'
import { onScopeDispose, shallowRef } from 'vue'
import { mediaErrorAction } from '../lib/player.ts'

const HLS_NATIVE = 'application/vnd.apple.mpegurl'
// Так сервер отвечает, когда перепаковка сегмента не удалась
const TRANSCODE_FAILED = 502

/**
 * Почему поток встал: `network` — сеть, сервер или перепаковка, пройдёт
 * повтором; `media` — сегменты не разбираются; `other` — прочее.
 */
export type HlsFailure = 'network' | 'media' | 'other'

/**
 * Поток перепаковки: hls.js на MSE, а где его нет — нативный HLS. hls.js
 * грузится отдельным чанком только для перепаковки: прямое воспроизведение
 * его не тянет. Свежий Chrome отвечает на HLS «maybe», но играет не всё —
 * поэтому сначала hls.js.
 */
export function useHls(onFatal: (kind: HlsFailure, detail?: string) => void) {
  let hls: Hls | undefined
  let generation = 0
  let timeOffset = 0
  const clockReady = shallowRef(false)
  let nativeTimeOffset: (() => number | undefined) | undefined
  let diagnosticState: DiagnosticMediaSnapshot['hls'] = 'idle'

  function detach() {
    generation++
    timeOffset = 0
    clockReady.value = false
    nativeTimeOffset = undefined
    hls?.destroy()
    hls = undefined
    diagnosticState = 'idle'
  }

  function attachNative(
    timestampOffset: number | undefined,
    readTsOffset: () => number | undefined,
  ) {
    detach()
    if (timestampOffset === undefined || !Number.isFinite(timestampOffset))
      return

    nativeTimeOffset = () => {
      const tsOffset = readTsOffset()
      return tsOffset === undefined || !Number.isFinite(tsOffset)
        ? undefined
        : timestampOffset + tsOffset
    }
  }

  function currentOffset() {
    return nativeTimeOffset?.() ?? timeOffset
  }

  async function attach(
    video: HTMLVideoElement,
    url: string,
    start: number,
    timestampOffset?: number,
  ) {
    detach()
    const run = generation
    diagnosticState = 'loading'

    let module: typeof import('hls.js')
    try {
      module = await import('hls.js')
    }
    catch (err) {
      if (run !== generation)
        return false
      throw err
    }

    if (run !== generation)
      return false
    const { default: HlsPlayer } = module

    if (!HlsPlayer.isSupported()) {
      if (video.canPlayType(HLS_NATIVE) === '') {
        diagnosticState = 'unsupported'
        return false
      }

      video.src = url
      return true
    }

    let mediaErrors: number[] = []
    const player = new HlsPlayer({
      startPosition: start,
      // Сервер отдаёт сегмент, когда ffmpeg его допишет: у свежей раздачи —
      // через десятки секунд
      fragLoadPolicy: {
        default: {
          maxTimeToFirstByteMs: 70_000,
          maxLoadTimeMs: 120_000,
          timeoutRetry: {
            maxNumRetry: 4,
            retryDelayMs: 1000,
            maxRetryDelayMs: 8000,
          },
          errorRetry: {
            maxNumRetry: 6,
            retryDelayMs: 1000,
            maxRetryDelayMs: 8000,
          },
        },
      },
      // Память ТВ ограничена: позади держим немного
      backBufferLength: 30,
      maxBufferLength: 60,
    })

    player.on(HlsPlayer.Events.INIT_PTS_FOUND, (_event, data) => {
      if (run !== generation || timestampOffset === undefined)
        return
      // hls.js shifts DTS to zero; B-frame presentation time keeps that delay.
      // Translate both seek targets and progress using the same source clock.
      if (Number.isFinite(data.initPTS) && data.timescale > 0) {
        timeOffset = timestampOffset - data.initPTS / data.timescale
        clockReady.value = true
      }
    })

    player.on(HlsPlayer.Events.ERROR, (_event, data) => {
      if (run !== generation)
        return
      // 502 — ffmpeg упал или не прочитал вход: повторы hls.js в той же
      // сессии дадут то же самое, а новая сессия запустит новый ffmpeg
      if (
        data.details === HlsPlayer.ErrorDetails.FRAG_LOAD_ERROR
        && data.response?.code === TRANSCODE_FAILED
      ) {
        detach()
        diagnosticState = 'error'
        onFatal('network')
        return
      }

      if (!data.fatal)
        return

      if (data.type !== HlsPlayer.ErrorTypes.MEDIA_ERROR) {
        diagnosticState = 'error'
        onFatal(
          data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR
            ? 'network'
            : 'other',
          data.details,
        )
        return
      }

      const now = Date.now()
      const action = mediaErrorAction(mediaErrors, now)

      mediaErrors = [...mediaErrors, now].slice(-2)

      if (action === 'fail') {
        detach()
        diagnosticState = 'error'
        onFatal('media', data.details)
        return
      }

      diagnosticState = 'recovering'
      if (action === 'swapAndRecover')
        player.swapAudioCodec()
      player.recoverMediaError()
    })
    player.on(HlsPlayer.Events.FRAG_BUFFERED, () => {
      if (run !== generation)
        return
      diagnosticState = 'playing'
    })
    player.loadSource(url)
    player.attachMedia(video)
    hls = player

    return true
  }

  onScopeDispose(detach)

  return {
    attach,
    attachNative,
    detach,
    diagnosticState: () => diagnosticState,
    clockReady: () => clockReady.value || nativeTimeOffset?.() !== undefined,
    usesHlsJs: () => !!hls,
    sourceTime: (time: number) => Math.max(0, time - currentOffset()),
    mediaTime: (time: number) => Math.max(0, time + currentOffset()),
    nativeSeekLimit: (duration: number) => {
      const offset = nativeTimeOffset?.()
      if (offset !== undefined && offset > 0 && Number.isFinite(duration))
        return Math.max(0, duration - offset)
    },
  }
}

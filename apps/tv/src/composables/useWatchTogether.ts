import { getErrorStatus } from '@torsher/api-client'
import type { PlayerSnapshot } from '../lib/nativeVideo.ts'
import type { RoomEntry, RoomSnapshot } from '../lib/watchTogether.ts'
import { computed, onScopeDispose, ref, shallowRef } from 'vue'
import { api } from '../api.ts'
import {
  roomClockSample,
  roomCommandId,
  roomPosition,
  validRoomSnapshot,
  watchTogetherEntry,
  watchTogetherInvitation,
} from '../lib/watchTogether.ts'

interface RoomMedia {
  element: HTMLVideoElement
  generation: number
  sourceTime: (time: number) => number
  mediaTime: (time: number) => number
  clockReady: boolean
  seekOnly: boolean
  webosMse?: boolean
  native?: PlayerSnapshot | null
  nativeSeekLimit?: number
}

const CLOCK_READY_MS = 15_000
const PREPARATION_TOLERANCE_SEC = 0.28
const NATIVE_FRAME_TOLERANCE_SEC = 1
const WEBOS_CORRECTION_TOLERANCE_SEC = 0.75
const WEBOS_DECODER_RESUME_MS = 350

export function useWatchTogether(
  entry: RoomEntry,
  media: () => RoomMedia | undefined,
  onSeek: () => void,
  onUnavailable: () => void,
  onBackground?: () => void,
) {
  const binding = entry.binding
  const snapshot = shallowRef(entry.snapshot)
  const pending = shallowRef(entry.pending)
  const host = computed(() =>
    snapshot.value.members.some(
      member =>
        member.memberId === binding.memberId && member.role === 'host',
    ),
  )
  const disconnected = ref(false)
  const ended = ref(false)
  const needsGesture = ref(false)
  const busy = ref(false)
  let stream: EventSource | undefined
  let tickTimer: ReturnType<typeof setInterval> | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  let pulseId: string | undefined
  let connectionId = entry.connectionId
  let sequence = 0
  let lastPulseAt = 0
  let attemptStartedAt = 0
  let opened = false
  let lastPresence = 0
  let lostSince: number | undefined
  let clock: { rtt: number, offset: number } | undefined
  let clockRun = 0
  let presenceRequest: Promise<void> | undefined
  let reportPending = false
  let catchingUp = false
  let hidden = false
  let nativeHidden = false
  let visibilityEpoch = 0
  let attached: RoomMedia | undefined
  let clockDeadline: number | undefined
  let clockPausedAt: number | undefined
  let sampledAt = 0
  let lastCorrectionAt = -Infinity
  let rateUntil = 0
  let largeSamples = 0
  let seekingTo: number | undefined
  let seekStartedAt = 0
  let seekRun = 0
  let seekLatencyMs = 300
  let projectedUntil = 0
  let observed: number | undefined
  let sampledPosition: number | undefined
  let prepareKey: string | undefined
  let prepared = false
  let playing = false
  let launching = false
  let launchRun = 0
  let latestPlay = 0
  let buffering = false
  let correctionFailures = 0

  function accept(value: unknown) {
    if (
      !validRoomSnapshot(value, binding.roomEpoch)
      || value.stateVersion < snapshot.value.stateVersion
    ) {
      return
    }
    const previous = snapshot.value
    if (
      previous.preparationGeneration !== value.preparationGeneration
      && Math.abs(
        value.anchorPositionSec
        - roomPosition(previous, value.anchorServerTimeMs),
      ) > PREPARATION_TOLERANCE_SEC
    ) {
      observed = undefined
      sampledPosition = undefined
    }
    snapshot.value = value
    const self = value.members.find(
      member => member.memberId === binding.memberId,
    )
    if (self?.status === 'catchingUp' || self?.status === 'disconnected')
      prepared = false
    if (
      value.phase === 'closed'
      || !value.members.some(member => member.memberId === binding.memberId)
    ) {
      end()
    }
  }

  function end() {
    if (stopped)
      return
    ended.value = true
    pause()
    stop()
  }

  function setRate(element: HTMLVideoElement, rate: number) {
    if (element.playbackRate !== rate)
      element.playbackRate = rate
  }

  function pause(element = media()?.element) {
    launchRun++
    launching = false
    if (element) {
      setRate(element, 1)
      if (!element.paused)
        element.pause()
    }
    playing = false
    buffering = false
    sampledPosition = undefined
    rateUntil = 0
    largeSamples = 0
  }

  function stop() {
    stopped = true
    clockRun++
    stream?.close()
    stream = undefined
    clearTimeout(retryTimer)
    clearInterval(tickTimer)
  }

  function leave() {
    if (!stopped) {
      void api.watchTogether
        .postWatchTogetherLeave({ binding })
        .catch(() => {})
    }
    end()
    if (watchTogetherEntry.value?.binding.memberId === binding.memberId) {
      watchTogetherEntry.value = undefined
      watchTogetherInvitation.value = undefined
    }
  }

  function sameMedia(a: RoomMedia | undefined, b: RoomMedia | undefined) {
    return a?.element === b?.element && a?.generation === b?.generation
  }

  function mediaChanged(input = media()) {
    if (sameMedia(attached, input))
      return
    pause(attached?.element ?? input?.element)
    attached = input
    seekRun++
    prepareKey = undefined
    prepared = false
    seekingTo = undefined
    projectedUntil = 0
    observed = undefined
    lastCorrectionAt = -Infinity
    seekLatencyMs = 300
    correctionFailures = 0
    clockDeadline = undefined
    clockPausedAt = undefined
  }

  function unavailable() {
    if (stopped)
      return
    leave()
    onUnavailable()
  }

  async function measureClock(probes: number) {
    const run = ++clockRun
    const samples = []
    for (let index = 0; index < probes; index++) {
      if (stopped || run !== clockRun)
        return
      const t0 = performance.now()
      const answer = await api.watchTogether
        .postWatchTogetherClock({ binding })
        .catch(() => undefined)
      if (!answer || answer.roomEpoch !== binding.roomEpoch)
        continue
      const sample = roomClockSample(
        t0,
        answer.t1,
        answer.t2,
        performance.now(),
      )
      if (sample)
        samples.push(sample)
    }
    const selected = samples
      .sort((a, b) => a.rtt - b.rtt)
      .slice(0, 3)
      .sort((a, b) => a.offset - b.offset)
    if (run === clockRun && selected.length)
      clock = selected[Math.floor(selected.length / 2)]
  }

  function reconnect() {
    if (stopped)
      return
    if (lostSince === undefined)
      lostSince = performance.now()
    disconnected.value = true
    pause()
    stream?.close()
    stream = undefined
    clock = undefined
    prepared = false
    clearTimeout(retryTimer)
    if (performance.now() - lostSince >= 30_000) {
      end()
      return
    }
    void presence()
    retryTimer = setTimeout(connect, 750 + Math.random() * 500)
  }

  function presence() {
    if (stopped)
      return
    presenceRequest ??= readPresence().finally(() => {
      presenceRequest = undefined
    })
    return presenceRequest
  }

  async function confirmActive() {
    // The pending response may describe the room before the media failure.
    if (presenceRequest)
      await presenceRequest
    await presence()
    return !stopped
  }

  async function readPresence() {
    try {
      const state = await api.watchTogether.postWatchTogetherStatus({
        binding,
        pulseId,
      })
      if (stopped)
        return
      pending.value = state.pending
      accept(state.snapshot)
      if (
        !stopped
        && !disconnected.value
        && snapshot.value.members.find(
          member => member.memberId === binding.memberId,
        )?.status === 'disconnected'
      ) {
        reconnect()
      }
    }
    catch (error) {
      const status = getErrorStatus(error)
      if (!stopped && (status === 401 || status === 403 || status === 404)) {
        end()
      }
      else if (
        !stopped
        && !disconnected.value
        && performance.now() - lastPulseAt >= 12_000
      ) {
        reconnect()
      }
    }
  }

  function connect() {
    if (stopped)
      return
    const { roomEpoch, memberId, instanceId } = binding
    attemptStartedAt = performance.now()
    opened = false
    pulseId = undefined
    const source = new EventSource(
      `/api/watch-together/${roomEpoch}/${memberId}/events?instanceId=${encodeURIComponent(instanceId)}`,
    )
    stream = source
    const parse = (message: MessageEvent): unknown => {
      try {
        return JSON.parse(message.data)
      }
      catch {
        return undefined
      }
    }
    source.addEventListener('snapshot', (message) => {
      if (stream !== source)
        return
      const value = parse(message as MessageEvent)
      if (!validRoomSnapshot(value, binding.roomEpoch))
        return
      const connection = (value as RoomSnapshot & { connectionId?: string })
        .connectionId
      if (typeof connection !== 'string')
        return
      if (connectionId !== connection) {
        connectionId = connection
        pulseId = undefined
        prepared = false
      }
      accept(value)
      opened = true
      lastPulseAt = performance.now()
      const wasDisconnected = disconnected.value
      disconnected.value = false
      lostSince = undefined
      if (wasDisconnected || !clock)
        void measureClock(5)
      void presence()
    })
    source.addEventListener('pulse', (message) => {
      if (stream !== source)
        return
      const value = parse(message as MessageEvent) as
        { roomEpoch?: string, pulseId?: string } | undefined
      if (
        value?.roomEpoch !== binding.roomEpoch
        || typeof value.pulseId !== 'string'
      ) {
        return
      }
      pulseId = value.pulseId
      lastPulseAt = performance.now()
      void presence()
      if (clock)
        void measureClock(1)
      else void measureClock(5)
    })
    source.onerror = () => {
      if (stream === source)
        reconnect()
    }
  }

  async function command(
    action: 'play' | 'pause' | 'seek',
    positionSec?: number,
  ) {
    if (!host.value || disconnected.value || busy.value || stopped)
      return
    busy.value = true
    try {
      const request = {
        binding,
        commandId: roomCommandId(),
        controlVersion: snapshot.value.controlVersion,
      }
      const result = await api.watchTogether.postWatchTogetherCommand(
        action === 'seek'
          ? {
              ...request,
              action,
              positionSec: positionSec ?? snapshot.value.anchorPositionSec,
            }
          : { ...request, action },
      )
      if (result.kind === 'conflict')
        accept(result.snapshot)
    }
    catch {
      await presence()
    }
    finally {
      busy.value = false
    }
  }

  function isHidden(input = media()) {
    return (
      document.hidden
      || (input?.native ? !input.native.foreground : nativeHidden)
    )
  }

  function report(
    status: 'ready' | 'buffering' | 'catchingUp',
    input: RoomMedia,
  ) {
    if (status === 'catchingUp')
      catchingUp = true
    if (reportPending || stopped || disconnected.value)
      return false
    const rtt = clock?.rtt
    if (
      status === 'ready'
      && (rtt === undefined || hidden || isHidden(input) || catchingUp)
    ) {
      return false
    }
    const epoch = visibilityEpoch
    const reportedSeek = seekRun
    const generation = snapshot.value.preparationGeneration
    reportPending = true
    if (status === 'catchingUp')
      catchingUp = false
    const connection = connectionId
    const base = {
      binding,
      connectionId: connection,
      mediaGeneration: input.generation,
      preparationGeneration: generation,
      sequence: ++sequence,
    }
    void api.watchTogether
      .postWatchTogetherReport(
        status === 'ready'
          ? {
              ...base,
              status,
              actualPositionSec: input.sourceTime(
                input.native?.time ?? input.element.currentTime,
              ),
              hasUsableBuffer:
                input.element.readyState >= input.element.HAVE_FUTURE_DATA,
              canPlay: !needsGesture.value,
              rttMs: rtt!,
            }
          : { ...base, status },
      )
      .then((result) => {
        if (
          !stopped
          && !disconnected.value
          && !hidden
          && !isHidden()
          && epoch === visibilityEpoch
          && reportedSeek === seekRun
          && connection === connectionId
          && generation === snapshot.value.preparationGeneration
          && sameMedia(media(), input)
          && result.accepted
          && status === 'ready'
        ) {
          prepared = true
        }
      })
      .catch(() => {})
      .finally(() => {
        reportPending = false
        flushCatchingUp()
      })
    return true
  }

  function flushCatchingUp(input = media()) {
    if (catchingUp && input)
      report('catchingUp', input)
  }

  function seek(input: RoomMedia, target: number) {
    setRate(input.element, 1)
    seekRun++
    observed = undefined
    onSeek()
    seekingTo = target
    seekStartedAt = performance.now()
    sampledPosition = undefined
    input.element.currentTime = input.mediaTime(target)
  }

  function launch(input: RoomMedia, gesture = false) {
    if (
      hidden
      || isHidden(input)
      || stopped
      || disconnected.value
      || launching
      || needsGesture.value
    ) {
      return
    }
    launching = true
    const run = ++launchRun
    latestPlay = run
    const epoch = visibilityEpoch
    const control = snapshot.value.controlVersion
    const preparation = snapshot.value.preparationGeneration
    const current = () =>
      run === launchRun
      && !stopped
      && !disconnected.value
      && !hidden
      && !isHidden()
      && epoch === visibilityEpoch
      && (gesture || snapshot.value.controlVersion === control)
      && (gesture || snapshot.value.preparationGeneration === preparation)
      && sameMedia(input, media())

    // Call play in the viewer gesture when unlocking autoplay.
    void Promise.resolve(input.element.play())
      .then(() => {
        if (current() && !gesture) {
          playing = true
        }
        else if (
          latestPlay === run
          && sameMedia(input, media())
          && !input.element.paused
        ) {
          input.element.pause()
        }
      })
      .catch((error: unknown) => {
        if (
          current()
          && (gesture
            || (error instanceof Error && error.name === 'NotAllowedError'))
        ) {
          needsGesture.value = true
          prepared = false
          report('catchingUp', input)
        }
      })
      .finally(() => {
        if (run === launchRun)
          launching = false
      })
  }

  function enablePlayback() {
    const input = media()
    if (
      !input
      || !needsGesture.value
      || hidden
      || isHidden(input)
      || stopped
      || disconnected.value
      || launching
    ) {
      return
    }
    needsGesture.value = false
    launch(input, true)
  }

  function tick() {
    if (stopped)
      return
    const now = performance.now()
    const input = media()
    mediaChanged(input)
    visibilityChanged(input?.native)
    if (
      !input
      || input.clockReady
      || input.element.readyState < input.element.HAVE_METADATA
    ) {
      clockDeadline = undefined
      clockPausedAt = undefined
    }
    else if (!hidden) {
      clockDeadline ??= now + CLOCK_READY_MS
      if (now >= clockDeadline) {
        unavailable()
        return
      }
    }

    if (stream && now - (opened ? lastPulseAt : attemptStartedAt) > 12_000) {
      reconnect()
      return
    }
    if (now - lastPresence > 5000 && stream) {
      lastPresence = now
      void presence()
    }

    flushCatchingUp(input)
    if (
      !input
      || !input.clockReady
      || !clock
      || hidden
      || disconnected.value
      || catchingUp
      || input.native === null
    ) {
      return
    }

    const current = snapshot.value
    const element = input.element
    const key = `${current.preparationGeneration}:${input.generation}`
    if (prepareKey !== key) {
      prepareKey = key
      prepared = false
      seekingTo = undefined
      projectedUntil = 0
      pause()
    }
    if (element.readyState < element.HAVE_METADATA || element.seeking)
      return

    const serverTime = now + clock.offset
    const target = roomPosition(current, serverTime)
    const mediaPosition = input.native?.time ?? element.currentTime
    const actual = input.sourceTime(mediaPosition)
    // sourceTime clamps preroll to zero. Readiness still requires the source frame.
    const error
      = mediaPosition < input.mediaTime(0)
        ? input.mediaTime(target) - mediaPosition
        : target - actual
    if (
      !prepared
      && input.nativeSeekLimit !== undefined
      && target - input.nativeSeekLimit > PREPARATION_TOLERANCE_SEC
    ) {
      unavailable()
      return
    }
    if (seekingTo !== undefined) {
      if (element.readyState < element.HAVE_FUTURE_DATA)
        return
      seekLatencyMs = Math.max(100, Math.min(8000, now - seekStartedAt))
      seekingTo = undefined
    }
    if (!prepared) {
      if (Math.abs(error) > PREPARATION_TOLERANCE_SEC) {
        if (now - lastCorrectionAt < 500)
          return
        // A paused late join needs time to load the target. Seek slightly ahead
        // of the moving anchor, then wait for it instead of seeking backwards.
        if (
          current.phase === 'playing'
          && error < 0
          && now < projectedUntil
          && Math.abs(error) <= (seekLatencyMs + 500) / 1000
        ) {
          return
        }
        lastCorrectionAt = now
        const lead
          = current.phase === 'playing' ? (seekLatencyMs + 150) / 1000 : 0
        projectedUntil = now + lead * 1000 + 500
        seek(input, Math.min(current.durationSec, target + lead))
        return
      }
      if (
        !needsGesture.value
        && element.readyState >= element.HAVE_FUTURE_DATA
      ) {
        const frameTime = input.native?.frameTime
        if (
          frameTime != null
          && Math.abs(frameTime - mediaPosition) > NATIVE_FRAME_TOLERANCE_SEC
        ) {
          unavailable()
        }
        else {
          report('ready', input)
        }
      }
      return
    }
    if (
      current.phase !== 'playing'
      || serverTime < current.anchorServerTimeMs
    ) {
      if (playing || !element.paused)
        pause()
      return
    }
    if (element.ended)
      return
    if (element.paused) {
      launch(input)
      return
    }
    if (element.readyState < element.HAVE_FUTURE_DATA) {
      if (!buffering)
        buffering = report('buffering', input)
      return
    }
    if (buffering) {
      buffering = false
      prepared = false
      return
    }
    if (now - sampledAt < 500)
      return
    sampledAt = now
    if (
      !element.paused
      && !element.ended
      && (!input.native || (input.native.playing && input.native.foreground))
    ) {
      if (sampledPosition !== undefined && actual > sampledPosition)
        observed = Math.min(actual, current.durationSec)
      sampledPosition = actual
    }
    else {
      sampledPosition = undefined
    }

    // On webOS, restarting the decoder can cost more than a small stable drift.
    const threshold = input.webosMse
      ? WEBOS_CORRECTION_TOLERANCE_SEC
      : input.seekOnly
        ? 0.45
        : 0.35
    if (Math.abs(error) < threshold) {
      largeSamples = 0
      correctionFailures = 0
      if (Math.abs(error) <= 0.2 || now >= rateUntil) {
        setRate(element, 1)
        rateUntil = 0
      }
      return
    }
    if (++largeSamples < 3)
      return
    if (!input.seekOnly && Math.abs(error) <= 0.75 && !rateUntil) {
      rateUntil = now + 8000
      setRate(element, error > 0 ? 1.05 : 0.95)
      return
    }
    if (!input.seekOnly && Math.abs(error) <= 0.75 && now < rateUntil)
      return
    if (now - lastCorrectionAt >= 5000) {
      lastCorrectionAt = now
      largeSamples = 0
      rateUntil = 0
      const lead = input.webosMse
        ? Math.min(1, (seekLatencyMs + WEBOS_DECODER_RESUME_MS) / 1000)
        : 0
      seek(input, Math.min(current.durationSec, target + lead))
      if (++correctionFailures >= 2) {
        correctionFailures = 0
        prepared = false
        pause()
        report('catchingUp', input)
      }
    }
  }

  function visibilityChanged(native = media()?.native) {
    if (stopped)
      return
    if (native)
      nativeHidden = !native.foreground
    const nextHidden = document.hidden || nativeHidden
    if (hidden === nextHidden)
      return

    hidden = nextHidden
    if (hidden)
      onBackground?.()
    visibilityEpoch++
    clockRun++
    clock = undefined
    prepared = false
    if (hidden) {
      if (clockDeadline !== undefined)
        clockPausedAt = performance.now()
      pause()
      catchingUp = true
      flushCatchingUp()
    }
    else {
      const now = performance.now()
      if (clockDeadline !== undefined && clockPausedAt !== undefined)
        clockDeadline += now - clockPausedAt
      clockPausedAt = undefined
      if (stream && now - (opened ? lastPulseAt : attemptStartedAt) > 12_000) {
        reconnect()
        return
      }
      void presence()
      if (!disconnected.value)
        void measureClock(5)
    }
  }

  function start() {
    lastPulseAt = performance.now()
    connect()
    visibilityChanged()
    tickTimer = setInterval(tick, 100)
  }

  onScopeDispose(leave)
  return {
    snapshot,
    pending,
    host,
    disconnected,
    needsGesture,
    busy,
    ended,
    start,
    visibilityChanged,
    isHidden,
    mediaChanged,
    unavailable,
    leave,
    command,
    presence,
    confirmActive,
    enablePlayback,
    observedPosition: () => observed,
    canCheckpoint: () => {
      const input = media()
      return (
        observed !== undefined
        && seekingTo === undefined
        && !!input?.clockReady
        && !input.element.seeking
        && sameMedia(input, attached)
      )
    },
  }
}

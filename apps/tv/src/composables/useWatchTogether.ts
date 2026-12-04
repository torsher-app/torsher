import { getErrorStatus } from '@torsher/api-client'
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
}

export function useWatchTogether(
  entry: RoomEntry,
  media: () => RoomMedia | undefined,
  onSeek: () => void,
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
  const clockSamples: { rtt: number, offset: number }[] = []
  let clockRun = 0
  let refreshing = false
  let reportPending = false
  let sampledAt = 0
  let lastCorrectionAt = -Infinity
  let rateUntil = 0
  let largeSamples = 0
  let seekingTo: number | undefined
  let seekStartedAt = 0
  let seekLatencyMs = 300
  let projectedUntil = 0
  let observed: number | undefined
  let sampledPosition: number | undefined
  let prepareKey: string | undefined
  let prepared = false
  let playing = false
  let launching = false
  let launchRun = 0
  let buffering = false
  let correctionFailures = 0

  function accept(value: unknown) {
    if (
      !validRoomSnapshot(value, binding.roomEpoch)
      || value.stateVersion < snapshot.value.stateVersion
    ) {
      return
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
    ended.value = true
    pause()
    stop()
  }

  function pause() {
    launchRun++
    launching = false
    const element = media()?.element
    if (element) {
      element.playbackRate = 1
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
    clockSamples.length = 0
    prepared = false
    clearTimeout(retryTimer)
    if (performance.now() - lostSince >= 30_000) {
      end()
      return
    }
    void presence()
    retryTimer = setTimeout(connect, 750 + Math.random() * 500)
  }

  async function presence() {
    if (stopped || refreshing)
      return
    refreshing = true
    try {
      const state = await api.watchTogether.postWatchTogetherStatus({
        binding,
        pulseId,
      })
      if (stopped)
        return
      pending.value = state.pending
      accept(state.snapshot)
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
    finally {
      refreshing = false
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

  function report(
    status: 'ready' | 'buffering' | 'catchingUp',
    input: RoomMedia,
  ) {
    if (reportPending || !clock || stopped)
      return false
    const time = clock
    const generation = snapshot.value.preparationGeneration
    reportPending = true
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
              actualPositionSec: input.sourceTime(input.element.currentTime),
              hasUsableBuffer:
                input.element.readyState >= input.element.HAVE_FUTURE_DATA,
              canPlay: !needsGesture.value,
              rttMs: time.rtt,
            }
          : { ...base, status },
      )
      .then((result) => {
        if (
          connection === connectionId
          && generation === snapshot.value.preparationGeneration
          && media()?.generation === input.generation
          && result.accepted
          && status === 'ready'
        ) {
          prepared = true
        }
      })
      .catch(() => {})
      .finally(() => {
        reportPending = false
      })
    return true
  }

  function seek(input: RoomMedia, target: number) {
    input.element.playbackRate = 1
    onSeek()
    seekingTo = target
    seekStartedAt = performance.now()
    sampledPosition = undefined
    input.element.currentTime = input.mediaTime(target)
  }

  function launch(input: RoomMedia) {
    if (launching || needsGesture.value)
      return
    launching = true
    const run = ++launchRun
    const currentControl = snapshot.value.controlVersion
    const currentPreparation = snapshot.value.preparationGeneration
    const current = () =>
      run === launchRun
      && !stopped
      && !disconnected.value
      && snapshot.value.controlVersion === currentControl
      && snapshot.value.preparationGeneration === currentPreparation
      && !document.hidden
      && input.generation === media()?.generation
      && input.element === media()?.element
    const result = input.element.play()
    void Promise.resolve(result)
      .then(() => {
        if (current()) {
          playing = true
        }
        else if (
          snapshot.value.phase !== 'playing'
          || document.hidden
          || stopped
          || disconnected.value
        ) {
          input.element.pause()
        }
      })
      .catch((error: unknown) => {
        if (
          current()
          && error instanceof Error
          && error.name === 'NotAllowedError'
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
    if (!input || !needsGesture.value || stopped)
      return
    needsGesture.value = false
    // Start the media element in the viewer gesture, then re-enter the clock.
    void Promise.resolve(input.element.play())
      .then(() => {
        input.element.pause()
      })
      .catch(() => {
        needsGesture.value = true
      })
  }

  function tick() {
    if (stopped)
      return
    const now = performance.now()
    if (stream && now - (opened ? lastPulseAt : attemptStartedAt) > 12_000) {
      reconnect()
      return
    }
    if (now - lastPresence > 5000 && stream) {
      lastPresence = now
      void presence()
    }

    const input = media()
    if (!input || !input.clockReady || !clock || disconnected.value)
      return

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
    if (document.hidden) {
      if (prepared || playing) {
        pause()
        prepared = false
        report('catchingUp', input)
      }
      return
    }
    if (element.readyState < element.HAVE_METADATA || element.seeking)
      return

    const serverTime = now + clock.offset
    const target = roomPosition(current, serverTime)
    const actual = input.sourceTime(element.currentTime)
    const error = target - actual
    if (seekingTo !== undefined) {
      if (element.readyState < element.HAVE_FUTURE_DATA)
        return
      seekLatencyMs = Math.max(100, Math.min(8000, now - seekStartedAt))
      seekingTo = undefined
    }
    if (!prepared) {
      if (Math.abs(error) > 0.28) {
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
      if (!needsGesture.value && element.readyState >= element.HAVE_FUTURE_DATA)
        report('ready', input)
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
    if (element.paused && !element.ended) {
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
    if (!element.paused && !element.ended) {
      if (sampledPosition !== undefined && actual > sampledPosition)
        observed = actual
      sampledPosition = actual
    }

    const threshold = input.seekOnly ? 0.45 : 0.35
    if (Math.abs(error) < threshold) {
      largeSamples = 0
      correctionFailures = 0
      if (Math.abs(error) <= 0.2 || now >= rateUntil) {
        element.playbackRate = 1
        rateUntil = 0
      }
      return
    }
    if (++largeSamples < 3)
      return
    if (!input.seekOnly && Math.abs(error) <= 0.75 && !rateUntil) {
      rateUntil = now + 8000
      element.playbackRate = error > 0 ? 1.05 : 0.95
      return
    }
    if (!input.seekOnly && Math.abs(error) <= 0.75 && now < rateUntil)
      return
    if (now - lastCorrectionAt >= 5000) {
      lastCorrectionAt = now
      largeSamples = 0
      rateUntil = 0
      seek(input, target)
      if (++correctionFailures >= 2) {
        correctionFailures = 0
        prepared = false
        pause()
        report('catchingUp', input)
      }
    }
  }

  function visibilityChanged() {
    if (stopped)
      return
    if (document.hidden) {
      const input = media()
      if (input)
        report('catchingUp', input)
      prepared = false
      pause()
    }
    else if (!disconnected.value) {
      clockSamples.length = 0
      clock = undefined
      void measureClock(5)
    }
  }

  function start() {
    lastPulseAt = performance.now()
    connect()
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
    leave,
    command,
    presence,
    enablePlayback,
    observedPosition: () => observed,
    canCheckpoint: () =>
      observed !== undefined && seekingTo === undefined && prepared,
  }
}

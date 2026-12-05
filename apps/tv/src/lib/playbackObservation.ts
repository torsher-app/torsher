import { createApiClient, getErrorStatus } from '@torsher/api-client'
import type {
  Playback,
  PlaybackObservationInput,
  PlaybackObservationResponse,
} from '@torsher/api-client'
import { mineRequestId } from './minePersonal.ts'

const REPORT_MS = 15_000
const SEND_TIMEOUT_MS = 4_000
const HANDOFF_MS = 45_000

// Reporting must not sign out an active viewer or affect the player on older servers.
const api = createApiClient({
  getErrorMode: () => 'silent',
  shouldRefreshSession: () => false,
  onSessionExpired: () => {},
  onError: () => {},
  onFatal: () => {},
})

type Report = PlaybackObservationInput
type Send = (
  streamId: string,
  report: Report,
  signal: AbortSignal,
) => Promise<PlaybackObservationResponse>
type Terminal = 'user_exit' | 'replaced' | 'error' | 'completed'
interface Transport {
  streamId: string
  generation: string
}

const sendReport: Send = (id, report, signal) =>
  api.playback.postPlaybackObservation(id, report, { signal })

export function playbackObservation(
  currentViewer: () => boolean,
  send: Send = sendReport,
  now = () => performance.now(),
) {
  const playerId = mineRequestId()
  let sequence = 0
  let transport: Transport | undefined
  let logical: { transport: Transport, id: string } | undefined
  let attempted: Transport | undefined
  let lastAt = -Infinity
  let phase: 'playing' | 'paused' | undefined
  let baseline: number | undefined
  let pauseIntent = false
  let paused = false
  let inFlight = false
  let pending: 'playing' | 'paused' | undefined
  let completed = 0

  function discontinuity() {
    baseline = undefined
  }

  function suspend() {
    discontinuity()
    pauseIntent = false
    paused = false
    pending = undefined
  }

  function begin(
    playback: Pick<Playback, 'sessionId' | 'observationGeneration'>,
  ) {
    transport = playback.observationGeneration
      ? {
          streamId: playback.sessionId,
          generation: playback.observationGeneration,
        }
      : undefined
    phase = undefined
    suspend()
  }

  function request(
    target: Transport,
    input: Pick<Report, 'state' | 'reason' | 'previousSessionId'>,
  ) {
    const abort = new AbortController()
    const timeout = setTimeout(() => abort.abort(), SEND_TIMEOUT_MS)
    const order = ++sequence
    return send(
      target.streamId,
      { ...input, generation: target.generation, playerId, sequence: order },
      abort.signal,
    ).finally(() => clearTimeout(timeout))
  }

  function flush() {
    if (inFlight || !pending || !transport || !currentViewer())
      return

    const target = transport
    const state = pending
    const terminal = completed
    pending = undefined
    attempted = target
    lastAt = now()
    inFlight = true
    void request(target, {
      state,
      ...(logical?.transport !== target && { previousSessionId: logical?.id }),
    })
      .then((response) => {
        if (completed !== terminal || !currentViewer())
          return

        if (response.renewGeneration && transport === target) {
          transport = {
            streamId: target.streamId,
            generation: response.renewGeneration,
          }
          if (logical?.transport === target)
            logical = undefined
          phase = undefined
          suspend()
        }
        else if (response.sessionId) {
          logical = { transport: target, id: response.sessionId }
        }
      })
      .catch((error: unknown) => {
        if (
          transport === target
          && [401, 403, 404].includes(getErrorStatus(error) ?? 0)
        ) {
          transport = undefined
          suspend()
        }
      })
      .finally(() => {
        inFlight = false
        flush()
      })
  }

  function observe(state: 'playing' | 'paused') {
    if (
      !transport
      || !currentViewer()
      || (phase === state && now() - lastAt < REPORT_MS)
    ) {
      return
    }

    phase = state
    pending = state
    flush()
  }

  function motion(position: number) {
    if (!transport || !currentViewer() || !Number.isFinite(position))
      return

    const previous = baseline
    baseline = position
    if (previous !== undefined && position > previous) {
      paused = false
      pauseIntent = false
      observe('playing')
    }
  }

  function requestPause() {
    pauseIntent = true
  }

  function confirmPause() {
    if (!pauseIntent)
      return

    pauseIntent = false
    paused = true
    discontinuity()
    observe('paused')
  }

  function tickPaused() {
    if (paused)
      observe('paused')
  }

  function end(reason: Terminal) {
    // When the handoff is in flight, finish whichever stream the server still
    // associates with this logical view. A superseded transport is ignored.
    const targets = new Set([attempted, logical?.transport])
    const finished = reason === 'completed'
    completed++
    attempted = undefined
    logical = undefined
    phase = undefined
    suspend()
    if (!currentViewer())
      return

    for (const target of targets) {
      if (!target)
        continue
      void request(target, {
        state: finished ? 'completed' : 'stopped',
        ...(!finished && { reason }),
      }).catch(() => {})
    }
  }

  function canHandoff() {
    return currentViewer() && !!(attempted || logical)
  }

  return {
    begin,
    motion,
    discontinuity,
    suspend,
    requestPause,
    confirmPause,
    tickPaused,
    end,
    canHandoff,
  }
}

type Observation = ReturnType<typeof playbackObservation>
let handoff:
  | { ticket: string, scope: string, observation: Observation, until: number }
  | undefined

export function stagePlaybackObservation(
  scope: string,
  observation: Observation,
) {
  if (!observation.canHandoff())
    return undefined

  const ticket = mineRequestId()
  handoff = { ticket, scope, observation, until: Date.now() + HANDOFF_MS }
  return ticket
}

export function takePlaybackObservation(
  ticket: unknown,
  scope: string | undefined,
) {
  const current = handoff
  if (!current || (current.until > Date.now() && current.ticket !== ticket))
    return undefined

  handoff = undefined
  if (
    current.ticket === ticket
    && current.scope === scope
    && current.until > Date.now()
  ) {
    return current.observation
  }
}

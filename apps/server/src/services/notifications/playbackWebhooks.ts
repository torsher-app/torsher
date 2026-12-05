import type { NotificationChannel } from '../../db/schema.ts'
import { randomUUID } from 'node:crypto'
import { getDb } from '../../db/index.ts'
import { logFor } from '../logs/index.ts'
import {
  TrustedHttpError,
  trustedHttpRequest,
  trustedUrl,
} from '../net/trustedHttp.ts'
import { errorOfStatus } from './channels/http.ts'
import {
  isPlaybackWebhook,
  playbackWebhookCanEnable,
  playbackWebhookDevice,
  playbackWebhookUrl,
} from './channels/playbackConfig.ts'
import {
  getChannel,
  holdPlaybackWebhookAddress,
  listChannels,
  recordDelivery,
} from './channels/store.ts'
import { DeliveryError } from './channels/types.ts'

export interface PlaybackWebhookEvent {
  version: 1
  event:
    | 'playback.started'
    | 'playback.paused'
    | 'playback.resumed'
    | 'playback.stopped'
    | 'playback.completed'
    | 'playback.state'
  eventId: string
  occurredAt: string
  deviceId: string
  sessionId?: string
  reason?: 'user_exit' | 'replaced' | 'error' | 'timeout'
  state: { playing: boolean, validUntil: string | null }
}

const HTTP_TIMEOUT_MS = 3_000
const MAX_PENDING = 32
const MAX_CONCURRENT = 4
const MAX_EVENT_AGE_MS = 30_000

interface Destination {
  id: string
  deviceId: string
  revision: string
  pending: PlaybackWebhookEvent[]
  inFlight?: AbortController
  dropped: number
}

interface DestinationAddress {
  url: string
  lanAddresses: string[]
}

function addressOf(channel: NotificationChannel): DestinationAddress {
  try {
    const url = playbackWebhookUrl(undefined, channel)
    const { lanAddresses } = channel.config
    if (
      url
      && Array.isArray(lanAddresses)
      && lanAddresses.every(address => typeof address === 'string')
    ) {
      return { url, lanAddresses }
    }
  }
  catch {
    // Decryption errors and malformed URLs can contain the endpoint.
  }

  throw new DeliveryError(
    'invalid_config',
    'Invalid playback webhook settings',
  )
}

async function postPlaybackWebhook(
  address: DestinationAddress,
  event:
    | PlaybackWebhookEvent
    | {
      version: 1
      event: 'webhook.test'
      eventId: string
      occurredAt: string
    },
  signal?: AbortSignal,
) {
  const deadline = AbortSignal.timeout(HTTP_TIMEOUT_MS)
  let request: Awaited<ReturnType<typeof trustedHttpRequest>> | undefined
  try {
    const url = trustedUrl(address.url)
    request = await trustedHttpRequest(
      url,
      { origin: url.origin, lanAddresses: address.lanAddresses },
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      },
    )
    if (!request.response.ok)
      throw errorOfStatus(request.response)

    return request.response.status
  }
  catch (error) {
    if (error instanceof DeliveryError)
      throw error
    if (
      error instanceof TrustedHttpError
      && [
        'address_changed',
        'needs_confirmation',
        'blocked_address',
        'unsupported_route',
      ].includes(error.kind)
    ) {
      throw new DeliveryError(
        'address_changed',
        'Playback webhook address requires verification',
      )
    }
    throw new DeliveryError('unavailable', 'Playback webhook is unreachable')
  }
  finally {
    await request?.close()
  }
}

function testMessage() {
  return {
    version: 1,
    event: 'webhook.test',
    eventId: randomUUID(),
    occurredAt: new Date().toISOString(),
  } as const
}

export function testPlaybackWebhook(address: DestinationAddress) {
  return postPlaybackWebhook(address, testMessage())
}

export async function testSavedPlaybackWebhook(channel: NotificationChannel) {
  if (!playbackWebhookCanEnable(channel)) {
    throw new DeliveryError(
      'address_changed',
      'Playback webhook address requires verification',
    )
  }

  const revision = String(channel.config.revision)
  try {
    const status = await testPlaybackWebhook(addressOf(channel))
    if (getChannel(channel.id)?.config.revision === revision)
      recordDelivery(channel.id, { ok: true })
    return status
  }
  catch (error) {
    if (
      error instanceof DeliveryError
      && error.kind === 'address_changed'
      && holdPlaybackWebhookAddress(channel.id, revision)
    ) {
      refreshPlaybackWebhooks()
    }
    throw error
  }
}

function fresh(event: PlaybackWebhookEvent, now: number) {
  return (
    Date.parse(event.occurredAt) >= now - MAX_EVENT_AGE_MS
    && (!event.state.playing
      || (event.state.validUntil && Date.parse(event.state.validUntil) > now))
  )
}

class PlaybackWebhookDeliveries {
  private readonly destinations = new Map<string, Destination>()
  readonly deviceEpochs = new Map<string, string>()
  private readonly busyIds = new Set<string>()
  private scheduled = false
  private closed = false

  refresh() {
    const next = new Map<string, Destination>()
    const devices = new Set<string>()
    for (const channel of listChannels()) {
      if (
        !channel.enabled
        || !isPlaybackWebhook(channel)
        || !playbackWebhookCanEnable(channel)
      ) {
        continue
      }

      const deviceId = playbackWebhookDevice(channel)!
      const revision = channel.config.revision as string
      const old = this.destinations.get(channel.id)
      next.set(
        channel.id,
        old?.revision === revision
          ? old
          : { id: channel.id, deviceId, revision, pending: [], dropped: 0 },
      )
      devices.add(deviceId)
    }

    for (const [id, destination] of this.destinations) {
      if (next.get(id) !== destination) {
        destination.inFlight?.abort()
        this.destinations.delete(id)
      }
    }

    for (const [id, destination] of next) {
      if (!this.destinations.has(id))
        this.destinations.set(id, destination)
    }

    for (const device of this.deviceEpochs.keys()) {
      if (!devices.has(device))
        this.deviceEpochs.delete(device)
    }

    for (const device of devices) {
      if (!this.deviceEpochs.has(device))
        this.deviceEpochs.set(device, randomUUID())
    }
  }

  publish(input: PlaybackWebhookEvent) {
    const event: PlaybackWebhookEvent = {
      version: 1,
      event: input.event,
      eventId: input.eventId,
      occurredAt: input.occurredAt,
      deviceId: input.deviceId,
      sessionId: input.event === 'playback.state' ? undefined : input.sessionId,
      reason: input.event === 'playback.stopped' ? input.reason : undefined,
      state: {
        playing: input.state.playing,
        validUntil: input.state.validUntil,
      },
    }
    for (const destination of this.destinations.values()) {
      if (destination.deviceId !== event.deviceId)
        continue

      if (event.event === 'playback.state') {
        const previous = destination.pending.findIndex(
          item => item.event === 'playback.state',
        )
        if (previous !== -1)
          destination.pending.splice(previous, 1)
      }

      if (destination.pending.length === MAX_PENDING) {
        destination.pending.shift()
        destination.dropped++
      }

      destination.pending.push(event)
    }

    this.schedule()
  }

  private schedule() {
    if (this.closed || this.scheduled)
      return

    this.scheduled = true
    queueMicrotask(() => {
      this.scheduled = false
      this.drain()
    })
  }

  private drain() {
    if (this.closed)
      return

    for (const destination of [...this.destinations.values()]) {
      if (this.busyIds.size >= MAX_CONCURRENT)
        break
      if (this.busyIds.has(destination.id))
        continue

      let event = destination.pending.shift()
      const now = Date.now()
      while (event && !fresh(event, now)) event = destination.pending.shift()

      if (!event)
        continue

      if (destination.dropped) {
        logFor('notifications').warn(
          { channelId: destination.id, dropped: destination.dropped },
          'Playback webhook queue was full',
        )
        destination.dropped = 0
      }

      const controller = new AbortController()
      destination.inFlight = controller
      this.busyIds.add(destination.id)
      this.destinations.delete(destination.id)
      this.destinations.set(destination.id, destination)
      void this.send(destination, event, controller.signal).finally(() => {
        destination.inFlight = undefined
        this.busyIds.delete(destination.id)
        this.schedule()
      })
    }
  }

  private current(destination: Destination) {
    return (
      !this.closed && this.destinations.get(destination.id) === destination
    )
  }

  private async send(
    destination: Destination,
    event: PlaybackWebhookEvent,
    signal: AbortSignal,
  ) {
    try {
      const row = getChannel(destination.id)
      if (
        !row?.enabled
        || row.config.revision !== destination.revision
        || !playbackWebhookCanEnable(row)
      ) {
        return
      }

      await postPlaybackWebhook(addressOf(row), event, signal)
      if (this.current(destination))
        recordDelivery(destination.id, { ok: true })
    }
    catch (error) {
      if (signal.aborted || !this.current(destination))
        return

      const kind = error instanceof DeliveryError ? error.kind : 'unavailable'
      logFor('notifications').warn(
        { channelId: destination.id, kind },
        'Playback webhook was not delivered',
      )
      try {
        if (kind === 'address_changed') {
          if (holdPlaybackWebhookAddress(destination.id, destination.revision))
            this.refresh()
        }
        else {
          recordDelivery(destination.id, { ok: false, kind })
        }
      }
      catch {
        // Shutdown or restore can close the database while a send unwinds.
      }
    }
  }

  close() {
    this.closed = true
    for (const destination of this.destinations.values())
      destination.inFlight?.abort()
    this.destinations.clear()
    this.deviceEpochs.clear()
  }
}

let active:
  | { db: ReturnType<typeof getDb>, deliveries: PlaybackWebhookDeliveries }
  | undefined

function deliveries() {
  const db = getDb()
  if (active?.db !== db) {
    active?.deliveries.close()
    const result = new PlaybackWebhookDeliveries()
    result.refresh()
    active = { db, deliveries: result }
  }

  return active.deliveries
}

export function refreshPlaybackWebhooks() {
  deliveries().refresh()
}

export function playbackWebhookEpoch(deviceId: string) {
  return deliveries().deviceEpochs.get(deviceId)
}

export function publishPlaybackWebhook(event: PlaybackWebhookEvent) {
  deliveries().publish(event)
}

export function closePlaybackWebhooks() {
  active?.deliveries.close()
  active = undefined
}

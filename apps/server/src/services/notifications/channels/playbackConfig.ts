import type { NotificationChannel } from '../../../db/schema.ts'
import { randomUUID } from 'node:crypto'
import { getDb } from '../../../db/index.ts'
import { getDevice } from '../../devices/index.ts'
import { previewTrustedAddress, trustedUrl } from '../../net/trustedHttp.ts'
import { decryptSecret } from '../../secrets/index.ts'

const CONFIRMATION_TTL_MS = 5 * 60_000
const MAX_CONFIRMATIONS = 32
export const MAX_PLAYBACK_WEBHOOKS = 8

interface Confirmation {
  url: string
  channelId?: string
  revision?: string
  lanAddresses: string[]
  expiresAt: number
}

const confirmations = new WeakMap<
  ReturnType<typeof getDb>,
  Map<string, Confirmation>
>()

function confirmationStore() {
  const db = getDb()
  let store = confirmations.get(db)

  if (!store) {
    store = new Map()
    confirmations.set(db, store)
  }

  return store
}

export function isPlaybackWebhook(row: {
  kind: string
  config: Record<string, unknown>
}) {
  return row.kind === 'webhook' && row.config.mode === 'playback'
}

export function playbackWebhookDevice(row: NotificationChannel) {
  const { deviceId } = row.config
  return isPlaybackWebhook(row) && typeof deviceId === 'string'
    ? deviceId
    : undefined
}

export function playbackWebhookCanEnable(row: NotificationChannel) {
  const deviceId = playbackWebhookDevice(row)
  return Boolean(
    deviceId
    && getDevice(deviceId)?.purpose === 'viewer'
    && row.config.approvalRequired === false
    && typeof row.config.url === 'string'
    && typeof row.config.revision === 'string'
    && Array.isArray(row.config.lanAddresses),
  )
}

export function playbackWebhookUrl(
  value: unknown,
  channel?: NotificationChannel,
) {
  if (typeof value === 'string' && value.trim())
    return trustedUrl(value.trim()).href

  return typeof channel?.config.url === 'string'
    ? trustedUrl(decryptSecret(channel.config.url)).href
    : undefined
}

export async function previewPlaybackWebhook(
  url: string,
  channel?: NotificationChannel,
) {
  const parsed = trustedUrl(url)
  const target = await previewTrustedAddress(parsed)
  const store = confirmationStore()
  const now = Date.now()
  for (const [id, entry] of store) {
    if (entry.expiresAt > now && store.size < MAX_CONFIRMATIONS)
      break
    store.delete(id)
  }

  const confirmation = randomUUID()
  const lanAddresses = target.private ? target.addresses : []
  store.set(confirmation, {
    url: parsed.href,
    channelId: channel?.id,
    revision:
      typeof channel?.config.revision === 'string'
        ? channel.config.revision
        : undefined,
    lanAddresses,
    expiresAt: now + CONFIRMATION_TTL_MS,
  })

  return { confirmation, addresses: lanAddresses }
}

export function confirmedPlaybackWebhook(
  url: string,
  confirmation: string | undefined,
  channel?: NotificationChannel,
) {
  if (!confirmation) {
    const addresses: unknown = channel?.config.lanAddresses
    return channel?.config.approvalRequired === false
      && Array.isArray(addresses)
      && addresses.every(address => typeof address === 'string')
      && url === playbackWebhookUrl(undefined, channel)
      ? (addresses as string[])
      : undefined
  }

  const entry = confirmationStore().get(confirmation)
  if (
    entry?.url === url
    && entry.expiresAt > Date.now()
    && entry.channelId === channel?.id
    && entry.revision === channel?.config.revision
  ) {
    return entry.lanAddresses
  }
  return undefined
}

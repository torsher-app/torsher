import { shallowRef } from 'vue'
import type { api } from '../api.ts'
import { isAndroidShell } from '../platform/android.ts'
import { isWebos } from '../platform/webos.ts'

export type RoomEntry = Awaited<
  ReturnType<typeof api.watchTogether.postWatchTogetherStatus>
>
export type RoomSnapshot = RoomEntry['snapshot']
export type RoomBinding = RoomEntry['binding']
export type Invitation = Awaited<
  ReturnType<typeof api.watchTogether.postWatchTogetherInvitation>
>

export const watchTogetherEntry = shallowRef<RoomEntry>()
export const watchTogetherInvitation = shallowRef<Invitation>()

export function roomSupported() {
  return (
    !__DEMO__
    && !isAndroidShell
    && !isWebos()
    && typeof EventSource !== 'undefined'
  )
}

export function inviteUrl(token: string, address: string) {
  try {
    const url = new URL(address.trim())
    if (
      (url.protocol !== 'https:' && url.protocol !== 'http:')
      || url.username
      || url.password
    ) {
      return undefined
    }
    url.search = ''
    url.hash = `/watch-together?invite=${encodeURIComponent(token)}`
    return url.href
  }
  catch {
    return undefined
  }
}

export function roomCommandId() {
  const values = crypto.getRandomValues(new Uint32Array(4))
  return Array.from(values, value =>
    value.toString(16).padStart(8, '0')).join('')
}

export function validRoomSnapshot(
  value: unknown,
  epoch: string,
): value is RoomSnapshot {
  if (!value || typeof value !== 'object')
    return false
  const snapshot = value as RoomSnapshot
  return (
    snapshot.roomEpoch === epoch
    && Number.isSafeInteger(snapshot.stateVersion)
    && Number.isSafeInteger(snapshot.controlVersion)
    && Number.isSafeInteger(snapshot.preparationGeneration)
    && Number.isFinite(snapshot.anchorPositionSec)
    && Number.isFinite(snapshot.anchorServerTimeMs)
    && Number.isFinite(snapshot.durationSec)
    && snapshot.durationSec > 0
    && ['paused', 'preparing', 'playing', 'closed'].includes(snapshot.phase)
    && Array.isArray(snapshot.members)
    && snapshot.members.length <= 4
    && snapshot.members.every(
      member =>
        member
        && typeof member.memberId === 'string'
        && (member.role === 'host' || member.role === 'participant')
        && [
          'preparing',
          'ready',
          'buffering',
          'catchingUp',
          'disconnected',
        ].includes(member.status),
    )
  )
}

export function roomPosition(snapshot: RoomSnapshot, serverTime: number) {
  const elapsed
    = snapshot.phase === 'playing'
      ? Math.max(0, serverTime - snapshot.anchorServerTimeMs) / 1000
      : 0
  return Math.max(
    0,
    Math.min(snapshot.durationSec, snapshot.anchorPositionSec + elapsed),
  )
}

export function roomClockSample(
  t0: number,
  t1: number,
  t2: number,
  t3: number,
) {
  const rtt = t3 - t0 - (t2 - t1)
  if (![t0, t1, t2, t3, rtt].every(Number.isFinite) || rtt < 0 || rtt > 2000)
    return undefined
  return { rtt, offset: (t1 - t0 + (t2 - t3)) / 2 }
}

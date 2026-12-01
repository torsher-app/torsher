import type { FastifyReply, FastifyRequest } from 'fastify'
import type { GuestSessionBinding } from './index.ts'
import {
  ACCESS_TOKEN_COOKIE,
  DEVICE_TOKEN_COOKIE,
  GUEST_TOKEN_COOKIE,
  PROFILE_COOKIE,
  REFRESH_TOKEN_COOKIE,
  sessionCookieOptions,
} from '../../config.ts'
import { requireSameOrigin } from '../../middleware/auth.ts'
import { findGuestBinding, revokeGuestDevice } from './index.ts'

declare module 'fastify' {
  interface FastifyRequest {
    guest?: GuestSessionBinding
  }
}

export function currentGuestSession(sessionId: string) {
  return findGuestBinding({ sessionId })
}

export function guestSessionOf(request: FastifyRequest) {
  const token = request.cookies[GUEST_TOKEN_COOKIE]
  const found
    = token && /^[\w-]{43}$/.test(token)
      ? findGuestBinding({ token })
      : undefined
  return found?.kind === 'jellyfin' ? undefined : found
}

export function guestSessionStillCurrent(request: FastifyRequest) {
  const binding = request.guest
  const current = binding && currentGuestSession(binding.sessionId)
  return !!current && current.profileId === binding?.profileId
}

export async function requireGuest(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  await requireSameOrigin(request, reply)
  if (reply.sent)
    return reply
  const guest = guestSessionOf(request)
  if (!guest)
    return reply.code(401).send({ message: 'guest_unauthorized' })
  request.guest = guest
  request.userId = ''
  request.deviceId = null
  request.profileId = guest.profileId
  request.profileSelected = true
}

export async function requireGuestBrowser(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  await requireGuest(request, reply)
  if (!reply.sent && request.guest?.kind !== 'browser')
    return reply.code(403).send({ message: 'guest_browser_required' })
}

const cookiePath = { path: sessionCookieOptions.path }

export function clearGuestCookie(reply: FastifyReply) {
  reply.clearCookie(GUEST_TOKEN_COOKIE, cookiePath)
}

export function revokeGuestCookie(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const oldSession = guestSessionOf(request)
  if (oldSession)
    revokeGuestDevice(oldSession.accountId, oldSession.sessionId)
  clearGuestCookie(reply)
}

export function setGuestCookie(
  request: FastifyRequest,
  reply: FastifyReply,
  issued: { token: string, row: { expiresAt: Date } },
) {
  const oldSession = guestSessionOf(request)
  if (oldSession)
    revokeGuestDevice(oldSession.accountId, oldSession.sessionId)

  for (const cookie of [
    ACCESS_TOKEN_COOKIE,
    REFRESH_TOKEN_COOKIE,
    DEVICE_TOKEN_COOKIE,
    PROFILE_COOKIE,
  ])
    reply.clearCookie(cookie, cookiePath)

  reply.setCookie(GUEST_TOKEN_COOKIE, issued.token, {
    ...sessionCookieOptions,
    expires: issued.row.expiresAt,
  })
}

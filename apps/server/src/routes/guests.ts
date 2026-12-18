import type { FastifyReply, FastifyRequest } from 'fastify'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type {
  GuestErrorKind,
  GuestSessionBinding,
} from '../services/guests/index.ts'
import type { RateLimiter } from '../utils/rateLimit.ts'
import { messageResponse, tooManyAttemptsResponse } from '../dto/common.ts'
import {
  guestAccount,
  guestAccountDeviceParams,
  guestCredentials,
  guestDeviceParams,
  guestDevices,
  guestIdParams,
  guestInvitationAccept,
  guestInvitationLink,
  guestList,
  guestMe,
  guestPairingClaim,
  guestPairingConfirm,
  guestPairingSecret,
  guestPairingStart,
  guestPolicy,
  guestResetAccept,
  guestResetLink,
} from '../dto/guests.ts'
import {
  requireOwner,
  requireSameOrigin,
  requireSameOriginRead,
} from '../middleware/auth.ts'
import { hashToken } from '../services/devices/index.ts'
import {
  clearGuestCookie,
  currentGuestSession,
  requireGuest,
  requireGuestBrowser,
  revokeGuestCookie,
  setGuestCookie,
} from '../services/guests/auth.ts'
import {
  acceptGuestInvitation,
  acceptGuestReset,
  disableGuest,
  getGuestAccount,
  GuestError,
  issueGuestInvitation,
  issueGuestReset,
  listGuestDevices,
  listGuests,
  revokeAllGuestSessions,
  revokeGuestDevice,
  revokeGuestInvitation,
  signinGuest,
  toGuestAccount,
  updateGuestPolicy,
} from '../services/guests/index.ts'
import {
  claimGuestPairing,
  confirmGuestPairing,
  confirmGuestPairingByOwner,
  startGuestPairing,
} from '../services/guests/pairing.ts'
import { getProfile } from '../services/profiles/index.ts'
import { createRateLimiter } from '../utils/rateLimit.ts'
import { normalizeUsername } from '../utils/username.ts'
import { toProfileResponse } from './profiles.ts'

const tags = ['Guests']
const errors = {
  400: messageResponse,
  401: messageResponse,
  403: messageResponse,
  404: messageResponse,
  409: messageResponse,
  429: tooManyAttemptsResponse,
  503: messageResponse,
}

const errorStatuses = {
  guest_invalid_credentials: 401,
  guest_invalid_token: 401,
  guest_username_taken: 409,
  guest_library_not_found: 400,
  guest_not_found: 404,
  guest_pairing_limit: 503,
  guest_pairing_unavailable: 404,
} satisfies Record<GuestErrorKind, number>

const minute = 60 * 1000
const signinIp = createRateLimiter({ limit: 10, windowMs: 15 * minute })
const signinName = createRateLimiter({ limit: 15, windowMs: 15 * minute })
const redeemIp = createRateLimiter({ limit: 10, windowMs: 15 * minute })
const redeemToken = createRateLimiter({ limit: 6, windowMs: 15 * minute })
const pairStart = createRateLimiter({ limit: 10, windowMs: minute })
const pairPoll = createRateLimiter({ limit: 120, windowMs: minute })
const pairConfirmIp = createRateLimiter({ limit: 30, windowMs: 10 * minute })
const pairConfirmGuest = createRateLimiter({
  limit: 10,
  windowMs: 10 * minute,
})
const ownerPairConfirm = createRateLimiter({
  limit: 30,
  windowMs: 10 * minute,
})

function allowAttempt(
  reply: FastifyReply,
  limiter: RateLimiter,
  subject: string,
) {
  if (limiter.hit(subject))
    return true

  const retryAfter = limiter.retryAfter(subject)
  reply
    .header('Retry-After', String(retryAfter))
    .code(429)
    .send({ message: 'too_many_attempts', retryAfter })
  return false
}

function asMe(guest: GuestSessionBinding) {
  const account = getGuestAccount(guest.accountId)!
  return {
    id: guest.accountId,
    username: account.username,
    profileId: guest.profileId,
    profile: toProfileResponse(getProfile(guest.profileId)!),
    canRequest: guest.canRequest,
    kind: guest.kind,
  }
}

function liveGuest(request: FastifyRequest) {
  const guest = request.guest && currentGuestSession(request.guest.sessionId)
  if (!guest)
    throw new GuestError('guest_invalid_credentials')
  return guest
}

const done = { message: 'ok' }

export const guestRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', (_request, reply, next) => {
    reply.header('Cache-Control', 'no-store')
    next()
  })
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof GuestError) {
      return reply
        .code(errorStatuses[error.kind])
        .send({ message: error.kind })
    }
    throw error
  })

  app.get(
    '',
    {
      onRequest: [requireOwner, requireSameOriginRead],
      schema: {
        operationId: 'getGuests',
        tags,
        response: { 200: guestList, ...errors },
      },
    },
    async () => listGuests(),
  )

  app.post(
    '/invitations',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postGuestInvitation',
        tags,
        body: guestPolicy,
        response: { 201: guestInvitationLink, ...errors },
      },
    },
    async (request, reply) =>
      reply.code(201).send(issueGuestInvitation(request.body)),
  )

  app.delete(
    '/invitations/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'deleteGuestInvitation',
        tags,
        params: guestIdParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request) => {
      if (!revokeGuestInvitation(request.params.id))
        throw new GuestError('guest_not_found')
      return done
    },
  )

  app.put(
    '/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'putGuest',
        tags,
        params: guestIdParams,
        body: guestPolicy,
        response: { 200: guestAccount, ...errors },
      },
    },
    async request =>
      toGuestAccount(updateGuestPolicy(request.params.id, request.body)),
  )

  app.post(
    '/:id/disable',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'disableGuest',
        tags,
        params: guestIdParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request) => {
      disableGuest(request.params.id)
      return done
    },
  )

  app.post(
    '/:id/reset',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'resetGuest',
        tags,
        params: guestIdParams,
        response: { 201: guestResetLink, ...errors },
      },
    },
    async (request, reply) =>
      reply.code(201).send(issueGuestReset(request.params.id)),
  )

  app.get(
    '/:id/devices',
    {
      onRequest: [requireOwner, requireSameOriginRead],
      schema: {
        operationId: 'getGuestDevices',
        tags,
        params: guestIdParams,
        response: { 200: guestDevices, ...errors },
      },
    },
    async request => ({ devices: listGuestDevices(request.params.id) }),
  )

  app.delete(
    '/:id/devices/:deviceId',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'deleteGuestDevice',
        tags,
        params: guestAccountDeviceParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request) => {
      if (!revokeGuestDevice(request.params.id, request.params.deviceId))
        throw new GuestError('guest_not_found')
      return done
    },
  )

  app.delete(
    '/:id/devices',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'revokeGuestSessions',
        tags,
        params: guestIdParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request) => {
      revokeAllGuestSessions(request.params.id)
      return done
    },
  )

  app.post(
    '/invitations/accept',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'acceptGuestInvitation',
        tags,
        body: guestInvitationAccept,
        response: { 200: guestMe, ...errors },
      },
    },
    async (request, reply) => {
      if (
        !allowAttempt(reply, redeemIp, request.ip)
        || !allowAttempt(reply, redeemToken, hashToken(request.body.token))
      ) {
        return reply
      }

      const issued = await acceptGuestInvitation(request.body)
      setGuestCookie(request, reply, issued)
      return asMe(currentGuestSession(issued.row.id)!)
    },
  )

  app.post(
    '/reset/accept',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'acceptGuestReset',
        tags,
        body: guestResetAccept,
        response: { 200: guestMe, ...errors },
      },
    },
    async (request, reply) => {
      if (
        !allowAttempt(reply, redeemIp, request.ip)
        || !allowAttempt(reply, redeemToken, hashToken(request.body.token))
      ) {
        return reply
      }

      const issued = await acceptGuestReset(request.body)
      setGuestCookie(request, reply, issued)
      return asMe(currentGuestSession(issued.row.id)!)
    },
  )

  app.post(
    '/signin',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'signinGuest',
        tags,
        body: guestCredentials,
        response: { 200: guestMe, ...errors },
      },
    },
    async (request, reply) => {
      const key = hashToken(normalizeUsername(request.body.username))
      if (
        !allowAttempt(reply, signinIp, request.ip)
        || !allowAttempt(reply, signinName, key)
      ) {
        return reply
      }

      const issued = await signinGuest(request.body)
      signinIp.reset(request.ip)
      signinName.reset(key)
      setGuestCookie(request, reply, issued)
      return asMe(currentGuestSession(issued.row.id)!)
    },
  )

  app.get(
    '/me',
    {
      onRequest: [requireSameOriginRead, requireGuest],
      schema: {
        operationId: 'getGuestMe',
        tags,
        response: { 200: guestMe, ...errors },
      },
    },
    async request => asMe(liveGuest(request)),
  )

  app.post(
    '/signout',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'signoutGuest',
        tags,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request, reply) => {
      revokeGuestCookie(request, reply)
      return done
    },
  )

  app.get(
    '/me/devices',
    {
      onRequest: [requireSameOriginRead, requireGuestBrowser],
      schema: {
        operationId: 'getMyGuestDevices',
        tags,
        response: { 200: guestDevices, ...errors },
      },
    },
    async (request) => {
      const { accountId, sessionId } = liveGuest(request)
      return { devices: listGuestDevices(accountId, sessionId) }
    },
  )

  app.delete(
    '/me/devices/:deviceId',
    {
      onRequest: [requireSameOrigin, requireGuestBrowser],
      schema: {
        operationId: 'deleteMyGuestDevice',
        tags,
        params: guestDeviceParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request, reply) => {
      const { accountId, sessionId } = liveGuest(request)
      const { deviceId } = request.params
      if (!revokeGuestDevice(accountId, deviceId))
        throw new GuestError('guest_not_found')
      if (sessionId === deviceId)
        clearGuestCookie(reply)
      return done
    },
  )

  app.post(
    '/pairing',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'startGuestPairing',
        tags,
        response: { 200: guestPairingStart, ...errors },
      },
    },
    async (request, reply) => {
      if (!allowAttempt(reply, pairStart, request.ip))
        return reply
      return startGuestPairing()
    },
  )

  app.post(
    '/pairing/confirm',
    {
      onRequest: [requireSameOrigin, requireGuestBrowser],
      schema: {
        operationId: 'confirmGuestPairing',
        tags,
        body: guestPairingConfirm,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request, reply) => {
      const guest = liveGuest(request)
      if (
        !allowAttempt(reply, pairConfirmIp, request.ip)
        || !allowAttempt(reply, pairConfirmGuest, guest.accountId)
      ) {
        return reply
      }

      confirmGuestPairing(request.body.code, guest)
      return done
    },
  )

  app.post(
    '/:id/pairing/confirm',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'confirmGuestPairingByOwner',
        tags,
        params: guestIdParams,
        body: guestPairingConfirm,
        response: { 200: messageResponse, ...errors },
      },
    },
    async (request, reply) => {
      if (!allowAttempt(reply, ownerPairConfirm, request.userId))
        return reply

      confirmGuestPairingByOwner(request.params.id, request.body.code)
      return done
    },
  )

  app.post(
    '/pairing/claim',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'claimGuestPairing',
        tags,
        body: guestPairingSecret,
        response: { 200: guestPairingClaim, ...errors },
      },
    },
    async (request, reply) => {
      if (!allowAttempt(reply, pairPoll, request.ip))
        return reply

      const result = claimGuestPairing(request.body.secret)
      if (result.status === 'paired')
        setGuestCookie(request, reply, result.issued)
      return { status: result.status }
    },
  )
}

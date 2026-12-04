import type { FastifyReply, FastifyRequest } from 'fastify'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { config } from '../config.ts'
import { getDb } from '../db/index.ts'
import { messageResponse } from '../dto/common.ts'
import { pinErrorResponse } from '../dto/profiles.ts'
import {
  sharedWatchlist,
  sharedWatchlistAccess,
  sharedWatchlistActor,
  sharedWatchlistGrant,
  sharedWatchlistParams,
  sharedWatchlistProfiles,
  sharedWatchlistQuery,
} from '../dto/sharedWatchlist.ts'
import { requireSameOriginRead } from '../middleware/auth.ts'
import { getDevice } from '../services/devices/index.ts'
import {
  grantSharedWatchlistPermission,
  revokeSharedWatchlistPermission,
  sharedWatchlistItems,
  sharedWatchlistPolicy,
} from '../services/mine/sharedWatchlist.ts'
import { beginSharedWatchlistGrant } from '../services/mine/sharedWatchlistPending.ts'
import {
  checkPinAttempt,
  getHouseholdProfile,
  listProfiles,
  PinLockedError,
  verifyPin,
} from '../services/profiles/index.ts'

const errors = {
  400: messageResponse,
  401: messageResponse,
  403: messageResponse,
  404: messageResponse,
  409: messageResponse,
}

function currentActor(request: FastifyRequest, expectedProfileId: string) {
  if (
    !request.deviceId
    || request.guest
    || !request.profileSelected
    || request.profileId !== expectedProfileId
  ) {
    return undefined
  }

  const device = getDevice(request.deviceId)
  if (device?.purpose !== 'viewer' || device.profileId !== expectedProfileId)
    return undefined

  return getHouseholdProfile(expectedProfileId)
}

function currentPair(
  request: FastifyRequest,
  expectedProfileId: string,
  partnerId: string,
) {
  const source = currentActor(request, expectedProfileId)
  if (!source || partnerId === expectedProfileId)
    return undefined
  const partner = getHouseholdProfile(partnerId)
  return partner ? { source, partner } : undefined
}

function unavailable(reply: FastifyReply) {
  void reply.code(409).send({ message: 'Shared watchlist unavailable' })
}

export const sharedWatchlistRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireSameOriginRead)
  app.addHook('onRequest', async (request, reply) => {
    const origin = request.headers.origin
    if (
      origin
      && origin !== `${request.protocol}://${request.host}`
      && origin !== config.clientUrl
    ) {
      return reply.code(403).send({ message: 'cross_site_request' })
    }
    reply.header('Cache-Control', 'no-store')
  })

  app.get(
    '/profiles',
    {
      config: { allowNoProfile: true, cors: false },
      schema: {
        operationId: 'getSharedWatchlistProfiles',
        tags: ['Mine'],
        querystring: sharedWatchlistActor,
        response: { 200: sharedWatchlistProfiles, ...errors },
      },
    },
    (request) => {
      return getDb().transaction(() => {
        const source = currentActor(request, request.query.expectedProfileId)
        if (!source)
          return { profiles: [] }

        const partners = listProfiles().filter(({ id }) => id !== source.id)
        const profiles = partners.map(({ id, name, pinHash }) => ({
          id,
          name,
          hasPin: !!pinHash,
        }))
        const partner = partners.length === 1 ? partners[0] : undefined
        if (!partner)
          return { profiles }

        const { allowed, policyVersion } = sharedWatchlistPolicy(
          source,
          partner,
        )
        return allowed
          ? {
              profiles,
              policyVersion,
              count: sharedWatchlistItems(source, partner, 'en-US').length,
            }
          : { profiles }
      })
    },
  )

  app.get(
    '/:partnerId',
    {
      config: { cors: false },
      schema: {
        operationId: 'getSharedWatchlist',
        tags: ['Mine'],
        params: sharedWatchlistParams,
        querystring: sharedWatchlistQuery,
        response: { 200: sharedWatchlist, ...errors },
      },
    },
    (request, reply) => {
      const { expectedProfileId, language } = request.query
      const snapshot = getDb().transaction(() => {
        const pair = currentPair(
          request,
          expectedProfileId,
          request.params.partnerId,
        )
        if (!pair)
          return undefined
        const { source, partner } = pair
        const policy = sharedWatchlistPolicy(source, partner)
        return {
          ...policy,
          items: policy.allowed
            ? sharedWatchlistItems(source, partner, language)
            : [],
        }
      })
      return snapshot ?? unavailable(reply)
    },
  )

  app.get(
    '/:partnerId/access',
    {
      config: { cors: false },
      schema: {
        operationId: 'getSharedWatchlistAccess',
        tags: ['Mine'],
        params: sharedWatchlistParams,
        querystring: sharedWatchlistActor,
        response: { 200: sharedWatchlistAccess, ...errors },
      },
    },
    (request, reply) => {
      const pair = currentPair(
        request,
        request.query.expectedProfileId,
        request.params.partnerId,
      )
      if (!pair)
        return unavailable(reply)
      const { allowed, policyVersion } = sharedWatchlistPolicy(
        pair.source,
        pair.partner,
      )
      return { allowed, policyVersion }
    },
  )

  app.put(
    '/:partnerId/permission',
    {
      config: { cors: false },
      schema: {
        operationId: 'putSharedWatchlistPermission',
        tags: ['Mine'],
        params: sharedWatchlistParams,
        body: sharedWatchlistGrant,
        response: {
          ...errors,
          204: z.null(),
          403: z.union([pinErrorResponse, messageResponse]),
          429: pinErrorResponse,
        },
      },
    },
    async (request, reply) => {
      const { expectedProfileId, pin } = request.body
      const { partnerId } = request.params
      const pair = currentPair(request, expectedProfileId, partnerId)
      const deviceId = request.deviceId
      if (!pair?.source.pinHash || !deviceId)
        return unavailable(reply)

      const grant = beginSharedWatchlistGrant({
        deviceId,
        sourceProfileId: expectedProfileId,
        recipientProfileId: partnerId,
      })
      reply.raw.once('close', grant.cancel)
      try {
        const attempt = await checkPinAttempt(expectedProfileId, deviceId, () =>
          verifyPin(pair.source, pin))
        if (!attempt.ok) {
          return reply.code(403).send({
            message: 'Wrong PIN',
            kind: 'wrong_pin',
            attemptsLeft: attempt.attemptsLeft,
            retryAfter: null,
          })
        }

        const current = currentPair(request, expectedProfileId, partnerId)
        if (
          reply.raw.destroyed
          || !grant.active()
          || !current
          || current.source.pinHash !== pair.source.pinHash
          || current.partner.pinHash !== pair.partner.pinHash
        ) {
          return unavailable(reply)
        }

        grantSharedWatchlistPermission(expectedProfileId, partnerId)
        return reply.code(204).send(null)
      }
      catch (error) {
        if (!(error instanceof PinLockedError))
          throw error
        return reply.code(429).send({
          message: error.message,
          kind: 'locked',
          attemptsLeft: null,
          retryAfter: error.retryAfter,
        })
      }
      finally {
        reply.raw.off('close', grant.cancel)
        grant.cancel()
      }
    },
  )

  app.delete(
    '/:partnerId/permission',
    {
      config: { cors: false },
      schema: {
        operationId: 'deleteSharedWatchlistPermission',
        tags: ['Mine'],
        params: sharedWatchlistParams,
        querystring: sharedWatchlistActor,
        response: { 204: z.null(), ...errors },
      },
    },
    (request, reply) => {
      const { expectedProfileId } = request.query
      const { partnerId } = request.params
      const pair = currentPair(request, expectedProfileId, partnerId)
      if (!pair?.source.pinHash)
        return unavailable(reply)
      revokeSharedWatchlistPermission(expectedProfileId, partnerId)
      void reply.code(204).send(null)
    },
  )
}

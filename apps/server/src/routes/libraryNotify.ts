import type { FastifyReply } from 'fastify'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import {
  libraryNotifyAddress,
  libraryNotifyAddressInput,
  libraryNotifyCheck,
  libraryNotifyCheckInput,
  libraryNotifyConnection,
  libraryNotifyError,
  libraryNotifyParams,
  libraryNotifyUpdate,
  libraryNotifyView,
} from '../dto/libraryNotify.ts'
import { messageResponse } from '../dto/common.ts'
import {
  requireOwner,
  requireSameOrigin,
  requireSameOriginRead,
} from '../middleware/auth.ts'
import {
  checkLibraryNotify,
  deleteLibraryNotify,
  getLibraryNotify,
  previewNotifyAddress,
  updateLibraryNotify,
} from '../services/libraryNotify/config.ts'
import { LibraryNotifyError } from '../services/libraryNotify/providers.ts'
import { createRateLimiter } from '../utils/rateLimit.ts'

const errors = {
  400: messageResponse,
  401: messageResponse,
  403: messageResponse,
  409: libraryNotifyError,
  422: libraryNotifyError,
  429: messageResponse,
}
const options = { limit: 24, windowMs: 60_000 }

function networkLimit() {
  const limit = createRateLimiter(options)
  return (userId: string, reply: FastifyReply) => {
    if (limit.hit(userId))
      return true

    reply
      .header('Retry-After', String(limit.retryAfter(userId)))
      .code(429)
      .send({ message: 'rate_limited' })
    return false
  }
}

function failure(error: unknown, reply: FastifyReply) {
  if (!(error instanceof LibraryNotifyError))
    throw error

  return reply.code(error.kind === 'stale' ? 409 : 422).send({
    kind: error.kind,
    lanAddresses: error.details.lanAddresses,
  })
}

export const libraryNotifyRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireOwner)
  app.addHook('onSend', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store')
  })

  const allowNetworkCheck = networkLimit()

  app.get(
    '',
    {
      onRequest: requireSameOriginRead,
      schema: {
        operationId: 'getLibraryNotify',
        tags: ['Storage'],
        response: { 200: libraryNotifyView, ...errors },
      },
    },
    async () => getLibraryNotify(),
  )

  app.post(
    '/address',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'postLibraryNotifyAddress',
        tags: ['Storage'],
        body: libraryNotifyAddressInput,
        response: { 200: libraryNotifyAddress, ...errors },
      },
    },
    async (request, reply) => {
      if (!allowNetworkCheck(request.userId, reply))
        return reply
      try {
        return await previewNotifyAddress(request.body.url)
      }
      catch (error) {
        return failure(error, reply)
      }
    },
  )

  app.post(
    '/check',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'postLibraryNotifyCheck',
        tags: ['Storage'],
        body: libraryNotifyCheckInput,
        response: { 200: libraryNotifyCheck, ...errors },
      },
    },
    async (request, reply) => {
      if (!allowNetworkCheck(request.userId, reply))
        return reply
      try {
        return await checkLibraryNotify(request.body)
      }
      catch (error) {
        return failure(error, reply)
      }
    },
  )

  app.put(
    '/:provider',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'putLibraryNotify',
        tags: ['Storage'],
        params: libraryNotifyParams,
        body: libraryNotifyUpdate,
        response: { 200: libraryNotifyConnection, ...errors },
      },
    },
    async (request, reply) => {
      if (request.body.enabled && !allowNetworkCheck(request.userId, reply))
        return reply
      try {
        return await updateLibraryNotify(request.params.provider, request.body)
      }
      catch (error) {
        return failure(error, reply)
      }
    },
  )

  app.delete(
    '/:provider',
    {
      onRequest: requireSameOrigin,
      schema: {
        operationId: 'deleteLibraryNotify',
        tags: ['Storage'],
        params: libraryNotifyParams,
        response: { 204: z.undefined(), ...errors },
      },
    },
    async (request, reply) => {
      deleteLibraryNotify(request.params.provider)
      return reply.code(204).send()
    },
  )
}

import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { FastifyReply } from 'fastify'
import { messageResponse } from '../dto/common.ts'
import {
  guestRequest,
  guestRequestDownload,
  guestRequestList,
  guestRequestParams,
  guestRequestPreview,
  guestRequestStart,
  guestRequestTarget,
} from '../dto/guestRequests.ts'
import { requireOwner } from '../middleware/auth.ts'
import { requireGuest } from '../services/guests/auth.ts'
import {
  createGuestRequest,
  decideGuestRequest,
  GuestRequestError,
  listGuestRequests,
  observeGuestDownload,
  previewGuestDownload,
  startGuestDownload,
} from '../services/guestRequests/index.ts'
import { TmdbError } from '../services/tmdb/index.ts'
import { sendTmdbError } from './catalog.ts'

const errors = {
  400: messageResponse,
  401: messageResponse,
  403: messageResponse,
  404: messageResponse,
  409: messageResponse,
  429: messageResponse,
  502: messageResponse,
  503: messageResponse,
}

async function respond<T>(reply: FastifyReply, launch: () => T | Promise<T>) {
  try {
    return await launch()
  }
  catch (error) {
    if (error instanceof GuestRequestError)
      return reply.code(error.status).send({ message: error.message })
    if (error instanceof TmdbError)
      return sendTmdbError(reply, error)
    throw error
  }
}

export const guestRequestRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '',
    {
      onRequest: requireGuest,
      schema: {
        operationId: 'getMyGuestRequests',
        tags: ['GuestRequests'],
        response: { 200: guestRequestList, ...errors },
      },
    },
    (req, reply) => respond(reply, () => listGuestRequests(req.guest!)),
  )

  app.post(
    '',
    {
      onRequest: requireGuest,
      schema: {
        operationId: 'postGuestRequest',
        tags: ['GuestRequests'],
        body: guestRequestTarget,
        response: { 200: guestRequest, ...errors },
      },
    },
    (req, reply) =>
      respond(reply, () => createGuestRequest(req.guest!, req.body)),
  )

  app.delete(
    '/:id',
    {
      onRequest: requireGuest,
      schema: {
        operationId: 'deleteMyGuestRequest',
        tags: ['GuestRequests'],
        params: guestRequestParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    (req, reply) =>
      respond(reply, () => {
        decideGuestRequest(req.params.id, 'cancelled', req.guest)
        return { message: 'ok' }
      }),
  )

  app.get(
    '/owner',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getGuestRequests',
        tags: ['GuestRequests'],
        response: { 200: guestRequestList, ...errors },
      },
    },
    (_req, reply) => respond(reply, () => listGuestRequests()),
  )

  app.post(
    '/owner/:id/decline',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'declineGuestRequest',
        tags: ['GuestRequests'],
        params: guestRequestParams,
        response: { 200: messageResponse, ...errors },
      },
    },
    (req, reply) =>
      respond(reply, () => {
        decideGuestRequest(req.params.id, 'declined')
        return { message: 'ok' }
      }),
  )

  app.post(
    '/owner/:id/observe',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'observeGuestDownload',
        tags: ['GuestRequests'],
        params: guestRequestParams,
        response: { 200: guestRequest, ...errors },
      },
    },
    (req, reply) => respond(reply, () => observeGuestDownload(req.params.id)),
  )

  app.post(
    '/owner/:id/preview',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'previewGuestRequestDownload',
        tags: ['GuestRequests'],
        params: guestRequestParams,
        body: guestRequestDownload,
        response: { 200: guestRequestPreview, ...errors },
      },
    },
    (req, reply) =>
      respond(reply, () => previewGuestDownload(req.params.id, req.body)),
  )

  app.post(
    '/owner/:id/start',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'startGuestRequestDownload',
        tags: ['GuestRequests'],
        params: guestRequestParams,
        body: guestRequestStart,
        response: { 200: guestRequest, ...errors },
      },
    },
    (req, reply) =>
      respond(reply, () => startGuestDownload(req.params.id, req.body)),
  )
}

import { performance } from 'node:perf_hooks'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { messageResponse } from '../dto/common.ts'
import {
  watchTogetherAction,
  watchTogetherAdmission,
  watchTogetherClock,
  watchTogetherCommand,
  watchTogetherCommandResult,
  watchTogetherCreate,
  watchTogetherCreated,
  watchTogetherEventParams,
  watchTogetherEventQuery,
  watchTogetherInvitation,
  watchTogetherJoin,
  watchTogetherJoinPoll,
  watchTogetherJoinState,
  watchTogetherKick,
  watchTogetherPresence,
  watchTogetherReport,
  watchTogetherReportResult,
  watchTogetherRequest,
  watchTogetherState,
} from '../dto/watchTogether.ts'
import { requireSameOriginRead, requireViewer } from '../middleware/auth.ts'
import { WatchTogetherError } from '../services/watchTogether/registry.ts'
import { config } from '../config.ts'

const errors = {
  400: messageResponse,
  401: messageResponse,
  403: messageResponse,
  404: messageResponse,
  409: messageResponse,
  429: messageResponse,
}

const viewer = { guest: true, cors: false }

export const watchTogetherRoutes: FastifyPluginAsyncZod = async (app) => {
  const rooms = app.watchTogether

  app.addHook('onRequest', requireViewer)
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

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof WatchTogetherError)
      return reply.code(error.status).send({ message: error.message })
    throw error
  })

  app.post(
    '/rooms',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherCreate',
        tags: ['WatchTogether'],
        body: watchTogetherCreate,
        response: { 200: watchTogetherCreated, ...errors },
      },
    },
    request =>
      rooms.create(request, request.body.sessionId, request.body.positionSec),
  )

  app.post(
    '/join',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherJoin',
        tags: ['WatchTogether'],
        body: watchTogetherJoin,
        response: { 200: watchTogetherRequest, ...errors },
      },
    },
    request => rooms.join(request, request.body),
  )

  app.post(
    '/join/status',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherJoinStatus',
        tags: ['WatchTogether'],
        body: watchTogetherJoinPoll,
        response: { 200: watchTogetherJoinState, ...errors },
      },
    },
    request =>
      rooms.joinStatus(request, request.body.requestId, request.body.clientId),
  )

  app.post(
    '/admission',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherAdmission',
        tags: ['WatchTogether'],
        body: watchTogetherAdmission,
        response: { 200: watchTogetherState, ...errors },
      },
    },
    request =>
      rooms.admission(
        request,
        request.body.binding,
        request.body.requestId,
        request.body.admit,
      ),
  )

  app.post(
    '/invitation',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherInvitation',
        tags: ['WatchTogether'],
        body: watchTogetherAction,
        response: { 200: watchTogetherInvitation, ...errors },
      },
    },
    request => rooms.invitation(request, request.body.binding),
  )

  app.post(
    '/status',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherStatus',
        tags: ['WatchTogether'],
        body: watchTogetherPresence,
        response: { 200: watchTogetherState, ...errors },
      },
    },
    request =>
      rooms.status(request, request.body.binding, request.body.pulseId),
  )

  app.post(
    '/clock',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherClock',
        tags: ['WatchTogether'],
        body: watchTogetherAction,
        response: { 200: watchTogetherClock, ...errors },
      },
    },
    request => rooms.clock(request, request.body.binding, performance.now()),
  )

  app.post(
    '/command',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherCommand',
        tags: ['WatchTogether'],
        body: watchTogetherCommand,
        response: { 200: watchTogetherCommandResult, ...errors },
      },
    },
    request => rooms.command(request, request.body.binding, request.body),
  )

  app.post(
    '/report',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherReport',
        tags: ['WatchTogether'],
        body: watchTogetherReport,
        response: { 200: watchTogetherReportResult, ...errors },
      },
    },
    request => rooms.report(request, request.body.binding, request.body),
  )

  app.post(
    '/leave',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherLeave',
        tags: ['WatchTogether'],
        body: watchTogetherAction,
        response: { 200: messageResponse, ...errors },
      },
    },
    request => rooms.leave(request, request.body.binding),
  )

  app.post(
    '/kick',
    {
      config: viewer,
      schema: {
        operationId: 'postWatchTogetherKick',
        tags: ['WatchTogether'],
        body: watchTogetherKick,
        response: { 200: messageResponse, ...errors },
      },
    },
    request =>
      rooms.kick(request, request.body.binding, request.body.targetMemberId),
  )

  app.get(
    '/:roomEpoch/:memberId/events',
    {
      config: viewer,
      exposeHeadRoute: false,
      logLevel: 'silent',
      schema: {
        hide: true,
        params: watchTogetherEventParams,
        querystring: watchTogetherEventQuery,
      },
    },
    (request, reply) =>
      rooms.connect(request, reply, { ...request.params, ...request.query }),
  )
}

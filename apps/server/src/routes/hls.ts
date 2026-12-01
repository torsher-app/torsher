import {
  diagnosticContext,
  recordFailure,
} from '../services/diagnostics/index.ts'
import type { FastifyRequest } from 'fastify'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { FileHandle } from 'node:fs/promises'
import { diagnosticId } from '../dto/diagnostics.ts'
import { hlsParams, hlsSegmentParams, streamQuery } from '../dto/playback.ts'
import {
  requireStream,
  streamSubjectOf,
  viewerStillOnProfile,
} from '../middleware/auth.ts'
import { EngineError } from '../services/engine/index.ts'
import { throttleLog } from '../services/logs/index.ts'
import {
  buildPlaylist,
  getSession,
  SegmentTimeoutError,
  stopSession,
  TranscodeFailedError,
} from '../services/media/index.ts'
import { sessionAccessible } from '../services/profiles/playbackAccess.ts'

const REPEAT_LOG_MS = 60 * 1000

// Сессия истекла или сервер перезапущен: телевизор видит это как сбой
// перекодирования. Плеер повторяет запрос, поэтому запись — раз в минуту
function logUnknownSession(request: FastifyRequest, id: string) {
  const reported = diagnosticId.safeParse(id)
  recordFailure('playback', 'playback_not_found', diagnosticContext(request), {
    ...(reported.success ? { reportedSession: reported.data } : {}),
    statusCode: 404,
  })
  if (throttleLog(`hls-unknown:${id}`, REPEAT_LOG_MS)) {
    request.log
      .child({ source: 'playback', session: id })
      .info(`hls: unknown session ${id}`)
  }
}

// Причина сбоя — хвост stderr ffmpeg: суть ошибки в последней строке
function lastLine(text: string) {
  return text.trim().split('\n').at(-1)?.trim() ?? ''
}

/**
 * Перепакованный поток для hls.js: плейлист и сегменты MPEG-TS. Как и поток
 * файла, адреса несут токен потока — hls.js не обновляет сессию.
 */
export const hlsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireStream)

  app.get(
    '/:id/main.m3u8',
    {
      config: { guest: true },
      schema: { hide: true, params: hlsParams, querystring: streamQuery },
    },
    async (request, reply) => {
      if (request.guestStreamId && request.guestStreamId !== request.params.id)
        return reply.code(404).send({ message: 'Playback not found' })
      const session = getSession(request.params.id, streamSubjectOf(request))
      const hls = session?.hls

      if (
        !session
        || !sessionAccessible(session, request.profileId)
        || (request.guest && !session.library)
        || !hls
        || !session.media?.duration
      ) {
        logUnknownSession(request, request.params.id)
        return reply.code(404).send({ message: 'Playback not found' })
      }

      const token = encodeURIComponent(request.query.token ?? '')
      const playlist = buildPlaylist(
        hls.starts,
        hls.duration,
        index => `${index}.ts${token ? `?token=${token}` : ''}`,
      )

      return reply
        .header('Content-Type', 'application/vnd.apple.mpegurl')
        .header('Cache-Control', 'no-store')
        .send(playlist)
    },
  )

  app.get(
    '/:id/:segment',
    {
      config: { guest: true },
      schema: {
        hide: true,
        params: hlsSegmentParams,
        querystring: streamQuery,
      },
    },
    async (request, reply) => {
      if (request.guestStreamId && request.guestStreamId !== request.params.id)
        return reply.code(404).send({ message: 'Playback not found' })
      const session = getSession(request.params.id, streamSubjectOf(request))
      const hls = session?.hls
      const index = Number.parseInt(request.params.segment, 10)

      if (
        !session
        || !sessionAccessible(session, request.profileId)
        || (request.guest && !session.library)
        || !hls
      ) {
        logUnknownSession(request, request.params.id)
        return reply.code(404).send({ message: 'Segment not found' })
      }

      if (index >= hls.segmentCount)
        return reply.code(404).send({ message: 'Segment not found' })

      // hls.js отменяет запрос сегмента при перемотке: ждать дальше незачем
      const controller = new AbortController()

      reply.raw.on('close', () => controller.abort())

      let file: FileHandle

      try {
        file = await hls.segment(index, controller.signal)
      }
      catch (err) {
        if (controller.signal.aborted)
          return reply

        if (err instanceof SegmentTimeoutError) {
          recordFailure(
            'playback',
            'segment_timeout',
            session.diagnosticContext,
            { session: session.id, statusCode: 504 },
          )
          return reply.code(504).send({ message: 'Segment is not ready' })
        }

        if (err instanceof EngineError && err.kind === 'unavailable') {
          recordFailure(
            'playback',
            'engine_unavailable',
            session.diagnosticContext,
            { session: session.id, statusCode: 503 },
          )
          if (throttleLog(`hls-engine:${session.id}`, REPEAT_LOG_MS))
            session.log.warn(`hls ${session.id}: engine unavailable`)
          return reply
            .code(503)
            .send({ message: 'Torrent engine is restarting' })
        }

        if (err instanceof TranscodeFailedError) {
          if (request.guest)
            await stopSession(session.id, 'client')
          recordFailure(
            'playback',
            'transcode_failed',
            session.diagnosticContext,
            { session: session.id, statusCode: 502 },
          )
          session.log.warn(
            `hls ${session.id}: transcoding failed at segment ${index}: ${lastLine(err.message)}`,
          )
          return reply.code(502).send({ message: 'Transcoding failed' })
        }

        throw err
      }

      if (
        (session.addonMedia || request.guest)
        && (getSession(session.id, streamSubjectOf(request)) !== session
          || !sessionAccessible(session, request.profileId)
          || ((request.deviceId || request.guest)
            && !viewerStillOnProfile(request, request.profileId)))
      ) {
        await file.close()
        return reply.code(404).send({ message: 'Segment not found' })
      }

      return reply
        .header('Content-Type', 'video/mp2t')
        .header('Cache-Control', 'no-store')
        .send(file.createReadStream())
    },
  )
}

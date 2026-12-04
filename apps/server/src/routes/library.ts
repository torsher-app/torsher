import { acquireMaintenanceLease } from '../services/libraryMaintenance/admission.ts'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { messageResponse } from '../dto/common.ts'
import {
  homeVideoList,
  homeVideoSection,
  homeVideosQuery,
} from '../dto/home.ts'
import { libraryStreamParams, streamQuery } from '../dto/playback.ts'
import {
  requireStream,
  requireViewer,
  streamSubjectOf,
  viewerStillOnProfile,
} from '../middleware/auth.ts'
import { getSession } from '../services/media/index.ts'
import { playableMediaFile } from '../services/library/folders.ts'
import {
  fileCardsOf,
  homeAlbums,
  homeVideos,
} from '../services/library/home.ts'
import { cachedThumb } from '../services/library/thumbs.ts'
import { sendLibraryFile } from '../services/library/stream.ts'

export { parseRange } from '../services/library/stream.ts'

/**
 * Файлы библиотеки: поток с диска для плеера. Движок здесь не участвует — файл
 * играется, даже когда раздачи уже нет.
 */
export const libraryRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/files/:id/stream',
    {
      config: { guest: true, roomStream: true },
      onRequest: requireStream,
      schema: {
        // Бинарный ответ: в OpenAPI и generated-клиенте роут не нужен
        hide: true,
        params: libraryStreamParams,
        querystring: streamQuery,
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const { playback } = request.query
      if (request.roomStreamId && request.roomStreamId !== playback)
        return reply.code(404).send({ message: 'File not found' })
      const { profileId } = request
      const subject = streamSubjectOf(request)
      const session = playback ? getSession(playback, subject) : undefined
      const roomFile = session?.library?.roomFile
      const current
        = request.guest || playback
          ? () =>
              !!playback
              && (!request.guestStreamId || request.guestStreamId === playback)
              && !!session
              && getSession(playback, subject) === session
              && session.library?.id === id
              && (!request.guest || viewerStillOnProfile(request, profileId))
              && (!roomFile
                || (roomFile.ready
                  && roomFile.current()
                  && session.library.roomProfileId === profileId))
                && !!playableMediaFile(id, profileId)
          : undefined

      if (current && !current())
        return reply.code(404).send({ message: 'File not found' })

      return sendLibraryFile(request, reply, id, profileId, current, roomFile)
    },
  )

  // Кадр-превью файла библиотеки для карточек витрины; только готовый кэш
  app.get(
    '/files/:id/thumb',
    {
      config: { guest: true },
      onRequest: requireViewer,
      schema: {
        hide: true,
        params: libraryStreamParams,
      },
    },
    async (request, reply) => {
      const releaseMaintenance = acquireMaintenanceLease({
        mediaFileId: request.params.id,
      })
      reply.raw.once('close', releaseMaintenance)
      const found = playableMediaFile(request.params.id, request.profileId)
      const available
        = found?.folder.status === 'ok'
          && (await stat(found.path).then(
            info => info.isFile(),
            () => false,
          ))
      const path = found && available && (await cachedThumb(found.file))

      if (
        !path
        || (request.guest
          && (!viewerStillOnProfile(request, request.profileId)
            || !playableMediaFile(request.params.id, request.profileId)))
      ) {
        return reply.code(404).send({ message: 'Thumbnail not found' })
      }

      return reply
        .header('Content-Type', 'image/jpeg')
        .header('Cache-Control', 'private, no-cache')
        .send(createReadStream(path))
    },
  )

  // Раздел «Домашнее видео»: альбомы профиля; пусто — раздела в рейле нет
  app.get(
    '/home',
    {
      config: { guest: true },
      onRequest: requireViewer,
      schema: {
        operationId: 'getHomeVideo',
        tags: ['Library'],
        response: { 200: homeVideoSection, 401: messageResponse },
      },
    },
    async request => ({ albums: homeAlbums(request.profileId) }),
  )

  // Видео домашнего видео по дате съёмки: все или одного альбома
  app.get(
    '/home/videos',
    {
      config: { guest: true },
      onRequest: requireViewer,
      schema: {
        operationId: 'getHomeVideos',
        tags: ['Library'],
        querystring: homeVideosQuery,
        response: { 200: homeVideoList, 401: messageResponse },
      },
    },
    async (request) => {
      const { profileId } = request

      return {
        items: fileCardsOf(homeVideos(profileId, request.query), profileId),
      }
    },
  )
}

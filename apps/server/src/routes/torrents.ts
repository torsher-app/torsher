import { torrentFileAccessible } from '../services/profiles/playbackAccess.ts'
import {
  cancelTorrentUpdate,
  confirmTorrentUpdate as confirmUpdate,
  getTorrentUpdate,
  listTorrentUpdates,
  prepareTorrentUpdate,
  refreshTorrentUpdate,
  TorrentUpdateError,
  torrentUpdateResponse,
} from '../services/torrents/updates.ts'
import { z } from 'zod'
import { assertMaintenanceMutation } from '../services/libraryMaintenance/admission.ts'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { Buffer } from 'node:buffer'
import { conflictResponse, messageResponse } from '../dto/common.ts'
import type { Torrent } from '../db/schema.ts'
import {
  confirmTorrentUpdate,
  createTorrent,
  deleteTorrentQuery,
  downloadTorrent,
  engineUnavailableResponse,
  torrent,
  TORRENT_FILE_MAX_BYTES,
  torrentDeletePreview,
  torrentIdParams,
  torrentList,
  torrentStats,
  torrentStatsQuery,
  torrentUpdate,
  torrentUpdateParams,
  updateRetention,
  updateTorrentPriority,
  updateTorrentSeeding,
  updateTorrentTitle,
} from '../dto/torrents.ts'
import { canManageLibrary, requireByRoute } from '../middleware/auth.ts'
import {
  EngineError,
  engineState,
  previewTorrentDeletion,
} from '../services/engine/index.ts'
import {
  placedFilesByTorrent,
  removeFromLibrary,
  setTorrentTitle,
  syncLibrary,
} from '../services/library/index.ts'
import { cacheSummary } from '../services/storage/index.ts'
import {
  addMagnet,
  addTorrentFile,
  deleteTorrent,
  downloadFiles,
  getTorrent,
  InvalidMagnetError,
  listTorrents,
  liveTorrents,
  NotInEngineError,
  NotReadyError,
  pauseDownload,
  playableFile,
  resumeDownload,
  retryTorrent,
  setFilePriority,
  setRetention,
  streamStats,
} from '../services/torrents/index.ts'
import {
  enforceSeeding,
  isSeedObligationMet,
  setSeedRule,
} from '../services/torrents/seeding.ts'
import { getTorrentSettings } from '../services/torrents/settings.ts'
import { sendEngineError, toTorrentResponse } from './engineResponses.ts'
import { titleAllowed } from '../services/profiles/access.ts'

/** Ответ с живыми данными движка: прогресс, скорость, пиры */
async function respond(found: Torrent) {
  const live = await liveTorrents()

  return toTorrentResponse(
    found,
    live.get(found.infoHash),
    placedFilesByTorrent([found.id]).get(found.id),
  )
}

const guardResponses = {
  401: messageResponse,
}

const engineResponses = {
  502: messageResponse,
  503: engineUnavailableResponse,
  504: messageResponse,
}

export const torrentRoutes: FastifyPluginAsyncZod = async (app) => {
  // Раздачу и её статистику читает и витрина (ожидание magnet, буфер
  // плеера) — такие роуты помечены `config.viewer`; остальное — панель
  app.addHook('onRequest', requireByRoute)
  app.addHook('preHandler', async (request, reply) => {
    if (!request.routeOptions.config.viewer)
      return
    const { id } = request.params as { id?: string }
    if (
      id
      && !(await titleAllowed(request.profileId, getTorrent(id)?.titleId))
    ) {
      return reply
        .code(404)
        .serializer(JSON.stringify)
        .send({ message: 'Torrent not found' })
    }
  })

  app.get(
    '',
    {
      schema: {
        operationId: 'getTorrents',
        tags: ['Torrents'],
        response: { 200: torrentList, ...guardResponses },
      },
    },
    async () => {
      const live = await liveTorrents()
      const rows = listTorrents()
      const placed = placedFilesByTorrent(rows.map(row => row.id))
      const settings = getTorrentSettings()
      const items = rows.map(row =>
        toTorrentResponse(
          row,
          live.get(row.infoHash),
          placed.get(row.id),
          settings,
        ),
      )

      return {
        items,
        engine: engineState(),
        totals: {
          downloadSpeed: items.reduce(
            (sum, item) => sum + item.downloadSpeed,
            0,
          ),
          uploadSpeed: items.reduce((sum, item) => sum + item.uploadSpeed, 0),
        },
        cache: await cacheSummary(live),
      }
    },
  )

  // Уже добавленная раздача возвращается как есть со статусом 200
  app.post(
    '',
    {
      // base64 `.torrent` больше лимита тела по умолчанию
      bodyLimit: Math.ceil(TORRENT_FILE_MAX_BYTES / 3) * 4 + 64 * 1024,
      schema: {
        operationId: 'postTorrent',
        tags: ['Torrents'],
        body: createTorrent,
        response: {
          200: torrent,
          201: torrent,
          400: messageResponse,
          409: conflictResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const { magnet, torrentFile } = request.body
      let confirmed: Torrent | undefined
      try {
        const result = magnet
          ? await addMagnet(magnet, 'manual')
          : await addTorrentFile(
              Buffer.from(torrentFile ?? '', 'base64'),
              'manual',
            )

        confirmed = result.torrent
        return reply
          .code(result.created ? 201 : 200)
          .send(await respond(result.torrent))
      }
      catch (err) {
        if (err instanceof InvalidMagnetError)
          return reply.code(400).send({ message: err.message })

        return sendEngineError(reply, err, confirmed)
      }
    },
  )

  app.post(
    '/:id/updates',
    {
      bodyLimit: Math.ceil(TORRENT_FILE_MAX_BYTES / 3) * 4 + 64 * 1024,
      schema: {
        operationId: 'postTorrentUpdate',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: createTorrent,
        response: {
          200: torrentUpdate,
          400: messageResponse,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const old = getTorrent(request.params.id)
      if (!old)
        return reply.code(404).send({ message: 'Torrent not found' })
      try {
        return torrentUpdateResponse(
          await prepareTorrentUpdate(old, request.body),
        )
      }
      catch (err) {
        if (err instanceof TorrentUpdateError)
          return reply.code(409).send({ message: err.message })
        if (err instanceof InvalidMagnetError)
          return reply.code(400).send({ message: err.message })
        return sendEngineError(reply, err)
      }
    },
  )
  app.get(
    '/:id/updates',
    {
      schema: {
        operationId: 'getTorrentUpdates',
        tags: ['Torrents'],
        params: torrentIdParams,
        response: {
          200: z
            .object({ items: z.array(torrentUpdate) })
            .meta({ id: 'torrentUpdateList' }),
          ...guardResponses,
        },
      },
    },
    async request => ({
      items: await Promise.all(
        listTorrentUpdates(request.params.id).map(async op =>
          torrentUpdateResponse(await refreshTorrentUpdate(op)),
        ),
      ),
    }),
  )
  app.get(
    '/:id/updates/:updateId',
    {
      schema: {
        operationId: 'getTorrentUpdate',
        tags: ['Torrents'],
        params: torrentUpdateParams,
        response: {
          200: torrentUpdate,
          404: messageResponse,
          ...guardResponses,
        },
      },
    },
    async (request, reply) => {
      const op = getTorrentUpdate(request.params.id, request.params.updateId)
      if (!op)
        return reply.code(404).send({ message: 'Update not found' })
      return torrentUpdateResponse(await refreshTorrentUpdate(op))
    },
  )
  app.post(
    '/:id/updates/:updateId/confirm',
    {
      schema: {
        operationId: 'postTorrentUpdateConfirm',
        tags: ['Torrents'],
        params: torrentUpdateParams,
        body: confirmTorrentUpdate,
        response: {
          200: torrentUpdate,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
        },
      },
    },
    async (request, reply) => {
      const op = getTorrentUpdate(request.params.id, request.params.updateId)
      if (!op)
        return reply.code(404).send({ message: 'Update not found' })
      try {
        return torrentUpdateResponse(
          await confirmUpdate(op, request.body.snapshot),
        )
      }
      catch (err) {
        if (err instanceof TorrentUpdateError)
          return reply.code(409).send({ message: err.message })
        throw err
      }
    },
  )
  app.delete(
    '/:id/updates/:updateId',
    {
      schema: {
        operationId: 'deleteTorrentUpdate',
        tags: ['Torrents'],
        params: torrentUpdateParams,
        response: {
          200: torrentUpdate,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
        },
      },
    },
    async (request, reply) => {
      const op = getTorrentUpdate(request.params.id, request.params.updateId)
      if (!op)
        return reply.code(404).send({ message: 'Update not found' })
      try {
        return torrentUpdateResponse(await cancelTorrentUpdate(op))
      }
      catch (err) {
        if (err instanceof TorrentUpdateError)
          return reply.code(409).send({ message: err.message })
        throw err
      }
    },
  )

  app.get(
    '/:id',
    {
      config: { viewer: true },
      schema: {
        operationId: 'getTorrent',
        tags: ['Torrents'],
        params: torrentIdParams,
        response: { 200: torrent, 404: messageResponse, ...guardResponses },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      return respond(found)
    },
  )

  app.get(
    '/:id/delete-preview',
    {
      schema: {
        operationId: 'getTorrentDeletePreview',
        tags: ['Torrents'],
        params: torrentIdParams,
        response: {
          200: torrentDeletePreview,
          400: messageResponse,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)
      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })
      const live = found.isPrivate
        ? (await liveTorrents()).get(found.infoHash)
        : undefined
      const requiresObligationConfirmation = !isSeedObligationMet(found, live)
      if (!found.inEngine)
        return { reclaimableBytes: 0, requiresObligationConfirmation }
      try {
        return {
          ...(await previewTorrentDeletion(found.infoHash)),
          requiresObligationConfirmation,
        }
      }
      catch (err) {
        if (
          err instanceof EngineError
          && err.kind === 'not_found'
          && err.engineCode === 'torrent_not_found'
        ) {
          return { reclaimableBytes: 0, requiresObligationConfirmation }
        }
        return sendEngineError(reply, err, found)
      }
    },
  )

  // По умолчанию файлы на диске остаются; `?files=delete` удаляет и их
  app.delete(
    '/:id',
    {
      schema: {
        operationId: 'deleteTorrent',
        tags: ['Torrents'],
        params: torrentIdParams,
        querystring: deleteTorrentQuery,
        response: {
          200: messageResponse,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      try {
        // Явный owner forget сохраняет оставшуюся библиотеку вне автоматики.
        assertMaintenanceMutation({ torrentId: found.id })
        await deleteTorrent(found, {
          deleteFiles: request.query.files === 'delete',
          confirmObligation: request.query.confirmObligation === 'true',
        })
      }
      catch (err) {
        return sendEngineError(reply, err, found)
      }

      return { message: 'Torrent deleted' }
    },
  )

  // Повтор magnet, который не дождался пиров; другую раздачу возвращает как есть
  app.post(
    '/:id/retry',
    {
      schema: {
        operationId: 'postTorrentRetry',
        tags: ['Torrents'],
        params: torrentIdParams,
        response: {
          200: torrent,
          404: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      try {
        return await respond(await retryTorrent(found))
      }
      catch (err) {
        return sendEngineError(reply, err, found)
      }
    },
  )

  // Скачать выбранные файлы целиком сейчас; скачанное руками закрепляется
  app.post(
    '/:id/download',
    {
      schema: {
        operationId: 'postTorrentDownload',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: downloadTorrent,
        response: {
          200: torrent,
          400: messageResponse,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      if (found.status !== 'ready') {
        return reply
          .code(409)
          .send({ message: 'Torrent metadata is not ready' })
      }

      const files = [...new Set(request.body.files)]

      if (files.some(index => !playableFile(found, index)))
        return reply.code(400).send({ message: 'Unknown file index' })

      try {
        const updated = await downloadFiles(found, files, {
          priorities: request.body.priorities,
        })

        // Уже скачанные целиком файлы ложатся в библиотеку сразу
        void syncLibrary()
        return await respond(updated)
      }
      catch (err) {
        if (err instanceof NotReadyError)
          return reply.code(409).send({ message: err.message })

        return sendEngineError(reply, err, found)
      }
    },
  )

  // Приоритет выбранных файлов применяется сразу
  app.put(
    '/:id/priority',
    {
      schema: {
        operationId: 'putTorrentPriority',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: updateTorrentPriority,
        response: {
          200: torrent,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      try {
        return await respond(
          await setFilePriority(
            found,
            request.body.files,
            request.body.priority,
          ),
        )
      }
      catch (err) {
        if (err instanceof NotInEngineError)
          return reply.code(409).send({ message: err.message })

        return sendEngineError(reply, err, found)
      }
    },
  )

  for (const action of ['pause', 'resume'] as const) {
    app.post(
      `/:id/${action}`,
      {
        schema: {
          operationId:
            action === 'pause' ? 'postTorrentPause' : 'postTorrentResume',
          tags: ['Torrents'],
          params: torrentIdParams,
          response: {
            200: torrent,
            404: messageResponse,
            409: messageResponse,
            ...guardResponses,
            ...engineResponses,
          },
        },
      },
      async (request, reply) => {
        const found = getTorrent(request.params.id)

        if (!found)
          return reply.code(404).send({ message: 'Torrent not found' })

        try {
          const updated
            = action === 'pause'
              ? await pauseDownload(found)
              : await resumeDownload(found)

          return await respond(updated)
        }
        catch (err) {
          if (err instanceof NotInEngineError)
            return reply.code(409).send({ message: err.message })

          return sendEngineError(reply, err, found)
        }
      },
    )
  }

  // «Оставить» выводит раздачу из-под вытеснения кэша
  app.put(
    '/:id/retention',
    {
      schema: {
        operationId: 'putTorrentRetention',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: updateRetention,
        response: {
          200: torrent,
          404: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      try {
        const updated = await setRetention(found, request.body.retention)

        if (updated.retention === 'keep')
          void syncLibrary()

        return await respond(updated)
      }
      catch (err) {
        return sendEngineError(reply, err, found)
      }
    },
  )

  // Своё правило раздачи у загрузки: только у закреплённых, кэшем правит
  // общий переключатель «Раздавать то, что смотрели»
  app.put(
    '/:id/seeding',
    {
      schema: {
        operationId: 'putTorrentSeeding',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: updateTorrentSeeding,
        response: {
          200: torrent,
          404: messageResponse,
          409: messageResponse,
          ...guardResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      if (found.retention !== 'keep')
        return reply.code(409).send({ message: 'Torrent is not kept' })

      setSeedRule(found, request.body.rule)
      await enforceSeeding(await liveTorrents())

      return respond(getTorrent(found.id) ?? found)
    },
  )

  // «Исправить совпадение»: тайтл раздачи выбрали в панели или на витрине.
  // Библиотека общая для профилей: детский её не перекладывает
  app.put(
    '/:id/title',
    {
      config: { viewer: true },
      schema: {
        operationId: 'putTorrentTitle',
        tags: ['Torrents'],
        params: torrentIdParams,
        body: updateTorrentTitle,
        response: {
          200: torrent,
          400: messageResponse,
          403: messageResponse,
          404: messageResponse,
          ...guardResponses,
        },
      },
    },
    async (request, reply) => {
      if (!canManageLibrary(request))
        return reply.code(403).send({ message: 'Profile is restricted' })

      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      return respond(await setTorrentTitle(found, request.body.titleId))
    },
  )

  // Убирает файлы раздачи из библиотеки; раздача возвращается в кэш
  app.delete(
    '/:id/library',
    {
      schema: {
        operationId: 'deleteTorrentLibrary',
        tags: ['Torrents'],
        params: torrentIdParams,
        response: {
          200: torrent,
          404: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)

      if (!found)
        return reply.code(404).send({ message: 'Torrent not found' })

      try {
        return await respond(await removeFromLibrary(found))
      }
      catch (err) {
        return sendEngineError(reply, err, found)
      }
    },
  )

  app.get(
    '/:id/stats',
    {
      config: { viewer: true },
      schema: {
        operationId: 'getTorrentStats',
        tags: ['Torrents'],
        params: torrentIdParams,
        querystring: torrentStatsQuery,
        response: {
          200: torrentStats,
          404: messageResponse,
          ...guardResponses,
          ...engineResponses,
        },
      },
    },
    async (request, reply) => {
      const found = getTorrent(request.params.id)
      const fileIndex = Number(request.query.fileIndex)

      if (
        !found
        || !playableFile(found, fileIndex)
        || !torrentFileAccessible(request.profileId, found.id, fileIndex)
      ) {
        return reply.code(404).send({ message: 'File not found' })
      }

      try {
        return await streamStats(
          found,
          fileIndex,
          Number(request.query.offset ?? 0),
          request.query.time === undefined
            ? undefined
            : Number(request.query.time),
        )
      }
      catch (err) {
        return sendEngineError(reply, err, found)
      }
    },
  )
}

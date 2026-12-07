import {
  diagnosticContext,
  recordDecision,
} from '../services/diagnostics/index.ts'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { messageResponse } from '../dto/common.ts'
import {
  blocklistParams,
  blocklistResponse,
  blockRelease as blockReleaseBody,
  followActivityQuery,
  followActivityResponse,
  followCandidatesQuery,
  followCandidatesResponse,
  followDetails,
  followEpisodeOrder,
  followEpisodeOrderCatalog,
  followEpisodeOrderCatalogQuery,
  followEpisodeOrderExample,
  followEpisodeOrderReleases,
  followEpisodeOrderSaved,
  followLanguageQuery,
  followListResponse,
  followParams,
  followPickUnavailable,
  followQueueResponse,
  followTitle as followTitleBody,
  followVoicesQuery,
  followVoicesResponse,
  openFollowPick,
  previewFollowEpisodeOrder,
  scheduleResponse,
  titleFollowResponse,
  updateFollow as updateFollowBody,
  updateFollowEpisodeOrder,
} from '../dto/follow.ts'
import { titleOpen, titleParams, watchErrorResponse } from '../dto/titles.ts'
import { engineUnavailableResponse } from '../dto/torrents.ts'
import {
  canManageLibrary,
  requireOwner,
  requireViewer,
} from '../middleware/auth.ts'
import {
  previewFollowAnimeOrder,
  removeAnimeNumbering,
  savedAnimeOrder,
  saveFollowAnimeOrder,
} from '../services/follow/animeMap.ts'
import { listBlocklist, unblockRelease } from '../services/follow/blocklist.ts'
import { profileSchedule } from '../services/follow/calendar.ts'
import { customOrderCatalog } from '../services/follow/customOrder.ts'
import {
  deleteFollow,
  followById,
  followTitle,
  unfollowTitle,
  updateFollow,
} from '../services/follow/index.ts'
import { confirmUnsure } from '../services/follow/feed.ts'
import {
  blockFromSnapshot,
  dismissUnsure,
  followActivity,
  followCandidates,
  followQueue,
} from '../services/follow/panel.ts'
import { findFollowOrderReleases } from '../services/follow/orderReleases.ts'
import { openPick, PickError } from '../services/follow/pick.ts'
import { followVoiceOptions } from '../services/follow/voiceOptions.ts'
import { requestFollowSearch } from '../services/follow/search.ts'
import { listTmdbAbsoluteGroups } from '../services/tmdb/episodeGroups.ts'
import {
  followDetailsOf,
  followSummaries,
  titleFollowView,
} from '../services/follow/views.ts'
import { compareEpisodes, parseEpisodeKey } from '../services/follow/wanted.ts'
import { parseCatalogId } from '../services/tmdb/mappers.ts'
import { sendTmdbError } from './catalog.ts'
import { sendEngineError } from './engineResponses.ts'
import { requireTitleAccess } from '../services/profiles/access.ts'

const titleNotFound = { message: 'Title not found' }
const followNotFound = { message: 'Follow not found' }

const ownerErrors = {
  401: messageResponse,
  404: messageResponse,
}

const viewerErrors = {
  401: messageResponse,
  403: messageResponse,
  404: messageResponse,
}

const tmdbErrors = {
  502: messageResponse,
  503: messageResponse,
}

/** zod отбрасывает лишние поля: всё, что пришло, — правила */
function changesRules(body: object) {
  return Object.values(body).some(value => value !== undefined)
}

/**
 * «Следить»: витрина подписывает профиль и показывает расписание, панель
 * правит слежения целиком.
 */
export const followRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/titles/:id/follow',
    {
      onRequest: requireViewer,
      preHandler: requireTitleAccess,
      schema: {
        operationId: 'getTitleFollow',
        tags: ['Follow'],
        params: titleParams,
        querystring: followLanguageQuery,
        response: { 200: titleFollowResponse, ...viewerErrors },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      if (!parseCatalogId(id))
        return reply.code(404).send(titleNotFound)

      return titleFollowView(
        id,
        request.profileId,
        canManageLibrary(request),
        request.query.language,
      )
    },
  )

  app.get(
    '/titles/:id/follow/voices',
    {
      onRequest: requireViewer,
      preHandler: requireTitleAccess,
      schema: {
        operationId: 'getFollowVoices',
        tags: ['Follow'],
        params: titleParams,
        querystring: followVoicesQuery,
        response: { 200: followVoicesResponse, ...viewerErrors, ...tmdbErrors },
      },
    },
    async (request, reply) => {
      if (!parseCatalogId(request.params.id))
        return reply.code(404).send(titleNotFound)
      if (request.query.refresh && !canManageLibrary(request))
        return reply.code(403).send({ message: 'follow_rules_forbidden' })
      return followVoiceOptions(
        request.params.id,
        request.query.season,
        request.query.refresh === '1',
      )
    },
  )

  app.put(
    '/titles/:id/follow',
    {
      onRequest: requireViewer,
      preHandler: requireTitleAccess,
      schema: {
        operationId: 'followTitle',
        tags: ['Follow'],
        params: titleParams,
        querystring: followLanguageQuery,
        body: followTitleBody,
        response: { 200: titleFollowResponse, ...viewerErrors, ...tmdbErrors },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const { language } = request.query
      const canEdit = canManageLibrary(request)

      if (!parseCatalogId(id))
        return reply.code(404).send(titleNotFound)

      // Правила общие на сервер: профиль с возрастным порогом только подписывается
      if (!canEdit && changesRules(request.body))
        return reply.code(403).send({ message: 'follow_rules_forbidden' })

      try {
        await followTitle(
          id,
          request.profileId,
          { rules: request.body },
          language,
        )
      }
      catch (err) {
        return sendTmdbError(reply, err)
      }

      return titleFollowView(id, request.profileId, canEdit, language)
    },
  )

  app.delete(
    '/titles/:id/follow',
    {
      onRequest: requireViewer,
      preHandler: requireTitleAccess,
      schema: {
        operationId: 'unfollowTitle',
        tags: ['Follow'],
        params: titleParams,
        querystring: followLanguageQuery,
        response: { 200: titleFollowResponse, ...viewerErrors },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      if (!parseCatalogId(id))
        return reply.code(404).send(titleNotFound)

      unfollowTitle(id, request.profileId)

      return titleFollowView(
        id,
        request.profileId,
        canManageLibrary(request),
        request.query.language,
      )
    },
  )

  // «Смотреть» на готовой серии режима «Только уведомлять»: раздача выбора
  // добавляется стримом; 404 — выбора нет, 422 — раздачу не добавить, и
  // витрина переходит к обычному автовыбору
  app.post(
    '/titles/:id/follow/open',
    {
      onRequest: requireViewer,
      preHandler: requireTitleAccess,
      schema: {
        operationId: 'openFollowPick',
        tags: ['Follow'],
        params: titleParams,
        body: openFollowPick,
        response: {
          200: titleOpen,
          ...viewerErrors,
          409: followPickUnavailable,
          422: watchErrorResponse,
          503: engineUnavailableResponse,
          504: messageResponse,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      if (!parseCatalogId(id))
        return reply.code(404).send(titleNotFound)

      try {
        const context = diagnosticContext(request)
        const result = await openPick(id, request.body, request.profileId)
        recordDecision('sources', 'source.follow_pick', context, {
          titleId: id,
          season: request.body.season,
          episode: request.body.episode,
          torrentId: result.torrentId,
          outcome: result.status,
        })
        return result
      }
      catch (err) {
        if (err instanceof PickError) {
          if (err.kind === 'follow_pick_unavailable') {
            return reply
              .code(409)
              .send({ message: err.message, kind: err.kind })
          }
          return err.kind === 'no_pick'
            ? reply.code(404).send({ message: err.message })
            : reply
                .code(422)
                .send({ message: err.message, kind: 'not_playable' })
        }

        return sendEngineError(reply, err)
      }
    },
  )

  app.get(
    '/schedule',
    {
      onRequest: requireViewer,
      schema: {
        operationId: 'getSchedule',
        tags: ['Follow'],
        querystring: followLanguageQuery,
        response: { 200: scheduleResponse, ...viewerErrors },
      },
    },
    async request =>
      profileSchedule(request.profileId, request.query.language),
  )

  app.get(
    '/follows/:id/voices',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getAdminFollowVoices',
        tags: ['Follow'],
        params: followParams,
        querystring: followVoicesQuery,
        response: { 200: followVoicesResponse, ...ownerErrors, ...tmdbErrors },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      if (!follow)
        return reply.code(404).send(followNotFound)
      return followVoiceOptions(
        follow.titleId,
        request.query.season,
        request.query.refresh === '1',
      )
    },
  )

  app.get(
    '/follows',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollows',
        tags: ['Follow'],
        querystring: followLanguageQuery,
        response: { 200: followListResponse, 401: messageResponse },
      },
    },
    async request => ({
      items: await followSummaries(request.query.language),
    }),
  )

  app.get(
    '/follows/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollow',
        tags: ['Follow'],
        params: followParams,
        querystring: followLanguageQuery,
        response: {
          200: followDetails,
          401: messageResponse,
          404: messageResponse,
        },
      },
    },
    async (request, reply) => {
      const details = await followDetailsOf(
        request.params.id,
        request.query.language,
      )

      return details ?? reply.code(404).send(followNotFound)
    },
  )

  app.patch(
    '/follows/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'updateFollow',
        tags: ['Follow'],
        params: followParams,
        querystring: followLanguageQuery,
        body: updateFollowBody,
        response: {
          200: followDetails,
          401: messageResponse,
          404: messageResponse,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const { language } = request.query
      const { state, ...rules } = request.body

      if (!updateFollow(id, { rules, state }))
        return reply.code(404).send(followNotFound)

      return (
        (await followDetailsOf(id, language))
        ?? reply.code(404).send(followNotFound)
      )
    },
  )

  app.delete(
    '/follows/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'deleteFollow',
        tags: ['Follow'],
        params: followParams,
        response: {
          200: messageResponse,
          401: messageResponse,
          404: messageResponse,
        },
      },
    },
    async (request, reply) => {
      if (!deleteFollow(request.params.id))
        return reply.code(404).send(followNotFound)

      return { message: 'Follow deleted' }
    },
  )
  app.get(
    '/follows/:id/episode-order',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowEpisodeOrder',
        tags: ['Follow'],
        params: followParams,
        response: { 200: followEpisodeOrder, ...ownerErrors },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      const ref = follow && parseCatalogId(follow.titleId)
      if (ref?.type !== 'tv')
        return reply.code(404).send(followNotFound)

      const [saved, orders] = await Promise.all([
        savedAnimeOrder(`tmdb:tv:${ref.tmdbId}`),
        listTmdbAbsoluteGroups(ref.tmdbId).catch(() => null),
      ])
      return { ...saved, orders }
    },
  )

  app.get(
    '/follows/:id/episode-order/releases',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowEpisodeOrderReleases',
        tags: ['Follow'],
        params: followParams,
        response: { 200: followEpisodeOrderReleases, ...ownerErrors },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      if (follow?.kind !== 'series')
        return reply.code(404).send(followNotFound)
      return findFollowOrderReleases(follow)
    },
  )

  app.post(
    '/follows/:id/episode-order/preview',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postFollowEpisodeOrderPreview',
        tags: ['Follow'],
        params: followParams,
        body: previewFollowEpisodeOrder,
        response: {
          200: followEpisodeOrderExample,
          422: messageResponse,
          503: messageResponse,
          ...ownerErrors,
        },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      const ref = follow && parseCatalogId(follow.titleId)
      if (ref?.type !== 'tv')
        return reply.code(404).send(followNotFound)

      const { groupId, releaseTitle, season, episode } = request.body
      const result = await previewFollowAnimeOrder(
        ref.tmdbId,
        groupId,
        releaseTitle,
        season && episode ? { season, episode } : undefined,
      )
      if (!result.example) {
        if (result.reason === 'unavailable')
          return reply.code(503).send({ message: 'tmdb_unavailable' })
        return reply
          .code(422)
          .send({ message: result.code ?? 'episode_order_mismatch' })
      }
      return result.example
    },
  )

  app.get(
    '/follows/:id/episode-order/catalog',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowEpisodeOrderCatalog',
        tags: ['Follow'],
        params: followParams,
        querystring: followEpisodeOrderCatalogQuery,
        response: {
          200: followEpisodeOrderCatalog,
          503: messageResponse,
          ...ownerErrors,
        },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      const ref = follow && parseCatalogId(follow.titleId)
      if (ref?.type !== 'tv')
        return reply.code(404).send(followNotFound)

      try {
        return await customOrderCatalog(ref.tmdbId, request.query.season)
      }
      catch {
        return reply.code(503).send({ message: 'tmdb_unavailable' })
      }
    },
  )

  app.put(
    '/follows/:id/episode-order',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'putFollowEpisodeOrder',
        tags: ['Follow'],
        params: followParams,
        body: updateFollowEpisodeOrder,
        response: {
          200: followEpisodeOrderSaved,
          400: messageResponse,
          409: messageResponse,
          422: messageResponse,
          503: messageResponse,
          ...ownerErrors,
        },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      const ref = follow && parseCatalogId(follow.titleId)
      if (ref?.type !== 'tv')
        return reply.code(404).send(followNotFound)

      const { groupId, releaseTitle, ...expected } = request.body
      const result = await saveFollowAnimeOrder(
        ref.tmdbId,
        groupId,
        releaseTitle,
        expected,
      )
      if (!result.entry) {
        if (result.reason === 'unavailable')
          return reply.code(503).send({ message: 'tmdb_unavailable' })
        if (result.reason === 'conflict')
          return reply.code(409).send({ message: 'episode_order_conflict' })
        return reply
          .code(422)
          .send({ message: result.code ?? 'episode_order_mismatch' })
      }

      const {
        absolute,
        season: verifiedSeason,
        episode: verifiedEpisode,
      } = result.entry
      return {
        groupId,
        absolute,
        season: verifiedSeason,
        episode: verifiedEpisode,
      }
    },
  )

  app.delete(
    '/follows/:id/episode-order',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'deleteFollowEpisodeOrder',
        tags: ['Follow'],
        params: followParams,
        response: { 200: messageResponse, ...ownerErrors },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)
      const ref = follow && parseCatalogId(follow.titleId)
      if (ref?.type !== 'tv')
        return reply.code(404).send(followNotFound)

      removeAnimeNumbering(ref.tmdbId)
      return { message: 'Episode order disabled' }
    },
  )

  app.get(
    '/follows/:id/candidates',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowCandidates',
        tags: ['Follow'],
        params: followParams,
        querystring: followCandidatesQuery,
        response: { 200: followCandidatesResponse, ...ownerErrors },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      if (!followById(id))
        return reply.code(404).send(followNotFound)

      return followCandidates(id, request.query.season, request.query.episode)
    },
  )

  app.post(
    '/follows/:id/search',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postFollowSearch',
        tags: ['Follow'],
        params: followParams,
        response: {
          200: messageResponse,
          409: messageResponse,
          ...ownerErrors,
        },
      },
    },
    async (request, reply) => {
      const follow = followById(request.params.id)

      if (!follow)
        return reply.code(404).send(followNotFound)

      // На паузе и остановленные планировщик не смотрит: поиск бы не прошёл
      if (follow.state !== 'active')
        return reply.code(409).send({ message: 'follow_not_active' })

      requestFollowSearch(follow.id, 'manual')
      return { message: 'Search requested' }
    },
  )

  app.get(
    '/follow/activity',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowActivity',
        tags: ['Follow'],
        querystring: followActivityQuery,
        response: { 200: followActivityResponse, 401: messageResponse },
      },
    },
    async (request) => {
      const { follow, ...query } = request.query

      return followActivity({ ...query, followId: follow })
    },
  )

  app.post(
    '/follow/unsure/:id/confirm',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postFollowUnsureConfirm',
        tags: ['Follow'],
        params: followParams,
        response: { 200: messageResponse, ...ownerErrors },
      },
    },
    async (request, reply) => {
      // На паузе алиас запоминается, а решатель подождёт возобновления
      if ((await confirmUnsure(request.params.id)) === 'not_found')
        return reply.code(404).send({ message: 'Entry not found' })

      return { message: 'Release confirmed' }
    },
  )

  app.post(
    '/follow/unsure/:id/dismiss',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postFollowUnsureDismiss',
        tags: ['Follow'],
        params: followParams,
        response: { 200: messageResponse, ...ownerErrors },
      },
    },
    async (request, reply) => {
      if (!dismissUnsure(request.params.id))
        return reply.code(404).send({ message: 'Entry not found' })

      return { message: 'Release dismissed' }
    },
  )

  app.get(
    '/follow/queue',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowQueue',
        tags: ['Follow'],
        response: { 200: followQueueResponse, 401: messageResponse },
      },
    },
    async () => ({ items: await followQueue() }),
  )

  app.get(
    '/follow/blocklist',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'getFollowBlocklist',
        tags: ['Follow'],
        response: { 200: blocklistResponse, 401: messageResponse },
      },
    },
    async () => ({
      items: listBlocklist().map(row => ({
        id: row.id,
        titleId: row.titleId,
        infoHash: row.infoHash,
        releaseTitle: row.releaseTitle,
        reason: row.reason,
        episodes:
          row.episodes?.map(parseEpisodeKey).sort(compareEpisodes) ?? null,
        createdAt: row.createdAt.toISOString(),
        expiresAt: row.expiresAt?.toISOString() ?? null,
      })),
    }),
  )

  app.post(
    '/follow/blocklist',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'postFollowBlocklist',
        tags: ['Follow'],
        body: blockReleaseBody,
        response: {
          200: messageResponse,
          409: messageResponse,
          ...ownerErrors,
        },
      },
    },
    async (request, reply) => {
      const { followId, candidateId } = request.body
      const result = blockFromSnapshot(followId, candidateId)

      if (result === 'not_found')
        return reply.code(404).send({ message: 'Release not found' })

      // Снимок прежней версии не знает показов раздачи без infohash
      if (result === 'release_unknown')
        return reply.code(409).send({ message: 'release_unknown' })

      return { message: 'Release blocked' }
    },
  )

  app.delete(
    '/follow/blocklist/:id',
    {
      onRequest: requireOwner,
      schema: {
        operationId: 'deleteFollowBlocklist',
        tags: ['Follow'],
        params: blocklistParams,
        response: { 200: messageResponse, ...ownerErrors },
      },
    },
    async (request, reply) => {
      if (!unblockRelease(request.params.id))
        return reply.code(404).send({ message: 'Entry not found' })

      return { message: 'Entry removed' }
    },
  )
}

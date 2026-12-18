import { hasAddonCatalogs } from '../services/addons/catalog.ts'
import { hasAddonStreams } from '../services/addons/streams.ts'
import { diagnosticContext } from '../services/diagnostics/index.ts'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { messageResponse } from '../dto/common.ts'
import { continueRow, homeQuery, homeResponse } from '../dto/home.ts'
import { playableMediaFile } from '../services/library/folders.ts'
import type { ContinueRow } from '../dto/home.ts'
import { minePersonalError } from '../dto/minePersonal.ts'
import {
  canManageLibrary,
  requireViewer,
  viewerStillOnProfile,
} from '../middleware/auth.ts'
import { hasSearchableIndexers } from '../services/indexers/index.ts'
import {
  downloadingHomeRow,
  libraryFileRows,
  libraryHomeRows,
  unmatchedHomeRow,
} from '../services/library/home.ts'
import { withPosterRatings } from '../services/mine/index.ts'
import { personalHomeRows } from '../services/mine/home.ts'
import { getContinueRow } from '../services/sources/continue.ts'
import { getHomeRows, TmdbError } from '../services/tmdb/index.ts'
import { sendTmdbError } from './catalog.ts'
import { allowedTitleIds, hasAgeLimit } from '../services/profiles/access.ts'

function libraryContinue(row: ContinueRow, profileId: string): ContinueRow {
  return {
    ...row,
    items: row.items.flatMap((item) => {
      if (!item.mediaFileId || !playableMediaFile(item.mediaFileId, profileId))
        return []
      return [
        {
          ...item,
          file: null,
          addonHttp: undefined,
          continuation: undefined,
          followNewEpisode: undefined,
          followUpdate: undefined,
        },
      ]
    }),
  }
}

export const homeRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '',
    {
      config: { guest: true },
      onRequest: requireViewer,
      schema: {
        operationId: 'getHome',
        tags: ['Catalog'],
        querystring: homeQuery,
        response: {
          200: homeResponse,
          400: messageResponse,
          401: messageResponse,
          409: minePersonalError,
          502: messageResponse,
          503: messageResponse,
        },
      },
    },
    async (request, reply) => {
      const { mode, language, personalContinue, expectedProfileId }
        = request.query
      const { profileId } = request
      const current = () =>
        request.guest
          ? viewerStillOnProfile(
              request,
              expectedProfileId ?? request.profileId,
            )
          : !personalContinue
            || (!!expectedProfileId
              && viewerStillOnProfile(request, expectedProfileId))
      if (!current())
        return reply.code(409).send({ kind: 'profileChanged' })
      // «Продолжить» и личные ряды (только на главной) собираются вместе с TMDB
      // и стоят перед ним; упавший свой ряд главную не роняет
      const [catalog, resume, unmatched, downloading, library, personal]
        = await Promise.allSettled([
          mode === 'library' ? [] : getHomeRows(mode, language),
          getContinueRow(
            profileId,
            request.guest ? 'library' : mode,
            language,
            diagnosticContext(request),
            !!personalContinue,
          ).then(row =>
            request.guest ? libraryContinue(row, profileId) : row,
          ),
          unmatchedHomeRow(
            mode,
            language,
            canManageLibrary(request) && !hasAgeLimit(profileId),
          ),
          downloadingHomeRow(mode, language, profileId, !request.guest),
          libraryHomeRows(mode, language, profileId),
          mode === 'all' && !request.guest
            ? personalHomeRows(profileId, language)
            : [],
        ])
      // Личные намерения выше свежих добавлений; подборки — после библиотеки.
      const personalRows
        = personal.status === 'fulfilled' ? personal.value : []
      const libraryRows = library.status === 'fulfilled' ? library.value : []
      const titleRows
        = mode === 'all'
          ? [
              ...personalRows.filter(row => row.id !== 'collection'),
              ...libraryRows,
              ...personalRows.filter(row => row.id === 'collection'),
            ]
          : [...libraryRows, ...personalRows]
      const own = [
        ...(resume.status === 'fulfilled' && resume.value.items.length > 0
          ? [resume.value]
          : []),
        ...(unmatched.status === 'fulfilled' ? unmatched.value : []),
        ...(downloading.status === 'fulfilled'
          ? downloading.value.map(row => ({
              ...row,
              items: withPosterRatings(row.items, profileId),
            }))
          : []),
        ...titleRows.map(row => ({
          ...row,
          items: withPosterRatings(row.items, profileId),
        })),
        // Домашнее видео и «Без описания» — после тайтлов библиотеки
        ...libraryFileRows(mode, profileId),
      ]

      if (!current())
        return reply.code(409).send({ kind: 'profileChanged' })
      const hasSources = !request.guest && hasSearchableIndexers()
      const addonStreams = !request.guest && hasAddonStreams()
      const addonCatalogs
        = !request.guest && mode !== 'library' && hasAddonCatalogs()

      if (catalog.status === 'fulfilled') {
        const allowed = await allowedTitleIds(
          profileId,
          catalog.value.flatMap(row => row.items.map(item => item.id)),
        )
        if (!current())
          return reply.code(409).send({ kind: 'profileChanged' })
        return {
          rows: [
            ...own,
            ...catalog.value
              .map(row => ({
                ...row,
                items: withPosterRatings(
                  row.items.filter(item => allowed.has(item.id)),
                  profileId,
                ),
              }))
              .filter(row => row.items.length),
          ],
          hasSources,
          ...(addonStreams && { hasAddonStreams: true }),
          ...(addonCatalogs && { hasAddonCatalogs: true }),
        }
      }

      // Свои ряды полезны и без сети, и без ключа TMDB. Клиент отдельно
      // показывает причину отсутствия каталога, не закрывая личные данные.
      const err: unknown = catalog.reason
      const config = err instanceof TmdbError && err.kind === 'config'

      if (own.length > 0) {
        return {
          rows: own,
          hasSources,
          ...(addonStreams && { hasAddonStreams: true }),
          ...(addonCatalogs && { hasAddonCatalogs: true }),
          catalogError: config
            ? ('notConfigured' as const)
            : ('unavailable' as const),
        }
      }

      return sendTmdbError(reply, err)
    },
  )

  app.get(
    '/continue',
    {
      config: { guest: true },
      onRequest: requireViewer,
      schema: {
        operationId: 'getHomeContinue',
        tags: ['Catalog'],
        querystring: homeQuery,
        response: {
          200: continueRow,
          400: messageResponse,
          401: messageResponse,
          409: minePersonalError,
        },
      },
    },
    async (request, reply) => {
      const { mode, language, personalContinue, expectedProfileId }
        = request.query
      const current = () =>
        request.guest
          ? viewerStillOnProfile(
              request,
              expectedProfileId ?? request.profileId,
            )
          : !personalContinue
            || (!!expectedProfileId
              && viewerStillOnProfile(request, expectedProfileId))
      if (!current())
        return reply.code(409).send({ kind: 'profileChanged' })

      const row = await getContinueRow(
        request.profileId,
        request.guest ? 'library' : mode,
        language,
        diagnosticContext(request),
        !!personalContinue,
      )
      if (!current())
        return reply.code(409).send({ kind: 'profileChanged' })
      return request.guest ? libraryContinue(row, request.profileId) : row
    },
  )
}

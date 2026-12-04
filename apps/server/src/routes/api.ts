import { addonViewerRoutes } from './addonViewer.ts'
import { speedtestRoutes } from './speedtest.ts'
import { diagnosticRoutes } from './diagnostics.ts'
import { libraryMaintenanceRoutes } from './libraryMaintenance.ts'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { aboutRoutes } from './about.ts'
import { authRoutes } from './auth.ts'
import { backupRoutes } from './backups.ts'
import { catalogRoutes } from './catalog.ts'
import { collectionRoutes } from './collections.ts'
import { deviceRoutes } from './devices.ts'
import { engineRoutes } from './engine.ts'
import { externalListRoutes } from './externalLists.ts'
import { followRoutes } from './follow.ts'
import { guestRequestRoutes } from './guestRequests.ts'
import { guestRoutes } from './guests.ts'
import { hlsRoutes } from './hls.ts'
import { homeRoutes } from './home.ts'
import { imageRoutes } from './images.ts'
import { indexerManagerRoutes } from './indexerManagers.ts'
import { httpAddonRoutes } from './httpAddons.ts'
import { indexerRoutes } from './indexers.ts'
import { librariesRoutes } from './libraries.ts'
import { libraryRoutes } from './library.ts'
import { libraryNotifyRoutes } from './libraryNotify.ts'
import { logRoutes } from './logs.ts'
import { mineRoutes } from './mine.ts'
import { netRoutes } from './net.ts'
import { notificationRoutes } from './notifications.ts'
import { overviewRoutes } from './overview.ts'
import { playbackRoutes } from './playback.ts'
import { profileImportRoutes } from './profileImports.ts'
import { profileRoutes } from './profiles.ts'
import { settingsRoutes } from './settings.ts'
import { subtitleSettingsRoutes } from './subtitleSettings.ts'
import { simklRoutes } from './simkl.ts'
import { setupRoutes } from './setup.ts'
import { storageRoutes } from './storage.ts'
import { streamRoutes } from './stream.ts'
import { titleRoutes } from './titles.ts'
import { titleCleanupRoutes } from './titleCleanup.ts'
import { torrentRoutes } from './torrents.ts'
import { transferRoutes } from './transfer.ts'
import { updateRoutes } from './updates.ts'
import { usenetOwnerRoutes, usenetViewerRoutes } from './usenet.ts'
import { userRoutes } from './users.ts'
import { watchTogetherRoutes } from './watchTogether.ts'
import { WatchTogetherRegistry } from '../services/watchTogether/registry.ts'

export const apiRoutes: FastifyPluginAsyncZod = async (app) => {
  const rooms = new WatchTogetherRegistry()
  app.decorate('watchTogether', rooms)
  app.addHook('preClose', async () => rooms.close())
  app.register(watchTogetherRoutes, { prefix: '/watch-together' })

  app.get(
    '/health',
    {
      // HEALTHCHECK образа дёргает роут каждые 30 с: без этого он забивает лог
      logLevel: 'warn',
      schema: {
        operationId: 'getHealth',
        tags: ['Health'],
        response: {
          200: z.object({ status: z.literal('ok') }),
        },
      },
    },
    (_request, reply) => {
      // Обёртка ТВ проверяет адрес со своей страницы на file:// (origin null).
      // Роут публичный и без cookie, поэтому открыт любому origin
      reply.header('Access-Control-Allow-Origin', '*')

      return { status: 'ok' as const }
    },
  )

  app.register(aboutRoutes, { prefix: '/about' })
  app.register(overviewRoutes, { prefix: '/overview' })
  app.register(updateRoutes, { prefix: '/updates' })
  app.register(notificationRoutes, { prefix: '/notifications' })
  app.register(guestRequestRoutes, { prefix: '/guest-requests' })
  app.register(authRoutes, { prefix: '/auth' })
  app.register(userRoutes, { prefix: '/users' })
  app.register(guestRoutes, { prefix: '/guests' })
  app.register(catalogRoutes, { prefix: '/catalog' })
  app.register(homeRoutes, { prefix: '/home' })
  app.register(imageRoutes, { prefix: '/img' })
  app.register(indexerRoutes, { prefix: '/indexers' })
  app.register(addonViewerRoutes)
  app.register(httpAddonRoutes, { prefix: '/sources/http-addons' })
  app.register(indexerManagerRoutes, { prefix: '/indexer-managers' })
  app.register(titleRoutes, { prefix: '/titles' })
  app.register(usenetViewerRoutes)
  app.register(usenetOwnerRoutes, { prefix: '/usenet' })
  app.register(mineRoutes, { prefix: '/mine' })
  app.register(collectionRoutes, { prefix: '/collections' })
  app.register(torrentRoutes, { prefix: '/torrents' })
  app.register(titleCleanupRoutes, { prefix: '/torrents/cleanup' })
  app.register(streamRoutes, { prefix: '/stream' })
  app.register(libraryMaintenanceRoutes, { prefix: '/library-maintenance' })
  app.register(libraryRoutes, { prefix: '/library' })
  app.register(librariesRoutes, { prefix: '/libraries' })
  app.register(hlsRoutes, { prefix: '/hls' })
  app.register(storageRoutes, { prefix: '/storage' })
  app.register(libraryNotifyRoutes, { prefix: '/storage/media-servers' })
  app.register(backupRoutes, { prefix: '/backups' })
  app.register(transferRoutes, { prefix: '/transfer' })
  app.register(netRoutes, { prefix: '/net' })
  app.register(speedtestRoutes, { prefix: '/speedtest' })
  app.register(settingsRoutes, { prefix: '/settings' })
  app.register(externalListRoutes, { prefix: '/settings/external-lists' })
  app.register(subtitleSettingsRoutes, { prefix: '/settings' })
  app.register(setupRoutes, { prefix: '/setup' })
  app.register(playbackRoutes)
  app.register(followRoutes)
  app.register(profileRoutes, { prefix: '/profiles' })
  app.register(profileImportRoutes, { prefix: '/profiles' })
  app.register(simklRoutes, { prefix: '/profiles/:id/simkl' })
  app.register(deviceRoutes, { prefix: '/devices' })
  app.register(engineRoutes, { prefix: '/engine' })
  app.register(logRoutes, { prefix: '/logs' })
  app.register(diagnosticRoutes, { prefix: '/diagnostics' })
}

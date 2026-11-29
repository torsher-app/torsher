import type { LibraryNotifyConnection } from '@torsher/api-client'

export type LibraryNotifyProvider = LibraryNotifyConnection['provider']

export const libraryNotifyProviders = ['plex', 'jellyfin'] as const
export const libraryNotifyName = { plex: 'Plex', jellyfin: 'Jellyfin' }

export function libraryNotifyErrorKey(kind?: string | null) {
  switch (kind) {
    case 'auth':
      return 'panel.settings.storage.mediaServers.auth'
    case 'mapping':
    case 'stale':
      return 'panel.settings.storage.mediaServers.mapping'
    case 'invalid':
    case 'blocked':
    case 'needs_confirmation':
    case 'address_changed':
    case 'unsupported':
      return 'panel.settings.storage.mediaServers.network'
    default:
      return 'panel.settings.storage.mediaServers.unavailable'
  }
}

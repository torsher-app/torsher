import type { TitleTorrents } from '@torsher/api-client'
import { getErrorStatus } from '@torsher/api-client'
import { api } from '../api.ts'
import type { AutomaticPlayback } from './continue.ts'
import { playerRoute } from './continue.ts'

export type KnownTorrent = TitleTorrents['items'][number]
export interface KnownTarget {
  season?: number | null
  episode?: number | null
}

/** An explicit selection is exact, including ambiguous manifests and resolving magnets. */
export function knownTorrentRoute(
  titleId: string,
  item: KnownTorrent,
  target: KnownTarget = {},
  automatic?: AutomaticPlayback,
) {
  if (item.status === 'ready' && item.targetFileIndex !== null) {
    return playerRoute(
      { torrentId: item.torrentId, fileIndex: item.targetFileIndex },
      { id: titleId, ...target },
      undefined,
      automatic,
    )
  }
  return {
    path: `/title/${titleId}/files/${item.torrentId}`,
    query: {
      season: target.season != null ? String(target.season) : undefined,
      episode: target.episode != null ? String(target.episode) : undefined,
    },
  }
}

/** Multiple versions require the viewer's choice; no inferred title progress. */
export function knownPlaybackRoute(
  titleId: string,
  items: KnownTorrent[],
  target: KnownTarget = {},
  automatic?: AutomaticPlayback,
) {
  if (items.length === 0)
    return undefined
  if (items.length === 1)
    return knownTorrentRoute(titleId, items[0]!, target, automatic)
  return {
    path: `/title/${titleId}/sources`,
    query: {
      season: target.season != null ? String(target.season) : undefined,
      episode: target.episode != null ? String(target.episode) : undefined,
    },
  }
}

/** Only 404 means an older server; access and network failures remain errors. */
export async function getKnownTorrents(
  id: string,
  target: KnownTarget = {},
  signal?: AbortSignal,
) {
  try {
    return await api.titles.getTitleTorrents(
      id,
      target.season != null && target.episode != null
        ? { season: String(target.season), episode: String(target.episode) }
        : undefined,
      { signal },
    )
  }
  catch (error) {
    if (getErrorStatus(error) === 404)
      return { items: [] }
    throw error
  }
}

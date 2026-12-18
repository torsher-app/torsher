import type { KnownTorrent } from './knownTorrents.ts'
import { beforeEach, expect, it, vi } from 'vitest'
import {
  getKnownTorrents,
  knownPlaybackRoute,
  knownTorrentRoute,
} from './knownTorrents.ts'

const request = vi.hoisted(() => vi.fn())
vi.mock('../api.ts', () => ({
  api: { titles: { getTitleTorrents: request } },
}))
vi.mock('@torsher/api-client', async original => ({
  ...(await original<typeof import('@torsher/api-client')>()),
  getErrorStatus: (error: { status?: number }) => error.status,
}))
const movie: KnownTorrent = {
  torrentId: 'manual',
  name: 'Demo movie',
  status: 'ready',
  retention: 'cache',
  needsReload: true,
  quality: null,
  voice: null,
  size: 0,
  fileCount: 1,
  seasons: [],
  downloading: false,
  downloadProgress: null,
  files: [],
  targetFileIndex: 7,
}
beforeEach(() => vi.resetAllMocks())
it('plays the exact server-resolved file even when its cache needs data', () => {
  expect(knownPlaybackRoute('title', [movie])).toEqual({
    path: '/play/manual/7',
    query: {
      title: 'title',
      season: undefined,
      episode: undefined,
      voice: undefined,
      automatic: undefined,
    },
  })
})
it('asks for a version when several known releases cover the target', () => {
  expect(
    knownPlaybackRoute('show', [movie, { ...movie, torrentId: 'other' }], {
      season: 0,
      episode: 3,
    }),
  ).toEqual({
    path: '/title/show/sources',
    query: { season: '0', episode: '3' },
  })
})
it.each(['ready', 'resolving'] as const)(
  'opens ambiguous %s manifests without guessing the largest file',
  (status) => {
    expect(
      knownTorrentRoute(
        'show',
        { ...movie, status, targetFileIndex: null },
        { season: 0, episode: 3 },
      ),
    ).toEqual({
      path: '/title/show/files/manual',
      query: { season: '0', episode: '3' },
    })
  },
)
it('does not invent playback history when there are no known releases', () => {
  expect(knownPlaybackRoute('show', [])).toBeUndefined()
})
it('uses 404 only as the old-server compatibility signal', async () => {
  request
    .mockRejectedValueOnce({ status: 404 })
    .mockRejectedValueOnce({ status: 403 })
    .mockRejectedValueOnce({ status: 503 })
  expect(await getKnownTorrents('title')).toEqual({ items: [] })
  await expect(getKnownTorrents('title')).rejects.toEqual({ status: 403 })
  await expect(getKnownTorrents('title')).rejects.toEqual({ status: 503 })
})
it('sends both special-season target fields, preserving zero', async () => {
  request.mockResolvedValue({ items: [] })
  await getKnownTorrents('show', { season: 0, episode: 3 })
  expect(request).toHaveBeenCalledWith(
    'show',
    { season: '0', episode: '3' },
    { signal: undefined },
  )
})

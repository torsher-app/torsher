import { parseRelease } from '@torsher/release-parser'
import type { EngineTorrentState } from '../engine/index.ts'
import { releaseOf } from '../library/status.ts'
import { titleTorrents } from '../torrents/index.ts'
import { titleFiles } from './files.ts'
import type { TitleFile } from './files.ts'

export function fileMatchesTarget(
  file: TitleFile,
  season: number,
  episode: number,
) {
  return (
    file.season === season
    && file.episode !== undefined
    && file.episode <= episode
    && (file.episodeTo ?? file.episode) >= episode
  )
}

export function knownTitleTorrents(
  profileId: string,
  titleId: string,
  target?: { season: number, episode: number },
  live?: Map<string, EngineTorrentState>,
) {
  const isMovie = titleId.startsWith('tmdb:movie:')

  return {
    items: titleTorrents(titleId)
      .filter(torrent => torrent.status !== 'failed')
      .flatMap((torrent) => {
        const all = titleFiles(torrent, {
          profileId,
          titleId,
          kind: isMovie ? 'movie' : 'series',
        })
        const files = target
          ? all.filter(file =>
              fileMatchesTarget(file, target.season, target.episode),
            )
          : all
        // Unmatched files remain discoverable through the Files screen; they are never guessed into an episode.
        if (
          torrent.status === 'ready'
          && target
          && !files.length
          && !all.some(
            file => file.season === undefined || file.episode === undefined,
          )
        ) {
          return []
        }

        const parsed = parseRelease(torrent.name)
        const release = releaseOf(torrent)
        const fileSeasons = [
          ...new Set(
            all
              .map(file => file.season)
              .filter((season): season is number => season !== undefined),
          ),
        ]
        const seasons = (
          fileSeasons.length ? fileSeasons : !isMovie ? parsed.seasons : []
        ).sort((a, b) => a - b)
        const sized = files.length ? files : all
        const size = sized.reduce((sum, file) => sum + file.size, 0)
        const state = live?.get(torrent.infoHash)
        const downloading
          = torrent.retention === 'keep'
            && !!state
            && !state.paused
            && state.bytesWanted > 0
            && state.wantedCompleted < state.bytesWanted
        const downloadProgress = downloading
          ? Math.min(1, state.wantedCompleted / state.bytesWanted)
          : null

        return [
          {
            torrentId: torrent.id,
            name: torrent.name,
            status: torrent.status as 'ready' | 'resolving',
            retention: torrent.retention,
            needsReload: !torrent.inEngine,
            quality: release?.quality ?? null,
            voice: release?.voice ?? null,
            size,
            fileCount: all.length,
            seasons,
            downloading,
            downloadProgress,
            targetFileIndex:
              files.length === 1 && (target || isMovie)
                ? files[0]!.fileIndex
                : null,
            files: files.map(file => ({
              ...file,
              season: file.season ?? null,
              episode: file.episode ?? null,
              episodeTo: file.episodeTo ?? null,
              download: null,
            })),
          },
        ]
      }),
  }
}

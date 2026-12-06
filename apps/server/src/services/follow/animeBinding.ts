import type {
  AnimeTorrentBinding,
  Follow,
  FollowPendingCandidate,
  Torrent,
} from '../../db/schema.ts'
import { parseRelease } from '@torsher/release-parser'
import { and, eq, gte, isNull, lte, or } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import {
  followEpisodes,
  follows,
  mediaFiles,
  torrents,
} from '../../db/schema.ts'
import { EngineError, selectFiles } from '../engine/index.ts'
import { groupForTorrent } from '../libraryMaintenance/provenance.ts'
import { withTorrentStorageMutation } from '../storage/moving.ts'
import { getTorrent, withSubtitles } from '../torrents/index.ts'
import { downloadOrder } from '../torrents/order.ts'
import { animeEntry, animeVideoIndex, currentAnimeEntry } from './animeMap.ts'
import { torrentDownloadingEpisodes } from './episodes.ts'
import { episodeKey } from './wanted.ts'

export function animeEpisodeAlreadyPlaced(
  binding: Pick<AnimeTorrentBinding, 'titleId' | 'season' | 'episode'>,
) {
  const { titleId, season, episode } = binding
  return !!getDb()
    .select({ id: mediaFiles.id })
    .from(mediaFiles)
    .where(
      and(
        eq(mediaFiles.titleId, titleId),
        eq(mediaFiles.state, 'present'),
        eq(mediaFiles.season, season),
        lte(mediaFiles.episode, episode),
        or(eq(mediaFiles.episode, episode), gte(mediaFiles.episodeTo, episode)),
      ),
    )
    .get()
}

export function eligibleAnimeTarget(
  follow: Pick<Follow, 'id' | 'titleId'>,
  candidate: FollowPendingCandidate,
  torrentId?: string,
) {
  const proof = candidate.animeEpisode
  const entry = proof && currentAnimeEntry(proof)
  if (!entry || entry.titleId !== follow.titleId)
    return false

  const current = getDb()
    .select()
    .from(follows)
    .where(eq(follows.id, follow.id))
    .get()
  if (
    !current
    || current.titleId !== entry.titleId
    || current.kind !== 'series'
    || current.state !== 'active'
    || current.mode !== 'download'
    || entry.season < current.startSeason
    || (entry.season === current.startSeason
      && entry.episode < current.startEpisode)
    || animeEpisodeAlreadyPlaced(entry)
  ) {
    return false
  }

  const reserved = getDb()
    .select({ torrentId: followEpisodes.torrentId })
    .from(followEpisodes)
    .where(
      and(
        eq(followEpisodes.followId, follow.id),
        eq(followEpisodes.season, entry.season),
        eq(followEpisodes.episode, entry.episode),
      ),
    )
    .get()
  if (
    (reserved?.torrentId && reserved.torrentId !== torrentId)
    || torrentDownloadingEpisodes(entry.titleId).has(episodeKey(entry))
  ) {
    return false
  }

  const listing = animeEntry(entry.titleId, parseRelease(candidate.title), [
    entry.alias,
  ])
  return 'entry' in listing && listing.entry.revision === entry.revision
}

function manualTitle(torrent: Pick<Torrent, 'matchStatus'>) {
  return torrent.matchStatus === 'user' || torrent.matchStatus === 'ignored'
}

function sameCandidate(
  binding: AnimeTorrentBinding,
  follow: Pick<Follow, 'id' | 'titleId'>,
  candidate: FollowPendingCandidate,
) {
  return (
    binding.titleId === follow.titleId
    && binding.followId === follow.id
    && binding.revision === candidate.animeEpisode?.revision
    && binding.listingTitle === candidate.title
  )
}

export function claimAnimeTorrent(
  torrent: Torrent,
  follow: Follow,
  candidate: FollowPendingCandidate,
) {
  const proof = candidate.animeEpisode
  if (
    !proof
    || !eligibleAnimeTarget(follow, candidate, torrent.id)
    || manualTitle(torrent)
    || torrent.animeBinding?.selectionPending
    || groupForTorrent(torrent.id)?.manualProtection
    || (torrent.titleId && torrent.titleId !== follow.titleId)
    || (candidate.infoHash
      && candidate.infoHash.toLowerCase() !== torrent.infoHash.toLowerCase())
    || torrent.status === 'failed'
  ) {
    return undefined
  }

  if (
    torrent.animeBinding
    && sameCandidate(torrent.animeBinding, follow, candidate)
  ) {
    return torrent
  }

  if (
    torrent.retention === 'keep'
    || torrent.selectedFiles?.length
    || (torrent.animeBinding
      && getDb()
        .select({ id: followEpisodes.followId })
        .from(followEpisodes)
        .where(eq(followEpisodes.torrentId, torrent.id))
        .get())
      || getDb()
        .select({ id: mediaFiles.id })
        .from(mediaFiles)
        .where(eq(mediaFiles.torrentId, torrent.id))
        .get()
  ) {
    return undefined
  }

  const binding: AnimeTorrentBinding = {
    ...proof,
    followId: follow.id,
    listingTitle: candidate.title,
    fileIndex: null,
  }
  return getDb()
    .update(torrents)
    .set({ animeBinding: binding })
    .where(eq(torrents.id, torrent.id))
    .returning()
    .get()
}

export function currentAnimeGrab(
  torrent: Torrent,
  follow: Follow,
  candidate: FollowPendingCandidate,
) {
  if (
    !torrent.animeBinding
    || manualTitle(torrent)
    || torrent.titleId !== follow.titleId
    || groupForTorrent(torrent.id)?.manualProtection
    || !sameCandidate(torrent.animeBinding, follow, candidate)
    || !eligibleAnimeTarget(follow, candidate, torrent.id)
  ) {
    return undefined
  }

  const { season, episode } = torrent.animeBinding
  const reservation = getDb()
    .select({ id: followEpisodes.torrentId, pending: followEpisodes.pending })
    .from(followEpisodes)
    .where(
      and(
        eq(followEpisodes.followId, follow.id),
        eq(followEpisodes.season, season),
        eq(followEpisodes.episode, episode),
      ),
    )
    .get()
  if (
    reservation?.id !== torrent.id
    || reservation.pending?.animeEpisode?.revision
    !== torrent.animeBinding.revision
    || reservation.pending.title !== candidate.title
  ) {
    return undefined
  }
  return torrent.animeBinding
}

export function bindAnimeVideo(
  torrent: Torrent,
  follow: Follow,
  candidate: FollowPendingCandidate,
  fileIndex: number,
) {
  const current = currentAnimeGrab(torrent, follow, candidate)
  if (
    !current
    || (current.fileIndex !== null && current.fileIndex !== fileIndex)
  ) {
    return undefined
  }

  return getDb()
    .update(torrents)
    .set({ animeBinding: { ...current, fileIndex } })
    .where(eq(torrents.id, torrent.id))
    .returning()
    .get()
}

export function linkedAnimeVideo(
  torrent: Partial<
    Pick<Torrent, 'animeBinding' | 'files' | 'id' | 'matchStatus' | 'titleId'>
  >,
) {
  const binding = torrent.animeBinding
  if (
    !binding
    || binding.selectionPending
    || binding.fileIndex === null
    || !torrent.id
    || torrent.titleId !== binding.titleId
    || manualTitle({ matchStatus: torrent.matchStatus ?? null })
    || animeVideoIndex(torrent.files ?? [], binding) !== binding.fileIndex
  ) {
    return undefined
  }

  const row = getDb()
    .select({ titleId: follows.titleId })
    .from(followEpisodes)
    .innerJoin(follows, eq(follows.id, followEpisodes.followId))
    .where(
      and(
        eq(followEpisodes.followId, binding.followId),
        eq(followEpisodes.torrentId, torrent.id),
        eq(followEpisodes.season, binding.season),
        eq(followEpisodes.episode, binding.episode),
        eq(followEpisodes.fileIndex, binding.fileIndex),
      ),
    )
    .get()
  return row?.titleId === binding.titleId
    ? { ...binding, fileIndex: binding.fileIndex }
    : undefined
}

/** Отпускает подтверждённую заявку, когда каталог или локальное правило изменили смысл до импорта. */
export function releaseStaleAnimeDownload(snapshot: Torrent) {
  const expected = snapshot.animeBinding
  if (!expected || expected.fileIndex === null)
    return Promise.resolve(false)
  const fileIndex = expected.fileIndex

  return withTorrentStorageMutation(snapshot.id, async () => {
    const current = getTorrent(snapshot.id)
    const binding = current?.animeBinding
    if (
      !current
      || current.infoHash !== snapshot.infoHash
      || binding?.revision !== expected.revision
      || binding.followId !== expected.followId
      || binding.fileIndex !== fileIndex
      || binding.listingTitle !== expected.listingTitle
    ) {
      return false
    }

    const db = getDb()
    const where = and(
      eq(followEpisodes.followId, binding.followId),
      eq(followEpisodes.torrentId, current.id),
      eq(followEpisodes.season, binding.season),
      eq(followEpisodes.episode, binding.episode),
      eq(followEpisodes.fileIndex, fileIndex),
    )
    const linked = db
      .select({ downloadedAt: followEpisodes.downloadedAt })
      .from(followEpisodes)
      .where(where)
      .get()
    if (linked?.downloadedAt)
      return false
    const group = groupForTorrent(current.id)
    if (
      !linked
      && (group?.origin !== 'follow'
        || db
          .select({ id: followEpisodes.followId })
          .from(followEpisodes)
          .where(eq(followEpisodes.torrentId, current.id))
          .get())
    ) {
      return false
    }
    if (
      db
        .select({ id: mediaFiles.id })
        .from(mediaFiles)
        .where(
          and(
            eq(mediaFiles.torrentId, current.id),
            eq(mediaFiles.fileIndex, fileIndex),
          ),
        )
        .get()
    ) {
      return false
    }

    // Не меняем ручное закрепление, смежный выбор и обязательства приватного источника.
    const expectedFiles = withSubtitles(current, [fileIndex])
    const selectedFiles = current.selectedFiles
    const hasExpectedSelection
      = selectedFiles?.length === expectedFiles.length
        && expectedFiles.every(index => selectedFiles.includes(index))
    let relinquish
      = current.retention === 'keep'
        && current.titleId === binding.titleId
        && !current.isPrivate
        && !current.fullDownload
        && !current.firstFiles?.length
        && !current.lowFiles?.length
        && !manualTitle(current)
        && !group?.manualProtection
        && hasExpectedSelection

    const changeEngine = relinquish && current.inEngine
    if (changeEngine) {
      db.update(torrents)
        .set({ animeBinding: { ...binding, selectionPending: true } })
        .where(eq(torrents.id, current.id))
        .run()
      try {
        await selectFiles(current.infoHash, [])
      }
      catch (error) {
        if (!(error instanceof EngineError) || error.kind !== 'not_found')
          throw error
      }
      // Ручная защита группы доступна без mutex движка.
      if (groupForTorrent(current.id)?.manualProtection) {
        await selectFiles(
          current.infoHash,
          downloadOrder(current, current.selectedFiles ?? []),
        )
        relinquish = false
      }
    }

    db.transaction((tx) => {
      if (relinquish || changeEngine) {
        const reconciled = { ...binding }
        delete reconciled.selectionPending
        tx.update(torrents)
          .set({
            animeBinding: reconciled,
            ...(relinquish && {
              retention: 'cache' as const,
              selectedFiles: null,
            }),
          })
          .where(eq(torrents.id, current.id))
          .run()
      }
      if (linked) {
        tx.update(followEpisodes)
          .set({
            torrentId: null,
            fileIndex: null,
            grabbedAt: null,
            grabbedTitle: null,
            waitUntil: null,
            pending: null,
            stateNote: null,
          })
          .where(and(where, isNull(followEpisodes.downloadedAt)))
          .run()
      }
    })
    return true
  })
}

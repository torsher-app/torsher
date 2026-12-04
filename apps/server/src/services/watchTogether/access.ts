import { stat } from 'node:fs/promises'
import type { FastifyRequest } from 'fastify'
import type { MediaFile } from '../../db/schema.ts'
import { and, eq, ne, placeholder } from 'drizzle-orm'
import { prepareForDb } from '../../db/prepare.ts'
import { libraries, libraryFolders, mediaFiles } from '../../db/schema.ts'
import {
  streamSubjectOf,
  viewerStillOnProfile,
} from '../../middleware/auth.ts'
import { getDevice } from '../devices/index.ts'
import { currentGuestSession } from '../guests/auth.ts'
import { absolutePathOf, getMediaFile } from '../library/files.ts'
import { libraryFileVisible } from '../library/folders.ts'
import {
  libraryProbeKey,
  libraryRevisionMatches,
} from '../library/playedSource.ts'
import { getSession } from '../media/sessions.ts'
import { liveViewingAttempt } from '../mine/viewing.ts'
import { titleAllowed } from '../profiles/access.ts'
import {
  defaultProfile,
  getHouseholdProfile,
  getProfile,
} from '../profiles/index.ts'
import { sessionAccessible } from '../profiles/playbackAccess.ts'
import { parseCatalogId } from '../tmdb/mappers.ts'
import { sessionVersionOf } from '../users/session.ts'

export interface RoomSource {
  mediaFileId: string
  title: { id: string, season?: number, episode?: number }
  revision: string
  durationSec: number
}

export interface RoomViewer {
  profileId: string
  subject: string
  name: string
  current: () => boolean
}

export function viewerOf(request: FastifyRequest): RoomViewer | undefined {
  const { profileId, userId, deviceId, guest } = request
  const subject = streamSubjectOf(request)
  const profile = getProfile(profileId)
  if (!subject || !profile || !viewerStillOnProfile(request, profileId))
    return undefined
  const base = { profileId, subject, name: profile.name }
  if (guest) {
    return {
      ...base,
      current: () => {
        const session = currentGuestSession(guest.sessionId)
        return (
          session?.profileId === profileId && session.version === guest.version
        )
      },
    }
  }
  if (deviceId) {
    return {
      ...base,
      current: () => {
        const device = getDevice(deviceId)
        if (device?.purpose !== 'viewer' || !getHouseholdProfile(profileId))
          return false
        const selected
          = device.profileId && getHouseholdProfile(device.profileId)
        if (selected)
          return selected.id === profileId
        const fallback = defaultProfile()
        return !fallback.pinHash && fallback.id === profileId
      },
    }
  }
  const ownerVersion = sessionVersionOf(userId)
  return {
    ...base,
    current: () =>
      ownerVersion !== undefined
      && sessionVersionOf(userId) === ownerVersion
      && !!getHouseholdProfile(profileId),
  }
}

const roomFileById = prepareForDb(db =>
  db
    .select({
      libraryId: libraryFolders.libraryId,
      folderPath: libraryFolders.path,
      relPath: mediaFiles.relPath,
      titleId: mediaFiles.titleId,
      season: mediaFiles.season,
      episode: mediaFiles.episode,
      episodeTo: mediaFiles.episodeTo,
    })
    .from(mediaFiles)
    .innerJoin(libraryFolders, eq(libraryFolders.id, mediaFiles.folderId))
    .innerJoin(libraries, eq(libraries.id, libraryFolders.libraryId))
    .where(
      and(
        eq(mediaFiles.id, placeholder('id')),
        eq(mediaFiles.state, 'present'),
        ne(libraries.kind, 'home'),
      ),
    )
    .prepare(),
)

function canonicalTitle(
  file: Pick<MediaFile, 'titleId' | 'season' | 'episode' | 'episodeTo'>,
): RoomSource['title'] | undefined {
  const id = file.titleId
  const title = id && parseCatalogId(id)
  if (!id || !title)
    return undefined
  if (title.type === 'movie' && !file.episode)
    return { id }
  if (
    title.type === 'tv'
    && file.season !== null
    && file.episode
    && file.episode > 0
    && (file.episodeTo ?? file.episode) === file.episode
  ) {
    return { id, season: file.season, episode: file.episode }
  }
  return undefined
}

function sameTitle(
  left: RoomSource['title'] | undefined,
  right: RoomSource['title'],
) {
  return (
    left?.id === right.id
    && left.season === right.season
    && left.episode === right.episode
  )
}

export function resolveRoomSource(source: RoomSource) {
  const file = roomFileById().get({ id: source.mediaFileId })
  return file && sameTitle(canonicalTitle(file), source.title)
    ? file
    : undefined
}

export function roomSourcePath(source: RoomSource) {
  const file = resolveRoomSource(source)
  return file && absolutePathOf({ path: file.folderPath }, file)
}

export function roomSourceVisible(
  source: RoomSource,
  viewer: RoomViewer,
  file = resolveRoomSource(source),
) {
  return (
    !!file
    && viewer.current()
    && libraryFileVisible(file.libraryId, source.title.id, viewer.profileId)
  )
}

export async function roomSourceAllowed(
  source: RoomSource,
  viewer: RoomViewer,
) {
  return (
    (await titleAllowed(viewer.profileId, source.title.id))
    && roomSourceVisible(source, viewer)
  )
}

export async function roomSourceCurrent(source: RoomSource) {
  const path = roomSourcePath(source)
  return (
    !!path
    && (await libraryRevisionMatches(path, source.mediaFileId, source.revision))
    && roomSourcePath(source) === path
  )
}

export async function roomSourceOfPlayback(
  viewer: RoomViewer,
  sessionId: string,
) {
  const session = getSession(sessionId, viewer.subject)
  const mediaFileId = session?.library?.id
  const durationSec = session?.hls?.duration ?? session?.media?.duration
  const revision = session?.playedEvidence?.probeKey
  if (
    !session
    || session.status !== 'ready'
    || !mediaFileId
    || !durationSec
    || !Number.isFinite(durationSec)
    || durationSec <= 0
    || !revision
    || session.torrent
    || session.addonMedia
    || liveViewingAttempt(sessionId)?.cycleKey
    || !sessionAccessible(session, viewer.profileId)
  ) {
    return undefined
  }
  const found = getMediaFile(mediaFileId)
  const title = found && canonicalTitle(found.file)
  if (!found || !title)
    return undefined
  const source = { mediaFileId, title, durationSec, revision }
  if (!(await roomSourceAllowed(source, viewer)))
    return undefined
  const info = await stat(found.path).catch(() => undefined)
  if (
    !info?.isFile()
    || revision !== libraryProbeKey(mediaFileId, info)
    || roomSourcePath(source) !== found.path
    || !roomSourceVisible(source, viewer)
    || getSession(sessionId, viewer.subject) !== session
  ) {
    return undefined
  }
  return source
}

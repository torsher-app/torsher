import { constants } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { and, desc, eq, gte, inArray, ne, notInArray, sql } from 'drizzle-orm'
import type { Torrent } from '../../db/schema.ts'
import { getDb } from '../../db/index.ts'
import {
  guestMediaRequests,
  guestRequestRuns,
  mediaFiles,
} from '../../db/schema.ts'
import { currentGuestSession } from '../guests/auth.ts'
import { getGuestAccount, guestCanAccessLibrary } from '../guests/index.ts'
import {
  getMediaFile,
  managedFolder,
  titleLibraryFiles,
} from '../library/files.ts'
import { playableMediaFile, visibleFolderIds } from '../library/folders.ts'
import { planVideos } from '../library/linker.ts'
import { logFor } from '../logs/index.ts'
import { withDownloadAdmission } from '../newznab/admission.ts'
import { notify } from '../notifications/index.ts'
import { titleAllowed, titleAllowedCached } from '../profiles/access.ts'
import { startDownload } from '../sources/download.ts'
import { InsufficientStorageError } from '../storage/index.ts'
import { getSeason, getTitle } from '../tmdb/index.ts'
import { parseCatalogId, toCatalogId } from '../tmdb/mappers.ts'
import { getTorrent, titleTorrents, withSubtitles } from '../torrents/index.ts'
import { activeUsenetTargets } from '../usenet/jobs.ts'

type RequestRow = typeof guestMediaRequests.$inferSelect
type Guest = NonNullable<ReturnType<typeof currentGuestSession>>
type Run = typeof guestRequestRuns.$inferSelect

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const actionable: RequestRow['state'][] = ['pending', 'approved']

export class GuestRequestError extends Error {
  constructor(readonlyStatus: number, code: string) {
    super(code)
    this.status = readonlyStatus
  }

  readonly status: number
}

function target(row: Pick<RequestRow, 'titleId' | 'season'>) {
  return and(
    eq(guestMediaRequests.titleId, row.titleId),
    eq(guestMediaRequests.season, row.season),
  )
}

function runFor(row: Pick<RequestRow, 'titleId' | 'season'>) {
  return getDb()
    .select()
    .from(guestRequestRuns)
    .where(
      and(
        eq(guestRequestRuns.titleId, row.titleId),
        eq(guestRequestRuns.season, row.season),
        ne(guestRequestRuns.state, 'finished'),
      ),
    )
    .get()
}

function requestById(id: string) {
  return getDb()
    .select()
    .from(guestMediaRequests)
    .where(eq(guestMediaRequests.id, id))
    .get()
}

function guestCurrent(viewer: Guest) {
  const session = currentGuestSession(viewer.sessionId)
  return (
    session?.version === viewer.version
    && session.accountId === viewer.accountId
  )
}

function targetFiles(
  row: Pick<RequestRow, 'titleId' | 'season'>,
  folders?: string[],
) {
  return titleLibraryFiles(row.titleId, folders).filter(file =>
    row.season ? file.season === row.season : !file.season,
  )
}

async function readableFile(path: string) {
  try {
    return (
      (await stat(path)).isFile()
      && (await access(path, constants.R_OK).then(() => true))
    )
  }
  catch {
    return false
  }
}

async function hasHiddenCopy(row: RequestRow, profileId: string) {
  for (const file of targetFiles(row)) {
    if (
      file.matchStatus !== 'matched'
      || (row.season
        && !row.episodes.some(
          episode =>
            file.episode != null
            && file.episode <= episode
            && (file.episodeTo ?? file.episode) >= episode,
        ))
    ) {
      continue
    }
    if (playableMediaFile(file.id, profileId))
      continue
    const found = getMediaFile(file.id)
    if (found?.folder.status === 'ok' && (await readableFile(found.path)))
      return true
  }
  return false
}

function matchingDownloadFiles(row: RequestRow, torrent: Torrent) {
  if (torrent.retention !== 'keep' || torrent.status !== 'ready')
    return []
  return planVideos(torrent, row.season ? 'series' : 'movie').flatMap(
    ({ fileIndex, episode }) =>
      torrent.selectedFiles?.includes(fileIndex)
      && (row.season
        ? episode?.season === row.season
        && row.episodes.some(
          number =>
            episode.episode <= number
            && number <= (episode.episodeTo ?? episode.episode),
        )
        : !episode?.season)
        ? [fileIndex]
        : [],
  )
}

function existingTorrentDownload(row: RequestRow, exclude?: string) {
  for (const torrent of titleTorrents(row.titleId)) {
    if (torrent.id !== exclude) {
      const files = matchingDownloadFiles(row, torrent)
      if (files.length)
        return { torrent, files }
    }
  }
}

function existingUsenetDownload(row: RequestRow) {
  const targets = activeUsenetTargets(row.titleId)
  return row.season
    ? row.episodes.some(episode => targets.has(`${row.season}:${episode}`))
    : targets.has('0:0')
}

async function availableFor(
  row: Pick<RequestRow, 'titleId' | 'season' | 'episodes'>,
  profileId: string,
) {
  const folders = visibleFolderIds(profileId, 'video')
  if (!folders.length || !titleAllowedCached(profileId, row.titleId))
    return { available: false, availableEpisodes: [] }

  const files = targetFiles(row, folders)
  const playable = (
    await Promise.all(
      files.map(async (file) => {
        const candidate = playableMediaFile(file.id, profileId)
        if (
          file.matchStatus !== 'matched'
          || candidate?.folder.status !== 'ok'
          || !(await readableFile(candidate.path))
          || !playableMediaFile(file.id, profileId)
        ) {
          return undefined
        }
        return file
      }),
    )
  ).filter(file => file !== undefined)

  const availableEpisodes = row.episodes.filter(episode =>
    playable.some(
      file =>
        file.episode != null
        && file.episode <= episode
        && (file.episodeTo ?? file.episode) >= episode,
    ),
  )

  return {
    available: row.season
      ? availableEpisodes.length === row.episodes.length
      : playable.length > 0,
    availableEpisodes,
  }
}

async function viewOf(row: RequestRow, owner: boolean) {
  const account = getGuestAccount(row.accountId)
  const availability = account?.active
    ? await availableFor(row, account.profileId)
    : { available: false, availableEpisodes: [] }
  let run = owner ? runFor(row) : undefined
  if (run && run.state === 'running') {
    const placed = getDb()
      .select({ index: mediaFiles.fileIndex })
      .from(mediaFiles)
      .where(
        and(
          eq(mediaFiles.torrentId, run.torrentId),
          eq(mediaFiles.state, 'present'),
        ),
      )
      .all()
    if (
      run.files.every(index => placed.some(file => file.index === index))
    ) {
      setRun(run, 'finished')
      run = undefined
    }
  }
  if (availability.available && actionable.includes(row.state)) {
    const now = new Date()
    const updated = getDb()
      .update(guestMediaRequests)
      .set({ state: 'fulfilled', fulfilledAt: now })
      .where(
        and(
          eq(guestMediaRequests.id, row.id),
          inArray(guestMediaRequests.state, actionable),
        ),
      )
      .returning()
      .get()
    if (updated)
      row = updated
    else row = requestById(row.id) ?? row
  }
  const problem: 'space' | 'review' | 'manual' | undefined
    = run?.state === 'blocked'
      ? 'space'
      : run?.state === 'review' || run?.state === 'starting'
        ? 'review'
        : run?.state === 'manual'
          ? 'manual'
          : undefined
  return {
    id: row.id,
    titleId: row.titleId,
    title: row.title,
    season: row.season || null,
    episodes: row.episodes,
    state: row.state,
    createdAt: row.createdAt.toISOString(),
    ...availability,
    ...(owner && {
      account: account?.username,
      problem,
      hasExistingDownload:
        row.state === 'pending'
        && (run?.state === 'running'
          || !!existingTorrentDownload(row)
          || existingUsenetDownload(row)),
    }),
  } as const
}

export async function reconcileGuestRequests() {
  const rows = getDb()
    .select()
    .from(guestMediaRequests)
    .where(inArray(guestMediaRequests.state, actionable))
    .all()
  for (const row of rows) await viewOf(row, true)
}

export async function listGuestRequests(viewer?: Guest) {
  const account = viewer
    ? eq(guestMediaRequests.accountId, viewer.accountId)
    : undefined
  const query = () => getDb().select().from(guestMediaRequests)
  const rows = [
    ...query()
      .where(and(account, inArray(guestMediaRequests.state, actionable)))
      .orderBy(desc(guestMediaRequests.createdAt))
      .all(),
    ...query()
      .where(and(account, notInArray(guestMediaRequests.state, actionable)))
      .orderBy(desc(guestMediaRequests.createdAt))
      .limit(100)
      .all(),
  ]
  const visible = viewer
    ? rows.filter(row => titleAllowedCached(viewer.profileId, row.titleId))
    : rows
  const items = await Promise.all(visible.map(row => viewOf(row, !viewer)))
  if (viewer && !guestCurrent(viewer))
    throw new GuestRequestError(401, 'Unauthorized')
  return {
    items: viewer
      ? items.filter(item =>
          titleAllowedCached(viewer.profileId, item.titleId),
        )
      : items,
  }
}

export async function createGuestRequest(
  viewer: Guest,
  input: { titleId: string, season?: number, language: string },
) {
  const { titleId, language } = input
  const season = input.season ?? 0
  const ref = parseCatalogId(titleId)
  if (
    !ref
    || !Number.isSafeInteger(ref.tmdbId)
    || ref.tmdbId < 1
    || toCatalogId(ref.type, ref.tmdbId) !== titleId
    || (ref.type === 'tv' ? season < 1 : season !== 0)
  ) {
    throw new GuestRequestError(400, 'invalid_request_target')
  }
  if (!viewer.canRequest || !(await titleAllowed(viewer.profileId, titleId)))
    throw new GuestRequestError(404, 'request_not_found')

  const current = getDb()
    .select()
    .from(guestMediaRequests)
    .where(
      and(
        target({ titleId, season }),
        eq(guestMediaRequests.accountId, viewer.accountId),
        inArray(guestMediaRequests.state, actionable),
      ),
    )
    .get()
  if (current && guestCurrent(viewer))
    return viewOf(current, false)

  const catalog = await getTitle(titleId, language, false)
  if (!catalog)
    throw new GuestRequestError(404, 'request_not_found')
  const episodes: number[] = []
  if (season) {
    const details = await getSeason(titleId, season, language, false)
    const summary = catalog.seasons?.find(item => item.number === season)
    const hasLaterSeason
      = (catalog.nextEpisode?.season ?? 0) > season
        || (catalog.seasons?.some(
          item => item.number > season && item.airedEpisodeCount > 0,
        )
        ?? false)
    const ended = catalog.status === 'ended' || catalog.status === 'canceled'
    const today = new Date().toISOString().slice(0, 10)
    if (
      !details
      || !summary
      || !details.episodes.length
      || (!ended && !hasLaterSeason)
      || details.episodes.some(
        item => item.number < 1 || !item.airDate || item.airDate > today,
      )
    ) {
      throw new GuestRequestError(400, 'season_not_complete')
    }
    episodes.push(...new Set(details.episodes.map(item => item.number)))
    if (
      episodes.length !== summary.episodeCount
      || episodes.length !== details.episodes.length
    ) {
      throw new GuestRequestError(400, 'season_not_complete')
    }
    episodes.sort((a, b) => a - b)
  }
  if (
    (await availableFor({ titleId, season, episodes }, viewer.profileId))
      .available
  ) {
    throw new GuestRequestError(409, 'request_already_available')
  }
  const { row, created } = getDb().transaction((tx) => {
    if (
      !guestCurrent(viewer)
      || !getGuestAccount(viewer.accountId, tx)?.canRequest
      || !titleAllowedCached(viewer.profileId, titleId)
    ) {
      throw new GuestRequestError(401, 'Unauthorized')
    }
    const existing = tx
      .select()
      .from(guestMediaRequests)
      .where(
        and(
          target({ titleId, season }),
          eq(guestMediaRequests.accountId, viewer.accountId),
          inArray(guestMediaRequests.state, actionable),
        ),
      )
      .get()
    if (existing)
      return { row: existing, created: false }
    const now = new Date()
    const used
      = tx
        .select({ count: sql<number>`count(*)` })
        .from(guestMediaRequests)
        .where(
          and(
            eq(guestMediaRequests.accountId, viewer.accountId),
            gte(
              guestMediaRequests.createdAt,
              new Date(now.getTime() - WEEK_MS),
            ),
            season
              ? sql`${guestMediaRequests.season} > 0`
              : eq(guestMediaRequests.season, 0),
          ),
        )
        .get()
        ?.count ?? 0
    if (used >= (season ? 2 : 5))
      throw new GuestRequestError(429, 'request_limit')
    const row = tx
      .insert(guestMediaRequests)
      .values({
        accountId: viewer.accountId,
        titleId,
        title: catalog.title,
        season,
        episodes,
        state: 'pending',
        createdAt: now,
      })
      .returning()
      .get()
    return { row, created: true }
  })
  if (created) {
    try {
      notify({
        kind: 'guest_request_created',
        severity: 'info',
        section: 'people',
        params: { name: row.title },
      })
    }
    catch (err) {
      logFor('notifications').error(
        { err },
        'Guest request notification failed',
      )
    }
  }
  return viewOf(row, false)
}

export function decideGuestRequest(
  id: string,
  state: 'cancelled' | 'declined',
  viewer?: Guest,
) {
  if (viewer && !guestCurrent(viewer))
    throw new GuestRequestError(401, 'Unauthorized')
  const row = requestById(id)
  if (!row || (viewer && viewer.accountId !== row.accountId))
    throw new GuestRequestError(404, 'request_not_found')
  if (row.state === state)
    return
  const changed = getDb()
    .update(guestMediaRequests)
    .set({ state, decidedAt: new Date() })
    .where(
      and(
        eq(guestMediaRequests.id, id),
        eq(guestMediaRequests.state, 'pending'),
      ),
    )
    .run()
  if (!changed.changes)
    throw new GuestRequestError(409, 'request_already_decided')
}

function candidate(id: string, input: { torrentId: string, files: number[] }) {
  const row = requestById(id)
  if (!row || !actionable.includes(row.state))
    throw new GuestRequestError(404, 'request_not_found')
  const account = getGuestAccount(row.accountId)
  const folder = managedFolder()
  if (
    !account?.active
    || !guestCanAccessLibrary(account.profileId, folder.libraryId)
    || !titleAllowedCached(account.profileId, row.titleId)
  ) {
    throw new GuestRequestError(409, 'request_library_unavailable')
  }
  const torrent = getTorrent(input.torrentId)
  if (
    !torrent?.torrentFile
    || torrent.titleId !== row.titleId
    || !torrent.files?.length
  ) {
    throw new GuestRequestError(404, 'request_source_not_found')
  }
  const files = [...new Set(input.files)].sort((a, b) => a - b)
  const planned = planVideos(torrent, row.season ? 'series' : 'movie')
  if (
    !files.every((index) => {
      const item = planned.find(entry => entry.fileIndex === index)
      if (!item)
        return false
      if (!row.season)
        return !item.episode?.season
      const start = item.episode?.episode
      const end = item.episode?.episodeTo ?? start
      if (!start || !end || item.episode?.season !== row.season)
        return false
      return Array.from(
        { length: end - start + 1 },
        (_, offset) => start + offset,
      ).every(episode => row.episodes.includes(episode))
    })
  ) {
    throw new GuestRequestError(400, 'request_source_mismatch')
  }
  const fullDownload = torrent.isPrivate || torrent.fullDownload
  const selected = fullDownload
    ? torrent.files.map((_, index) => index)
    : withSubtitles(torrent, files)
  const sizes = selected.map(
    index => torrent.files?.[index]?.size ?? Number.NaN,
  )
  if (sizes.some(size => !Number.isSafeInteger(size) || size < 0))
    throw new GuestRequestError(409, 'request_source_changed')
  const maxBytes = sizes.reduce((sum, size) => sum + size, 0)
  if (!Number.isSafeInteger(maxBytes) || maxBytes === 0)
    throw new GuestRequestError(409, 'request_source_changed')
  const targetRevision = createHash('sha256')
    .update(
      JSON.stringify([
        id,
        folder.id,
        folder.path,
        torrent.infoHash,
        files,
        selected,
        maxBytes,
      ]),
    )
    .digest('hex')
  return {
    row,
    torrent,
    files,
    folder,
    fullDownload,
    maxBytes,
    targetRevision,
  }
}

export function previewGuestDownload(
  id: string,
  input: { torrentId: string, files: number[] },
) {
  const { folder, fullDownload, maxBytes, targetRevision } = candidate(
    id,
    input,
  )
  return {
    folderId: folder.id,
    folderPath: folder.path,
    fullDownload,
    maxBytes,
    targetRevision,
  }
}

function covers(torrent: Torrent, files: number[]) {
  return (
    torrent.retention === 'keep'
    && files.every(index => torrent.selectedFiles?.includes(index))
  )
}

function writeRun(row: RequestRow, run: Run) {
  return getDb().transaction((tx) => {
    const existing = runFor(row)
    if (existing && !['blocked', 'finished'].includes(existing.state))
      return false
    const active = requestById(row.id)
    if (!active || !actionable.includes(active.state))
      throw new GuestRequestError(409, 'request_already_decided')
    if (existing) {
      tx.update(guestRequestRuns)
        .set({ state: 'finished' })
        .where(eq(guestRequestRuns.id, existing.id))
        .run()
    }
    tx.insert(guestRequestRuns).values(run).run()
    tx.update(guestMediaRequests)
      .set({ state: 'approved', decidedAt: new Date() })
      .where(eq(guestMediaRequests.id, row.id))
      .run()
    return true
  })
}

function setRun(row: Pick<Run, 'id'>, state: Run['state']) {
  getDb()
    .update(guestRequestRuns)
    .set({ state })
    .where(
      and(
        eq(guestRequestRuns.id, row.id),
        notInArray(guestRequestRuns.state, ['manual', 'finished']),
      ),
    )
    .run()
}

interface StartInput {
  torrentId: string
  files: number[]
  folderId: string
  maxBytes: number
  targetRevision: string
}

async function startGuestDownloadImpl(id: string, input: StartInput) {
  const initial = requestById(id)
  if (!initial)
    throw new GuestRequestError(404, 'request_not_found')
  const checked = await viewOf(initial, true)
  if (checked.available || checked.state === 'fulfilled')
    return checked

  const { row, torrent, files, folder, maxBytes, targetRevision } = candidate(
    id,
    input,
  )
  if (
    folder.id !== input.folderId
    || maxBytes > input.maxBytes
    || targetRevision !== input.targetRevision
  ) {
    throw new GuestRequestError(409, 'request_source_changed')
  }

  const existing = runFor(row)
  const revisionMatches
    = existing?.torrentId === torrent.id
      && existing.infoHash === torrent.infoHash
      && existing.folderId === folder.id
      && existing.folderPath === folder.path
      && existing.maxBytes === maxBytes
      && JSON.stringify(existing.files) === JSON.stringify(files)

  if (
    existing?.state === 'manual'
    || (existing?.state !== 'blocked' && existing && !revisionMatches)
  ) {
    throw new GuestRequestError(409, 'request_review_required')
  }
  if (
    existing
    && covers(torrent, existing.files)
    && existing.state !== 'blocked'
  ) {
    setRun(existing, 'running')
    return viewOf(row, true)
  }

  const account = getGuestAccount(row.accountId)!
  if (await hasHiddenCopy(row, account.profileId))
    throw new GuestRequestError(409, 'request_hidden_copy')
  const refreshed = await viewOf(requestById(id)!, true)
  if (refreshed.available || refreshed.state === 'fulfilled')
    return refreshed
  const selected = candidate(id, input)
  if (selected.targetRevision !== targetRevision)
    throw new GuestRequestError(409, 'request_source_changed')

  if (existingTorrentDownload(row, torrent.id) || existingUsenetDownload(row)) {
    throw new GuestRequestError(409, 'request_existing_download')
  }

  if (selected.torrent.retention === 'keep' && !covers(selected.torrent, files))
    throw new GuestRequestError(409, 'request_source_already_managed')
  const reuse = existing && existing.state !== 'blocked'
  const run: Run = reuse
    ? existing
    : {
        id: randomUUID(),
        managed: selected.torrent.retention !== 'keep',
        titleId: row.titleId,
        season: row.season,
        requestId: id,
        torrentId: torrent.id,
        infoHash: torrent.infoHash,
        files,
        maxBytes,
        folderId: folder.id,
        folderPath: folder.path,
        state: covers(selected.torrent, files) ? 'running' : 'starting',
      }
  if (!reuse && !writeRun(row, run))
    throw new GuestRequestError(409, 'request_review_required')
  if (run.state !== 'running') {
    const stillApproved = () => {
      const current = runFor(row)
      const active = getGuestAccount(row.accountId)
      const nextFolder = managedFolder()
      return (
        current?.id === run.id
        && current.state !== 'manual'
        && !!active?.active
        && guestCanAccessLibrary(active.profileId, nextFolder.libraryId)
        && titleAllowedCached(active.profileId, row.titleId)
        && nextFolder.id === run.folderId
        && nextFolder.path === run.folderPath
      )
    }
    try {
      // The engine reconciles the same infohash and storage obligations on a
      // retry. Never submit a different choice while the outcome is uncertain.
      const result = await startDownload(
        selected.torrent,
        files,
        stillApproved,
      )
      setRun(run, result ? 'running' : 'review')
    }
    catch (error) {
      setRun(
        run,
        error instanceof InsufficientStorageError ? 'blocked' : 'review',
      )
      if (!(error instanceof InsufficientStorageError))
        throw error
      throw new GuestRequestError(409, 'request_storage')
    }
  }
  return viewOf(requestById(id)!, true)
}

export function startGuestDownload(id: string, input: StartInput) {
  const row = requestById(id)
  if (!row)
    throw new GuestRequestError(404, 'request_not_found')
  return withDownloadAdmission(row.titleId, () =>
    startGuestDownloadImpl(id, input))
}

export function observeGuestDownload(id: string) {
  const request = requestById(id)
  if (!request)
    throw new GuestRequestError(404, 'request_not_found')
  return withDownloadAdmission(request.titleId, async () => {
    const current = await viewOf(requestById(id)!, true)
    if (current.state === 'approved' || current.state === 'fulfilled')
      return current
    const row = requestById(id)!
    if (row.state !== 'pending')
      throw new GuestRequestError(409, 'request_already_decided')
    const account = getGuestAccount(row.accountId)
    const folder = managedFolder()
    if (
      !account?.active
      || !guestCanAccessLibrary(account.profileId, folder.libraryId)
      || !titleAllowedCached(account.profileId, row.titleId)
    ) {
      throw new GuestRequestError(409, 'request_library_unavailable')
    }

    const run = runFor(row)
    const source = existingTorrentDownload(row)
    const usenet = existingUsenetDownload(row)
    if (run?.state !== 'running' && !source && !usenet)
      throw new GuestRequestError(409, 'request_source_not_found')
    if (source && (!run || run.state === 'blocked')) {
      const { torrent, files } = source
      writeRun(row, {
        id: randomUUID(),
        managed: false,
        titleId: row.titleId,
        season: row.season,
        requestId: id,
        torrentId: torrent.id,
        infoHash: torrent.infoHash,
        files,
        maxBytes: 0,
        folderId: folder.id,
        folderPath: folder.path,
        state: 'running',
      })
    }
    else {
      // A second requester observes the same target and an existing Usenet
      // job keeps its own lifecycle. Availability decides fulfillment for both.
      getDb()
        .update(guestMediaRequests)
        .set({ state: 'approved', decidedAt: new Date() })
        .where(
          and(
            eq(guestMediaRequests.id, id),
            eq(guestMediaRequests.state, 'pending'),
          ),
        )
        .run()
    }
    return viewOf(requestById(id)!, true)
  })
}

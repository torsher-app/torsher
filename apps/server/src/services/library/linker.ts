import {
  guestDownloadPlacement,
  holdGuestPlacement,
} from '../guestRequests/placement.ts'
import { HardlinkRequiredError, placeFile, replaceFile } from './link.ts'
import { libraryProbeKey } from './playedSource.ts'
import { enqueueSubtitlesForNewFile } from '../subtitles/automation.ts'
import {
  ownedManagedSubtitleNames,
  removeManagedSubtitlesForReplacement,
} from '../media/downloadedSubtitles.ts'
import {
  MaintenanceBusyError,
  withMaintenanceLease,
} from '../libraryMaintenance/admission.ts'
import {
  episodesOf,
  groupForTorrent,
  protectReplacement,
  recordPlaced,
  recordSeeding,
  recordSourceInventory,
} from '../libraryMaintenance/provenance.ts'
import { hasSuppressed } from '../libraryMaintenance/suppression.ts'
import type {
  LibraryFolder,
  MediaFileRef,
  MediaLinkMode,
  Torrent,
} from '../../db/schema.ts'
import type { EngineTorrentState } from '../engine/index.ts'
import type { TitleIdentity } from '../tmdb/index.ts'
import type { LayoutEpisode, LayoutTitle } from './layout.ts'
import type { Stats } from 'node:fs'
import { lstat, readdir, realpath, stat, unlink } from 'node:fs/promises'
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path'
import {
  classifyEpisodeNumbering,
  fileEpisodeNumbering,
  matchFiles,
  parseRelease,
} from '@torsher/release-parser'
import { and, eq, isNotNull, or } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { mediaFiles, profiles, torrents } from '../../db/schema.ts'
import { isEngineReady } from '../engine/index.ts'
import {
  animeEpisodeAlreadyPlaced,
  linkedAnimeVideo,
  releaseStaleAnimeDownload,
} from '../follow/animeBinding.ts'
import { checkAnimeMapping, checkAnimeTmdb } from '../follow/animeMap.ts'
import { enqueueLibraryChanges } from '../libraryNotify/queue.ts'
import { logFor } from '../logs/index.ts'
import { withDownloadAdmission } from '../newznab/admission.ts'
import { findSidecars } from '../media/subtitles.ts'
import { sameDirectory } from '../storage/folders.ts'
import { withTorrentStorageMutation } from '../storage/moving.ts'
import { torrentDir } from '../storage/paths.ts'
import { getTitleIdentity } from '../tmdb/index.ts'
import {
  freezeLibraryProgress,
  moveFileProgress,
} from '../sources/progress.ts'
import {
  downloadFiles,
  getTorrent,
  isVideoFile,
  liveTorrents,
  setRetention,
} from '../torrents/index.ts'
import {
  existingTitleFolder,
  heldFileIndexes,
  managedFolder,
  managedFolders,
  replacementLibraryFiles,
  torrentLibraryFiles,
} from './files.ts'
import { extensionOf, otherPath, sidecarPath, videoPath } from './layout.ts'
import { queueProbe } from './probe.ts'

/** Видеофайл раздачи, который ляжет в раскладку, и его серия */
export interface PlannedVideo {
  fileIndex: number
  episode?: LayoutEpisode
}

/**
 * Что из раздачи пойдёт в библиотеку. Фильм — крупнейшее видео (как при
 * просмотре), сериал — видео с номером серии по `matchFiles`; сезон без
 * номера в файле — сезон раздачи, а у сериала из одного сезона — он.
 * Сэмплы, допы и видео без номера серии остаются в загрузках.
 */
export function planVideos(
  torrent: Pick<Torrent, 'name' | 'files'>
    & Partial<Pick<Torrent, 'animeBinding' | 'id' | 'matchStatus' | 'titleId'>>,
  kind: 'movie' | 'series',
  options: { seasonCount?: number[], allowSingleEpisode?: boolean } = {},
): PlannedVideo[] {
  if (torrent.animeBinding) {
    const bound = kind === 'series' && linkedAnimeVideo(torrent)
    return bound
      ? [
          {
            fileIndex: bound.fileIndex,
            episode: { season: bound.season, episode: bound.episode },
          },
        ]
      : []
  }

  const parsed = parseRelease(torrent.name)
  if (classifyEpisodeNumbering(parsed))
    return []

  const entries = (torrent.files ?? [])
    .map((file, index) => ({ ...file, index }))
    .filter(file => !file.padding)
  const files = entries.map(({ path, size }) => ({ path, size }))
  const withContext = matchFiles(files, parsed)
  const unresolved = withContext.map(
    file => file.kind === 'video' && fileEpisodeNumbering(file.path),
  )
  const matches = unresolved.some(Boolean) ? matchFiles(files) : withContext
  const mainVideos = entries.filter((_, i) => matches[i]?.kind === 'video')
  const videos = entries.filter(
    (_, i) => matches[i]?.kind === 'video' && !unresolved[i],
  )

  if (kind === 'movie') {
    const largest = videos.reduce<(typeof videos)[number] | undefined>(
      (best, file) => (!best || file.size > best.size ? file : best),
      undefined,
    )

    return largest ? [{ fileIndex: largest.index }] : []
  }

  const onlySeason
    = parsed.seasons.length === 1
      ? parsed.seasons[0]
      : options.seasonCount?.length === 1
        ? options.seasonCount[0]
        : undefined

  return entries.flatMap((file, i) => {
    const match = matches[i]

    if (match?.kind !== 'video' || unresolved[i])
      return []

    if (match.episode === undefined) {
      const season = parsed.seasons[0]
      const range = parsed.episodes
      if (
        !options.allowSingleEpisode
        || mainVideos.length !== 1
        || match.absolute !== undefined
        || parsed.seasons.length !== 1
        || season === undefined
        || !range
        || range.from !== range.to
      ) {
        return []
      }

      // matchFiles не сохраняет сезон папки, если у файла нет номера серии.
      const parts = file.path.replace(/\.[^./\\]+$/, '').split(/[/\\]/)
      for (const part of parts) {
        const label = parseRelease(part)
        if (
          label.seasons.some(value => value !== season)
          || classifyEpisodeNumbering(label)
          || (label.episodes
            && (label.episodes.from !== range.from
              || label.episodes.to !== range.to))
        ) {
          return []
        }
      }
      return [
        { fileIndex: file.index, episode: { season, episode: range.from } },
      ]
    }

    const season = match.season ?? onlySeason

    if (season === undefined)
      return []

    return [
      {
        fileIndex: file.index,
        episode: {
          season,
          episode: match.episode,
          episodeTo: match.episodeTo,
        },
      },
    ]
  })
}

/** Название папки — на языке первого профиля, иначе английское или оригинальное */
export function layoutTitleOf(
  identity: TitleIdentity,
  language: string | null,
): LayoutTitle {
  const lang = language?.slice(0, 2)
  const names = identity.names
  const name
    = names.find(item => item.kind === 'official' && item.lang === lang)
      ?? names.find(item => item.kind === 'official' && item.lang === 'en')
      ?? names.find(item => item.kind === 'original')
      ?? names[0]

  return {
    kind: identity.kind,
    name: name?.value ?? String(identity.tmdbId),
    year: identity.year,
    tmdbId: identity.tmdbId,
  }
}

function metadataLanguage() {
  return (
    getDb()
      .select({ language: profiles.language })
      .from(profiles)
      .orderBy(profiles.position)
      .get()
      ?.language ?? null
  )
}

export function isInside(base: string, path: string) {
  const rel = relative(base, path)

  return (
    rel !== ''
    && rel !== '..'
    && !rel.startsWith(`..${sep}`)
    && !isAbsolute(rel)
  )
}

/** Путь в папке библиотеки; имя из раздачи не выводит запись за её пределы */
export function libraryPath(folder: LibraryFolder, relPath: string) {
  const absolute = join(folder.path, ...relPath.split('/'))

  if (!isInside(folder.path, absolute))
    throw new Error('Library path is outside the folder')

  return absolute
}

/**
 * Где файл раздачи лежит в загрузках: движок кладёт его в каталог с именем
 * раздачи, а раздачу из одного файла — прямо в каталог раздачи. Путь из
 * чужого `.torrent` за пределы загрузок не выходит.
 */
export async function sourcePathOf(torrent: Torrent, fileIndex: number) {
  const file = torrent.files?.[fileIndex]

  if (!file)
    return undefined

  const base = resolve(torrentDir(torrent))
  const parts = file.path.split('/')
  const candidates = [
    resolve(base, torrent.name, ...parts),
    resolve(base, ...parts),
  ]

  for (const candidate of candidates) {
    if (!isInside(base, candidate))
      continue

    const found = await stat(candidate).catch(() => undefined)

    if (found?.isFile() && found.size === file.size)
      return candidate
  }

  return undefined
}

export function isComplete(
  torrent: Torrent,
  state: EngineTorrentState,
  fileIndex: number,
) {
  const size = torrent.files?.[fileIndex]?.size ?? 0

  return size > 0 && (state.fileProgress[fileIndex] ?? 0) >= size
}

async function exists(path: string) {
  return lstat(path).catch((err: NodeJS.ErrnoException) => {
    if (err.code !== 'ENOENT')
      throw err
    return undefined
  })
}

async function independentHardLink(
  source: string,
  from: Stats,
  target: string,
  to: Stats,
) {
  return (
    from.isFile()
    && to.isFile()
    && from.dev === to.dev
    && from.ino === to.ino
    && (await realpath(source)) !== (await realpath(target))
    && !(
      basename(source).toLowerCase() === basename(target).toLowerCase()
      && (await sameDirectory(dirname(source), dirname(target)))
    )
  )
}

/**
 * Свободное имя для видео: занятое другим файлом — вторая версия
 * (`… - 2160p`), затем `… - 2`, `… - 3`.
 */
async function freeVideoPath(
  folder: LibraryFolder,
  make: (version?: string) => string,
  source: string,
  quality: string | undefined,
) {
  const sourceInfo = await lstat(source)
  const versions = [undefined, quality, '2', '3', '4', '5']

  let available:
    | { relPath: string, version: string | undefined, adopt: boolean }
    | undefined

  for (const version of versions) {
    const relPath = make(version)
    const path = libraryPath(folder, relPath)
    const found = await exists(path)

    // Тот же файл уже лежит (база потеряла запись) — регистрируем его
    if (found && (await independentHardLink(source, sourceInfo, path, found)))
      return { relPath, version, adopt: true }

    if (!found && !available)
      available = { relPath, version, adopt: false }
  }

  return available
}

/** Повторный add сохраняет media ID и метаданные существующего hardlink. */
function registerVideo(
  values: typeof mediaFiles.$inferInsert,
  adopt: boolean,
  insertedNew?: (id: string) => void,
) {
  return getDb().transaction((tx) => {
    const inserted = tx
      .insert(mediaFiles)
      .values(values)
      .onConflictDoNothing()
      .returning()
      .get()
    if (inserted)
      insertedNew?.(inserted.id)
    if (inserted) {
      enqueueLibraryChanges(tx, [{ ...inserted, kind: 'change' }])
      return inserted
    }
    if (!adopt)
      return undefined

    const existing = tx
      .select()
      .from(mediaFiles)
      .where(
        and(
          eq(mediaFiles.folderId, values.folderId),
          eq(mediaFiles.relPath, values.relPath),
        ),
      )
      .get()

    if (
      !existing
      || existing.torrentId !== null
      || existing.stale
      || existing.replacementTorrentId !== null
      || existing.titleId !== (values.titleId ?? null)
      || existing.season !== (values.season ?? null)
      || existing.episode !== (values.episode ?? null)
      || existing.episodeTo !== (values.episodeTo ?? null)
    ) {
      return undefined
    }

    const adopted = tx
      .update(mediaFiles)
      .set({
        torrentId: values.torrentId,
        fileIndex: values.fileIndex,
        linkMode: values.linkMode,
      })
      .where(eq(mediaFiles.id, existing.id))
      .returning()
      .get()
    if (adopted)
      enqueueLibraryChanges(tx, [{ ...adopted, kind: 'change' }])
    return adopted
  })
}

async function placeVideo(
  folder: LibraryFolder,
  torrent: Torrent,
  title: LayoutTitle,
  planned: PlannedVideo,
  guestRunIds: string[],
  isCurrent: () => boolean = () => true,
) {
  const source = await sourcePathOf(torrent, planned.fileIndex)

  if (!source || !isCurrent())
    return

  const file = torrent.files![planned.fileIndex]!
  const existingFolder = existingTitleFolder(folder.id, torrent.titleId!)
  const quality = parseRelease(torrent.name).quality
  const notPlaced = (err: unknown) =>
    logFor('storage').error(
      { err, torrentId: torrent.id, fileIndex: planned.fileIndex },
      'Library file was not placed',
    )
  let target: Awaited<ReturnType<typeof freeVideoPath>>

  try {
    target = await freeVideoPath(
      folder,
      (version) => {
        const path = videoPath(
          title,
          extensionOf(file.path),
          planned.episode,
          version,
        )

        // Новые файлы тайтла — в его уже существующую папку
        return existingFolder
          ? [existingFolder, ...path.split('/').slice(2)].join('/')
          : path
      },
      source,
      quality,
    )
  }
  catch (err) {
    notPlaced(err)
    return
  }

  if (!target || !isCurrent())
    return

  let absolute: string
  let linkMode: MediaLinkMode

  try {
    absolute = libraryPath(folder, target.relPath)
    if (
      target.adopt
      && !(await independentHardLink(
        source,
        await lstat(source),
        absolute,
        await lstat(absolute),
      ))
    ) {
      return
    }

    linkMode = target.adopt
      ? 'hardlink'
      : await placeFile(source, absolute, !guestRunIds.length)
  }
  catch (err) {
    if (err instanceof HardlinkRequiredError) {
      for (const id of guestRunIds) holdGuestPlacement(id)
      return
    }
    notPlaced(err)
    return
  }

  const placed = await stat(absolute)
  if (!isCurrent()) {
    if (!target.adopt) {
      const current = await exists(absolute)
      if (current?.dev === placed.dev && current.ino === placed.ino)
        await unlink(absolute)
    }
    return
  }
  const row = registerVideo(
    {
      folderId: folder.id,
      relPath: target.relPath,
      size: placed.size,
      mtime: placed.mtime,
      inode: placed.ino,
      torrentId: torrent.id,
      fileIndex: planned.fileIndex,
      linkMode,
      titleId: torrent.titleId,
      season: planned.episode?.season ?? 0,
      episode: planned.episode?.episode ?? 0,
      episodeTo: planned.episode?.episodeTo ?? null,
      version: target.version ?? null,
      matchStatus: 'matched',
      matchSource: 'torrent',
    },
    target.adopt,
    id => enqueueSubtitlesForNewFile(id, libraryProbeKey(id, placed)),
  )

  if (!row)
    return

  if (!target.adopt) {
    await recordPlaced({
      torrent,
      source,
      sourceRoot: torrentDir(torrent),
      path: absolute,
      root: folder.path,
      fileIndex: planned.fileIndex,
      mediaFileId: row.id,
      episodes: episodesOf(row),
      linkMode,
    })
  }

  logFor('storage').info(
    { torrentId: torrent.id, fileIndex: planned.fileIndex, linkMode },
    'Library file added',
  )
  queueProbe(row.id)
  return true
}

/** Субтитры и дорожки рядом с видео (`<база>.…`), само видео остаётся */
async function removeSidecars(
  folder: LibraryFolder,
  relPath: string,
  reserved: Set<string>,
) {
  const absolute = libraryPath(folder, relPath)
  const name = basename(absolute)
  const prefix = `${name.slice(0, name.lastIndexOf('.'))}.`
  const names = await readdir(dirname(absolute)).catch(() => [] as string[])

  for (const item of names) {
    if (item !== name && item.startsWith(prefix) && !reserved.has(item))
      await unlink(join(dirname(absolute), item)).catch(() => {})
  }
}

/**
 * Заменённый файл больше не качается целиком: раздача без других выбранных
 * видео возвращается в кэш и раздаётся, пока её не вытеснят.
 */
async function releaseReplaced(ref: MediaFileRef) {
  const torrent = getTorrent(ref.torrentId)

  if (!torrent || torrent.retention !== 'keep')
    return

  const rest = (torrent.selectedFiles ?? []).filter(
    index =>
      index !== ref.fileIndex
      && isVideoFile(torrent.files?.[index]?.path ?? ''),
  )

  if (rest.length)
    await downloadFiles(torrent, rest, { origin: 'preserve' })
  else await setRetention(torrent, 'cache')
}

/**
 * Новые версии файлов библиотеки из этой раздачи, скачанные целиком, встают
 * на место прежних: перезалитый в новой версии темы файл (`stale`) и файл
 * апгрейда из другой раздачи (`replacement_*`). Строка, путь серии и
 * прогресс те же, проба — заново. У апгрейда субтитры прежней версии
 * убираются (лягут свои), другое расширение — другое имя файла, а прежняя
 * раздача файл больше не качает.
 */
async function replaceVersions(torrent: Torrent, state: EngineTorrentState) {
  const folders = new Map(
    managedFolders().map(folder => [folder.id, folder]),
  )
  const versions = [
    ...torrentLibraryFiles(torrent.id)
      .filter(row => row.stale && row.fileIndex !== null)
      .map(row => ({ row, fileIndex: row.fileIndex! })),
    ...replacementLibraryFiles(torrent.id).map(row => ({
      row,
      fileIndex: row.replacementFileIndex!,
    })),
  ]

  for (const { row, fileIndex } of versions) {
    const folder = folders.get(row.folderId)

    if (
      !folder
      || !isComplete(torrent, state, fileIndex)
      || fileEpisodeNumbering(torrent.files?.[fileIndex]?.path ?? '')
    ) {
      continue
    }

    const source = await sourcePathOf(torrent, fileIndex)

    if (!source)
      continue

    const previous
      = row.torrentId !== torrent.id
        && row.torrentId !== null
        && row.fileIndex !== null
        ? { torrentId: row.torrentId, fileIndex: row.fileIndex }
        : undefined
    if (torrent.titleId && hasSuppressed(torrent.titleId, episodesOf(row)))
      continue
    protectReplacement(row.torrentId, torrent.id)
    const upgrade = row.torrentId !== torrent.id
    const extension = extensionOf(torrent.files![fileIndex]!.path)
    const relPath
      = upgrade && extension && extension !== extensionOf(row.relPath)
        ? `${row.relPath.slice(0, row.relPath.lastIndexOf('.'))}.${extension}`
        : row.relPath

    try {
      const absolute = libraryPath(folder, relPath)

      if (relPath !== row.relPath && (await exists(absolute)))
        throw new Error('Library path of the new version is taken')

      if (upgrade) {
        await removeSidecars(
          folder,
          row.relPath,
          ownedManagedSubtitleNames(row.id),
        )
      }

      freezeLibraryProgress(row.id)
      const linkMode = await replaceFile(source, absolute)

      let oldRemoved = false
      if (relPath !== row.relPath) {
        oldRemoved = await unlink(libraryPath(folder, row.relPath)).then(
          () => true,
          (err: NodeJS.ErrnoException) => {
            if (err.code === 'ENOENT')
              return true
            logFor('storage').warn(
              { mediaFileId: row.id, code: err.code },
              'Previous library file could not be removed',
            )
            return false
          },
        )
      }

      const placed = await stat(absolute)

      getDb().transaction((tx) => {
        const updated = tx
          .update(mediaFiles)
          .set({
            relPath,
            torrentId: torrent.id,
            fileIndex,
            stale: false,
            replacementTorrentId: null,
            replacementFileIndex: null,
            ...(previous && {
              replaced: [...(row.replaced ?? []), previous],
            }),
            size: placed.size,
            mtime: placed.mtime,
            inode: placed.ino,
            probeKey: null,
            linkMode,
            state: 'present',
            missingSince: null,
          })
          .where(eq(mediaFiles.id, row.id))
          .run()
        if (updated.changes === 1) {
          const paths = [
            { folderId: folder.id, relPath, kind: 'change' as const },
          ]
          enqueueLibraryChanges(
            tx,
            oldRemoved
              ? [
                  ...paths,
                  { folderId: folder.id, relPath: row.relPath, kind: 'remove' },
                ]
              : paths,
          )
        }
      })

      try {
        removeManagedSubtitlesForReplacement(
          row.id,
          libraryProbeKey(row.id, placed),
        )
      }
      catch {
        // Старая связь всё равно скрыта по ревизии. Ошибка удаления SRT
        // не должна откатывать успешно размещённое видео.
        logFor('storage').warn('Old subtitle sidecar cleanup failed')
      }

      if (previous) {
        moveFileProgress(previous, { torrentId: torrent.id, fileIndex })
        await releaseReplaced(previous).catch(err =>
          logFor('storage').warn(
            { err, torrentId: previous.torrentId },
            'Replaced library file was not released',
          ),
        )
      }

      logFor('storage').info(
        { torrentId: torrent.id, fileIndex, linkMode, upgrade },
        'Library file replaced with the new version',
      )
      queueProbe(row.id)
    }
    catch (err) {
      logFor('storage').error(
        { err, torrentId: torrent.id, fileIndex },
        'Library file was not replaced',
      )
    }
  }
}

/** Субтитры и дорожки серии — рядом с её файлом, когда скачаны целиком */
async function placeSidecars(
  torrent: Torrent,
  state: EngineTorrentState,
  allowCopy = true,
) {
  const folders = new Map(
    managedFolders().map(folder => [folder.id, folder]),
  )

  for (const video of torrentLibraryFiles(torrent.id)) {
    const folder = folders.get(video.folderId)

    if (
      video.fileIndex === null
      || !folder
      || (!groupForTorrent(torrent.id)?.manualProtection
        && torrent.titleId
        && hasSuppressed(torrent.titleId, episodesOf(video)))
    ) {
      continue
    }

    const taken = new Set<string>()

    for (const sidecar of findSidecars(torrent.files ?? [], video.fileIndex)) {
      // `forced` в пометках имени уже есть отдельным признаком
      const title = sidecar.title
        ?.split(' ')
        .filter(word => word !== 'forced')
        .join(' ')
      const tags = [
        title,
        sidecar.language,
        sidecar.forced ? 'forced' : null,
      ].filter((tag): tag is string => !!tag)
      let relPath = sidecarPath(video.relPath, sidecar.extension, tags)

      // Две дорожки с одинаковыми пометками — номер, порядок файлов раздачи
      for (let n = 2; taken.has(relPath); n++) {
        relPath = sidecarPath(video.relPath, sidecar.extension, [
          ...tags,
          String(n),
        ])
      }

      taken.add(relPath)

      if (!isComplete(torrent, state, sidecar.fileIndex))
        continue

      try {
        const absolute = libraryPath(folder, relPath)

        if (await exists(absolute))
          continue

        const source = await sourcePathOf(torrent, sidecar.fileIndex)

        if (!source)
          continue

        const linkMode = await placeFile(source, absolute, allowCopy)
        await recordPlaced({
          torrent,
          source,
          sourceRoot: torrentDir(torrent),
          path: absolute,
          root: folder.path,
          fileIndex: sidecar.fileIndex,
          mediaFileId: video.id,
          episodes: episodesOf(video),
          linkMode,
          sidecar: true,
        })
      }
      catch (err) {
        logFor('storage').warn(
          { err, torrentId: torrent.id, fileIndex: sidecar.fileIndex },
          'Library sidecar was not placed',
        )
      }
    }
  }
}

/**
 * Копия заняла второе место на диске: когда всё выбранное лежит в
 * библиотеке, раздача возвращается в кэш и раздаётся, пока её не вытеснят.
 */
async function releaseCopies(torrent: Torrent, planned: PlannedVideo[]) {
  const files = torrentLibraryFiles(torrent.id)

  if (!files.some(file => file.linkMode === 'copy'))
    return

  const placed = new Set(
    files
      .filter(file => file.state === 'present' && !file.stale)
      .map(file => file.fileIndex),
  )
  const selected = new Set(torrent.selectedFiles ?? [])
  const waiting = planned.some(
    item => selected.has(item.fileIndex) && !placed.has(item.fileIndex),
  )

  if (waiting)
    return

  await setRetention(torrent, 'cache')
  logFor('storage').info(
    { torrentId: torrent.id },
    'Torrent returned to cache after library copy',
  )
}

/**
 * Раздача «не фильм и не сериал»: её видео — в `other/` без тайтла, на
 * витрине они в «Без описания». Сэмплы и допы не кладём
 */
async function linkOther(
  folder: LibraryFolder,
  torrent: Torrent,
  state: EngineTorrentState,
) {
  const entries = torrent.files ?? []
  const matches = matchFiles(
    entries.map(({ path, size }) => ({ path, size })),
    parseRelease(torrent.name),
  )
  const selected = new Set(torrent.selectedFiles ?? [])
  const placed = new Set(
    torrentLibraryFiles(torrent.id).map(file => file.fileIndex),
  )

  for (const [index, file] of entries.entries()) {
    if (
      file.padding
      || matches[index]?.kind !== 'video'
      || (selected.size && !selected.has(index))
      || placed.has(index)
      || !isComplete(torrent, state, index)
    ) {
      continue
    }

    const source = await sourcePathOf(torrent, index)

    if (!source)
      continue

    const relPath = otherPath(torrent.name, file.path)
    let absolute: string
    let linkMode: MediaLinkMode
    let adopt = false

    try {
      absolute = libraryPath(folder, relPath)
      const found = await exists(absolute)
      if (found) {
        if (
          !(await independentHardLink(
            source,
            await lstat(source),
            absolute,
            found,
          ))
        ) {
          continue
        }
        adopt = true
      }
      linkMode = adopt ? 'hardlink' : await placeFile(source, absolute)
    }
    catch (err) {
      logFor('storage').error(
        { err, torrentId: torrent.id, fileIndex: index },
        'Library file was not placed',
      )
      continue
    }

    const info = await stat(absolute)
    const row = registerVideo(
      {
        folderId: folder.id,
        relPath,
        size: info.size,
        mtime: info.mtime,
        inode: info.ino,
        torrentId: torrent.id,
        fileIndex: index,
        linkMode,
        matchStatus: 'ignored',
        matchSource: 'user',
        matchGroup: relPath.split('/').slice(0, 2).join('/'),
      },
      adopt,
    )

    if (row)
      queueProbe(row.id)
  }

  return true
}

/** Раскладывает раздачу; `false` — каталог недоступен, пройти её ещё раз */
async function placeAnimeVideo(
  folder: LibraryFolder,
  torrent: Torrent,
  state: EngineTorrentState,
  title: LayoutTitle,
  item: PlannedVideo,
) {
  const binding = linkedAnimeVideo(torrent)
  if (!binding)
    return false

  return withDownloadAdmission(binding.titleId, () =>
    withTorrentStorageMutation(torrent.id, async () => {
      const current = () => {
        const latest = getTorrent(torrent.id)
        const entry = latest && linkedAnimeVideo(latest)
        return (
          !!entry
          && !!latest
          && latest.infoHash === torrent.infoHash
          && latest.retention === 'keep'
          && !!latest.selectedFiles?.includes(entry.fileIndex)
          && entry.revision === binding.revision
          && entry.fileIndex === item.fileIndex
          && !animeEpisodeAlreadyPlaced(binding)
          && !hasSuppressed(binding.titleId, [binding])
          && isComplete(latest, state, entry.fileIndex)
        )
      }
      if (!current())
        return false
      return !!(await placeVideo(
        folder,
        getTorrent(torrent.id)!,
        title,
        item,
        [],
        current,
      ))
    }))
}

async function linkTorrentImpl(
  folder: LibraryFolder,
  torrent: Torrent,
  state: EngineTorrentState,
  language: string | null,
) {
  const placements = guestDownloadPlacement(torrent.id)
  if (torrent.animeBinding?.selectionPending)
    return false
  if (torrent.animeBinding?.fileIndex != null) {
    const automatic
      = torrent.titleId === torrent.animeBinding.titleId
        && torrent.matchStatus !== 'user'
        && torrent.matchStatus !== 'ignored'
    const mapping = automatic
      ? await checkAnimeMapping(torrent.animeBinding)
      : 'mismatch'
    if (mapping === 'unavailable')
      return false
    const binding
      = mapping === 'verified' ? linkedAnimeVideo(torrent) : undefined
    const status = binding ? await checkAnimeTmdb(binding) : 'mismatch'
    if (status === 'unavailable')
      return false
    if (status === 'mismatch') {
      await withDownloadAdmission(torrent.animeBinding.titleId, () =>
        releaseStaleAnimeDownload(torrent))
      if (torrent.matchStatus !== 'ignored')
        return false
    }
  }
  if (!torrent.titleId) {
    for (const run of placements) holdGuestPlacement(run.id)
    if (torrent.animeBinding && torrent.matchStatus !== 'ignored')
      return false
    return placements.length > 0 || linkOther(folder, torrent, state)
  }

  const kind = torrent.titleId.startsWith('tmdb:movie:') ? 'movie' : 'series'
  const placed = heldFileIndexes(torrent.id)
  let planned = planVideos(torrent, kind)
  const allowed = placements.filter((run) => {
    if (
      run.folderId === folder.id
      && run.folderPath === folder.path
      && run.titleId === torrent.titleId
      && run.infoHash === torrent.infoHash
      && run.state !== 'manual'
    ) {
      return true
    }
    holdGuestPlacement(run.id)
    return false
  })
  const completedGuestSource
    = placements.length > 0
      && placements.every(run => run.state === 'finished')
  const canPlace = (fileIndex: number) =>
    !placements.length
    || allowed.some(run => run.files.includes(fileIndex))
    || (completedGuestSource
      && !placements.some(run => run.files.includes(fileIndex))
      && !!torrent.selectedFiles?.includes(fileIndex))
  const ready = (items: PlannedVideo[]) =>
    items.filter(
      item =>
        !placed.has(item.fileIndex)
        && canPlace(item.fileIndex)
        && (groupForTorrent(torrent.id)?.manualProtection
          || !hasSuppressed(
            torrent.titleId!,
            episodesOf({
              season: item.episode?.season ?? 0,
              episode: item.episode?.episode ?? 0,
              episodeTo: item.episode?.episodeTo ?? null,
            }),
          ))
          && isComplete(torrent, state, item.fileIndex),
    )

  if (
    ready(planned).length
    || (kind === 'series' && !planned.length && !torrent.animeBinding)
  ) {
    let identity: TitleIdentity | undefined

    try {
      identity = await getTitleIdentity(torrent.titleId!)
    }
    catch (err) {
      // Каталог недоступен — разложим на следующем проходе
      logFor('storage').debug(
        { err, torrentId: torrent.id },
        'Library title is unavailable',
      )
      return false
    }

    if (!identity)
      return !torrent.animeBinding

    if (kind === 'series') {
      const seasons = Object.keys(identity.episodeCounts ?? {})
        .map(Number)
        .filter(season => season > 0)

      planned = planVideos(torrent, kind, { seasonCount: seasons })
    }

    const title = layoutTitleOf(identity, language)

    for (const item of ready(planned)) {
      if (torrent.animeBinding) {
        if (!(await placeAnimeVideo(folder, torrent, state, title, item)))
          return false
        continue
      }
      await placeVideo(
        folder,
        torrent,
        title,
        item,
        allowed
          .filter(run => run.files.includes(item.fileIndex))
          .map(run => run.id),
      )
    }
  }

  if (
    !placements.length
    && !torrent.animeBinding
    && !classifyEpisodeNumbering(parseRelease(torrent.name))
  ) {
    await replaceVersions(torrent, state)
  }
  await placeSidecars(torrent, state, !placements.length)
  await recordSourceInventory(torrent, state)
  recordSeeding(torrent, state)
  await releaseCopies(torrent, planned)
  return true
}
function linkTorrent(...args: Parameters<typeof linkTorrentImpl>) {
  return withMaintenanceLease({ torrentId: args[1].id, producer: true }, () =>
    linkTorrentImpl(...args)).catch((error) => {
    if (error instanceof MaintenanceBusyError)
      return false
    throw error
  })
}

// Что было у раздачи на прошлом удачном проходе: не изменилось — разбирать
// пак заново незачем. Проход идёт раз в минуту, а закреплённых раздач много
const passed = new Map<string, string>()

function signatureOf(torrent: Torrent, state: EngineTorrentState) {
  return [
    state.bytesCompleted,
    torrentLibraryFiles(torrent.id).length,
    torrent.titleId,
    torrent.matchStatus,
    torrent.selectedFiles?.join(','),
    torrent.animeBinding?.revision,
    torrent.animeBinding?.fileIndex,
    torrent.animeBinding && linkedAnimeVideo(torrent)?.fileIndex,
  ].join(':')
}

/**
 * Пройти все раздачи заново: после переноса папок хардлинки могли стать
 * копиями, и раздача должна вернуться в кэш, хотя скачанное не менялось
 */
export function forgetLibraryPasses(torrentId?: string) {
  if (torrentId)
    passed.delete(torrentId)
  else passed.clear()
}

async function runSync() {
  if (!isEngineReady())
    return

  const rows = getDb()
    .select()
    .from(torrents)
    .where(
      and(
        eq(torrents.retention, 'keep'),
        eq(torrents.status, 'ready'),
        eq(torrents.inEngine, true),
        // «Не фильм и не сериал» тоже: их видео — в `other/`
        or(isNotNull(torrents.titleId), eq(torrents.matchStatus, 'ignored')),
      ),
    )
    .all()

  if (!rows.length) {
    passed.clear()
    return
  }

  const live = await liveTorrents()
  const folder = managedFolder()
  const language = metadataLanguage()

  for (const row of rows) {
    const state = live.get(row.infoHash)

    if (!state)
      continue

    const before = signatureOf(row, state)

    if (passed.get(row.id) === before)
      continue

    if (await linkTorrent(folder, row, state, language))
      passed.set(row.id, signatureOf(row, state))
  }

  const ids = new Set(rows.map(row => row.id))

  for (const id of passed.keys()) {
    if (!ids.has(id))
      passed.delete(id)
  }
}

let running: Promise<void> | undefined
let again = false

/**
 * Раскладывает скачанные целиком файлы закреплённых раздач с тайтлом. Проход
 * один за раз; запрос во время прохода запускает ещё один после него.
 */
export function syncLibrary(): Promise<void> {
  if (running) {
    again = true
    return running
  }

  running = runSync()
    .catch(err => logFor('storage').error({ err }, 'Library sync failed'))
    .finally(() => {
      running = undefined

      if (again) {
        again = false
        void syncLibrary()
      }
    })

  return running
}

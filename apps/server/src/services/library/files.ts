import {
  acquireMaintenanceLease,
  assertMaintenanceMutation,
  MaintenanceBusyError,
} from '../libraryMaintenance/admission.ts'
import { suppressedFileIndexes } from '../libraryMaintenance/suppression.ts'
import { groupForTorrent } from '../libraryMaintenance/provenance.ts'
import type {
  LibraryFolder,
  MediaFile,
  MediaFileRef,
} from '../../db/schema.ts'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lte,
  or,
  placeholder,
} from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { prepareForDb } from '../../db/prepare.ts'
import {
  libraries,
  libraryFolders,
  mediaFiles,
  torrents,
} from '../../db/schema.ts'
import { logFor } from '../logs/index.ts'
import {
  envStoragePath,
  storagePath,
  storagePathSource,
} from '../storage/paths.ts'

/**
 * Своя раскладка — скрытая библиотека «Фильмы и сериалы». Папок в ней может
 * быть несколько: новые файлы пишутся в папку действующего пути
 * (`storagePath('library')`), прежние остаются рабочими после «Только новые».
 * Папка окружения идёт за сменой `LIBRARY_PATH`, как раньше.
 */
export function managedFolder(): LibraryFolder {
  const path = storagePath('library')
  const envPath = envStoragePath('library')
  const fromEnv = storagePathSource('library') === 'env'

  return getDb().transaction((tx) => {
    let library = tx
      .select()
      .from(libraries)
      .where(eq(libraries.managed, true))
      .get()

    library ??= tx
      .insert(libraries)
      .values({ kind: 'video', name: 'Torsher', managed: true })
      .returning()
      .get()

    const folders = tx
      .select()
      .from(libraryFolders)
      .where(eq(libraryFolders.libraryId, library.id))
      .all()
    const envFolder = folders.find(folder => folder.followsEnv)

    // Сменили `LIBRARY_PATH` в compose — диск переехал вместе с файлами
    if (
      envFolder
      && envFolder.path !== envPath
      && !folders.some(folder => folder.path === envPath)
    ) {
      tx.update(libraryFolders)
        .set({ path: envPath })
        .where(eq(libraryFolders.id, envFolder.id))
        .run()
      envFolder.path = envPath
    }

    const found = folders.find(folder => folder.path === path)

    if (found)
      return found

    return tx
      .insert(libraryFolders)
      .values({
        libraryId: library.id,
        path,
        followsEnv: fromEnv && !envFolder,
      })
      .returning()
      .get()
  })
}

/** Все папки своей раскладки, что уже есть: действующая и прежние */
export function managedFolders(): LibraryFolder[] {
  return getDb()
    .select({ folder: libraryFolders })
    .from(libraryFolders)
    .innerJoin(libraries, eq(libraries.id, libraryFolders.libraryId))
    .where(eq(libraries.managed, true))
    .all()
    .map(row => row.folder)
}

export function absolutePathOf(
  folder: Pick<LibraryFolder, 'path'>,
  file: Pick<MediaFile, 'relPath'>,
) {
  return join(folder.path, ...file.relPath.split('/'))
}

/** Файлы своей раскладки, которые положены из раздачи */
export function torrentLibraryFiles(torrentId: string) {
  return getDb()
    .select()
    .from(mediaFiles)
    .where(eq(mediaFiles.torrentId, torrentId))
    .all()
}

/** Файлы библиотеки, которые ждут новой версии из этой раздачи (апгрейд) */
export function replacementLibraryFiles(torrentId: string) {
  return getDb()
    .select()
    .from(mediaFiles)
    .where(eq(mediaFiles.replacementTorrentId, torrentId))
    .all()
}

/**
 * Файлы раздачи, которые связыватель не кладёт заново: уже положенные,
 * ждущие замены прежнего файла (апгрейд) и заменённые другой версией.
 * Скачанный файл закреплённой раздачи иначе лёг бы второй версией.
 */
export function heldFileIndexes(torrentId: string) {
  const torrent = getDb()
    .select()
    .from(torrents)
    .where(eq(torrents.id, torrentId))
    .get()
  const held
    = torrent && !groupForTorrent(torrentId)?.manualProtection
      ? suppressedFileIndexes(torrent)
      : new Set<number>()

  for (const row of torrentLibraryFiles(torrentId)) {
    if (row.fileIndex !== null)
      held.add(row.fileIndex)
  }

  for (const row of replacementLibraryFiles(torrentId))
    held.add(row.replacementFileIndex!)

  const replaced = getDb()
    .select({ replaced: mediaFiles.replaced })
    .from(mediaFiles)
    .where(isNotNull(mediaFiles.replaced))
    .all()

  for (const row of replaced) {
    for (const ref of row.replaced ?? []) {
      if (ref.torrentId === torrentId)
        held.add(ref.fileIndex)
    }
  }

  return held
}

/**
 * Апгрейд: файл библиотеки заменит файл другой раздачи, когда тот скачается
 * целиком; `null` — замена снята, остаётся прежний файл.
 */
export function setReplacement(mediaFileId: string, ref: MediaFileRef | null) {
  assertMaintenanceMutation({ mediaFileId })
  getDb()
    .update(mediaFiles)
    .set({
      replacementTorrentId: ref?.torrentId ?? null,
      replacementFileIndex: ref?.fileIndex ?? null,
    })
    .where(eq(mediaFiles.id, mediaFileId))
    .run()
}

/**
 * Раздачу подменили новой версией: файлы библиотеки переходят к тем же
 * файлам новой (старый индекс → новый). Файл, который в новой версии
 * перезалит (`stale`), остаётся прежним, пока связыватель не заменит его.
 * Строки без пары остаются без раздачи.
 */
export function relinkMediaFiles(
  oldId: string,
  newId: string,
  map: Map<number, number>,
  stale: Set<number>,
) {
  const db = getDb()

  assertMaintenanceMutation({ torrentId: oldId })
  assertMaintenanceMutation({ torrentId: newId })
  for (const row of torrentLibraryFiles(oldId)) {
    const fileIndex
      = row.fileIndex === null ? undefined : map.get(row.fileIndex)

    db.update(mediaFiles)
      .set(
        fileIndex === undefined
          ? { torrentId: null, fileIndex: null }
          : {
              torrentId: newId,
              fileIndex,
              stale:
                row.stale || row.state === 'missing' || stale.has(fileIndex),
            },
      )
      .where(eq(mediaFiles.id, row.id))
      .run()
  }
}

/** Файлы библиотеки по раздачам: индексы файлов, которые уже положены */
export function placedFilesByTorrent(torrentIds: string[]) {
  const placed = new Map<string, Set<number>>()

  if (!torrentIds.length)
    return placed

  const rows = getDb()
    .select({
      torrentId: mediaFiles.torrentId,
      fileIndex: mediaFiles.fileIndex,
    })
    .from(mediaFiles)
    .where(
      and(
        inArray(mediaFiles.torrentId, torrentIds),
        eq(mediaFiles.state, 'present'),
      ),
    )
    .all()

  for (const row of rows) {
    if (row.torrentId === null || row.fileIndex === null)
      continue

    const set = placed.get(row.torrentId) ?? new Set<number>()

    set.add(row.fileIndex)
    placed.set(row.torrentId, set)
  }

  return placed
}

/**
 * Папка тайтла, если его файлы уже лежат в своей раскладке
 * (`movies/Название (2010) [tmdbid-27205]`): новые файлы идут туда же, даже
 * если название в каталоге с тех пор поменялось.
 */
export function existingTitleFolder(folderId: string, titleId: string) {
  const row = getDb()
    .select({ relPath: mediaFiles.relPath })
    .from(mediaFiles)
    .where(
      and(eq(mediaFiles.folderId, folderId), eq(mediaFiles.titleId, titleId)),
    )
    .get()

  return row?.relPath.split('/').slice(0, 2).join('/')
}

export interface LibraryUsage {
  /** Байт в своей раскладке */
  used: number
  /** Из них общие с раздачами в загрузках (хардлинк и reflink) */
  shared: number
}

/** Объём своей раскладки и сколько из него общего с раздачами в движке */
export function libraryUsage(): LibraryUsage {
  const ids = managedFolders().map(folder => folder.id)
  const rows = getDb()
    .select({
      size: mediaFiles.size,
      linkMode: mediaFiles.linkMode,
      inEngine: torrents.inEngine,
    })
    .from(mediaFiles)
    .leftJoin(torrents, eq(torrents.id, mediaFiles.torrentId))
    .where(
      and(inArray(mediaFiles.folderId, ids), eq(mediaFiles.state, 'present')),
    )
    .all()

  let used = 0
  let shared = 0

  for (const row of rows) {
    used += row.size

    if (row.inEngine && row.linkMode !== 'copy')
      shared += row.size
  }

  return { used, shared }
}

/**
 * Байт раздачи, которые остаются на диске после её удаления: на них есть
 * хардлинк или reflink из библиотеки. Вытеснение их не освобождает.
 */
export function linkedBytesByTorrent() {
  const rows = getDb()
    .select({ torrentId: mediaFiles.torrentId, size: mediaFiles.size })
    .from(mediaFiles)
    .where(
      and(
        isNotNull(mediaFiles.torrentId),
        inArray(mediaFiles.linkMode, ['hardlink', 'reflink']),
        eq(mediaFiles.state, 'present'),
      ),
    )
    .all()
  const linked = new Map<string, number>()

  for (const row of rows) {
    if (row.torrentId)
      linked.set(row.torrentId, (linked.get(row.torrentId) ?? 0) + row.size)
  }

  return linked
}

/**
 * Сверка своей раскладки с диском: пропавший файл — `missing` (ничего не
 * удаляется), вернувшийся — снова `present`.
 */
export async function checkManagedFiles(torrentId?: string) {
  const folders = new Map(
    managedFolders().map(folder => [folder.id, folder]),
  )
  const rows = getDb()
    .select()
    .from(mediaFiles)
    .where(
      and(
        inArray(mediaFiles.folderId, [...folders.keys()]),
        torrentId === undefined
          ? undefined
          : eq(mediaFiles.torrentId, torrentId),
      ),
    )
    .all()
  let missing = 0

  for (const row of rows) {
    let maintenanceRelease: () => void
    try {
      maintenanceRelease = acquireMaintenanceLease({
        mediaFileId: row.id,
        producer: true,
      })
    }
    catch (error) {
      if (error instanceof MaintenanceBusyError)
        continue
      throw error
    }
    try {
      const folder = folders.get(row.folderId)!
      const exists = await stat(absolutePathOf(folder, row)).then(
        () => true,
        () => false,
      )

      if (exists && row.state === 'missing') {
        getDb()
          .update(mediaFiles)
          .set({ state: 'present', missingSince: null })
          .where(eq(mediaFiles.id, row.id))
          .run()
      }
      else if (!exists && row.state === 'present') {
        missing++
        getDb()
          .update(mediaFiles)
          .set({ state: 'missing', missingSince: new Date() })
          .where(eq(mediaFiles.id, row.id))
          .run()
      }
    }
    finally {
      maintenanceRelease()
    }
  }

  if (missing)
    logFor('storage').warn({ count: missing }, 'Library files are missing')
}

/**
 * Ключ прогресса файла без тайтла (домашнее видео, «Без описания») в
 * `title_progress`: таблица та же, «Продолжить» каталога его пропускает
 */
export function fileProgressId(mediaFileId: string) {
  return `file:${mediaFileId}`
}

const mediaFileById = prepareForDb(db =>
  db
    .select({ file: mediaFiles, folder: libraryFolders })
    .from(mediaFiles)
    .innerJoin(libraryFolders, eq(libraryFolders.id, mediaFiles.folderId))
    .where(
      and(
        eq(mediaFiles.id, placeholder('id')),
        eq(mediaFiles.state, 'present'),
      ),
    )
    .prepare(),
)

/** Файл библиотеки, который лежит на месте, и его путь на диске */
export function getMediaFile(id: string) {
  const found = mediaFileById().get({ id })
  return found && { ...found, path: absolutePathOf(found.folder, found.file) }
}

/** Качество по размеру кадра: «2160p», «1080p»; без пробы — `null` */
export function qualityOf(probe: MediaFile['probe']) {
  const video = probe?.video

  if (!video?.width || !video.height)
    return null

  // Ширина надёжнее высоты: у широкоэкранных фильмов кадр 1920×800
  if (video.width >= 3200)
    return '2160p'

  if (video.width >= 1800)
    return '1080p'

  if (video.width >= 1200)
    return '720p'

  // Ниже HD — SD: высота кадра у широкоэкранного (1024×436) ничего не говорит
  return video.width >= 640 ? '480p' : `${video.height}p`
}

/** Файлы библиотеки тайтла, что лежат на месте: фильм и серии по порядку */
export function titleLibraryFiles(
  titleId: string,
  folders?: string[],
  target?: { season: number, episode: number },
) {
  return getDb()
    .select()
    .from(mediaFiles)
    .where(
      and(
        eq(mediaFiles.titleId, titleId),
        eq(mediaFiles.state, 'present'),
        folders ? inArray(mediaFiles.folderId, folders) : undefined,
        target && eq(mediaFiles.season, target.season),
        target
        && or(
          eq(mediaFiles.episode, target.episode),
          and(
            lte(mediaFiles.episode, target.episode),
            gte(mediaFiles.episodeTo, target.episode),
          ),
        ),
      ),
    )
    .orderBy(mediaFiles.season, mediaFiles.episode, desc(mediaFiles.addedAt))
    .all()
}

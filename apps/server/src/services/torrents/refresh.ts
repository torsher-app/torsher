import type { Torrent } from '../../db/schema.ts'
import {
  link,
  lstat,
  mkdir,
  readdir,
  realpath,
  rmdir,
  stat,
  unlink,
} from 'node:fs/promises'
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path'
import { eq, or } from 'drizzle-orm'
import { maintenancePathKeys } from '../libraryMaintenance/admission.ts'
import { torrentDir } from '../storage/paths.ts'
import { getDb } from '../../db/index.ts'
import {
  followEpisodes,
  mediaFiles,
  titleProgress,
  torrents,
  watchStates,
} from '../../db/schema.ts'
import { EngineError, forgetTorrent, inspectTorrent } from '../engine/index.ts'

// Так движок называет недокачанный файл прежних версий
const PART_SUFFIX = '.part'
// Хардлинк невозможен: ФС без ссылок, сетевая папка, предел ссылок
const NO_LINK_CODES = new Set([
  'EXDEV',
  'EPERM',
  'EMLINK',
  'ENOTSUP',
  'EOPNOTSUPP',
  'ENOSYS',
  'EACCES',
])

type FilesOf = Pick<Torrent, 'name' | 'files'>

/** Хардлинки в папку новой версии не поставить: она пойдёт рядом */
export class NoLinkError extends Error {
  constructor(options?: ErrorOptions) {
    super('Hard links are not supported here', options)
    this.name = 'NoLinkError'
  }
}

function isInside(base: string, path: string) {
  const rel = relative(base, path)

  return (
    rel !== ''
    && rel !== '..'
    && !rel.startsWith(`..${sep}`)
    && !isAbsolute(rel)
  )
}

/**
 * Файлы старой версии раздачи, которые есть в новой: тот же путь внутри
 * раздачи и размер. Старый индекс → новый.
 */
export function carryMap(old: FilesOf, next: FilesOf) {
  const byKey = new Map<string, number>()

  for (const [index, file] of (next.files ?? []).entries()) {
    if (!file.padding)
      byKey.set(`${file.path}\0${file.size}`, index)
  }

  const map = new Map<number, number>()

  for (const [index, file] of (old.files ?? []).entries()) {
    const found = file.padding
      ? undefined
      : byKey.get(`${file.path}\0${file.size}`)

    if (found !== undefined)
      map.set(index, found)
  }

  return map
}

/**
 * Где движок держит файл раздачи в каталоге `dir`: в папке с именем
 * раздачи, а раздачу из одного файла — прямо в каталоге. Путь из чужого
 * `.torrent` за каталог не выходит — тогда `undefined`.
 */
export function diskPathOf(torrent: FilesOf, index: number, dir: string) {
  const files = torrent.files ?? []
  const file = files[index]

  if (!file)
    return undefined

  const base = resolve(dir)
  const single = files.length === 1 && file.path === torrent.name
  const path = single
    ? resolve(base, torrent.name)
    : resolve(base, torrent.name, ...file.path.split('/'))

  return isInside(base, path) ? path : undefined
}

async function inodeOf(path: string) {
  return (await stat(path).catch(() => undefined))?.ino
}

/**
 * Новая версия раздачи называется иначе: перенесённые файлы заранее
 * связываются хардлинком в её папку, и движок найдёт их на месте. Уже
 * стоящая ссылка на тот же файл — не ошибка, чужой файл не трогаем.
 */
export async function linkCarried(
  old: FilesOf,
  next: FilesOf,
  map: Map<number, number>,
  dir: string,
  beforeLink?: (path: string) => void,
) {
  for (const [from, to] of map) {
    const source = diskPathOf(old, from, dir)
    const target = diskPathOf(next, to, dir)

    if (!source || !target || !(await inodeOf(source)))
      continue

    if (await inodeOf(target))
      continue

    try {
      await mkdir(dirname(target), { recursive: true })
      beforeLink?.(target)
      await link(source, target)
    }
    catch (err) {
      if (NO_LINK_CODES.has((err as NodeJS.ErrnoException).code ?? ''))
        throw new NoLinkError({ cause: err })

      throw err
    }
  }
}

/** Убирает поставленные `linkCarried` ссылки: новая версия пошла рядом */
export async function unlinkCarried(
  old: FilesOf,
  next: FilesOf,
  map: Map<number, number>,
  dir: string,
  permitted?: Set<string>,
) {
  const paths: string[] = []

  for (const [from, to] of map) {
    const source = diskPathOf(old, from, dir)
    const target = diskPathOf(next, to, dir)

    if (
      !source
      || !target
      || source === target
      || (permitted && !permitted.has(target))
    ) {
      continue
    }

    const [a, b] = await Promise.all([
      entryIdentity(source),
      entryIdentity(target),
    ])

    if (a && a === b && !(await sameDirectoryEntry(source, target)))
      paths.push(target)
  }

  await removeFiles(paths, join(resolve(dir), next.name), [
    ...metadataPaths(old, dir),
    ...metadataPaths(next, dir),
  ])
}

/** Все собственные пути metainfo, включая невыбранные файлы. */
export function metadataPaths(torrent: FilesOf, dir: string) {
  return (torrent.files ?? []).flatMap(
    (_, index) => diskPathOf(torrent, index, dir) ?? [],
  )
}

/**
 * Сверка новой версии с тем, что уже лежит в каталоге, по хэшам кусков —
 * только чтение. Ответ — `onDisk` каждого файла по индексу.
 */
export async function compareOnDisk(next: Torrent, dir: string) {
  if (!next.torrentFile)
    throw new Error('Torrent metadata is not ready')

  const details = await inspectTorrent(next.torrentFile, { dir })

  return details.files.map(file => file.onDisk ?? 'unknown')
}

/**
 * Удаляет файлы (и их `.part`) и опустевшие каталоги над ними до `root`
 * включительно. Нет файла — не ошибка: уборку повторяют после перезапуска.
 */
export async function removeFiles(
  paths: string[],
  root: string,
  protectedPaths: string[] = [],
  keepEntry?: (path: string) => Promise<boolean>,
) {
  // Conservatively protect aliases on case-insensitive filesystems as well.
  const owned = new Set(protectedPaths.map(path => path.toLowerCase()))

  let identities: Map<string, string[]> | undefined
  const dirs = new Set<string>()

  for (const path of paths) {
    for (const candidate of [
      path,
      ...(!owned.has(`${path}${PART_SUFFIX}`.toLowerCase())
        ? [`${path}${PART_SUFFIX}`]
        : []),
    ]) {
      if (keepEntry && (await keepEntry(candidate)))
        continue
      if (candidate !== path && protectedPaths.length) {
        const identity = await entryIdentity(candidate)
        // An absent suffix must not pick up a payload published during cleanup.
        if (!identity)
          continue
        identities ??= await indexEntries(protectedPaths)
        if (await aliasesEntry(candidate, identities.get(identity)))
          continue
      }
      await unlink(candidate).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== 'ENOENT')
          throw err
      })
    }

    dirs.add(dirname(path))
  }

  const base = resolve(root)

  for (const start of dirs) {
    let current = start

    while (current === base || isInside(base, current)) {
      try {
        await rmdir(current)
      }
      catch {
        // Не пустой или уже убран: выше чистить незачем
        break
      }

      if (current === base)
        break

      current = dirname(current)
    }
  }
}

async function entryIdentity(path: string) {
  const entry = await stat(path).catch((err: NodeJS.ErrnoException) => {
    if (err.code !== 'ENOENT')
      throw err
  })
  return entry ? `${entry.dev}:${entry.ino}` : undefined
}

/** Hardlinks in distinct directory entries survive unlinking either name. */
async function sameDirectoryEntry(a: string, b: string) {
  const [first, second] = await Promise.all([realpath(a), realpath(b)])
  if (first === second)
    return true

  const parent = dirname(first)
  const [left, right] = await Promise.all([
    entryIdentity(parent),
    entryIdentity(dirname(second)),
  ])
  if (!left || !right)
    return true
  if (left !== right)
    return false

  const names = await readdir(parent)
  return (
    basename(first) === basename(second)
    || !names.includes(basename(first))
    || !names.includes(basename(second))
  )
}

async function indexEntries(paths: Iterable<string>, only?: Set<string>) {
  const entries = new Map<string, string[]>()
  for (const path of paths) {
    const identity = await entryIdentity(path)
    if (identity && (!only || only.has(identity))) {
      const names = entries.get(identity) ?? []
      names.push(path)
      entries.set(identity, names)
    }
  }
  return entries
}

async function aliasesEntry(path: string, others: string[] | undefined) {
  for (const other of others ?? []) {
    if (await sameDirectoryEntry(path, other))
      return true
  }
  return false
}

/** Post-add cleanup must keep active entries, including old journal aliases. */
export async function removeRetiredFiles(
  paths: string[],
  root: string,
  activePaths: string[],
  protectedPaths: string[],
) {
  if (!paths.length)
    return

  // Observe old names before active ones. An absent or replaced old entry
  // may now be the engine publishing a new file at an aliased path.
  const retired = new Map<string, string>()
  for (const path of paths) {
    for (const candidate of [path, `${path}${PART_SUFFIX}`]) {
      const identity = await entryIdentity(candidate)
      if (identity)
        retired.set(candidate, identity)
    }
  }

  const retiredIdentities = new Set(retired.values())
  const active = new Set(activePaths)
  const aliases = await indexEntries(active, retiredIdentities)

  await removeFiles(
    paths,
    root,
    [...protectedPaths, ...active],
    async (path) => {
      const identity = retired.get(path)
      if (
        active.has(path)
        || !identity
        || (await entryIdentity(path)) !== identity
      ) {
        return true
      }

      return aliasesEntry(path, aliases.get(identity))
    },
  )
}

/** Раздачу забывает движок, файлы остаются на диске */
export async function forgetKeepingFiles(torrent: Torrent) {
  try {
    await forgetTorrent(torrent.infoHash, {
      requireVerified: torrent.isPrivate,
    })
  }
  catch (err) {
    if (!(err instanceof EngineError) || err.kind !== 'not_found')
      throw err
  }

  getDb()
    .update(torrents)
    .set({ inEngine: false })
    .where(eq(torrents.id, torrent.id))
    .run()
}

/**
 * Позиции просмотра файлов старой версии переходят к тем же файлам новой.
 * Позицию, которая у новой версии уже есть, не перезаписываем. Старые
 * строки уйдут каскадом вместе со старой раздачей — перенос строго до этого.
 */
export function moveWatchStates(
  oldId: string,
  newId: string,
  map: Map<number, number>,
) {
  const db = getDb()
  const rows = db
    .select()
    .from(watchStates)
    .where(eq(watchStates.torrentId, oldId))
    .all()

  for (const row of rows) {
    const fileIndex = map.get(row.fileIndex)

    if (fileIndex === undefined)
      continue

    db.insert(watchStates)
      .values({ ...row, torrentId: newId, fileIndex })
      .onConflictDoNothing()
      .run()
  }
}

/** Shared filesystem preparation for both follow and explicit updates. */
export async function prepareReplacementFiles(
  old: Torrent,
  next: Torrent,
  dir: string,
  map = carryMap(old, next),
  compare = compareOnDisk,
  beforeLink?: (path: string) => void,
) {
  if (old.name !== next.name)
    await linkCarried(old, next, map, dir, beforeLink)
  return compare(next, dir)
}

/** A journal adapter supplies policy; this owns the replayable stage ordering. */
export async function executeReplacement<T>(adapter: {
  stage: () => string | undefined
  prepare: () => Promise<T | undefined>
  commit: () => Promise<T | undefined>
  activate: () => Promise<void>
  cleanup: () => Promise<T | undefined>
}) {
  let stage = adapter.stage()
  if (stage === 'prepare') {
    const result = await adapter.prepare()
    if (result !== undefined)
      return result
    stage = adapter.stage()
  }
  if (stage === 'committing') {
    const result = await adapter.commit()
    if (result !== undefined)
      return result
    stage = adapter.stage()
  }
  if (stage === 'relinked') {
    await adapter.activate()
    stage = adapter.stage()
  }
  if (stage === 'added')
    return adapter.cleanup()
}

/** Both policies refuse a destructive replacement unless every dependency and old path is accounted for. */
export async function replacementSafety(
  old: Torrent,
  next: Torrent,
  targets: Map<number, number>,
  bytes: Map<number, number>,
  dir: string,
  permittedLinks = new Set<string>(),
): Promise<'unmapped_dependencies' | 'shared_paths' | null> {
  const db = getDb()
  const media = db
    .select()
    .from(mediaFiles)
    .where(
      or(
        eq(mediaFiles.torrentId, old.id),
        eq(mediaFiles.replacementTorrentId, old.id),
      ),
    )
    .all()
  const watched = db
    .select()
    .from(watchStates)
    .where(eq(watchStates.torrentId, old.id))
    .all()
  const progress = db
    .select()
    .from(titleProgress)
    .where(eq(titleProgress.torrentId, old.id))
    .all()
  const episodes = db
    .select()
    .from(followEpisodes)
    .where(eq(followEpisodes.torrentId, old.id))
    .all()
  if (
    media.some(
      row =>
        row.replacementTorrentId === old.id
        || row.fileIndex === null
        || !targets.has(row.fileIndex),
    )
    || watched.some(row => !targets.has(row.fileIndex))
    || progress.some(
      row => row.fileIndex !== null && !targets.has(row.fileIndex),
    )
    || episodes.some(
      row => row.fileIndex === null || !targets.has(row.fileIndex),
    )
  ) {
    return 'unmapped_dependencies'
  }
  const oldPaths = new Set(
    (old.files ?? []).flatMap((_, index) => {
      const path = diskPathOf(old, index, dir)
      return path ? [path, `${path}${PART_SUFFIX}`] : []
    }),
  )
  for (const [index] of (next.files ?? []).entries()) {
    const path = diskPathOf(next, index, dir)
    if (!path)
      return 'shared_paths'
    for (const candidate of [path, `${path}${PART_SUFFIX}`]) {
      const target = await lstat(candidate).catch(() => undefined)
      if (!target)
        continue
      if (!target.isFile() || target.isSymbolicLink())
        return 'shared_paths'
      if (oldPaths.has(candidate))
        continue
      const sourceIndex = [...bytes].find(([, to]) => to === index)?.[0]
      const sourcePath
        = sourceIndex === undefined
          ? undefined
          : diskPathOf(old, sourceIndex, dir)
      const source = sourcePath
        ? await lstat(sourcePath).catch(() => undefined)
        : undefined
      if (
        !permittedLinks.has(candidate)
        || !source
        || source.ino !== target.ino
        || source.dev !== target.dev
      ) {
        return 'shared_paths'
      }
    }
  }
  const paths = [old, next].flatMap(torrent =>
    (torrent.files ?? []).flatMap((_, index) => {
      const path = diskPathOf(torrent, index, dir)
      return path ? [path, `${path}${PART_SUFFIX}`] : []
    }),
  )
  const keys = new Set(paths.flatMap(maintenancePathKeys))
  for (const torrent of db.select().from(torrents).all()) {
    if (torrent.id === old.id || torrent.id === next.id)
      continue
    for (const [index] of (torrent.files ?? []).entries()) {
      const path = diskPathOf(torrent, index, torrentDir(torrent))
      if (path && maintenancePathKeys(path).some(key => keys.has(key)))
        return 'shared_paths'
    }
  }
  for (const [index, file] of (old.files ?? []).entries()) {
    if (!file.padding && !bytes.has(index)) {
      const path = diskPathOf(old, index, dir)
      if (
        path
        && ((await stat(path).catch(() => undefined))
          || (await stat(`${path}${PART_SUFFIX}`).catch(() => undefined)))
      ) {
        return 'unmapped_dependencies'
      }
    }
  }
  return null
}

/** Inodes prove path identity, not content. Content is always checked by the engine. */
export async function replacementPathIdentities(
  old: Torrent,
  next: Torrent,
  dir: string,
) {
  const paths = new Set(
    [old, next].flatMap(torrent =>
      (torrent.files ?? []).flatMap((_, index) => {
        const path = diskPathOf(torrent, index, dir)
        return path ? [path, `${path}${PART_SUFFIX}`] : []
      }),
    ),
  )
  const result: { path: string, dev: number, ino: number }[] = []
  for (const path of paths) {
    const info = await lstat(path).catch(() => undefined)
    if (info)
      result.push({ path, dev: info.dev, ino: info.ino })
  }
  return result
}
export async function replacementPathsUnchanged(
  paths: { path: string, dev: number, ino: number }[],
) {
  for (const entry of paths) {
    const info = await lstat(entry.path).catch(() => undefined)
    if (
      !info
      || !info.isFile()
      || info.isSymbolicLink()
      || info.dev !== entry.dev
      || info.ino !== entry.ino
    ) {
      return false
    }
  }
  return true
}

/** Every actual unlink, including legacy .part data, is covered by persisted inode proof. */
export async function removeReplacementFiles(
  paths: string[],
  root: string,
  identities: { path: string, dev: number, ino: number }[],
  remove = removeFiles,
) {
  for (const path of paths) {
    for (const candidate of [path, `${path}${PART_SUFFIX}`]) {
      const info = await lstat(candidate).catch(() => undefined)
      if (!info)
        continue
      const expected = identities.find(entry => entry.path === candidate)
      if (
        !expected
        || !info.isFile()
        || info.isSymbolicLink()
        || info.dev !== expected.dev
        || info.ino !== expected.ino
      ) {
        throw new Error('replacement_path_changed')
      }
    }
  }
  await remove(paths, root)
}

export function replacementRemovalIdentities(
  old: Pick<Torrent, 'name' | 'files'>,
  next: Pick<Torrent, 'name' | 'files'>,
  dir: string,
  bytes: [number, number][],
  created: string[],
  original: { path: string, dev: number, ino: number }[],
) {
  const identities = [...original]
  for (const [from, to] of bytes) {
    const source = diskPathOf(old, from, dir)
    const target = diskPathOf(next, to, dir)
    const identity = original.find(entry => entry.path === source)
    if (target && created.includes(target) && identity)
      identities.push({ ...identity, path: target })
  }
  return identities
}

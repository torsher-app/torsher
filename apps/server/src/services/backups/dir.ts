import type { BackupSettings } from './settings.ts'
import { mkdir, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { canWrite } from '../setup/storage.ts'
import { realPathOf } from '../storage/folders.ts'
import { BackupError } from './errors.ts'

export const PROTECTED_BACKUP_DIRS = [
  '/bin',
  '/boot',
  '/dev',
  '/etc',
  '/lib',
  '/lib64',
  '/private/etc',
  '/proc',
  '/run',
  '/sbin',
  '/sys',
  '/usr',
] as const

export function isProtectedBackupDir(path: string): boolean {
  const target = resolve(path)

  if (target === '/')
    return true

  return PROTECTED_BACKUP_DIRS.some(
    dir => target === dir || target.startsWith(`${dir}/`),
  )
}

export async function isProtectedBackupPath(path: string): Promise<boolean> {
  const target = resolve(path)

  if (isProtectedBackupDir(target))
    return true

  return isProtectedBackupDir(await realPathOf(target))
}

export interface BackupDir {
  path: string
  source: 'default' | 'panel'
}

/** Действующий каталог копий: выбранный в панели или `<данные>/backups` */
export function backupDirOf(
  settings: Pick<BackupSettings, 'dir'>,
  defaultDir: string,
): BackupDir {
  return settings.dir
    ? { path: settings.dir, source: 'panel' }
    : { path: defaultDir, source: 'default' }
}

/**
 * Каталог готов к записи. Сам создаётся только каталог по умолчанию:
 * выбранный в панели пропал — значит, не смонтирован диск, и писать на
 * место точки монтирования нельзя.
 */
export async function ensureBackupDir(dir: BackupDir) {
  const target = resolve(dir.path)

  if (await isProtectedBackupPath(target))
    throw new BackupError('dir_unavailable', { path: dir.path })

  try {
    // В копиях история и ключ секретов: каталог только для владельца
    if (dir.source === 'default')
      await mkdir(target, { recursive: true, mode: 0o700 })

    const info = await stat(target)

    if (!info.isDirectory())
      throw new Error('not a directory')
  }
  catch (err) {
    throw new BackupError(
      'dir_unavailable',
      { path: dir.path },
      { cause: err },
    )
  }

  if (!(await canWrite(target)))
    throw new BackupError('dir_unavailable', { path: dir.path })
}

export async function isBackupDirAvailable(dir: BackupDir) {
  try {
    await ensureBackupDir(dir)

    return true
  }
  catch {
    return false
  }
}

export const BACKUP_DIR_PROBLEMS = [
  'not_absolute',
  'missing',
  'not_directory',
  'denied',
  'overlaps_storage',
] as const

export type BackupDirProblem = (typeof BACKUP_DIR_PROBLEMS)[number]

/**
 * Проверка каталога, выбранного владельцем. Внутри загрузок, своей
 * библиотеки и подключённых папок копиям не место: их чистят и сканируют
 * свои правила. Каталог данных можно — там лежит каталог по умолчанию.
 */
export async function backupDirProblem(
  path: string,
  storagePaths: string[],
  overlaps: (a: string, b: string) => boolean,
): Promise<BackupDirProblem | null> {
  if (!isAbsolute(path))
    return 'not_absolute'

  const target = resolve(path)

  if (isProtectedBackupDir(target))
    return 'denied'

  if (storagePaths.some(item => overlaps(target, resolve(item))))
    return 'overlaps_storage'

  const info = await stat(target).catch(() => undefined)

  if (!info)
    return 'missing'

  if (!info.isDirectory())
    return 'not_directory'

  const realTarget = await realPathOf(target)

  if (isProtectedBackupDir(realTarget))
    return 'denied'

  const realStoragePaths = await Promise.all(
    storagePaths.map(item => realPathOf(item)),
  )

  if (realStoragePaths.some(item => overlaps(realTarget, item)))
    return 'overlaps_storage'

  return (await canWrite(target)) ? null : 'denied'
}

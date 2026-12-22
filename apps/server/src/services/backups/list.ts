import type { BackupName } from './names.ts'
import { readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isProtectedBackupPath } from './dir.ts'
import { parseBackupName } from './names.ts'

export interface BackupItem extends BackupName {
  size: number
  /** `fallback` — критическая копия, сохранённая в каталог по умолчанию */
  dirKind: 'main' | 'fallback'
  path: string
}

async function readDir(dir: string, dirKind: BackupItem['dirKind']) {
  const names = await readdir(dir)
  const items: BackupItem[] = []

  for (const name of names) {
    const parsed = parseBackupName(name)

    if (!parsed)
      continue

    const path = join(dir, name)
    const info = await stat(path).catch(() => undefined)

    if (info?.isFile())
      items.push({ ...parsed, size: info.size, dirKind, path })
  }

  return items
}

/**
 * Копии по именам файлов, новые сверху. Если каталог выбран в панели, к
 * нему добавляются критические копии из каталога по умолчанию: туда
 * они падают, когда выбранный каталог недоступен.
 */
export async function listBackupsIn(dir: string, defaultDir: string) {
  const protectedDir = await isProtectedBackupPath(dir)
  let items: BackupItem[] = []
  let available = !protectedDir

  if (!protectedDir) {
    try {
      items = await readDir(dir, 'main')
    }
    catch {
      available = false
    }
  }

  let sameDirectory = false

  if (!protectedDir) {
    if (resolve(dir) === resolve(defaultDir)) {
      sameDirectory = true
    }
    else {
      const [mainInfo, fallbackInfo] = await Promise.all([
        stat(dir).catch(() => undefined),
        stat(defaultDir).catch(() => undefined),
      ])

      sameDirectory = Boolean(
        mainInfo?.isDirectory()
        && fallbackInfo?.isDirectory()
        && mainInfo.dev === fallbackInfo.dev
        && mainInfo.ino === fallbackInfo.ino,
      )
    }
  }
  if (!sameDirectory) {
    const fallback = await readDir(defaultDir, 'fallback').catch(() => [])

    items.push(
      ...fallback.filter(
        item =>
          item.reason === 'pre-update'
          || item.reason === 'pre-restore'
          || item.reason === 'pre-import',
      ),
    )
  }

  items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  return { items, available }
}

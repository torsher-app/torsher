import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { overlaps } from '../library/folders.ts'
import {
  backupDirProblem,
  ensureBackupDir,
  isProtectedBackupDir,
} from './dir.ts'
import { BackupError } from './errors.ts'
import { listBackupsIn } from './list.ts'
import { backupDeps, checkBackupSpace } from './space.ts'

const dirs: string[] = []

function makeTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'torsher-backup-dir-'))

  dirs.push(dir)

  return dir
}

afterEach(() => {
  vi.restoreAllMocks()

  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true })
})

describe('защищённые директории бэкапа', () => {
  it.each([
    '/',
    '/etc',
    '/etc/sub',
    '/proc',
    '/proc/1',
    '/sys',
    '/dev',
    '/usr',
    '/bin',
    '/sbin',
    '/lib',
    '/lib64',
    '/boot',
    '/run',
    '/mnt/../etc',
  ])('отклоняет системный путь %s', (path) => {
    expect(isProtectedBackupDir(path)).toBe(true)
  })

  it.each([
    '/etc-backups',
    '/mnt/backups',
    '/data/backups',
    '/var/backups',
    '/tmp/backups',
  ])('разрешает обычный путь %s', (path) => {
    expect(isProtectedBackupDir(path)).toBe(false)
  })

  it('backupDirProblem: отказ для системных путей, симлинков на них и на хранилище (включая несуществующий путь под симлинком)', async () => {
    const root = makeTempDir()
    const realRoot = join(root, 'real-root')
    const linkRoot = join(root, 'link-root')
    const storage = join(root, 'downloads')
    const backup = join(root, 'backups')
    const etcLink = join(root, 'etc-link')
    const storageLink = join(root, 'storage-link')
    const missingStorageViaLink = join(linkRoot, 'downloads')

    mkdirSync(realRoot)
    mkdirSync(storage)
    mkdirSync(backup)
    symlinkSync(realRoot, linkRoot)
    symlinkSync('/etc', etcLink)
    symlinkSync(storage, storageLink)

    expect(await backupDirProblem('/', [storage], overlaps)).toBe('denied')
    expect(await backupDirProblem('/etc', [storage], overlaps)).toBe('denied')
    expect(await backupDirProblem('/proc', [storage], overlaps)).toBe('denied')
    expect(await backupDirProblem(etcLink, [storage], overlaps)).toBe('denied')
    expect(
      await backupDirProblem(join(storage, 'nested'), [storage], overlaps),
    ).toBe('overlaps_storage')
    expect(await backupDirProblem(storageLink, [storage], overlaps)).toBe(
      'overlaps_storage',
    )
    expect(
      await backupDirProblem(realRoot, [missingStorageViaLink], overlaps),
    ).toBe('overlaps_storage')
    expect(await backupDirProblem(backup, [storage], overlaps)).toBeNull()
  })

  it('ensureBackupDir: dir_unavailable для системных путей, симлинков и несуществующего подкаталога через симлинк', async () => {
    const root = makeTempDir()
    const etcLink = join(root, 'etc-link')
    const nestedEtcLink = join(etcLink, 'nested')

    symlinkSync('/etc', etcLink)

    for (const path of ['/etc', '/', etcLink]) {
      const err = await ensureBackupDir({ path, source: 'panel' }).catch(
        (error: unknown) => error,
      )

      expect(err).toBeInstanceOf(BackupError)
      expect((err as BackupError).kind).toBe('dir_unavailable')
    }

    for (const source of ['default', 'panel'] as const) {
      const err = await ensureBackupDir({ path: nestedEtcLink, source }).catch(
        (error: unknown) => error,
      )

      expect(err).toBeInstanceOf(BackupError)
      expect((err as BackupError).kind).toBe('dir_unavailable')
    }
  })

  it('checkBackupSpace: dir_unavailable без вызова diskUsage для защищённых путей и симлинков', async () => {
    const root = makeTempDir()
    const etcLink = join(root, 'etc-link')
    const dbPath = join(root, 'torsher.db')
    const tmpDir = join(root, 'tmp')
    const diskSpy = vi.spyOn(backupDeps, 'diskUsage')

    symlinkSync('/etc', etcLink)

    for (const dir of ['/etc', etcLink, join(etcLink, 'nested')]) {
      const err = await checkBackupSpace({ dbPath, tmpDir, dir }).catch(
        (error: unknown) => error,
      )

      expect(err).toBeInstanceOf(BackupError)
      expect((err as BackupError).kind).toBe('dir_unavailable')
    }

    expect(diskSpy).not.toHaveBeenCalled()
  })

  it('listBackupsIn: защищённый путь недоступен, но fallback pre-update из defaultDir возвращается', async () => {
    const defaultDir = makeTempDir()
    const preUpdateName
      = 'torsher-backup-20261024T040000Z-pre-update-v1.0.0.db.gz'

    writeFileSync(join(defaultDir, preUpdateName), 'backup')

    const result = await listBackupsIn('/etc', defaultDir)

    expect(result.available).toBe(false)
    expect(result.items).toEqual([
      expect.objectContaining({
        name: preUpdateName,
        reason: 'pre-update',
        dirKind: 'fallback',
      }),
    ])
  })
})

import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  copyData,
  mapPath,
  readOwner,
  sanitizeDb,
  savedStoragePath,
  standDirFor,
  standHostFor,
} from './standData.ts'

let root: string

function dataAt(dir: string) {
  return {
    dataDir: dir,
    databasePath: join(dir, 'torsher.db'),
    downloadsPath: join(dir, 'downloads'),
    libraryPath: join(dir, 'library'),
  }
}

function createSourceDb(path: string) {
  const db = new Database(path)

  db.pragma('journal_mode = WAL')
  db.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT NOT NULL, password_hash TEXT NOT NULL);
    CREATE TABLE torrents (id TEXT PRIMARY KEY, download_dir TEXT);
    CREATE TABLE storage_moves (id TEXT PRIMARY KEY);
    CREATE TABLE notification_channels (id TEXT PRIMARY KEY, enabled INTEGER NOT NULL, kind TEXT, config TEXT);
    CREATE TABLE library_folders (id TEXT PRIMARY KEY, path TEXT NOT NULL);
    CREATE TABLE server_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
  `)

  return db
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'torsher-stand-test-'))
})

it('clears provider credentials, queued jobs and library bindings on the stand copy', async () => {
  const source = dataAt(join(root, 'source'))
  const stand = dataAt(join(root, 'stand'))
  mkdirSync(source.dataDir, { recursive: true })
  const db = createSourceDb(source.databasePath)
  const tables = [
    'subtitle_jobs',
    'subtitle_offsets',
    'downloaded_subtitles',
    'simkl_outbox',
    'simkl_connections',
    'simkl_receipts',
  ]
  for (const table of tables) {
    db.exec(`CREATE TABLE ${table} (id TEXT PRIMARY KEY)`)
    db.prepare(`INSERT INTO ${table} VALUES (?)`).run('synthetic')
  }
  db.prepare('INSERT INTO server_settings VALUES (?,?,0)').run(
    'subtitles.providers',
    '{"encrypted":"synthetic"}',
  )
  db.close()

  await copyData(source, stand, false)
  sanitizeDb(stand.databasePath, source, stand, 'stand')
  const copy = new Database(stand.databasePath, { readonly: true })
  try {
    for (const table of tables)
      expect(copy.prepare(`SELECT * FROM ${table}`).all()).toEqual([])
    expect(
      copy
        .prepare('SELECT * FROM server_settings WHERE key LIKE \'subtitles.%\'')
        .all(),
    ).toEqual([])
  }
  finally {
    copy.close()
  }
})

it('clears the copied MDBList credential and scheduled connections', async () => {
  const source = dataAt(join(root, 'source'))
  const stand = dataAt(join(root, 'stand'))
  mkdirSync(source.dataDir, { recursive: true })
  const db = createSourceDb(source.databasePath)
  db.exec('CREATE TABLE external_lists (id TEXT PRIMARY KEY)')
  db.prepare('INSERT INTO external_lists VALUES (?)').run('synthetic')
  db.prepare('INSERT INTO server_settings VALUES (?,?,0)').run(
    'externalLists.mdblist',
    '{"encryptedKey":"synthetic"}',
  )
  db.close()

  await copyData(source, stand, false)
  sanitizeDb(stand.databasePath, source, stand, 'stand')
  const copy = new Database(stand.databasePath, { readonly: true })
  try {
    expect(copy.prepare('SELECT * FROM external_lists').all()).toEqual([])
    expect(
      copy
        .prepare('SELECT * FROM server_settings WHERE key = ?')
        .get('externalLists.mdblist'),
    ).toBeUndefined()
  }
  finally {
    copy.close()
  }
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('standDirFor', () => {
  it('names the stand after the checkout and keeps worktrees apart', () => {
    const a = standDirFor('/tmp/stands', '/work/torsher-app')
    const b = standDirFor('/tmp/stands', '/work/torsher-app/.worktrees/x')

    expect(a).toMatch(/^\/tmp\/stands\/torsher-app-[0-9a-f]{8}$/)
    expect(b).toMatch(/^\/tmp\/stands\/x-[0-9a-f]{8}$/)
    expect(standDirFor('/tmp/stands', '/work/torsher-app/')).toBe(a)
  })
})

describe('standHostFor', () => {
  it('uses a stable localhost subdomain and keeps worktrees apart', () => {
    const a = standHostFor('/work/torsher-app')
    const b = standHostFor('/work/torsher-app/.worktrees/x')

    expect(a).toMatch(/^torsher-[0-9a-f]{8}\.localhost$/)
    expect(b).toMatch(/^torsher-[0-9a-f]{8}\.localhost$/)
    expect(b).not.toBe(a)
    expect(standHostFor('/work/torsher-app/')).toBe(a)
  })
})

describe('mapPath', () => {
  const moves: [string, string][] = [['/src/data', '/stand/data']]

  it('moves paths inside a source dir to the stand', () => {
    expect(mapPath('/src/data/library', moves)).toBe('/stand/data/library')
    expect(mapPath('/src/data', moves)).toBe('/stand/data')
  })

  it('leaves paths outside and lookalike prefixes alone', () => {
    expect(mapPath('/media/movies', moves)).toBeUndefined()
    expect(mapPath('/src/data-other', moves)).toBeUndefined()
  })
})

describe('copy and sanitize', () => {
  it('erases HTTP add-on configuration from the stand copy', async () => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))
    const encryptedUrl = 'synthetic-addon-ciphertext'
    const deletedFragment = 'previous-synthetic-addon-ciphertext'
    const origin = 'https://addon.example'

    mkdirSync(source.dataDir, { recursive: true })
    const db = createSourceDb(source.databasePath)

    try {
      db.exec(`
        CREATE TABLE http_addons (
          id TEXT PRIMARY KEY, origin TEXT, encrypted_url TEXT, enabled INTEGER
        );
      `)
      db.prepare('INSERT INTO http_addons VALUES (?, ?, ?, ?)').run(
        'addon',
        origin,
        encryptedUrl,
        1,
      )
      db.prepare('INSERT INTO users VALUES (?, ?, ?)').run(
        'u1',
        'Me Real',
        'hash',
      )

      db.pragma('secure_delete = OFF')
      db.prepare('INSERT INTO http_addons VALUES (?, ?, ?, ?)').run(
        'deleted-addon',
        origin,
        deletedFragment.repeat(1024),
        1,
      )
      db.pragma('wal_checkpoint(TRUNCATE)')
      db.prepare('DELETE FROM http_addons WHERE id = ?').run('deleted-addon')
      db.pragma('wal_checkpoint(TRUNCATE)')
      expect(db.pragma('freelist_count', { simple: true })).toBeGreaterThan(1)
      expect(readFileSync(source.databasePath).includes(deletedFragment)).toBe(
        true,
      )

      await copyData(source, stand, false)
      const snapshot = readFileSync(stand.databasePath)
      expect(snapshot.includes(encryptedUrl)).toBe(true)
      expect(snapshot.includes(deletedFragment)).toBe(false)
      sanitizeDb(stand.databasePath, source, stand, 'stand')

      const copy = new Database(stand.databasePath, { readonly: true })
      try {
        expect(copy.prepare('SELECT * FROM http_addons').all()).toEqual([])
        expect(copy.prepare('SELECT username FROM users').pluck().get()).toBe(
          'stand',
        )
      }
      finally {
        copy.close()
      }
      const file = readFileSync(stand.databasePath)
      expect(file.includes(encryptedUrl)).toBe(false)
      expect(file.includes(origin)).toBe(false)
      expect(file.includes(deletedFragment)).toBe(false)
      expect(db.prepare('SELECT * FROM http_addons').get()).toEqual({
        id: 'addon',
        origin,
        encrypted_url: encryptedUrl,
        enabled: 1,
      })
      expect(db.prepare('SELECT username FROM users').pluck().get()).toBe(
        'Me Real',
      )
    }
    finally {
      db.close()
    }
  })

  it('copies a consistent snapshot without touching the source', async () => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))

    mkdirSync(source.dataDir, { recursive: true })
    writeFileSync(join(source.dataDir, 'secret.key'), 'key')

    const db = createSourceDb(source.databasePath)

    // Строка остаётся в WAL: снимок обязан её увидеть
    db.prepare('INSERT INTO users VALUES (?, ?, ?)').run(
      'u1',
      'Me Real',
      'hash',
    )

    const hashOf = (path: string) =>
      createHash('sha256').update(readFileSync(path)).digest('hex')
    const before = [source.databasePath, `${source.databasePath}-wal`].map(
      hashOf,
    )

    await copyData(source, stand, false)

    expect(
      [source.databasePath, `${source.databasePath}-wal`].map(hashOf),
    ).toEqual(before)
    expect(readOwner(stand.databasePath)?.username).toBe('Me Real')
    expect(readFileSync(join(stand.dataDir, 'secret.key'), 'utf8')).toBe('key')
    db.close()
  })

  it('keeps the copy away from the developer paths, backups and channels', async () => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))

    mkdirSync(source.dataDir, { recursive: true })

    const db = createSourceDb(source.databasePath)

    db.prepare('INSERT INTO users VALUES (?, ?, ?)').run(
      'u1',
      'Me Real',
      'hash',
    )
    db.prepare('INSERT INTO torrents VALUES (?, ?)').run(
      't1',
      '/media/torrents',
    )
    db.prepare('INSERT INTO storage_moves VALUES (?)').run('m1')
    db.prepare('INSERT INTO notification_channels VALUES (?, 1, ?, ?)').run(
      'c1',
      'webhook',
      '{}',
    )
    db.prepare('INSERT INTO notification_channels VALUES (?, 1, ?, ?)').run(
      'playback',
      'webhook',
      JSON.stringify({ mode: 'playback', url: 'encrypted-test-value' }),
    )
    db.prepare('INSERT INTO library_folders VALUES (?, ?)').run(
      'own',
      source.libraryPath,
    )
    db.prepare('INSERT INTO library_folders VALUES (?, ?)').run(
      'picked',
      '/media/movies',
    )

    const setting = db.prepare('INSERT INTO server_settings VALUES (?, ?, 0)')

    setting.run(
      'storage.paths',
      JSON.stringify({ downloads: '/media/torrents' }),
    )
    setting.run(
      'backups',
      JSON.stringify({ enabled: true, dir: '/media/backups', time: '03:00' }),
    )
    setting.run('torrent.generatedPeerPort', '51413')
    setting.run(
      'torrent',
      JSON.stringify({
        peerPort: 51413,
        upnp: true,
        bindInterface: 'wg0',
        downloadLimit: 1024,
      }),
    )
    db.close()

    expect(savedStoragePath(source.databasePath, 'downloads')).toBe(
      '/media/torrents',
    )

    await copyData(source, stand, false)
    sanitizeDb(stand.databasePath, source, stand, 'stand')

    const copy = new Database(stand.databasePath, { readonly: true })
    const value = (sql: string) => copy.prepare(sql).pluck().all()

    expect(value('SELECT username FROM users')).toEqual(['stand'])
    expect(value('SELECT download_dir FROM torrents')).toEqual([null])
    expect(value('SELECT id FROM storage_moves')).toEqual([])
    expect(value('SELECT enabled FROM notification_channels')).toEqual([0])
    expect(value('SELECT path FROM library_folders ORDER BY id')).toEqual([
      stand.libraryPath,
      '/media/movies',
    ])
    expect(
      value(`SELECT key FROM server_settings WHERE key = 'storage.paths'`),
    ).toEqual([])
    expect(
      JSON.parse(
        value(
          `SELECT value FROM server_settings WHERE key = 'backups'`,
        )[0] as string,
      ),
    ).toEqual({ enabled: false, time: '03:00' })
    expect(
      value(
        `SELECT key FROM server_settings WHERE key = 'torrent.generatedPeerPort'`,
      ),
    ).toEqual([])
    expect(
      JSON.parse(
        value(
          `SELECT value FROM server_settings WHERE key = 'torrent'`,
        )[0] as string,
      ),
    ).toEqual({ downloadLimit: 1024 })
    copy.close()

    expect(readOwner(source.databasePath)?.username).toBe('Me Real')
  })

  it('reads and replaces the login of a dev database before the username migration', () => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))

    mkdirSync(stand.dataDir, { recursive: true })

    const db = new Database(stand.databasePath)

    db.exec(
      'CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, password_hash TEXT NOT NULL)',
    )
    db.prepare('INSERT INTO users VALUES (?, ?, ?, ?)').run(
      'u1',
      'Me Real',
      'me@real.test',
      'hash',
    )
    db.close()

    expect(readOwner(stand.databasePath)?.username).toBe('Me Real')

    sanitizeDb(stand.databasePath, source, stand, 'stand')

    expect(readOwner(stand.databasePath)?.username).toBe('stand')
  })

  it('turns scheduled backups off when the copy has no backup settings', async () => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))

    mkdirSync(source.dataDir, { recursive: true })
    createSourceDb(source.databasePath).close()

    await copyData(source, stand, false)
    sanitizeDb(stand.databasePath, source, stand, 'stand')

    const copy = new Database(stand.databasePath, { readonly: true })

    expect(
      copy
        .prepare(`SELECT value FROM server_settings WHERE key = 'backups'`)
        .pluck()
        .get(),
    ).toBe(JSON.stringify({ enabled: false }))
    copy.close()
  })
})

it.each([false, true])(
  'drops source torrent update journals with copied files=%s',
  async (withFiles) => {
    const source = dataAt(join(root, 'source'))
    const stand = dataAt(join(root, 'stand'))
    mkdirSync(source.dataDir, { recursive: true })
    const db = createSourceDb(source.databasePath)
    db.exec(
      'CREATE TABLE torrent_updates (id TEXT PRIMARY KEY, manifest TEXT NOT NULL)',
    )
    db.exec('CREATE TABLE tracked_topics (id TEXT PRIMARY KEY, refresh TEXT)')
    const manifest = JSON.stringify({
      stage: 'committing',
      paths: ['/original/private/downloads/video.mkv'],
    })
    db.prepare('INSERT INTO torrent_updates VALUES (?, ?)').run(
      'update',
      manifest,
    )
    db.prepare('INSERT INTO tracked_topics VALUES (?, ?)').run(
      'topic',
      manifest,
    )
    db.close()

    await copyData(source, stand, withFiles)
    sanitizeDb(stand.databasePath, source, stand, 'stand')

    const copied = new Database(stand.databasePath, { readonly: true })
    expect(copied.prepare('SELECT * FROM torrent_updates').all()).toEqual([])
    expect(copied.prepare('SELECT * FROM tracked_topics').all()).toEqual([
      { id: 'topic', refresh: null },
    ])
    copied.close()
    const original = new Database(source.databasePath, { readonly: true })
    expect(
      original.prepare('SELECT manifest FROM torrent_updates').pluck().get(),
    ).toBe(manifest)
    expect(
      original.prepare('SELECT refresh FROM tracked_topics').pluck().get(),
    ).toBe(manifest)
    original.close()
  },
)

it('drops source maintenance ownership and engine fences even with copied files', async () => {
  const source = dataAt(join(root, 'source'))
  const stand = dataAt(join(root, 'stand'))
  mkdirSync(source.dataDir, { recursive: true })
  const db = createSourceDb(source.databasePath)
  for (const table of [
    'maintenance_rules',
    'maintenance_groups',
    'maintenance_files',
    'maintenance_operations',
    'maintenance_suppressions',
  ]) {
    db.exec(`CREATE TABLE ${table} (id TEXT PRIMARY KEY, path TEXT)`)
    db.prepare(`INSERT INTO ${table} VALUES (?,?)`).run(
      'synthetic',
      '/original/private/file',
    )
  }
  db.prepare('INSERT INTO server_settings VALUES (?,?,0)').run(
    'maintenanceExecutionEnabled',
    'true',
  )
  db.prepare('INSERT INTO server_settings VALUES (?,?,0)').run(
    'maintenanceExternalFences',
    '[{"path":"/original/private/file"}]',
  )
  db.close()
  const fence = join(source.dataDir, 'engine', 'state', 'maintenance')
  mkdirSync(fence, { recursive: true })
  writeFileSync(join(fence, 'operation.json'), 'synthetic-fence')
  await copyData(source, stand, true)
  sanitizeDb(stand.databasePath, source, stand, 'stand')
  const copied = new Database(stand.databasePath, { readonly: true })
  for (const table of [
    'maintenance_rules',
    'maintenance_groups',
    'maintenance_files',
    'maintenance_operations',
    'maintenance_suppressions',
  ])
    expect(copied.prepare(`SELECT * FROM ${table}`).all()).toEqual([])
  expect(
    copied
      .prepare(
        'SELECT value FROM server_settings WHERE key=\'maintenanceExecutionEnabled\'',
      )
      .pluck()
      .get(),
  ).toBe('false')
  expect(
    copied
      .prepare(
        'SELECT value FROM server_settings WHERE key=\'maintenanceRestoreHold\'',
      )
      .pluck()
      .get(),
  ).toBe('true')
  expect(
    copied
      .prepare(
        'SELECT value FROM server_settings WHERE key=\'maintenanceExternalFences\'',
      )
      .get(),
  ).toBeUndefined()
  copied.close()
  expect(
    existsSync(join(stand.dataDir, 'engine', 'state', 'maintenance')),
  ).toBe(false)
  expect(readFileSync(join(fence, 'operation.json'), 'utf8')).toBe(
    'synthetic-fence',
  )
})

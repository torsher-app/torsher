import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterAll, describe, expect, it } from 'vitest'
import {
  migrationsBefore as copyMigrationsBefore,
  readMigrationsJournal,
} from './fixtures/index.ts'

const MIGRATIONS_DIR = join(import.meta.dirname, 'migrations')

const journal = readMigrationsJournal()
const profilesIdx = journal.entries.findIndex(entry =>
  readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
    'CREATE TABLE `profiles`',
  ),
)
const tempDirs: string[] = []

/** Каталог первых `count` миграций: база в том виде, в каком её застаёт обновление */
function migrationsBefore(count: number) {
  const dir = copyMigrationsBefore(count)

  tempDirs.push(dir)

  return dir
}

function migrationsBeforeProfiles() {
  return migrationsBefore(profilesIdx)
}

afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

describe('журнал миграций', () => {
  // Drizzle применяет только миграции новее последней в базе: `when` не по
  // порядку (после слияния веток) молча пропустил бы миграцию
  it('when строго растёт вместе с idx', () => {
    const entries = [...journal.entries].sort((a, b) => a.idx - b.idx)

    for (let i = 1; i < entries.length; i++)
      expect(entries[i]!.when).toBeGreaterThan(entries[i - 1]!.when)
  })
})

it('сохраняет срок старой паузы с неизвестным происхождением при обновлении базы', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0055_indexer-retry-after',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  const until = Date.now() + 3_600_000

  try {
    migrate(drizzle(sqlite), { migrationsFolder: migrationsBefore(index) })
    sqlite
      .prepare(
        'INSERT INTO indexers (id,name,url,created_at,backoff_until) VALUES (?,?,?,?,?)',
      )
      .run('old', 'Indexer', 'https://indexer.example', 0, until)
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })

    expect(
      sqlite
        .prepare('SELECT backoff_until, retry_after_until FROM indexers')
        .get(),
    ).toEqual({ backoff_until: until, retry_after_until: until })
  }
  finally {
    sqlite.close()
  }
})

it('upgrades a 0046 view and keeps explicit voice revision across a database reopen', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0047_voice-selection-revision',
  )
  expect(index).toBeGreaterThan(0)
  const previous = migrationsBefore(index)
  const path = join(previous, 'view-before-voice-revision.sqlite')
  let sqlite = new Database(path)
  try {
    migrate(drizzle(sqlite), { migrationsFolder: previous })
    sqlite
      .prepare(
        'INSERT INTO profiles (id,name,color,position,created_at) VALUES (?,?,?,?,?)',
      )
      .run('viewer', 'Viewer', 'blue', 0, 0)
    sqlite
      .prepare(
        'INSERT INTO title_progress (profile_id,title_id,season,episode,position,voice_studio,updated_at) VALUES (?,?,?,?,?,?,?)',
      )
      .run('viewer', 'tmdb:movie:1', 0, 0, 45, 'Imported', 1000)
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare('SELECT voice_selection_revision FROM title_progress')
        .get(),
    ).toEqual({ voice_selection_revision: 0 })
    sqlite
      .prepare(
        'UPDATE title_progress SET voice_studio = ?, voice_selection_revision = voice_selection_revision + 1',
      )
      .run('Imported')
    sqlite.close()

    sqlite = new Database(path)
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare(
          'SELECT position, voice_studio, voice_selection_revision FROM title_progress',
        )
        .get(),
    ).toEqual({
      position: 45,
      voice_studio: 'Imported',
      voice_selection_revision: 1,
    })
  }
  finally {
    if (sqlite.open)
      sqlite.close()
  }
})

describe('миграция порядка закачки', () => {
  it('сохраняет старый выбор и добавляет пустой ручной приоритет', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `first_files`',
      ),
    )

    expect(idx).toBeGreaterThan(0)

    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)

    try {
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite
        .prepare(
          'INSERT INTO torrents (id, info_hash, name, source, status, added_at, selected_files, in_engine) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          'old',
          'a'.repeat(40),
          'Sample.S01',
          'file',
          'ready',
          1,
          '[2,0,1]',
          1,
        )

      migrate(db, { migrationsFolder: MIGRATIONS_DIR })

      const read = () =>
        sqlite
          .prepare(
            'SELECT selected_files, first_files, low_files, in_engine FROM torrents WHERE id = ?',
          )
          .get('old')

      expect(read()).toEqual({
        selected_files: '[2,0,1]',
        first_files: null,
        low_files: null,
        in_engine: 1,
      })
      sqlite
        .prepare('UPDATE torrents SET first_files = ? WHERE id = ?')
        .run('[0]', 'old')
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(read()).toEqual({
        selected_files: '[2,0,1]',
        first_files: '[0]',
        low_files: null,
        in_engine: 1,
      })
    }
    finally {
      sqlite.close()
    }
  })
})

describe('миграция профилей', () => {
  it('создаёт профиль владельца и переносит в него позиции и прогресс', () => {
    const sqlite = new Database(':memory:')

    sqlite.pragma('foreign_keys = ON')

    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBeforeProfiles() })

    const now = Date.now()

    sqlite
      .prepare(
        'INSERT INTO users (id, name, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('u1', 'Owner', 'owner@example.com', 'x', now, now)
    sqlite
      .prepare(
        'INSERT INTO torrents (id, info_hash, name, source, status, added_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('t1', '0'.repeat(40), 'Sample', 'file', 'ready', now)
    sqlite
      .prepare(
        'INSERT INTO watch_states (torrent_id, file_index, position, duration, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run('t1', 0, 120, 3600, now)
    sqlite
      .prepare(
        'INSERT INTO title_progress (title_id, season, episode, position, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run('tmdb:tv:1', 1, 2, 300, now)

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    const profiles = sqlite.prepare('SELECT * FROM profiles').all() as {
      id: string
      name: string
    }[]

    expect(profiles).toHaveLength(1)
    expect(profiles[0]!.name).toBe('Owner')
    expect(profiles[0]!.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
    expect(sqlite.prepare('SELECT * FROM watch_states').all()).toEqual([
      expect.objectContaining({
        profile_id: profiles[0]!.id,
        torrent_id: 't1',
        position: 120,
      }),
    ])
    expect(sqlite.prepare('SELECT * FROM title_progress').all()).toEqual([
      expect.objectContaining({
        profile_id: profiles[0]!.id,
        title_id: 'tmdb:tv:1',
        position: 300,
      }),
    ])

    // Повторный запуск при старте сервера ничего не меняет
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    expect(sqlite.prepare('SELECT id FROM profiles').all()).toEqual([
      { id: profiles[0]!.id },
    ])
    expect(
      sqlite.prepare('SELECT count(*) AS n FROM watch_states').get(),
    ).toEqual({ n: 1 })
  })

  it('на пустой базе профилей не создаёт: первый появится с аккаунтом', () => {
    const sqlite = new Database(':memory:')

    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })

    expect(sqlite.prepare('SELECT count(*) AS n FROM profiles').get()).toEqual({
      n: 0,
    })
  })
})

describe('миграция оценки на постере', () => {
  const posterIdx = journal.entries.findIndex(entry =>
    readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
      'SET `poster_rating` = \'tmdb\'',
    ),
  )

  it('переводит настройку в набор сервисов и не трогает данные профиля', () => {
    const sqlite = new Database(':memory:')

    sqlite.pragma('foreign_keys = ON')

    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBefore(posterIdx) })

    const now = Date.now()

    sqlite
      .prepare(
        'INSERT INTO profiles (id, name, color, poster_rating, position, created_at) VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)',
      )
      .run(
        ...['p1', 'Один', 'violet', 'own', 0, now],
        ...['p2', 'Два', 'green', 'imdb', 1, now],
        ...['p3', 'Три', 'blue', 'none', 2, now],
      )
    sqlite
      .prepare(
        'INSERT INTO profile_titles (profile_id, title_id, rating, rated_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run('p1', 'tmdb:movie:1', 8, now, now)

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    expect(
      sqlite
        .prepare('SELECT id, poster_rating FROM profiles ORDER BY id')
        .all(),
    ).toEqual([
      { id: 'p1', poster_rating: 'tmdb' },
      { id: 'p2', poster_rating: 'imdb' },
      { id: 'p3', poster_rating: '' },
    ])
    expect(
      sqlite.prepare('SELECT count(*) AS n FROM profile_titles').get(),
    ).toEqual({ n: 1 })
  })
})

describe('миграция папок своей раскладки', () => {
  const followsIdx = journal.entries.findIndex(entry =>
    readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
      'SET `follows_env` = 1',
    ),
  )

  it('папка своей раскладки идёт за окружением, подключённые — нет', () => {
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBefore(followsIdx) })

    const now = Date.now()

    sqlite
      .prepare(
        'INSERT INTO libraries (id, kind, name, managed, exclude, watch, created_at) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        ...['own', 'video', 'Torsher', 1, '[]', 1, now],
        ...['user', 'video', 'Фильмы', 0, '[]', 1, now],
      )
    sqlite
      .prepare(
        'INSERT INTO library_folders (id, library_id, path) VALUES (?, ?, ?), (?, ?, ?)',
      )
      .run('f1', 'own', '/data/library', 'f2', 'user', '/media/movies')

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    expect(
      sqlite
        .prepare('SELECT id, follows_env FROM library_folders ORDER BY id')
        .all(),
    ).toEqual([
      { id: 'f1', follows_env: 1 },
      { id: 'f2', follows_env: 0 },
    ])
  })
})

describe('миграция происхождения раздач', () => {
  const originIdx = journal.entries.findIndex(entry =>
    readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
      'SET `origin` = \'manual\'',
    ),
  )

  it('добавленные в панели — `manual`, выбранные из карточки — `search`', () => {
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBefore(originIdx) })

    const insert = sqlite.prepare(
      'INSERT INTO torrents (id, info_hash, name, source, status, title_id, match_status, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )

    insert.run(
      'card',
      '1'.repeat(40),
      'A',
      'file',
      'ready',
      'tmdb:tv:1',
      null,
      0,
    )
    insert.run('panel', '2'.repeat(40), 'B', 'file', 'ready', null, null, 0)
    insert.run(
      'recognized',
      '3'.repeat(40),
      'C',
      'file',
      'ready',
      'tmdb:tv:1',
      'matched',
      0,
    )

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    expect(
      sqlite.prepare('SELECT id, origin FROM torrents ORDER BY id').all(),
    ).toEqual([
      { id: 'card', origin: 'search' },
      { id: 'panel', origin: 'manual' },
      { id: 'recognized', origin: 'manual' },
    ])
  })
})

describe('миграция имени пользователя', () => {
  const usernameIdx = journal.entries.findIndex(entry =>
    readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
      'RENAME COLUMN "name" TO "username"',
    ),
  )

  it('логином становится имя аккаунта, email уходит, версия сессий остаётся', () => {
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBefore(usernameIdx) })

    sqlite
      .prepare(
        'INSERT INTO users (id, name, email, password_hash, session_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run('u1', 'Anton', 'owner@example.com', 'x', 3, 0, 0)

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    expect(
      sqlite.prepare('SELECT id, username, session_version FROM users').all(),
    ).toEqual([{ id: 'u1', username: 'Anton', session_version: 3 }])
    expect(
      sqlite
        .prepare('SELECT name FROM pragma_table_info(\'users\')')
        .all()
        .map(column => (column as { name: string }).name),
    ).not.toContain('email')
  })
})

describe('миграция отметки «просмотрено»', () => {
  const watchedIdx = journal.entries.findIndex(entry =>
    readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
      'ADD `watched_at`',
    ),
  )

  it('досмотренное и отмеченное получают отметку, позиция 1 из 1 убирается', () => {
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)

    migrate(db, { migrationsFolder: migrationsBefore(watchedIdx) })

    sqlite
      .prepare(
        'INSERT INTO profiles (id, name, color, poster_rating, position, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('p1', 'Owner', 'blue', 'tmdb', 0, 0)

    const insert = sqlite.prepare(
      'INSERT INTO title_progress (profile_id, title_id, season, episode, position, duration, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    const rows: [string, number, number | null][] = [
      ['card', 1, 1],
      ['end', 2350, 2400],
      ['lastSecond', 1999, 2000],
      ['short', 20, 200],
      ['shortStart', 5, 200],
      ['half', 1200, 2400],
      ['noDuration', 600, null],
      ['zero', 0, null],
    ]

    rows.forEach(([id, position, duration], episode) =>
      insert.run(
        'p1',
        `tmdb:tv:${id}`,
        1,
        episode + 1,
        position,
        duration,
        1000,
      ),
    )

    migrate(db, { migrationsFolder: MIGRATIONS_DIR })

    const result = sqlite
      .prepare(
        'SELECT title_id, position, duration, watched_at FROM title_progress ORDER BY episode',
      )
      .all()

    expect(result).toEqual([
      {
        title_id: 'tmdb:tv:card',
        position: 0,
        duration: null,
        watched_at: 1000,
      },
      {
        title_id: 'tmdb:tv:end',
        position: 2350,
        duration: 2400,
        watched_at: 1000,
      },
      {
        title_id: 'tmdb:tv:lastSecond',
        position: 1999,
        duration: 2000,
        watched_at: 1000,
      },
      {
        title_id: 'tmdb:tv:short',
        position: 20,
        duration: 200,
        watched_at: 1000,
      },
      {
        title_id: 'tmdb:tv:shortStart',
        position: 5,
        duration: 200,
        watched_at: null,
      },
      {
        title_id: 'tmdb:tv:half',
        position: 1200,
        duration: 2400,
        watched_at: null,
      },
      {
        title_id: 'tmdb:tv:noDuration',
        position: 600,
        duration: null,
        watched_at: null,
      },
      {
        title_id: 'tmdb:tv:zero',
        position: 0,
        duration: null,
        watched_at: null,
      },
    ])
  })
})

describe('maintenance provenance migration', () => {
  it('preserves old progress and does not adopt legacy content; applying twice is safe', () => {
    const sqlite = new Database(':memory:')
    sqlite.pragma('foreign_keys = ON')
    const db = drizzle(sqlite)
    const maintenanceIdx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'CREATE TABLE `maintenance_groups`',
      ),
    )
    migrate(db, { migrationsFolder: migrationsBefore(maintenanceIdx) })
    sqlite.exec(
      'INSERT INTO profiles (id,name,color,position,created_at) VALUES (\'maintenance-profile\',\'Synthetic\',\'violet\',0,1000)',
    )
    sqlite.exec(
      'INSERT INTO title_progress (profile_id,title_id,season,episode,position,watched_at,updated_at) VALUES (\'maintenance-profile\',\'tmdb:tv:901\',1,1,42,1000,1000)',
    )
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare(
          'SELECT position,watched_at,last_played_at FROM title_progress',
        )
        .get(),
    ).toEqual({ position: 42, watched_at: 1000, last_played_at: null })
    expect(
      sqlite.prepare('SELECT COUNT(*) AS count FROM maintenance_groups').get(),
    ).toEqual({ count: 0 })
    expect(
      sqlite.prepare('SELECT COUNT(*) AS count FROM maintenance_rules').get(),
    ).toEqual({ count: 0 })
    sqlite.close()
  })
})

describe('device purpose migration', () => {
  it('preserves paired devices and defaults them to native viewer access', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `purpose`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    try {
      const db = drizzle(sqlite)
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite
        .prepare(
          'INSERT INTO devices (id, name, type, token_hash, created_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run('existing-device', 'TV', 'tv', 'existing-hash', 123)
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite
          .prepare(
            'SELECT id, name, token_hash, purpose, owner_session_version FROM devices',
          )
          .all(),
      ).toEqual([
        {
          id: 'existing-device',
          name: 'TV',
          token_hash: 'existing-hash',
          purpose: 'viewer',
          owner_session_version: null,
        },
      ])
    }
    finally {
      sqlite.close()
    }
  })
})

describe('follow voice policy migration', () => {
  it('preserves legacy null mode and old studio/strict through repeat migration', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `voice_mode`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)
    try {
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite
        .prepare(
          `INSERT INTO follows (id, title_id, kind, state, start_season, start_episode, voice_studio, voice_strict, require_russian, wait_hours, created_at, updated_at)
        VALUES ('old', 'tmdb:tv:3000', 'series', 'active', 2, 1, 'LostFilm', 1, 1, 24, 1, 1)`,
        )
        .run()
      for (let pass = 0; pass < 2; pass++) {
        migrate(db, { migrationsFolder: MIGRATIONS_DIR })
        expect(
          sqlite
            .prepare(
              'SELECT voice_mode, voice_studio, voice_strict FROM follows',
            )
            .get(),
        ).toEqual({
          voice_mode: null,
          voice_studio: 'LostFilm',
          voice_strict: 1,
        })
      }
    }
    finally {
      sqlite.close()
    }
  })
})

describe('torznab session cookie migration', () => {
  it('preserves existing indexers and gives them no cookie', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `session_cookie`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)
    try {
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      const caps = JSON.stringify({
        search: { available: true, params: ['q'] },
        categories: [],
      })
      sqlite
        .prepare(
          'INSERT INTO indexers (id, name, url, api_key, caps, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(
          'old',
          'Old source',
          'https://indexer.example',
          'encrypted-existing-key',
          caps,
          1,
        )
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite
          .prepare(
            'SELECT name, api_key, caps, session_cookie FROM indexers WHERE id = ?',
          )
          .get('old'),
      ).toEqual({
        name: 'Old source',
        api_key: 'encrypted-existing-key',
        caps,
        session_cookie: null,
      })
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite.prepare('SELECT COUNT(*) AS n FROM indexers').get(),
      ).toEqual({ n: 1 })
    }
    finally {
      sqlite.close()
    }
  })
})

describe('миграция отметки тайтла без эпизодов', () => {
  it('добавляет nullable поле и сохраняет прежние данные при повторном запуске', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `watched_marked_at`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    try {
      const db = drizzle(sqlite)
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite.exec(
        'INSERT INTO profiles (id,name,color,position,created_at) VALUES (\'watched-profile\',\'Synthetic\',\'violet\',0,1000)',
      )
      sqlite.exec(
        'INSERT INTO profile_titles (profile_id,title_id,rating,rated_at,watchlist_at,updated_at) VALUES (\'watched-profile\',\'tmdb:tv:9901\',8,900,800,1000)',
      )
      sqlite.exec(
        'INSERT INTO title_progress (profile_id,title_id,season,episode,position,watched_at,updated_at) VALUES (\'watched-profile\',\'tmdb:tv:9901\',1,1,42,900,1000)',
      )
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      const read = () =>
        sqlite
          .prepare(
            'SELECT rating,rated_at,watchlist_at,updated_at,watched_marked_at FROM profile_titles',
          )
          .get()
      expect(read()).toEqual({
        rating: 8,
        rated_at: 900,
        watchlist_at: 800,
        updated_at: 1000,
        watched_marked_at: null,
      })
      sqlite.exec('UPDATE profile_titles SET watched_marked_at = 2000')
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(read()).toEqual({
        rating: 8,
        rated_at: 900,
        watchlist_at: 800,
        updated_at: 1000,
        watched_marked_at: 2000,
      })
      expect(
        sqlite
          .prepare('SELECT position,watched_at,updated_at FROM title_progress')
          .get(),
      ).toEqual({ position: 42, watched_at: 900, updated_at: 1000 })
    }
    finally {
      sqlite.close()
    }
  })
})

describe('manager browser URL migration', () => {
  it('keeps existing managers, credentials and linked indexers on repeated migration', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'ADD `browser_url`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    sqlite.pragma('foreign_keys = ON')
    const db = drizzle(sqlite)
    try {
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite
        .prepare(
          'INSERT INTO indexer_managers (id, kind, url, api_key, created_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(
          'manager',
          'prowlarr',
          'http://manager.example:9696',
          'encrypted-key',
          1,
        )
      sqlite
        .prepare(
          'INSERT INTO indexers (id, name, url, manager_id, created_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run('indexer', 'Demo', 'http://manager.example:9696/1', 'manager', 1)
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite
          .prepare('SELECT url, api_key, browser_url FROM indexer_managers')
          .get(),
      ).toEqual({
        url: 'http://manager.example:9696',
        api_key: 'encrypted-key',
        browser_url: null,
      })
      sqlite
        .prepare('UPDATE indexer_managers SET browser_url = ?')
        .run('https://manager.example')
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite.prepare('SELECT browser_url FROM indexer_managers').get(),
      ).toEqual({ browser_url: 'https://manager.example' })
      expect(sqlite.prepare('SELECT manager_id FROM indexers').all()).toEqual([
        { manager_id: 'manager' },
      ])
    }
    finally {
      sqlite.close()
    }
  })
})

it('preserves an existing storage move across migration 0048', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0048_storage-move-recovery',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  try {
    migrate(drizzle(sqlite), { migrationsFolder: migrationsBefore(index) })
    sqlite
      .prepare(
        'INSERT INTO storage_moves(id,kind,target,status,items_total,items_done,started_at) VALUES(?,?,?,?,?,?,?)',
      )
      .run('legacy', 'downloads', '/saved', 'running', 4, 2, 0)
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare(
          'SELECT target,status,items_total,items_done,recovery FROM storage_moves',
        )
        .get(),
    ).toEqual({
      target: '/saved',
      status: 'running',
      items_total: 4,
      items_done: 2,
      recovery: null,
    })
    sqlite
      .prepare('UPDATE storage_moves SET recovery = ?')
      .run('{"cancelRequested":true}')
    expect(
      sqlite
        .prepare(
          'SELECT json_extract(recovery, \'$.cancelRequested\') AS cancelled FROM storage_moves',
        )
        .get(),
    ).toEqual({ cancelled: 1 })
  }
  finally {
    sqlite.close()
  }
})

it('upgrades 0048 without fabricating history and versions every subsequent progress mutation', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0049_mine-personal-space',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('recursive_triggers = ON')
  try {
    const db = drizzle(sqlite)
    migrate(db, { migrationsFolder: migrationsBefore(index) })
    sqlite.exec(`
      INSERT INTO profiles (id,name,color,position,created_at)
      VALUES ('viewer','Viewer','blue',0,0);
      INSERT INTO torrents (id,info_hash,name,source,status,added_at)
      VALUES ('source','hash','Example','magnet','ready',1);
      INSERT INTO title_progress
        (profile_id,title_id,season,episode,position,torrent_id,watched_at,last_played_at,updated_at)
      VALUES ('viewer','tmdb:movie:1',0,0,95,'source',1,1,2);
      INSERT INTO profile_titles (profile_id,title_id,rating,updated_at)
      VALUES ('viewer','tmdb:movie:1',8,3);
    `)
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    for (const table of [
      'diary_entries',
      'diary_seen',
      'cycle_playback_facts',
    ]) {
      expect(
        sqlite.prepare(`SELECT count(*) FROM ${table}`).pluck().get(),
      ).toBe(0)
    }

    const read = () =>
      sqlite
        .prepare(
          'SELECT watched_at, updated_at, torrent_id, mutation_token FROM title_progress',
        )
        .get() as {
        watched_at: number | null
        updated_at: number
        torrent_id: string | null
        mutation_token: string | null
      }
    expect(read()).toEqual({
      watched_at: 1,
      updated_at: 2,
      torrent_id: 'source',
      mutation_token: null,
    })
    sqlite.exec('UPDATE title_progress SET watched_at = NULL')
    const unwatch = read()
    expect(unwatch).toMatchObject({
      watched_at: null,
      updated_at: 2,
      mutation_token: expect.any(String),
    })
    sqlite.exec('UPDATE title_progress SET watched_at = NULL WHERE 0')
    expect(read()).toEqual(unwatch)
    sqlite.exec('UPDATE title_progress SET watched_at = NULL')
    const repeated = read()
    expect(repeated.mutation_token).not.toBe(unwatch.mutation_token)
    sqlite.exec('DELETE FROM torrents WHERE id = \'source\'')
    expect(read()).toMatchObject({ torrent_id: null, updated_at: 2 })
    expect(read().mutation_token).not.toBe(repeated.mutation_token)

    const mineToken = sqlite
      .prepare('SELECT mutation_token FROM profile_titles')
      .pluck()
    expect(mineToken.get()).toBeNull()
    sqlite.exec(`
      DELETE FROM profile_titles;
      INSERT INTO profile_titles (profile_id,title_id,rating,updated_at,mutation_token)
      VALUES ('viewer','tmdb:movie:1',8,3,'copied-token');
    `)
    expect(mineToken.get()).toEqual(expect.any(String))
    expect(mineToken.get()).not.toBe('copied-token')
    const token = mineToken.get()
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(mineToken.get()).toBe(token)
  }
  finally {
    sqlite.close()
  }
})

it('keeps unresolved legacy import rows when adding viewing groups after 0050', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0051_import-viewing-history',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  try {
    const db = drizzle(sqlite)
    migrate(db, { migrationsFolder: migrationsBefore(index) })
    sqlite.exec(`
      INSERT INTO profiles (id,name,color,position,created_at)
      VALUES ('viewer','Viewer','blue',0,0);
      INSERT INTO profile_imports (id,profile_id,sources,conflicts,summary,applied_at)
      VALUES ('batch','viewer','imdb','keep','{"imported":0,"unchanged":0,"unmatched":1}',1);
      INSERT INTO profile_import_rows
        (id,import_id,profile_id,list,status,title,year,kind,rating,position)
      VALUES ('row','batch','viewer','rating','notFound','Unresolved',2018,'movie',7,0);
    `)
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare('SELECT list,title,rating,viewings FROM profile_import_rows')
        .get(),
    ).toEqual({
      list: 'rating',
      title: 'Unresolved',
      rating: 7,
      viewings: null,
    })
  }
  finally {
    sqlite.close()
  }
})

it('keeps older diary facts when adding matching proof after 0051', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0052_viewing-import-match-proof',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  try {
    const db = drizzle(sqlite)
    migrate(db, { migrationsFolder: migrationsBefore(index) })
    sqlite.exec(`
      INSERT INTO profiles (id,name,color,position,created_at)
      VALUES ('viewer','Viewer','blue',0,0);
      INSERT INTO diary_entries
        (profile_id,id,title_id,season,episode,precision,origin,origin_key,note,created_at,updated_at)
      VALUES ('viewer','entry','tmdb:tv:9',1,1,'unknown','trakt','id:5','Kept note',1,1);
    `)
    const token = sqlite
      .prepare('SELECT mutation_token FROM diary_entries')
      .pluck()
      .get()
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare(
          'SELECT origin_key, note, mutation_token, source_match_key FROM diary_entries',
        )
        .get(),
    ).toEqual({
      origin_key: 'id:5',
      note: 'Kept note',
      mutation_token: token,
      source_match_key: null,
    })
  }
  finally {
    sqlite.close()
  }
})

it('preserves prior personal rows and adds local lifecycle and collection FK guards after 0052', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0053_mine-personal-operations',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  try {
    const db = drizzle(sqlite)
    migrate(db, { migrationsFolder: migrationsBefore(index) })
    sqlite.exec(`
      INSERT INTO profiles (id,name,color,position,created_at)
      VALUES ('viewer','Viewer','blue',0,0);
      INSERT INTO rewatch_cycles
        (profile_id,id,title_id,state,start_season,start_episode,target_season,target_episode,created_at,updated_at)
      VALUES ('viewer','cycle','tmdb:tv:9','active',2,1,2,1,1,1);
      INSERT INTO cycle_progress
        (profile_id,cycle_id,season,episode,position,updated_at)
      VALUES ('viewer','cycle',2,1,420,1);
      INSERT INTO mine_profile_preferences (profile_id,start_section,updated_at)
      VALUES ('viewer','overview',1);
    `)
    const tokenOf = (table: string) =>
      sqlite.prepare(`SELECT mutation_token FROM ${table}`).pluck().get()
    const beforeCycle = tokenOf('rewatch_cycles')
    const beforePreferences = tokenOf('mine_profile_preferences')
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(tokenOf('rewatch_cycles')).toBe(beforeCycle)
    expect(tokenOf('mine_profile_preferences')).toBe(beforePreferences)
    expect(
      sqlite.prepare('SELECT position, completed_at FROM cycle_progress').get(),
    ).toEqual({ position: 420, completed_at: null })
    const epoch = () =>
      sqlite
        .prepare('SELECT lifecycle_revision FROM rewatch_cycles')
        .pluck()
        .get()
    expect(epoch()).toBe(0)
    sqlite.exec(
      'UPDATE rewatch_cycles SET state = \'paused\' WHERE id = \'cycle\'',
    )
    sqlite.exec(
      'UPDATE rewatch_cycles SET state = \'active\' WHERE id = \'cycle\'',
    )
    expect(epoch()).toBe(2)
    expect(tokenOf('rewatch_cycles')).not.toBe(beforeCycle)
    sqlite.exec(`
      INSERT INTO collections (id,name,name_key,created_at,updated_at) VALUES ('c','Saved','saved',1,1);
      UPDATE mine_profile_preferences SET start_collection_id = 'c', start_section = 'continue';
    `)
    const selected = tokenOf('mine_profile_preferences')
    sqlite.exec('DELETE FROM collections WHERE id = \'c\'')
    expect(
      sqlite
        .prepare(
          'SELECT start_section, start_collection_id FROM mine_profile_preferences',
        )
        .get(),
    ).toEqual({ start_section: 'continue', start_collection_id: null })
    expect(tokenOf('mine_profile_preferences')).not.toBe(selected)
    expect(sqlite.pragma('foreign_key_check')).toEqual([])
  }
  finally {
    sqlite.close()
  }
})

it('preserves durable viewing bindings when adding legacy proof after 0053', () => {
  const index = journal.entries.findIndex(
    entry => entry.tag === '0054_legacy-viewing-proof',
  )
  expect(index).toBeGreaterThan(0)
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  try {
    const db = drizzle(sqlite)
    migrate(db, { migrationsFolder: migrationsBefore(index) })
    sqlite.exec(`
      INSERT INTO profiles (id,name,color,position,created_at)
      VALUES ('viewer','Viewer','blue',0,0);
      INSERT INTO viewing_attempts (id,profile_id,title_id,season,episode,cycle_key,generation,state)
      VALUES ('attempt','viewer','tmdb:movie:9',0,0,'',2,'open');
      INSERT INTO viewing_bindings (session_id,attempt_id,subject,client_id,player_id,source_revision,baseline)
      VALUES ('session','attempt','subject','client','player','revision',850);
      INSERT INTO viewing_start_receipts (profile_id,request_id,command,attempt_id)
      VALUES ('viewer','request','command','attempt');
    `)
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    expect(
      sqlite
        .prepare(
          'SELECT generation, state, prior_legacy_completion, explicit_restart FROM viewing_attempts',
        )
        .get(),
    ).toEqual({
      generation: 2,
      state: 'open',
      prior_legacy_completion: 0,
      explicit_restart: 0,
    })
    expect(
      sqlite.prepare('SELECT attempt_id, baseline FROM viewing_bindings').get(),
    ).toEqual({ attempt_id: 'attempt', baseline: 850 })
    expect(
      sqlite.prepare('SELECT attempt_id FROM viewing_start_receipts').get(),
    ).toEqual({ attempt_id: 'attempt' })
    expect(sqlite.pragma('foreign_key_check')).toEqual([])
  }
  finally {
    sqlite.close()
  }
})

describe('manual torrent update journal migration', () => {
  it('preserves existing torrent intent and keeps recovery journal after old row deletion and a repeated migration', () => {
    const idx = journal.entries.findIndex(entry =>
      readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), 'utf8').includes(
        'CREATE TABLE `torrent_updates`',
      ),
    )
    expect(idx).toBeGreaterThan(0)
    const sqlite = new Database(':memory:')
    const db = drizzle(sqlite)
    try {
      migrate(db, { migrationsFolder: migrationsBefore(idx) })
      sqlite
        .prepare(
          'INSERT INTO torrents (id,info_hash,name,source,status,added_at,title_id,retention,selected_files,first_files,low_files,pause_reason) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        )
        .run(
          'manual-old',
          'a'.repeat(40),
          'Quiet.Harbor.S01',
          'file',
          'ready',
          1,
          'tmdb:tv:999900',
          'cache',
          '[1]',
          '[1]',
          null,
          'user',
        )
      const before = sqlite
        .prepare('SELECT * FROM torrents WHERE id=?')
        .get('manual-old')
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite.prepare('SELECT * FROM torrents WHERE id=?').get('manual-old'),
      ).toEqual(before)
      sqlite
        .prepare(
          'INSERT INTO torrent_updates (id,old_torrent_id,next_torrent_id,old_info_hash,next_info_hash,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',
        )
        .run(
          'operation',
          'manual-old',
          'next',
          'a'.repeat(40),
          'b'.repeat(40),
          'committing',
          1,
          1,
        )
      sqlite.prepare('DELETE FROM torrents WHERE id=?').run('manual-old')
      migrate(db, { migrationsFolder: MIGRATIONS_DIR })
      expect(
        sqlite
          .prepare('SELECT status,old_torrent_id FROM torrent_updates')
          .get(),
      ).toEqual({ status: 'committing', old_torrent_id: 'manual-old' })
    }
    finally {
      sqlite.close()
    }
  })
})

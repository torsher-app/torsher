import type { LibraryNotifyProvider } from '../../db/schema.ts'
import { mkdir, mkdtemp, realpath, rename, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import { getDb, migrateDb } from '../../db/index.ts'
import {
  libraries,
  libraryFolders,
  libraryNotifyConnections,
  libraryNotifyJobs,
} from '../../db/schema.ts'
import { netResolveDeps } from '../net/index.ts'
import { trustedHttpDeps } from '../net/trustedHttp.ts'
import { encryptSecret } from '../secrets/index.ts'
import {
  getLibraryNotify,
  notifyConnection,
  updateLibraryNotify,
} from './config.ts'
import { notifyPathDeps } from './paths.ts'
import {
  enqueueLibraryChanges,
  processLibraryNotify,
  startLibraryNotifyScheduler,
} from './queue.ts'

const token = 'synthetic-key'
const movie = 'movies/Тест #100%/Пример.mp4'
const now = new Date('2026-11-28T12:00:00Z')
let root: string
let localIdentity: { device: string, inode: string }

beforeAll(async () => {
  await migrateDb()
  root = await mkdtemp(join(tmpdir(), 'torsher notify tests-'))
  const info = await stat(root, { bigint: true })
  localIdentity = { device: info.dev.toString(), inode: info.ino.toString() }
  getDb()
    .insert(libraries)
    .values({
      id: 'managed',
      managed: true,
      name: 'Test library',
      kind: 'video',
    })
    .run()
  getDb()
    .insert(libraryFolders)
    .values({
      id: 'root',
      libraryId: 'managed',
      path: root,
    })
    .run()
})

beforeEach(() => {
  getDb().delete(libraryNotifyConnections).run()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue([
    '192.168.8.20',
  ])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
afterAll(() => rm(root, { recursive: true, force: true }))

function connection(
  provider: LibraryNotifyProvider,
  revision = `${provider}-1`,
) {
  getDb()
    .insert(libraryNotifyConnections)
    .values({
      provider,
      revision,
      clientId: `client-${provider}`,
      url: `http://${provider}.example/base`,
      encryptedToken: encryptSecret(token),
      lanAddresses: ['192.168.8.20'],
      serverId: provider,
      serverName: provider,
      serverVersion: '1',
      bindings: [
        {
          folderId: 'root',
          localRoot: root,
          localIdentity,
          branch: 'movies',
          libraryId: provider === 'plex' ? '1' : 'jf-id',
          location: '/media',
          remoteRoot: '/media/movies',
        },
      ],
      enabled: true,
    })
    .run()
}

function queue(...paths: string[]) {
  getDb().transaction(tx =>
    enqueueLibraryChanges(
      tx,
      paths.map(relPath => ({
        folderId: 'root',
        relPath,
        kind: 'change',
      })),
    ),
  )
}

function at(ms: number) {
  const date = new Date(now.getTime() + ms)
  vi.setSystemTime(date)
  return date
}

function reply(value: unknown, status = 200) {
  return {
    response: new Response(value == null ? null : JSON.stringify(value), {
      status,
    }),
    destroy: async () => {},
  }
}

type Send = typeof trustedHttpDeps.send
function server(
  send: (url: URL, options: Parameters<Send>[2]) => ReturnType<Send>,
) {
  return vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async (url, _addresses, options) => {
      if (options.method === 'POST')
        return send(url, options)
      switch (url.pathname) {
        case '/base/':
          return reply({
            MediaContainer: {
              machineIdentifier: 'plex',
              friendlyName: 'Plex',
              version: '1',
            },
          })
        case '/base/media/providers':
          return reply({
            MediaContainer: {
              MediaProvider: [
                {
                  identifier: 'com.plexapp.plugins.library',
                  Feature: [{ type: 'manage' }],
                },
              ],
            },
          })
        case '/base/library/sections/all':
          return reply({
            MediaContainer: {
              size: 1,
              Directory: [
                {
                  key: '1',
                  type: 'movie',
                  title: 'Movies',
                  Location: [{ path: '/media' }],
                },
              ],
            },
          })
        case '/base/System/Info':
          return reply({
            Id: 'jellyfin',
            ServerName: 'Jellyfin',
            Version: '12.4',
          })
        case '/base/Library/VirtualFolders':
          return reply([
            {
              ItemId: 'jf-id',
              Name: 'Movies',
              CollectionType: 'movies',
              Locations: ['/media'],
            },
          ])
        default:
          throw new Error('unexpected path')
      }
    })
}

it('batches Jellyfin paths across a trailing debounce and coalesces the Plex directory', async () => {
  connection('plex')
  connection('jellyfin')
  const urls: string[] = []
  const wire = server(async (url, options) => {
    urls.push(url.pathname)
    if (url.hostname === 'plex.example') {
      expect(url.searchParams.get('path')).toBe('/media/movies/Тест #100%')
      expect(options.headers.get('x-plex-token')).toBe(token)
      return reply(null)
    }

    expect(options.headers.get('authorization')).toContain(`Token="${token}"`)
    expect(JSON.parse(String(options.body))).toEqual({
      Updates: [
        { Path: '/media/movies/Тест #100%/Пример.mp4' },
        { Path: '/media/movies/Тест #100%/Вариант.mp4' },
      ],
    })
    return reply(null, 204)
  })

  queue(movie, 'other/Test/test.mp4', 'movies/../escape/test.mp4')
  at(2500)
  queue('movies/Тест #100%/Вариант.mp4')
  await processLibraryNotify('jellyfin', at(5000))
  await processLibraryNotify('plex', at(5000))
  expect(wire).not.toHaveBeenCalled()
  await Promise.all([
    processLibraryNotify('jellyfin', at(7500)),
    processLibraryNotify('plex', at(7500)),
  ])
  expect(urls.sort()).toEqual([
    '/base/Library/Media/Updated',
    '/base/library/sections/1/refresh',
  ])
  expect(getDb().select().from(libraryNotifyJobs).all()).toEqual([])
})

it('resumes persisted work when the delivery scheduler is restarted', async () => {
  connection('jellyfin')
  const send = vi.fn(async () => reply(null, 204))
  server(send)
  const stop = startLibraryNotifyScheduler()
  queue(movie)
  stop()
  expect(getDb().select().from(libraryNotifyJobs).all()).toHaveLength(1)

  at(6_000)
  const stopRestarted = startLibraryNotifyScheduler()
  try {
    await vi.waitFor(() => {
      expect(send).toHaveBeenCalledTimes(1)
      expect(getDb().select().from(libraryNotifyJobs).all()).toHaveLength(0)
    })
  }
  finally {
    stopRestarted()
  }
})

it('keeps a newer event for a path changed during an in-flight delivery', async () => {
  connection('plex', 'different-revision')
  const started = Promise.withResolvers<void>()
  const held = Promise.withResolvers<void>()
  server(async () => {
    started.resolve()
    await held.promise
    return reply(null)
  })
  queue(movie)
  const delivery = processLibraryNotify('plex', at(5000))
  await started.promise
  queue(movie)
  held.resolve()
  await delivery
  expect(getDb().select().from(libraryNotifyJobs).all()).toMatchObject([
    { generation: 2 },
  ])
  await processLibraryNotify('plex', at(10_000))
  expect(getDb().select().from(libraryNotifyJobs).all()).toEqual([])
})

it('commits with its producer, retries a temporary response and pauses an invalid token', async () => {
  connection('jellyfin', 'retry-revision')
  let status = 429
  const wire = server(async () => ({
    response: new Response(null, { status, headers: { 'Retry-After': '150' } }),
    destroy: async () => {},
  }))

  expect(() =>
    getDb().transaction((tx) => {
      enqueueLibraryChanges(tx, [
        { folderId: 'root', relPath: movie, kind: 'remove' },
      ])
      throw new Error('fixture rollback')
    }),
  ).toThrow('fixture rollback')
  expect(getDb().select().from(libraryNotifyJobs).all()).toEqual([])

  queue(movie)
  await processLibraryNotify('jellyfin', at(5000))
  expect(notifyConnection('jellyfin')).toMatchObject({
    retryAt: new Date(now.getTime() + 155_000),
    errorKind: 'unavailable',
  })
  wire.mockClear()
  await processLibraryNotify('jellyfin', at(100_000))
  expect(wire).not.toHaveBeenCalled()

  status = 401
  await processLibraryNotify('jellyfin', at(155_000))
  expect(notifyConnection('jellyfin')).toMatchObject({
    blocked: true,
    errorKind: 'auth',
  })
  expect(getDb().select().from(libraryNotifyJobs).all()).toHaveLength(1)
  wire.mockClear()
  await processLibraryNotify('jellyfin', at(160_000))
  expect(wire).not.toHaveBeenCalled()
})

it('never sends pending updates to a changed managed root or a changed LAN address', async () => {
  connection('plex', 'changed-root')
  connection('jellyfin', 'changed-lan')
  const wire = server(async () => reply(null))
  queue(movie)

  getDb()
    .update(libraryFolders)
    .set({ path: join(root, 'moved') })
    .where(eq(libraryFolders.id, 'root'))
    .run()
  try {
    await processLibraryNotify('plex', at(5000))
    expect(notifyConnection('plex')).toMatchObject({
      blocked: false,
      errorKind: 'mapping',
    })
    expect(wire).not.toHaveBeenCalled()
  }
  finally {
    getDb()
      .update(libraryFolders)
      .set({ path: root })
      .where(eq(libraryFolders.id, 'root'))
      .run()
  }

  vi.mocked(netResolveDeps.routeAddresses).mockResolvedValue(['192.168.8.21'])
  await processLibraryNotify('jellyfin', at(5000))
  expect(notifyConnection('jellyfin')).toMatchObject({
    blocked: true,
    errorKind: 'address_changed',
  })
  expect(wire).not.toHaveBeenCalled()
})

it('expires queued work before a later verification can deliver it', async () => {
  connection('plex', 'expiration')
  const wire = server(async () => reply(null))
  queue(movie)
  await processLibraryNotify('plex', at(24 * 60 * 60 * 1000))

  expect(wire).not.toHaveBeenCalled()
  expect(notifyConnection('plex')).toMatchObject({
    skippedCount: 1,
    errorKind: 'expired',
  })
  expect(getDb().select().from(libraryNotifyJobs).all()).toEqual([])
})

it('retries a missing root and blocks its replacement at the same pathname', async () => {
  connection('plex', 'directory-identity')
  const neighbor = await mkdtemp(join(tmpdir(), 'torsher-notify-neighbor-'))
  const original = `${root}-original`
  const info = await stat(neighbor, { bigint: true })
  const current = notifyConnection('plex')!
  getDb()
    .insert(libraryFolders)
    .values({
      id: 'neighbor',
      libraryId: 'managed',
      path: neighbor,
    })
    .run()
  getDb()
    .update(libraryNotifyConnections)
    .set({
      bindings: [
        ...current.bindings,
        {
          ...current.bindings[0]!,
          folderId: 'neighbor',
          localRoot: neighbor,
          localIdentity: {
            device: info.dev.toString(),
            inode: info.ino.toString(),
          },
          remoteRoot: '/media/neighbor',
        },
      ],
    })
    .where(eq(libraryNotifyConnections.provider, 'plex'))
    .run()

  const requests: string[] = []
  const wire = server(async (url) => {
    requests.push(url.searchParams.get('path')!)
    return reply(null)
  })
  queue(movie)
  getDb().transaction(tx =>
    enqueueLibraryChanges(tx, [
      {
        folderId: 'neighbor',
        relPath: movie,
        kind: 'change',
      },
    ]),
  )
  await rename(root, original)
  try {
    await processLibraryNotify('plex', at(5000))
    expect(wire).not.toHaveBeenCalled()
    expect(notifyConnection('plex')).toMatchObject({
      blocked: false,
      blockedBindings: [],
    })
    const pending = getDb().select().from(libraryNotifyJobs).get()!
    expect(pending.attempts).toBe(1)

    // The healthy binding completes while the first directory is absent.
    await processLibraryNotify('plex', at(5000))
    expect(requests).toEqual(['/media/neighbor/Тест #100%'])
    expect(getLibraryNotify().connections).toMatchObject([
      {
        pendingCount: 1,
        retryAt: pending.nextAt.toISOString(),
        errorKind: 'unavailable',
      },
    ])

    await mkdir(root)
    await processLibraryNotify(
      'plex',
      at(pending.nextAt.getTime() - now.getTime()),
    )
    expect(requests).toHaveLength(1)
    expect(notifyConnection('plex')).toMatchObject({
      blocked: false,
      blockedBindings: [pending.bindingKey],
    })
    expect(getLibraryNotify().connections).toMatchObject([
      {
        pendingCount: 1,
        retryAt: null,
        errorKind: 'mapping',
      },
    ])

    const rebound = await updateLibraryNotify('plex', {
      url: current.url,
      enabled: true,
      expectedServerId: current.serverId,
      bindings: notifyConnection('plex')!.bindings,
    })
    expect(rebound).toMatchObject({ pendingCount: 0, errorKind: null })
    expect(requests).toHaveLength(1)
  }
  finally {
    await rm(root, { recursive: true, force: true })
    await rename(original, root)
    await rm(neighbor, { recursive: true, force: true })
  }
})

function updatePlexBinding() {
  const current = notifyConnection('plex')!
  return updateLibraryNotify('plex', {
    url: current.url,
    enabled: true,
    expectedServerId: current.serverId,
    bindings: current.bindings,
  })
}

function mountInfo(path: string, mountRoot: string, id = 18) {
  const field = (value: string) => value.replaceAll(' ', '\\040')
  return `${id} 1 0:2 ${field(mountRoot)} ${field(path)} rw - ext4 /dev/example rw`
}

it('holds work for an unmounted same-device bind and rechecks a replacement', async () => {
  connection('plex', 'bind-mount')
  const branch = join(root, 'movies')
  await mkdir(branch)
  try {
    const point = await realpath(branch)
    const source = '/bind source'
    const table = vi
      .spyOn(notifyPathDeps, 'readMountInfo')
      .mockResolvedValue(mountInfo(point, source))
    const wire = server(async () => reply(null))
    await updatePlexBinding()
    expect(notifyConnection('plex')?.bindings[0]?.branchIdentity).toMatchObject(
      {
        device: localIdentity.device,
        mountRoot: source,
      },
    )

    queue(movie)
    wire.mockClear()
    table.mockResolvedValue('')
    await processLibraryNotify('plex', at(5000))
    expect(wire).not.toHaveBeenCalled()
    const pending = getDb().select().from(libraryNotifyJobs).get()!
    expect(pending.attempts).toBe(1)

    // The same mounted content can return with a different namespace-local ID.
    table.mockResolvedValue(mountInfo(point, source, 91))
    await processLibraryNotify(
      'plex',
      at(pending.nextAt.getTime() - now.getTime()),
    )
    expect(
      wire.mock.calls.filter(call => call[2].method === 'POST'),
    ).toHaveLength(1)
    expect(getDb().select().from(libraryNotifyJobs).all()).toEqual([])

    queue(movie)
    wire.mockClear()
    table.mockResolvedValue(mountInfo(point, '/different source', 92))
    at(Date.now() - now.getTime() + 5000)
    await processLibraryNotify('plex')
    expect(wire).not.toHaveBeenCalled()
    expect(notifyConnection('plex')).toMatchObject({
      blocked: false,
      errorKind: 'mapping',
    })

    expect(await updatePlexBinding()).toMatchObject({
      pendingCount: 0,
      errorKind: null,
    })
  }
  finally {
    await rm(branch, { recursive: true, force: true })
  }
})

it('allows an ordinary branch to disappear and return before detecting a new mount', async () => {
  connection('plex', 'ordinary-branch')
  const branch = join(root, 'movies')
  await mkdir(branch)
  try {
    const point = await realpath(branch)
    const table = vi
      .spyOn(notifyPathDeps, 'readMountInfo')
      .mockResolvedValue(mountInfo(`${point}2`, '/unrelated'))
    const requests: string[] = []
    const wire = server(async (url) => {
      requests.push(url.searchParams.get('path')!)
      return reply(null)
    })
    await updatePlexBinding()
    expect(
      notifyConnection('plex')?.bindings[0]?.branchIdentity,
    ).toBeUndefined()

    await rm(branch, { recursive: true })
    getDb().transaction(tx =>
      enqueueLibraryChanges(tx, [
        {
          folderId: 'root',
          relPath: movie,
          kind: 'remove',
        },
      ]),
    )
    await processLibraryNotify('plex', at(5000))

    await mkdir(branch)
    queue(movie)
    await processLibraryNotify('plex', at(10000))
    expect(requests).toEqual([
      '/media/movies/Тест #100%',
      '/media/movies/Тест #100%',
    ])

    queue(movie)
    wire.mockClear()
    table.mockResolvedValue(mountInfo(point, '/added bind'))
    await processLibraryNotify('plex', at(15000))
    expect(wire).not.toHaveBeenCalled()
    expect(notifyConnection('plex')).toMatchObject({
      blocked: false,
      errorKind: 'mapping',
    })
  }
  finally {
    await rm(branch, { recursive: true, force: true })
  }
})

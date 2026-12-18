import { deleteSetting, setSetting } from '../settings/index.ts'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as replacement from './refresh.ts'
import {
  admitTorrentSpace,
  ensureSpaceFor,
  InsufficientStorageError,
} from '../storage/index.ts'
import type { Torrent } from '../../db/schema.ts'
import { Buffer } from 'node:buffer'
import { eq } from 'drizzle-orm'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { getDb, migrateDb } from '../../db/index.ts'
import {
  profiles,
  titleProgress,
  torrents,
  torrentUpdates,
  watchStates,
} from '../../db/schema.ts'
import {
  acquireMaintenanceLease,
  MaintenanceBusyError,
  withMaintenanceLease,
  withReplacementExclusive,
} from '../libraryMaintenance/admission.ts'
import { trackStream } from '../storage/streams.ts'
import { getTorrent } from './index.ts'
import {
  cancelTorrentUpdate,
  confirmTorrentUpdate,
  continueTorrentUpdates,
  getTorrentUpdate,
  prepareTorrentUpdate,
  refreshTorrentUpdate,
  runTorrentUpdate,
} from './updates.ts'

const engine = vi.hoisted(() => ({
  inspect: vi.fn(),
  add: vi.fn(),
  forget: vi.fn(),
  ready: true,
}))
vi.mock('../engine/index.ts', async original => ({
  ...(await original<typeof import('../engine/index.ts')>()),
  inspectTorrent: engine.inspect,
  addTorrent: engine.add,
  forgetTorrent: engine.forget,
  listEngineTorrents: vi.fn(async () => []),
  isEngineReady: () => engine.ready,
}))
vi.mock('../storage/index.ts', () => ({
  InsufficientStorageError: class InsufficientStorageError extends Error {
    readonly shortage: unknown
    constructor(shortage: unknown) {
      super('Not enough free disk space')
      this.name = 'InsufficientStorageError'
      this.shortage = shortage
    }
  },
  ensureSpaceFor: vi.fn(async () => {}),
  enforceStorage: vi.fn(async () => {}),
  admitTorrentSpace: vi.fn(
    async (
      request: { downloadDir?: string },
      start: (dir?: string) => unknown,
    ) => start(request.downloadDir),
  ),
  hasPendingTorrentSpace: vi.fn(() => false),
  releaseTorrentSpace: vi.fn(() => {}),
}))
const OLD = 'a'.repeat(40)
const NEXT = 'b'.repeat(40)
const TITLE = 'tmdb:tv:999900'
const files = [1, 2, 3].map(episode => ({
  path: `Quiet.Harbor.S01E0${episode}.mkv`,
  size: episode * 100,
  padding: false,
}))
let old: Torrent
function details() {
  return {
    infoHash: NEXT,
    name: 'Quiet.Harbor.S01.1080p',
    pieceLength: 16384,
    totalLength: 600,
    paused: false,
    files: files.map((file, index) => ({
      path: file.path,
      length: file.size,
      padding: false,
      onDisk: index < 2 ? 'match' : 'missing',
    })),
  }
}
beforeAll(async () => {
  await migrateDb()
  getDb()
    .insert(profiles)
    .values({ id: 'update-profile', name: 'Viewer', color: 'blue' })
    .run()
})
beforeEach(() => {
  const db = getDb()
  db.delete(torrentUpdates).run()
  db.delete(torrents).run()
  db.delete(titleProgress).run()
  engine.ready = true
  engine.inspect.mockReset().mockResolvedValue(details())
  engine.forget.mockReset().mockResolvedValue(undefined)
  engine.add.mockReset().mockResolvedValue(details())
  vi.mocked(admitTorrentSpace)
    .mockReset()
    .mockImplementation((request, start) => start(request.downloadDir ?? ''))
  old = db
    .insert(torrents)
    .values({
      id: 'old',
      infoHash: OLD,
      name: 'Quiet.Harbor.S01.1080p',
      source: 'file',
      status: 'ready',
      titleId: TITLE,
      torrentFile: Buffer.from('old'),
      files: files.slice(0, 2),
      downloadDir: '/tmp/torsher-updates-unit',
      inEngine: false,
    })
    .returning()
    .get()
})
afterEach(() => {
  vi.restoreAllMocks()
  deleteSetting('maintenanceRestoreHold')
})
function prepare() {
  return prepareTorrentUpdate(old, {
    torrentFile: Buffer.from('next').toString('base64'),
  })
}
describe('explicit torrent update journal', () => {
  it('keeps cache metadata without selecting or downloading the new episode', async () => {
    const op = await prepare()
    expect(op.status).toBe('ready')
    expect(op.summary?.added).toEqual(['Quiet.Harbor.S01E03.mkv'])
    const result = await confirmTorrentUpdate(op, op.snapshot!)
    expect(result.status).toBe('done')
    expect(getTorrent(old.id)).toBeUndefined()
    expect(getTorrent(result.nextTorrentId)).toMatchObject({
      retention: 'cache',
      selectedFiles: null,
      inEngine: false,
      titleId: TITLE,
    })
    expect(engine.add).not.toHaveBeenCalled()
    expect((await confirmTorrentUpdate(result, result.snapshot!)).id).toBe(
      result.id,
    )
  })
  it('maps selected indices, priority and pause by episode and never selects new files', async () => {
    getDb()
      .update(torrents)
      .set({
        retention: 'keep',
        selectedFiles: [1],
        firstFiles: [1],
        lowFiles: [0],
        pauseReason: 'user',
      })
      .where(eq(torrents.id, old.id))
      .run()
    old = getTorrent(old.id)!
    engine.inspect.mockResolvedValue({
      ...details(),
      files: [details().files[2]!, details().files[1]!, details().files[0]!],
    })
    const op = await prepare()
    const result = await confirmTorrentUpdate(op, op.snapshot!)
    expect(result.status).toBe('done')
    expect(getTorrent(result.nextTorrentId)).toMatchObject({
      selectedFiles: [1],
      firstFiles: [1],
      lowFiles: null,
      pauseReason: 'user',
      retention: 'keep',
    })
    expect(engine.add.mock.calls[0]?.[1]).toEqual([1])
    expect(engine.add.mock.calls[0]?.[5]).toBe(true)
  })
  it('preserves independent profile progress and file watch state in one publication', async () => {
    const db = getDb()
    db.insert(watchStates)
      .values({
        profileId: 'update-profile',
        torrentId: old.id,
        fileIndex: 0,
        position: 50,
      })
      .run()
    db.insert(titleProgress)
      .values({
        profileId: 'update-profile',
        titleId: TITLE,
        season: 1,
        episode: 1,
        torrentId: old.id,
        fileIndex: 0,
        position: 50,
      })
      .run()
    const op = await prepare()
    const result = await confirmTorrentUpdate(op, op.snapshot!)
    expect(db.select().from(watchStates).get()).toMatchObject({
      torrentId: result.nextTorrentId,
      fileIndex: 0,
      position: 50,
    })
    expect(db.select().from(titleProgress).get()).toMatchObject({
      torrentId: result.nextTorrentId,
      fileIndex: 0,
      position: 50,
    })
  })
  it('waiting update lets an existing stream reconnect and finishes after its session lease closes', async () => {
    const op = await prepare()
    const release = acquireMaintenanceLease({ torrentId: old.id })
    const endStream = trackStream(old.id)
    const waiting = await confirmTorrentUpdate(op, op.snapshot!)
    expect(waiting.status).toBe('waiting')
    // Range/seek requests open their own shared leases while the playback session stays alive.
    const reconnect = acquireMaintenanceLease({ torrentId: old.id })
    reconnect()
    await runTorrentUpdate(op.id)
    expect(getTorrent(old.id)).toBeDefined()
    release()
    endStream()
    await runTorrentUpdate(op.id)
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
  })
  it('reconstructs durable fences from journal rows before recovery and allows only scoped nested calls', async () => {
    const op = await prepare()
    getDb()
      .update(torrentUpdates)
      .set({ status: 'committing' })
      .where(eq(torrentUpdates.id, op.id))
      .run()
    expect(() => acquireMaintenanceLease({ torrentId: old.id })).toThrow(
      MaintenanceBusyError,
    )
    await withReplacementExclusive(
      `manual:${op.id}`,
      [{ torrentId: old.id }, { torrentId: op.nextTorrentId }],
      async () => {
        await withMaintenanceLease({ torrentId: old.id }, async () => {})
        expect(() => acquireMaintenanceLease({ global: true })).toThrow(
          MaintenanceBusyError,
        )
      },
    )
    await continueTorrentUpdates()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
  })
  it('rebuilds an unaccepted stale snapshot and rejects stale confirmation', async () => {
    const op = await prepare()
    getDb()
      .update(torrents)
      .set({ selectedFiles: [0], retention: 'keep' })
      .where(eq(torrents.id, old.id))
      .run()
    await expect(confirmTorrentUpdate(op, op.snapshot!)).rejects.toThrow(
      'snapshot_changed',
    )
    const refreshed = await prepare()
    expect(refreshed.id).toBe(op.id)
    expect(refreshed.snapshot).not.toBe(op.snapshot)
    expect(
      (await confirmTorrentUpdate(refreshed, refreshed.snapshot!)).status,
    ).toBe('done')
  })
  it('blocks participating next torrents and unmapped history without deleting old data', async () => {
    engine.inspect.mockResolvedValue({
      ...details(),
      files: [details().files[2]!],
    })
    getDb()
      .insert(watchStates)
      .values({
        profileId: 'update-profile',
        torrentId: old.id,
        fileIndex: 0,
        position: 50,
      })
      .run()
    const op = await prepare()
    expect(op.status).toBe('blocked')
    expect(op.reason).toBe('unmapped_dependencies')
    expect(getTorrent(old.id)).toBeDefined()
    expect(engine.forget).not.toHaveBeenCalled()
  })
  it('retries activation after a durable publication without redoing destructive work', async () => {
    getDb()
      .update(torrents)
      .set({ retention: 'keep', selectedFiles: [0] })
      .where(eq(torrents.id, old.id))
      .run()
    old = getTorrent(old.id)!
    engine.add.mockRejectedValueOnce(new Error('engine stopped'))
    const op = await prepare()
    const result = await confirmTorrentUpdate(op, op.snapshot!)
    expect(result.status).toBe('relinked')
    expect(getTorrent(old.id)).toBeUndefined()
    expect(() =>
      acquireMaintenanceLease({ torrentId: result.nextTorrentId }),
    ).toThrow(MaintenanceBusyError)
    await continueTorrentUpdates()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
  })
  it.each([
    'waiting',
    'preparing',
    'committing',
    'relinked',
    'activated',
  ] as const)('recovers %s from its persisted stage', async (stage) => {
    const op = await prepare()
    if (stage === 'relinked' || stage === 'activated') {
      await confirmTorrentUpdate(op, op.snapshot!)
      getDb()
        .update(torrentUpdates)
        .set({ status: stage, manifest: op.manifest })
        .where(eq(torrentUpdates.id, op.id))
        .run()
    }
    else {
      getDb()
        .update(torrentUpdates)
        .set({ status: stage })
        .where(eq(torrentUpdates.id, op.id))
        .run()
    }
    await continueTorrentUpdates()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
    expect(getTorrent(old.id)).toBeUndefined()
  })
  it('does not delete old metadata on no-space and resumes after space is available', async () => {
    const op = await prepare()
    vi.mocked(ensureSpaceFor).mockRejectedValueOnce(
      new InsufficientStorageError({
        kind: 'no_space',
        needed: 100,
        available: 0,
        free: 0,
        minFree: 0,
        cacheLimit: 0,
      }),
    )
    const pending = await confirmTorrentUpdate(op, op.snapshot!)
    expect(pending.status).toBe('waiting')
    expect(pending.reason).toBe('no_space')
    expect(getTorrent(old.id)).toBeDefined()
    const read = acquireMaintenanceLease({ torrentId: old.id })
    read()
    await continueTorrentUpdates()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
  })
  it('retains committing fence across unlink failure and replays the persisted manifest', async () => {
    const op = await prepare()
    const unlink = vi
      .spyOn(replacement, 'removeReplacementFiles')
      .mockRejectedValueOnce(new Error('disk temporarily unavailable'))
    const pending = await confirmTorrentUpdate(op, op.snapshot!)
    expect(pending.status).toBe('committing')
    expect(getTorrent(old.id)).toBeDefined()
    expect(() => acquireMaintenanceLease({ torrentId: old.id })).toThrow(
      MaintenanceBusyError,
    )
    unlink.mockRestore()
    await continueTorrentUpdates()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('done')
  })
  it('blocks an independently kept next version without modifying its storage', async () => {
    getDb()
      .insert(torrents)
      .values({
        infoHash: NEXT,
        name: 'Quiet.Harbor.S01.1080p',
        source: 'file',
        status: 'ready',
        torrentFile: Buffer.from('next'),
        files,
        retention: 'keep',
        selectedFiles: [2],
        titleId: TITLE,
      })
      .run()
    const op = await prepare()
    expect(op.status).toBe('blocked')
    expect(op.reason).toBe('existing_version_conflict')
    expect(getTorrent(op.nextTorrentId)).toMatchObject({
      retention: 'keep',
      selectedFiles: [2],
    })
    expect(getTorrent(old.id)).toBeDefined()
  })
  it('prevents A→C and B→C while accepted A→B waits', async () => {
    const op = await prepare()
    const release = acquireMaintenanceLease({ torrentId: old.id })
    await confirmTorrentUpdate(op, op.snapshot!)
    await expect(prepare()).rejects.toThrow('torrent_update_pending')
    await expect(
      prepareTorrentUpdate(getTorrent(op.nextTorrentId)!, {
        torrentFile: Buffer.from('third').toString('base64'),
      }),
    ).rejects.toThrow('torrent_update_pending')
    release()
  })
  it('cancel before commit preserves both imported metadata rows', async () => {
    const op = await prepare()
    const cancelled = await cancelTorrentUpdate(op)
    expect(cancelled.status).toBe('cancelled')
    expect(getTorrent(old.id)).toBeDefined()
    expect(getTorrent(op.nextTorrentId)).toBeDefined()
  })
  it.each(['', '.part'])(
    'preserves an unowned destination sentinel%s before confirmation',
    async (suffix) => {
      const directory = await mkdtemp(join(tmpdir(), 'torrent-update-owned-'))
      try {
        getDb()
          .update(torrents)
          .set({ downloadDir: directory })
          .where(eq(torrents.id, old.id))
          .run()
        old = getTorrent(old.id)!
        const nextName = 'Quiet.Harbor.S01.1080p.WEB-DL'
        engine.inspect.mockResolvedValue({ ...details(), name: nextName })
        const destination = join(
          directory,
          nextName,
          `${files[0]!.path}${suffix}`,
        )
        await mkdir(dirname(destination), { recursive: true })
        await writeFile(destination, 'unrelated sentinel')
        const op = await prepare()
        expect(op.status).toBe('blocked')
        expect(op.reason).toBe('shared_paths')
        expect(await readFile(destination, 'utf8')).toBe('unrelated sentinel')
        expect(getTorrent(old.id)).toBeDefined()
        expect(engine.forget).not.toHaveBeenCalled()
      }
      finally {
        await rm(directory, { recursive: true, force: true })
      }
    },
  )
  it('rechecks a foreign destination created during inspection before destructive commit', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'torrent-update-race-'))
    try {
      getDb()
        .update(torrents)
        .set({ downloadDir: directory })
        .where(eq(torrents.id, old.id))
        .run()
      old = getTorrent(old.id)!
      const op = await prepare()
      const destination = join(directory, old.name, files[2]!.path)
      engine.inspect.mockImplementationOnce(async () => {
        await mkdir(dirname(destination), { recursive: true })
        await writeFile(destination, 'late sentinel')
        return details()
      })
      await confirmTorrentUpdate(op, op.snapshot!)
      expect(getTorrent(old.id)).toBeDefined()
      expect(await readFile(destination, 'utf8')).toBe('late sentinel')
    }
    finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
  it.each(['cancel', 'confirm'])(
    'does not let a late draft refresh undo concurrent %s',
    async (action) => {
      const op = await prepare()
      getDb()
        .update(torrents)
        .set({ selectedFiles: [0] })
        .where(eq(torrents.id, old.id))
        .run()
      let unblock!: () => void
      let reached!: () => void
      const blocked = new Promise<void>((resolve) => {
        unblock = resolve
      })
      const started = new Promise<void>((resolve) => {
        reached = resolve
      })
      const original = replacement.replacementSafety
      const check = vi
        .spyOn(replacement, 'replacementSafety')
        .mockImplementationOnce(async (...args) => {
          reached()
          await blocked
          return original(...args)
        })
      const refresh = refreshTorrentUpdate(op)
      await started
      if (action === 'cancel') {
        await cancelTorrentUpdate(op)
      }
      else {
        getDb()
          .update(torrents)
          .set({ selectedFiles: null })
          .where(eq(torrents.id, old.id))
          .run()
        const release = acquireMaintenanceLease({ torrentId: old.id })
        await confirmTorrentUpdate(op, op.snapshot!)
        release()
      }
      unblock()
      await refresh
      check.mockRestore()
      expect(getTorrentUpdate(old.id, op.id)?.status).toBe(
        action === 'cancel' ? 'cancelled' : 'waiting',
      )
    },
  )
  it('reports restore hold and permits metadata-only cancellation without clearing the hold', async () => {
    const op = await prepare()
    setSetting('maintenanceRestoreHold', true)
    const waiting = await confirmTorrentUpdate(op, op.snapshot!)
    expect(waiting.status).toBe('waiting')
    expect(waiting.reason).toBe('maintenance_held')
    const cancelled = await cancelTorrentUpdate(waiting)
    expect(cancelled.status).toBe('cancelled')
    expect(getTorrent(old.id)).toBeDefined()
    expect(engine.forget).not.toHaveBeenCalled()
    await expect(
      withReplacementExclusive(
        'unrelated',
        [{ torrentId: old.id }],
        async () => {},
      ),
    ).rejects.toThrow(MaintenanceBusyError)
  })
  it('a clean cancel cannot be overwritten after a suspended prephysical execution check', async () => {
    const op = await prepare()
    let unblock!: () => void
    let reached!: () => void
    const gate = new Promise<void>((resolve) => {
      unblock = resolve
    })
    const entered = new Promise<void>((resolve) => {
      reached = resolve
    })
    const original = replacement.replacementSafety
    const check = vi
      .spyOn(replacement, 'replacementSafety')
      .mockImplementationOnce(async (...args) => {
        reached()
        await gate
        return original(...args)
      })
    const confirming = confirmTorrentUpdate(op, op.snapshot!)
    await entered
    setSetting('maintenanceRestoreHold', true)
    expect((await cancelTorrentUpdate(op)).status).toBe('cancelled')
    unblock()
    await confirming
    check.mockRestore()
    expect(getTorrentUpdate(old.id, op.id)?.status).toBe('cancelled')
    expect(getTorrent(old.id)).toBeDefined()
    expect(engine.forget).not.toHaveBeenCalled()
  })
  it('does not reset a concurrently confirmed journal after a delayed metadata import', async () => {
    const op = await prepare()
    let unblock!: () => void
    let reached!: () => void
    const gate = new Promise<void>((resolve) => {
      unblock = resolve
    })
    const entered = new Promise<void>((resolve) => {
      reached = resolve
    })
    engine.inspect.mockImplementationOnce(async () => {
      reached()
      await gate
      return details()
    })
    const pendingPrepare = prepare()
    await entered
    const release = acquireMaintenanceLease({ torrentId: old.id })
    try {
      expect((await confirmTorrentUpdate(op, op.snapshot!)).status).toBe(
        'waiting',
      )
      unblock()
      expect((await pendingPrepare).status).toBe('waiting')
      expect(getTorrentUpdate(old.id, op.id)).toMatchObject({
        status: 'waiting',
        snapshot: op.snapshot,
      })
      expect(engine.forget).not.toHaveBeenCalled()
    }
    finally {
      release()
    }
  })
})

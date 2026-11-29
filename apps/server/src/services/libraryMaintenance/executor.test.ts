import { maintenanceOperationList } from './status.ts'
import { libraryStartupWithoutEngine } from './startup.ts'
import { createApp } from '../../app.ts'
import { ACCESS_TOKEN_COOKIE, config } from '../../config.ts'
import { createOwner } from '../users/index.ts'
import { signToken } from '../../utils/token.ts'
import {
  initializeMaintenanceRestoreHold,
  writeMaintenanceRestoreHold,
} from './restore.ts'
import {
  groupForTorrent,
  reconcileSourceEviction,
  recordDownload,
  recordPlaced,
  recordSourceInventory,
} from './provenance.ts'
import type {
  EngineMaintenanceOperation,
  EngineTorrentState,
} from '../engine/client.ts'
import {
  copyFile,
  link,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  statfs,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { eq } from 'drizzle-orm'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { getDb, migrateDb } from '../../db/index.ts'
import {
  cyclePlaybackFacts,
  follows,
  libraries,
  libraryFolders,
  libraryNotifyConnections,
  libraryNotifyJobs,
  maintenanceFiles,
  maintenanceGroups,
  maintenanceOperations,
  maintenanceRules,
  maintenanceSuppressions,
  mediaFiles,
  profiles,
  profileTitles,
  titleProgress,
  torrents,
} from '../../db/schema.ts'
import { setEngineDown, setEngineReady } from '../engine/client.ts'
import { deleteSetting, setSetting } from '../settings/index.ts'
import {
  acquireMaintenanceExclusive,
  acquireMaintenanceLease,
  MaintenanceBusyError,
} from './admission.ts'
import { DAY } from './evaluate.ts'
import {
  acknowledgeMaintenanceRestore,
  maintenanceEngine,
  recoverMaintenance,
  retryMaintenanceOperation,
  runMaintenance,
  setMaintenanceExecution,
  stopMaintenanceScheduler,
} from './executor.ts'
import {
  inheritMaintenanceConfig,
  maintenanceConfig,
  previewDefaultMaintenance,
  previewMaintenance,
  protectGroup,
  saveMaintenanceConfig,
} from './index.ts'
import { hasSuppressed } from './suppression.ts'

const db = getDb()
const app = createApp()
let cookie: string
let root: string
let profileId: string
let serial = 0
const now = Date.now()
vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, statfs: vi.fn(fs.statfs) }
})
const engineOps = new Map<string, EngineMaintenanceOperation>()
beforeAll(async () => {
  await migrateDb()
  root = await realpath(
    await mkdtemp(join(tmpdir(), 'torsher-maintenance-executor-')),
  )
  const owner = await createOwner({
    username: 'maintenance-executor',
    passwordHash: 'synthetic-test-hash',
  })
  profileId = db.select().from(profiles).get()!.id
  cookie = `${ACCESS_TOKEN_COOKIE}=${signToken(owner.id, 'user_access')}`
  await app.ready()
})

beforeEach(async () => {
  stopMaintenanceScheduler()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.spyOn(maintenanceEngine, 'torrents').mockResolvedValue([])
  vi.spyOn(config, 'dataDir', 'get').mockReturnValue(root)
  for (const table of [
    libraryNotifyConnections,
    maintenanceSuppressions,
    maintenanceOperations,
    maintenanceFiles,
    maintenanceGroups,
    maintenanceRules,
    titleProgress,
    cyclePlaybackFacts,
    profileTitles,
    mediaFiles,
    follows,
    torrents,
    libraryFolders,
    libraries,
  ])
    db.delete(table).run()
  deleteSetting('maintenanceDefaultRule')
  setSetting('maintenanceRestoreHold', false)
  setSetting('maintenanceExecutionEnabled', false)
  setSetting('maintenanceExternalFences', [])
  setEngineReady('http://127.0.0.1:1')
  engineOps.clear()
  vi.spyOn(maintenanceEngine, 'list').mockImplementation(async () => [
    ...engineOps.values(),
  ])
  vi.spyOn(maintenanceEngine, 'prepare').mockImplementation(
    async (id, manifest) => {
      const current = engineOps.get(id)
      if (current)
        return structuredClone(current)
      const op: EngineMaintenanceOperation = {
        id,
        manifest,
        state: 'detached',
        results: {},
      }
      engineOps.set(id, op)
      const pending = db
        .select()
        .from(maintenanceSuppressions)
        .where(eq(maintenanceSuppressions.operationId, id))
        .all()
      expect(pending.length).toBeGreaterThan(0)
      expect(pending.every(row => row.status === 'pending')).toBe(true)
      return structuredClone(op)
    },
  )
  vi.spyOn(maintenanceEngine, 'unlink').mockImplementation(
    async (id, index) => {
      const op = engineOps.get(id)!
      const file = op.manifest.paths[index]!
      if (file.baselineAbsent) {
        await expect(lstat(file.path)).rejects.toMatchObject({
          code: 'ENOENT',
        })
        return structuredClone(op)
      }
      op.results[String(index)] = 'staged'
      op.state = 'deleting'
      try {
        await unlink(file.path)
      }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
          throw error
      }
      op.results[String(index)] = 'removed'
      return structuredClone(op)
    },
  )
  vi.spyOn(maintenanceEngine, 'finalize').mockImplementation(async (id) => {
    expect(
      db
        .select()
        .from(maintenanceOperations)
        .where(eq(maintenanceOperations.id, id))
        .get()
        ?.state,
    ).toBe('cleaned')
    const op = engineOps.get(id)!
    op.state = 'finalized'
    return structuredClone(op)
  })
  vi.spyOn(maintenanceEngine, 'cancel').mockImplementation(async (id) => {
    const op = engineOps.get(id)!
    if (Object.keys(op.results).length)
      throw new Error('operation_partial')
    op.state = 'cancelled'
    return structuredClone(op)
  })
  await recoverMaintenance()
})
afterAll(async () => {
  stopMaintenanceScheduler()
  vi.useRealTimers()
  await app.close()
  setEngineDown('stopped')
  vi.restoreAllMocks()
  await rm(root, { recursive: true, force: true })
})

async function fixture(
  options: {
    copy?: boolean
    orphan?: boolean
    movie?: boolean
    inherited?: boolean
    managedLayout?: boolean
  } = {},
) {
  const titleId = `tmdb:${options.movie ? 'movie' : 'tv'}:${++serial + 9000}`
  const base = join(root, String(serial))
  await mkdir(base)
  const sourceRoot = join(base, 'downloads')
  const libraryRoot = join(base, 'library')
  await mkdir(sourceRoot)
  await mkdir(libraryRoot)
  const name = options.movie ? 'Synthetic.Movie.mkv' : 'Synthetic.S01E01.mkv'
  const source = join(sourceRoot, name)
  const relPath = options.managedLayout
    ? `shows/Synthetic/Season 01/${name}`
    : name
  const path = join(libraryRoot, relPath)
  if (options.managedLayout)
    await mkdir(dirname(path), { recursive: true })
  await writeFile(source, 'test')
  if (options.copy)
    await copyFile(source, path)
  else await link(source, path)
  const alias = join(base, 'external-alias')
  await link(source, alias)
  const neighbor = join(libraryRoot, 'unowned.srt')
  await writeFile(neighbor, 'neighbor')
  const torrent = db
    .insert(torrents)
    .values({
      infoHash: serial.toString(16).padStart(40, '0'),
      name: 'Synthetic',
      source: 'file',
      status: 'ready',
      origin: 'follow',
      titleId,
      downloadDir: sourceRoot,
      selectedFiles: [0],
      files: [{ path: name, size: 4, padding: false }],
      pieceLength: 4,
    })
    .returning()
    .get()
  const library = db
    .insert(libraries)
    .values({ kind: 'video', name: 'Synthetic', managed: true })
    .returning()
    .get()
  const folder = db
    .insert(libraryFolders)
    .values({ libraryId: library.id, path: libraryRoot, status: 'ok' })
    .returning()
    .get()
  const stat = await lstat(path)
  const episode = {
    season: options.movie ? 0 : 1,
    episode: options.movie ? 0 : 1,
  }
  const media = db
    .insert(mediaFiles)
    .values({
      folderId: folder.id,
      relPath,
      size: 4,
      mtime: new Date(stat.mtimeMs),
      inode: stat.ino,
      torrentId: torrent.id,
      fileIndex: 0,
      titleId,
      ...episode,
      matchSource: 'torrent',
    })
    .returning()
    .get()
  recordDownload(torrent, 'follow')
  await recordPlaced({
    torrent,
    source,
    sourceRoot,
    path,
    root: libraryRoot,
    fileIndex: 0,
    mediaFileId: media.id,
    episodes: [episode],
    linkMode: options.copy ? 'copy' : 'hardlink',
  })
  const group = groupForTorrent(torrent.id)!
  db.update(maintenanceGroups)
    .set({
      seedRule: { mode: 'never' },
      completedAt: new Date(now - 3 * DAY),
      denominator: 4,
      uploaded: 0,
    })
    .where(eq(maintenanceGroups.id, group.id))
    .run()
  db.insert(follows)
    .values({
      titleId,
      kind: options.movie ? 'movie' : 'series',
      state: 'done',
      startSeason: episode.season,
      startEpisode: episode.episode,
      requireRussian: false,
      waitHours: 0,
    })
    .run()
  db.insert(titleProgress)
    .values({
      profileId,
      titleId,
      ...episode,
      position: 0,
      watchedAt: new Date(now - 3 * DAY),
      lastPlayedAt: new Date(0),
      mediaFileId: media.id,
      torrentId: torrent.id,
      fileIndex: 0,
    })
    .run()
  if (!options.inherited) {
    saveMaintenanceConfig(
      titleId,
      { enabled: true, days: 1, keepLast: null, profileIds: [profileId] },
      0,
    )
  }
  if (options.orphan) {
    await unlink(source)
    await reconcileSourceEviction(torrent.id)
    db.delete(torrents).where(eq(torrents.id, torrent.id)).run()
  }
  return {
    groupId: group.id,
    titleId,
    torrent,
    media,
    folder,
    path,
    source,
    sourceRoot,
    libraryRoot,
    alias,
    neighbor,
    episode,
  }
}
async function mature() {
  expect(setMaintenanceExecution(true)).toBe(true)
  await runMaintenance(now)
  await runMaintenance(now + DAY)
}

describe('maintenance executor', () => {
  it('records fundamental-block free bytes before and after cleanup', async () => {
    await fixture()
    const actual = await statfs(root)
    vi.mocked(statfs)
      .mockResolvedValueOnce({
        ...actual,
        bsize: 1048576,
        frsize: 4096,
        bavail: 1000,
      })
      .mockResolvedValueOnce({
        ...actual,
        bsize: 1048576,
        frsize: 4096,
        bavail: 1001,
      })
    await mature()
    const operation = db.select().from(maintenanceOperations).get()!
    expect(operation.state).toBe('cleaned')
    expect(operation.volumes).toMatchObject([
      { beforeFree: 4096000, afterFree: 4100096 },
    ])
  })
  it('does not treat an imported title mark as watched files', async () => {
    const f = await fixture()
    db.delete(titleProgress).run()
    db.insert(profileTitles)
      .values({
        profileId,
        titleId: f.titleId,
        watchedMarkedAt: new Date(now - 3 * DAY),
      })
      .run()
    const preview = await previewMaintenance(
      f.titleId,
      maintenanceConfig(f.titleId).rule,
      now,
    )
    expect(preview.groups[0]?.reasons).toContain('not_watched')
  })

  it('previews the common rule without saving, lists only exceptions and guards return by both revisions', async () => {
    const request = (
      method: 'GET' | 'POST' | 'PATCH',
      path: string,
      payload?: Record<string, unknown>,
    ) =>
      app.inject({
        method,
        url: `/api/library-maintenance/${path}`,
        headers: { cookie },
        payload,
      })
    const f = await fixture({ inherited: true })
    const base = {
      enabled: true,
      days: 2,
      keepLast: null,
      profileIds: [profileId],
    }
    expect(
      (await app.inject({ url: '/api/library-maintenance/default' }))
        .statusCode,
    ).toBe(401)
    expect(
      (await request('POST', 'default/preview', base)).json(),
    ).toMatchObject({ titleCount: 1 })
    expect((await request('GET', 'default')).json().rule).toMatchObject({
      enabled: false,
      revision: 0,
    })
    expect(
      (await request('PATCH', 'default', { ...base, expectedRevision: 0 }))
        .statusCode,
    ).toBe(200)
    expect(
      (await request('PATCH', 'default', { ...base, expectedRevision: 0 }))
        .statusCode,
    ).toBe(409)
    const title = `titles/${f.titleId}`
    expect((await request('GET', title)).json()).toMatchObject({
      inherited: true,
      rule: { days: 2 },
    })
    await request('PATCH', title, {
      ...base,
      enabled: false,
      expectedRevision: 0,
    })
    expect((await request('GET', 'status')).json().rules).toMatchObject([
      { titleId: f.titleId, enabled: false },
    ])
    expect(
      (await request('POST', 'default/preview', base)).json(),
    ).toMatchObject({ titleCount: 0, items: [] })
    expect(
      (await request('POST', `${title}/inherit/preview`)).json().groups[0]
        .candidate,
    ).toBe(true)
    expect(
      (
        await request('POST', `${title}/inherit`, {
          expectedRevision: 1,
          defaultRevision: 0,
        })
      ).statusCode,
    ).toBe(409)
    expect(
      (
        await request('POST', `${title}/inherit`, {
          expectedRevision: 1,
          defaultRevision: 1,
        })
      ).json(),
    ).toMatchObject({ inherited: true })
    expect((await request('GET', 'status')).json().rules).toEqual([])
  })
  it('inherits on new follows, skips exceptions and restarts grace after restoring the default', async () => {
    const local = await fixture()
    const rule = {
      enabled: true,
      days: 2,
      keepLast: 1,
      profileIds: [profileId],
    }
    saveMaintenanceConfig('default', rule, 0)
    const movie = await fixture({ movie: true, inherited: true })
    const series = await fixture({ inherited: true })
    expect(maintenanceConfig(movie.titleId)).toMatchObject({
      inherited: true,
      rule: { days: 2, keepLast: null },
    })
    expect(maintenanceConfig(local.titleId)).toMatchObject({
      inherited: false,
      rule: { days: 1 },
    })
    const before = db.$client.prepare('select total_changes() AS n').get()
    const preview = await previewDefaultMaintenance(rule)
    expect(preview.titleCount).toBe(2)
    expect(
      preview.items.find(item => item.titleId === movie.titleId)?.preview.groups[0]?.candidate,
    ).toBe(true)
    expect(
      preview.items.find(item => item.titleId === series.titleId)?.preview.groups[0]?.reasons,
    ).toContain('latest_episodes')
    expect(db.$client.prepare('select total_changes() AS n').get()).toEqual(
      before,
    )
    saveMaintenanceConfig(local.titleId, { ...rule, enabled: false }, 1)
    setMaintenanceExecution(true)
    await runMaintenance(now)
    await runMaintenance(now + DAY)
    await expect(lstat(movie.path)).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(local.path, 'utf8')).toBe('test')
    expect(await readFile(series.path, 'utf8')).toBe('test')
    saveMaintenanceConfig('default', { ...rule, keepLast: null }, 1)
    expect(inheritMaintenanceConfig(local.titleId, 2, 1)).toBeUndefined()
    expect(inheritMaintenanceConfig(local.titleId, 2, 2)).toMatchObject({
      inherited: true,
      rule: { revision: 3 },
    })
    expect(saveMaintenanceConfig(local.titleId, rule, 2)).toBeUndefined()
    await runMaintenance(now + DAY)
    expect(await readFile(local.path, 'utf8')).toBe('test')
    vi.spyOn(Date, 'now').mockReturnValue(now + 2 * DAY)
    await runMaintenance(now + 2 * DAY)
    await expect(lstat(local.path)).rejects.toMatchObject({ code: 'ENOENT' })
  })
  it.each([
    { copy: false, orphan: false, movie: false },
    { copy: true, orphan: true, movie: true },
  ])(
    'cleans whole proven groups, preserves aliases/neighbors/history: %j',
    async (options) => {
      const f = await fixture(options)
      await mature()
      expect(db.select().from(maintenanceOperations).get()).toMatchObject({
        state: 'cleaned',
        engineStage: 'finalized',
      })
      expect(await readFile(f.alias, 'utf8')).toBe('test')
      expect(await readFile(f.neighbor, 'utf8')).toBe('neighbor')
      await expect(lstat(f.path)).rejects.toMatchObject({ code: 'ENOENT' })
      expect(db.select().from(mediaFiles).all()).toHaveLength(0)
      expect(db.select().from(titleProgress).get()).toMatchObject({
        watchedAt: new Date(now - 3 * DAY),
        lastPlayedAt: new Date(0),
        mediaFileId: null,
        torrentId: null,
      })
      expect(hasSuppressed(f.titleId, [f.episode])).toBe(true)
    },
  )
  it('preview cannot start grace; live playback defers a mature group', async () => {
    const f = await fixture()
    await previewMaintenance(f.titleId, maintenanceConfig(f.titleId).rule, now)
    expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toBeNull()
    setMaintenanceExecution(true)
    await runMaintenance(now)
    const release = acquireMaintenanceLease({ mediaFileId: f.media.id })
    await runMaintenance(now + DAY)
    expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
    release()
    await runMaintenance(now + DAY)
    expect(maintenanceEngine.prepare).toHaveBeenCalledOnce()
  })
  it('replay/profile policy and manual protection reset grace', async () => {
    const f = await fixture()
    setMaintenanceExecution(true)
    await runMaintenance(now)
    db.update(titleProgress)
      .set({ lastPlayedAt: new Date(now) })
      .run()
    await runMaintenance(now + DAY)
    expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
    expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toEqual(
      new Date(now + DAY),
    )
    const group = db.select().from(maintenanceGroups).get()!
    protectGroup(group.id, true, group.revision)
    await runMaintenance(now + 2 * DAY)
    expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toBeNull()
    expect(await readFile(f.path, 'utf8')).toBe('test')
  })
  it('a lost unlink response recovers results without deleting a second time', async () => {
    const f = await fixture()
    const original = maintenanceEngine.unlink
    vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
      async (id, index) => {
        await original(id, index)
        throw new Error('response_lost')
      },
    )
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    expect(op.state).toBe('partial')
    expect(
      maintenanceOperationList().find(row => row.id === op.id)?.action,
    ).toBe('retry')
    expect(() => acquireMaintenanceLease({ mediaFileId: f.media.id })).toThrow(
      MaintenanceBusyError,
    )
    const response = await app.inject({
      method: 'POST',
      url: `/api/library-maintenance/operations/${op.id}/retry`,
      headers: { cookie },
    })
    expect(response.statusCode).toBe(200)
    expect(
      response.json().operations.find((row: { id: string }) => row.id === op.id)?.state,
    ).toBe('cleaned')
    expect(db.select().from(maintenanceOperations).get()?.state).toBe(
      'cleaned',
    )
  })
  it('recovers a lost private detach response using the matching engine fence', async () => {
    const f = await fixture()
    db.update(torrents)
      .set({
        isPrivate: true,
        fullDownload: true,
        seedObligations: [
          { origin: 'source', mode: 'and', ratio: null, minutes: 1 },
        ],
      })
      .where(eq(torrents.id, f.torrent.id))
      .run()
    db.update(maintenanceGroups)
      .set({ privateObligationMet: true })
      .where(eq(maintenanceGroups.id, f.groupId))
      .run()
    vi.spyOn(maintenanceEngine, 'torrents').mockImplementation(async () =>
      engineOps.size
        ? []
        : [
            {
              infoHash: f.torrent.infoHash,
              isPrivate: true,
              uploaded: 0,
              verifiedComplete: true,
              leftZeroAccepted: true,
              seededSeconds: 60,
            } as EngineTorrentState,
          ],
    )
    vi.spyOn(maintenanceEngine, 'status').mockImplementation(async id =>
      structuredClone(engineOps.get(id)!),
    )
    const detach = maintenanceEngine.prepare
    vi.spyOn(maintenanceEngine, 'prepare').mockImplementationOnce(
      async (id, manifest, requireVerified) => {
        expect(requireVerified).toBe(true)
        await detach(id, manifest, requireVerified)
        throw new Error('response_lost')
      },
    )
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    expect(maintenanceEngine.unlink).not.toHaveBeenCalled()
    expect(await readFile(f.path, 'utf8')).toBe('test')

    expect(await retryMaintenanceOperation(op.id)).toBe(true)
    expect(maintenanceEngine.status).toHaveBeenCalledWith(op.id)
    await expect(lstat(f.path)).rejects.toMatchObject({ code: 'ENOENT' })
  })
  it('global off cancels untouched pending work and does not continue partial deletion', async () => {
    await fixture()
    vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
      new Error('disk_offline'),
    )
    await mature()
    setMaintenanceExecution(false)
    const count = vi.mocked(maintenanceEngine.unlink).mock.calls.length
    await recoverMaintenance()
    expect(vi.mocked(maintenanceEngine.unlink).mock.calls.length).toBe(count)
    expect(db.select().from(maintenanceOperations).get()?.state).toBe(
      'cancelled',
    )
  })
  it('exclusive admission rejects new opens and policy edits but leaves unrelated playback available', async () => {
    const f = await fixture()
    const release = acquireMaintenanceExclusive(f.groupId)
    expect(setMaintenanceExecution(false)).toBe(true)
    expect(() => acquireMaintenanceLease({ torrentId: f.torrent.id })).toThrow(
      MaintenanceBusyError,
    )
    expect(() =>
      saveMaintenanceConfig(f.titleId, maintenanceConfig(f.titleId).rule, 1),
    ).toThrow(MaintenanceBusyError)
    acquireMaintenanceLease({ titleId: 'tmdb:tv:999999' })()
    release()
  })
  it('restore review keeps cleanup off, retains point fences and releases unrelated producers', async () => {
    const f = await fixture()
    vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
      async (id, index) => {
        const op = engineOps.get(id)!
        op.results[String(index)] = 'staged'
        op.state = 'deleting'
        throw new Error('captured_crash')
      },
    )
    await mature()
    setSetting('maintenanceRestoreHold', true)
    setSetting('maintenanceExecutionEnabled', false)
    expect(await acknowledgeMaintenanceRestore()).toBe(true)
    expect(() => acquireMaintenanceLease({ torrentId: f.torrent.id })).toThrow(
      MaintenanceBusyError,
    )
    acquireMaintenanceLease({ titleId: 'tmdb:tv:999999', producer: true })()
    expect(setMaintenanceExecution(false)).toBe(true)
  })
  it('missing newer and external episodes cannot displace an available managed tail', async () => {
    const f = await fixture()
    db.insert(mediaFiles)
      .values({
        folderId: f.folder.id,
        relPath: 'Missing.S02E01.mkv',
        size: 4,
        mtime: new Date(),
        inode: 123,
        titleId: f.titleId,
        season: 2,
        episode: 1,
      })
      .run()
    const preview = await previewMaintenance(
      f.titleId,
      { ...maintenanceConfig(f.titleId).rule, keepLast: 1 },
      now,
    )
    expect(
      preview.groups.find(group => group.id === f.groupId)?.reasons,
    ).toContain('latest_episodes')
    await rename(f.libraryRoot, `${f.libraryRoot}.gone`)
    const offline = await previewMaintenance(
      f.titleId,
      maintenanceConfig(f.titleId).rule,
      now,
    )
    expect(
      offline.groups.find(group => group.id === f.groupId)?.reasons,
    ).toContain('file_unavailable')
  })
  it('root replacement is never treated as an evicted source', async () => {
    const f = await fixture({ copy: true, orphan: true })
    await rename(f.sourceRoot, `${f.sourceRoot}.old`)
    await mkdir(f.sourceRoot)
    const preview = await previewMaintenance(
      f.titleId,
      maintenanceConfig(f.titleId).rule,
      now,
    )
    expect(
      preview.groups.find(group => group.id === f.groupId)?.reasons,
    ).toContain('file_unavailable')
    await mature()
    expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
  })
})

it('raw library/torrent requests cannot race past an exclusive lease', async () => {
  const f = await fixture()
  const release = acquireMaintenanceExclusive(f.groupId)
  try {
    for (const url of [
      `/api/library/files/${f.media.id}/stream`,
      `/api/stream/${f.torrent.id}/0`,
    ]) {
      const response = await app.inject({ url, headers: { cookie } })
      expect(response.statusCode).toBe(409)
      expect(response.json().message).toBe('maintenance_resource_held')
    }
  }
  finally {
    release()
  }
})
it('owner forget preserves files and adds durable manual protection', async () => {
  const f = await fixture()
  const response = await app.inject({
    method: 'DELETE',
    url: `/api/torrents/${f.torrent.id}?files=keep`,
    headers: { cookie },
  })
  expect(response.statusCode).toBe(200)
  expect(await readFile(f.path, 'utf8')).toBe('test')
  const preview = await previewMaintenance(
    f.titleId,
    maintenanceConfig(f.titleId).rule,
    now,
  )
  expect(
    preview.groups.find(group => group.id === f.groupId)?.reasons,
  ).toContain('manual_protection')
  await mature()
  expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
})
it('a restore marker from an old backup blocks producers before initialization and owner ack leaves cleanup off', async () => {
  writeMaintenanceRestoreHold(root)
  expect(() =>
    acquireMaintenanceLease({ titleId: 'tmdb:tv:999999', producer: true }),
  ).toThrow(MaintenanceBusyError)
  acquireMaintenanceLease({ titleId: 'tmdb:tv:999999' })()
  initializeMaintenanceRestoreHold(false)
  const toggle = await app.inject({
    method: 'PATCH',
    url: '/api/library-maintenance/execution',
    headers: { cookie },
    payload: { enabled: true },
  })
  expect(toggle.statusCode).toBe(409)
  const ack = await app.inject({
    method: 'POST',
    url: '/api/library-maintenance/restore/acknowledge',
    headers: { cookie },
  })
  expect(ack.statusCode).toBe(200)
  expect(ack.json()).toMatchObject({
    restoreHold: false,
    executorEnabled: false,
  })
  acquireMaintenanceLease({ titleId: 'tmdb:tv:999999', producer: true })()
})
it('old backup discovers newer fences; owner can cancel only those without filesystem intent', async () => {
  const f = await fixture()
  vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
    async (id, index) => {
      const op = engineOps.get(id)!
      op.results[String(index)] = 'staged'
      op.state = 'deleting'
      throw new Error('captured_crash')
    },
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  db.delete(maintenanceOperations).run()
  db.delete(maintenanceSuppressions).run()
  await recoverMaintenance()
  const status = await app.inject({
    url: '/api/library-maintenance/status',
    headers: { cookie },
  })
  expect(status.json()).toMatchObject({
    restoreHold: true,
    executorEnabled: false,
    externalFences: [{ id: op.id, action: 'inspect_files' }],
  })
  const cancel = await app.inject({
    method: 'POST',
    url: `/api/library-maintenance/external-fences/${op.id}/cancel`,
    headers: { cookie },
  })
  expect(cancel.statusCode).toBe(409)
  const ack = await app.inject({
    method: 'POST',
    url: '/api/library-maintenance/restore/acknowledge',
    headers: { cookie },
  })
  expect(ack.statusCode).toBe(200)
  expect(() => acquireMaintenanceLease({ mediaFileId: f.media.id })).toThrow(
    MaintenanceBusyError,
  )
  expect(() => acquireMaintenanceLease({ titleId: f.titleId })).toThrow(
    MaintenanceBusyError,
  )
  acquireMaintenanceLease({ titleId: 'tmdb:tv:999999', producer: true })()
})
it.each([false, true])(
  'records auxiliary files and protects unrecognized video, fullDownload=%s',
  async (fullDownload) => {
    const f = await fixture()
    const files = [
      ...f.torrent.files!,
      { path: 'README.txt', size: 4, padding: false },
      { path: 'Unknown.mkv', size: 4, padding: false },
      { path: 'Sample/Preview.mkv', size: 4, padding: false },
      { path: 'Extras/Behind the scenes.mkv', size: 4, padding: false },
    ]
    await writeFile(join(f.sourceRoot, 'README.txt'), 'text')
    await writeFile(join(f.sourceRoot, 'Unknown.mkv'), 'test')
    await mkdir(join(f.sourceRoot, 'Sample'))
    await mkdir(join(f.sourceRoot, 'Extras'))
    await writeFile(join(f.sourceRoot, 'Sample/Preview.mkv'), 'test')
    await writeFile(join(f.sourceRoot, 'Extras/Behind the scenes.mkv'), 'test')
    db.update(maintenanceGroups)
      .set({ torrentFiles: files })
      .where(eq(maintenanceGroups.id, f.groupId))
      .run()
    await recordSourceInventory({ ...f.torrent, files, fullDownload }, {
      fileProgress: files.map(file => file.size),
    } as Parameters<typeof recordSourceInventory>[1])
    const owned = db.select().from(maintenanceFiles).all()
    expect(owned.some(file => file.path.endsWith('README.txt'))).toBe(true)
    expect(owned.some(file => file.path.endsWith('Unknown.mkv'))).toBe(false)
    expect(owned.some(file => file.path.endsWith('Sample/Preview.mkv'))).toBe(
      fullDownload,
    )
    expect(
      owned.some(file => file.path.endsWith('Extras/Behind the scenes.mkv')),
    ).toBe(fullDownload)
    const preview = await previewMaintenance(
      f.titleId,
      maintenanceConfig(f.titleId).rule,
      now,
    )
    expect(
      preview.groups.find(group => group.id === f.groupId)?.reasons,
    ).toContain('group_incomplete')
  },
)

it.each([
  { index: 0, after: false },
  { index: 0, after: true },
  { index: 1, after: false },
  { index: 1, after: true },
])(
  'recovers the durable per-path checkpoint %j without harming aliases',
  async (failure) => {
    const f = await fixture()
    const original = vi
      .mocked(maintenanceEngine.unlink)
      .getMockImplementation()!
    let failed = false
    vi.spyOn(maintenanceEngine, 'unlink').mockImplementation(
      async (id, index) => {
        if (index === failure.index && !failed) {
          failed = true
          if (failure.after)
            await original(id, index)
          throw new Error('synthetic_checkpoint')
        }
        return original(id, index)
      },
    )
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    expect(op.state).toBe('partial')
    expect(await retryMaintenanceOperation(op.id)).toBe(true)
    expect(await readFile(f.alias, 'utf8')).toBe('test')
    expect(await readFile(f.neighbor, 'utf8')).toBe('neighbor')
  },
)
it('policy change after one confirmed unlink stops the remaining manifest', async () => {
  const f = await fixture()
  const original = maintenanceEngine.unlink
  vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
    async (id, index) => {
      const result = await original(id, index)
      db.update(maintenanceRules).set({ enabled: false, revision: 2 }).run()
      return result
    },
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  expect(op).toMatchObject({ state: 'partial', error: 'policy_changed' })
  expect(Object.values(op.results)).toEqual(['removed'])
  expect(await retryMaintenanceOperation(op.id)).toBe(false)
  expect(await readFile(f.path, 'utf8')).toBe('test')
  expect(hasSuppressed(f.titleId, [f.episode])).toBe(true)
})

it.each([
  ['playback', 'staged'],
  ['unwatch', 'removed'],
] as const)(
  'does not continue %s changes in cycle eligibility after a %s path',
  async (change, result) => {
    const f = await fixture()
    const stamp = new Date(now - 3 * DAY)
    db.delete(titleProgress).where(eq(titleProgress.titleId, f.titleId)).run()
    db.insert(cyclePlaybackFacts)
      .values({
        profileId,
        titleId: f.titleId,
        ...f.episode,
        watchedAt: stamp,
        lastPlayedAt: stamp,
        updatedAt: stamp,
      })
      .run()
    const unlink = vi.mocked(maintenanceEngine.unlink)
    const original = unlink.getMockImplementation()!
    unlink.mockImplementationOnce(async (id, index) => {
      if (result === 'removed') {
        await original(id, index)
      }
      else {
        const detached = engineOps.get(id)!
        detached.results[String(index)] = result
        detached.state = 'deleting'
      }
      throw new Error('response_lost')
    })
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    expect(op.state).toBe('partial')
    expect(Object.values(engineOps.get(op.id)!.results)).toEqual([result])
    const remaining = op.manifest.paths.find(
      (_, index) => engineOps.get(op.id)!.results[String(index)] !== 'removed',
    )!
    expect(await readFile(remaining.path, 'utf8')).toBe('test')

    if (change === 'unwatch') {
      const outcome = await app.inject({
        method: 'PUT',
        url: `/api/titles/${f.titleId}/watched`,
        headers: { cookie },
        payload: { watched: false },
      })
      expect(outcome.statusCode, outcome.body).toBe(200)
      expect(db.select().from(cyclePlaybackFacts).get()?.watchedAt).toBeNull()
    }
    else {
      db.update(cyclePlaybackFacts)
        .set({
          lastPlayedAt: new Date(now + DAY),
          updatedAt: new Date(now + DAY),
        })
        .run()
    }
    expect(db.select().from(titleProgress).all()).toEqual([])
    if (result === 'staged') {
      vi.mocked(maintenanceEngine.cancel).mockImplementationOnce(async (id) => {
        const detached = engineOps.get(id)!
        detached.state = 'cancelled'
        detached.results = {}
        return structuredClone(detached)
      })
    }
    expect(await retryMaintenanceOperation(op.id)).toBe(false)
    expect(db.select().from(maintenanceOperations).get()).toMatchObject(
      result === 'staged'
        ? { state: 'cancelled' }
        : { state: 'partial', error: 'policy_changed' },
    )
    expect(await readFile(remaining.path, 'utf8')).toBe('test')
    expect(unlink).toHaveBeenCalledOnce()
  },
)

it('restarts retention and the grace period on new real cycle activity', async () => {
  const f = await fixture()
  db.delete(titleProgress).where(eq(titleProgress.titleId, f.titleId)).run()
  db.insert(cyclePlaybackFacts)
    .values({
      profileId,
      titleId: f.titleId,
      ...f.episode,
      watchedAt: new Date(now - 3 * DAY),
      lastPlayedAt: new Date(now - 3 * DAY),
      updatedAt: new Date(now - 3 * DAY),
    })
    .run()
  setMaintenanceExecution(true)
  await runMaintenance(now)
  expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toEqual(
    new Date(now),
  )
  db.update(cyclePlaybackFacts)
    .set({ lastPlayedAt: new Date(now + DAY / 2) })
    .run()
  await runMaintenance(now + DAY)
  expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toBeNull()
  await runMaintenance(now + DAY * 2)
  expect(db.select().from(maintenanceGroups).get()?.eligibleSince).toEqual(
    new Date(now + DAY * 2),
  )
  expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
})
it('finalize failure keeps the fence after durable cleaned suppression and can be retried', async () => {
  const f = await fixture({ managedLayout: true })
  db.insert(libraryNotifyConnections)
    .values({
      provider: 'jellyfin',
      revision: 'synthetic-revision',
      clientId: 'synthetic-client',
      url: 'https://media.example',
      encryptedToken: 'unused-by-producers',
      serverId: 'synthetic-server',
      serverName: 'Synthetic',
      serverVersion: '12.4',
      bindings: [
        {
          folderId: f.folder.id,
          localRoot: f.libraryRoot,
          branch: 'shows',
          libraryId: 'series',
          location: '/media/shows',
          remoteRoot: '/media/shows',
        },
      ],
      enabled: true,
    })
    .run()
  vi.spyOn(maintenanceEngine, 'finalize').mockRejectedValueOnce(
    new Error('engine_offline'),
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  expect(op).toMatchObject({ state: 'cleaned', error: 'engine_offline' })
  expect(hasSuppressed(f.titleId, [f.episode])).toBe(true)
  const updates = db.select().from(libraryNotifyJobs).all()
  expect(updates).toMatchObject([
    {
      path: f.media.relPath.slice('shows/'.length),
      generation: 1,
    },
  ])
  await expect(lstat(f.path)).rejects.toMatchObject({ code: 'ENOENT' })
  expect(() =>
    acquireMaintenanceLease({ infoHash: f.torrent.infoHash }),
  ).toThrow(MaintenanceBusyError)
  expect(await retryMaintenanceOperation(op.id)).toBe(true)
  expect(db.select().from(libraryNotifyJobs).all()).toEqual(updates)
  acquireMaintenanceLease({ infoHash: f.torrent.infoHash })()
})
it('loss of the live torrent FK alone is not proof of a safely evicted source', async () => {
  const f = await fixture({ copy: true })
  await unlink(f.source)
  db.delete(torrents).where(eq(torrents.id, f.torrent.id)).run()
  const preview = await previewMaintenance(
    f.titleId,
    maintenanceConfig(f.titleId).rule,
    now,
  )
  expect(
    preview.groups.find(group => group.id === f.groupId)?.reasons,
  ).toContain('file_unavailable')
})
it('an unsafe persisted JS inode cannot enter a deletion manifest', async () => {
  await fixture()
  db.update(maintenanceFiles)
    .set({ inode: Number.MAX_SAFE_INTEGER + 1 })
    .run()
  await mature()
  expect(maintenanceEngine.prepare).not.toHaveBeenCalled()
})

it('lost cleanup history requires review but finalized fences do not become permanent resource holds', async () => {
  const f = await fixture()
  await mature()
  db.delete(maintenanceOperations).run()
  db.delete(maintenanceSuppressions).run()
  await recoverMaintenance()
  const status = await app.inject({
    url: '/api/library-maintenance/status',
    headers: { cookie },
  })
  expect(status.json()).toMatchObject({
    restoreHold: true,
    lostCleanupHistory: true,
    executorEnabled: false,
    externalFences: [{ state: 'finalized', action: 'review_history' }],
  })
  const ack = await app.inject({
    method: 'POST',
    url: '/api/library-maintenance/restore/acknowledge',
    headers: { cookie },
  })
  expect(ack.statusCode).toBe(200)
  expect(ack.json()).toMatchObject({
    restoreHold: false,
    lostCleanupHistory: true,
    executorEnabled: false,
  })
  acquireMaintenanceLease({ infoHash: f.torrent.infoHash, producer: true })()
})
it('owner cancellation of an unknown fence without filesystem intent preserves files', async () => {
  const f = await fixture()
  vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
    new Error('engine_offline'),
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  db.delete(maintenanceOperations).run()
  db.delete(maintenanceSuppressions).run()
  await recoverMaintenance()
  const response = await app.inject({
    method: 'POST',
    url: `/api/library-maintenance/external-fences/${op.id}/cancel`,
    headers: { cookie },
  })
  expect(response.statusCode).toBe(200)
  expect(response.json().externalFences).toEqual([])
  expect(await readFile(f.path, 'utf8')).toBe('test')
  expect(await readFile(f.source, 'utf8')).toBe('test')
})
it('reconciles a cancelled Go fence when the Node cancellation commit was lost', async () => {
  await fixture()
  vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
    new Error('engine_offline'),
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  await maintenanceEngine.cancel(op.id)
  expect(await retryMaintenanceOperation(op.id)).toBe(false)
  expect(db.select().from(maintenanceOperations).get()?.state).toBe(
    'cancelled',
  )
  expect(db.select().from(maintenanceSuppressions).all()).toEqual([])
})

it('independent library startup inspects the actual local journal without requiring Go', async () => {
  setMaintenanceExecution(false)
  expect(await libraryStartupWithoutEngine()).toBe(true)
  const sessions = join(root, 'engine', 'state', 'torrents')
  await mkdir(sessions, { recursive: true })
  await writeFile(join(sessions, 'fixture.torrent'), 'synthetic')
  expect(await libraryStartupWithoutEngine()).toBe(false)
  await rm(join(sessions, 'fixture.torrent'))
  expect(await libraryStartupWithoutEngine()).toBe(true)
  const directory = join(root, 'engine', 'state', 'maintenance')
  await mkdir(directory, { recursive: true })
  await writeFile(
    join(directory, 'unknown.json'),
    JSON.stringify({ id: 'unknown', manifest: { paths: [] } }),
  )
  expect(await libraryStartupWithoutEngine()).toBe(false)
  await rm(join(directory, 'unknown.json'))
  await writeFile(join(directory, 'corrupt.json'), '{')
  expect(await libraryStartupWithoutEngine()).toBe(false)
})

it.each([false, true])(
  'async cancellation (%s staged) retains suppression until polling confirms guarded reattach',
  async (staged) => {
    await fixture()
    vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
      async (id, index) => {
        if (staged) {
          engineOps.get(id)!.results[String(index)] = 'staged'
          engineOps.get(id)!.state = 'deleting'
        }
        throw new Error('disk_offline')
      },
    )
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    setMaintenanceExecution(false)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.spyOn(maintenanceEngine, 'cancel').mockImplementation(async (id) => {
      const reply = engineOps.get(id)!
      reply.state = 'reattaching'
      reply.results = {}
      return structuredClone(reply)
    })
    vi.spyOn(maintenanceEngine, 'status').mockImplementation(async id =>
      structuredClone(engineOps.get(id)!),
    )
    await retryMaintenanceOperation(op.id)
    expect(db.select().from(maintenanceOperations).get()).toMatchObject({
      state: 'pending',
      engineStage: 'reattaching',
    })
    expect(db.select().from(maintenanceSuppressions).all()).not.toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(db.select().from(maintenanceSuppressions).all()).not.toHaveLength(0)
    engineOps.get(op.id)!.state = 'cancelled'
    await vi.advanceTimersByTimeAsync(1000)
    expect(db.select().from(maintenanceOperations).get()?.state).toBe(
      'cancelled',
    )
    expect(db.select().from(maintenanceSuppressions).all()).toHaveLength(0)
    expect(maintenanceEngine.cancel).toHaveBeenCalledTimes(1)
  },
)
it('reattach error survives restart and requires explicit retry instead of automatic writes', async () => {
  await fixture()
  vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
    new Error('disk_offline'),
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  const reply = engineOps.get(op.id)!
  reply.state = 'reattaching'
  reply.error = 'file_identity_changed'
  setMaintenanceExecution(false)
  await recoverMaintenance()
  expect(db.select().from(maintenanceOperations).get()).toMatchObject({
    state: 'blocked',
    engineStage: 'reattaching',
    error: 'file_identity_changed',
  })
  expect(maintenanceEngine.cancel).not.toHaveBeenCalled()
  expect(db.select().from(maintenanceSuppressions).all()).not.toHaveLength(0)
  await retryMaintenanceOperation(op.id)
  expect(maintenanceEngine.cancel).toHaveBeenCalledTimes(1)
  expect(db.select().from(maintenanceOperations).get()?.state).toBe(
    'cancelled',
  )
})

it('restart reconciles cancellation completed in Go before the last Node poll', async () => {
  await fixture()
  vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
    new Error('disk_offline'),
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  db.update(maintenanceOperations)
    .set({ engineStage: 'reattaching' })
    .where(eq(maintenanceOperations.id, op.id))
    .run()
  engineOps.get(op.id)!.state = 'cancelled'
  await recoverMaintenance()
  expect(db.select().from(maintenanceOperations).get()?.state).toBe(
    'cancelled',
  )
  expect(db.select().from(maintenanceSuppressions).all()).toHaveLength(0)
  expect(maintenanceEngine.cancel).not.toHaveBeenCalled()
})

it.each(['protection', 'rule', 'global_off', 'restore_hold'])(
  'retry cancels intact staged intent after %s and preserves policy and payload',
  async (change) => {
    const f = await fixture()
    vi.spyOn(maintenanceEngine, 'unlink').mockImplementationOnce(
      async (id, index) => {
        const op = engineOps.get(id)!
        op.results[String(index)] = 'staged'
        op.state = 'deleting'
        throw new Error('unlink_blocked')
      },
    )
    await mature()
    const op = db.select().from(maintenanceOperations).get()!
    expect(op).toMatchObject({ state: 'partial', error: 'unlink_blocked' })
    if (change === 'protection') {
      const revision = db.select().from(maintenanceGroups).get()!.revision
      expect(protectGroup(f.groupId, true, revision)).toMatchObject({
        revision: revision + 1,
      })
    }
    else if (change === 'rule') {
      const rule = maintenanceConfig(f.titleId).rule
      saveMaintenanceConfig(f.titleId, { ...rule, days: 2 }, rule.revision)
    }
    else if (change === 'global_off') {
      expect(setMaintenanceExecution(false)).toBe(true)
    }
    else {
      setSetting('maintenanceRestoreHold', true)
    }
    // Engine confirms the original files and absence of capture; Node cannot infer it.
    vi.spyOn(maintenanceEngine, 'cancel').mockImplementationOnce(async (id) => {
      for (const file of engineOps.get(id)!.manifest.paths)
        expect(await readFile(file.path, 'utf8')).toBe('test')
      const result = engineOps.get(id)!
      result.state = 'cancelled'
      result.results = {}
      return structuredClone(result)
    })
    const unlinks = vi.mocked(maintenanceEngine.unlink).mock.calls.length
    const response = await app.inject({
      method: 'POST',
      url: `/api/library-maintenance/operations/${op.id}/retry`,
      headers: { cookie },
    })
    expect(response.statusCode).toBe(200)
    expect(maintenanceEngine.cancel).toHaveBeenCalledWith(op.id)
    expect(vi.mocked(maintenanceEngine.unlink).mock.calls.length).toBe(unlinks)
    expect(db.select().from(maintenanceOperations).get()).toMatchObject({
      state: 'cancelled',
      engineStage: 'cancelled',
      results: {},
    })
    expect(db.select().from(maintenanceGroups).get()).toMatchObject({
      manualProtection: change === 'protection',
      eligibleSince: null,
      eligibilityFingerprint: null,
    })
    expect(hasSuppressed(f.titleId, [f.episode])).toBe(false)
    if (change !== 'restore_hold')
      acquireMaintenanceLease({ torrentId: f.torrent.id })()
    expect(
      maintenanceOperationList().find(row => row.id === op.id)?.action,
    ).toBe('none')
    for (const path of [f.source, f.path, f.alias])
      expect(await readFile(path, 'utf8')).toBe('test')
    expect(await readFile(f.neighbor, 'utf8')).toBe('neighbor')
  },
)

it('cancels unchanged orphan staging with durable evidence of an absent source', async () => {
  const f = await fixture({ copy: true, orphan: true })
  const unlink = vi.mocked(maintenanceEngine.unlink).getMockImplementation()!
  vi.spyOn(maintenanceEngine, 'unlink').mockImplementation(
    async (id, index) => {
      const op = engineOps.get(id)!
      if (op.manifest.paths[index]!.baselineAbsent)
        return unlink(id, index)
      op.results[String(index)] = 'staged'
      op.state = 'deleting'
      throw new Error('before_capture')
    },
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  expect(op.state).toBe('partial')
  expect(op.manifest.paths).toHaveLength(2)
  expect(op.manifest.paths[0]).toMatchObject({
    kind: 'source',
    baselineAbsent: true,
  })
  expect(
    vi.mocked(maintenanceEngine.unlink).mock.calls.map(([, index]) => index),
  ).toEqual([0, 1])
  // The failed unlink response was lost locally; prepare on Retry reconciles it.
  expect(op.results).toEqual({})
  expect(engineOps.get(op.id)!.results).toEqual({ 1: 'staged' })
  expect(
    op.manifest.paths.find(file => file.kind === 'source'),
  ).toMatchObject({ path: f.source, baselineAbsent: true })
  expect(
    engineOps.get(op.id)!.manifest.paths.find(file => file.path === f.source),
  ).toMatchObject({ baselineAbsent: true })
  expect(
    op.manifest.paths.find(file => file.kind === 'library'),
  ).not.toHaveProperty('baselineAbsent')
  const revision = db.select().from(maintenanceGroups).get()!.revision
  protectGroup(f.groupId, true, revision)
  vi.spyOn(maintenanceEngine, 'cancel').mockImplementationOnce(async (id) => {
    const reply = engineOps.get(id)!
    expect(reply.manifest).toEqual(engineOps.get(op.id)!.manifest)
    await expect(lstat(f.source)).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(f.path, 'utf8')).toBe('test')
    reply.results = {}
    reply.state = 'cancelled'
    return structuredClone(reply)
  })
  const unlinks = vi.mocked(maintenanceEngine.unlink).mock.calls.length
  expect(await retryMaintenanceOperation(op.id)).toBe(false)
  expect(vi.mocked(maintenanceEngine.unlink).mock.calls.length).toBe(unlinks)
  expect(db.select().from(maintenanceOperations).get()).toMatchObject({
    state: 'cancelled',
    results: {},
  })
  expect(hasSuppressed(f.titleId, [f.episode])).toBe(false)
  expect(await readFile(f.path, 'utf8')).toBe('test')
  expect(await readFile(f.alias, 'utf8')).toBe('test')
})

it('retains an evicted source that reappeared at its original identity', async () => {
  const f = await fixture({ copy: true, orphan: true })
  await link(f.alias, f.source)
  vi.spyOn(maintenanceEngine, 'unlink').mockRejectedValueOnce(
    new Error('before_capture'),
  )
  const preview = await previewMaintenance(
    f.titleId,
    maintenanceConfig(f.titleId).rule,
    now,
  )
  expect(preview.groups[0]?.candidate).toBe(true)
  expect(preview.groups[0]?.files.some(file => file.kind === 'source')).toBe(
    true,
  )
  await mature()
  const op = db.select().from(maintenanceOperations).get()!
  expect(
    op.manifest.paths.find(file => file.kind === 'source'),
  ).toMatchObject({ path: f.source })
  expect(
    op.manifest.paths.find(file => file.kind === 'source'),
  ).not.toHaveProperty('baselineAbsent')
  expect(await readFile(f.source, 'utf8')).toBe('test')
})

it.each(['no_eviction', 'different_root'])(
  'does not admit an absent source with %s evidence',
  async (failure) => {
    const f = await fixture({ copy: true, orphan: true })
    const group = db.select().from(maintenanceGroups).get()!
    db.update(maintenanceGroups)
      .set(
        failure === 'no_eviction'
          ? { sourceEvictedAt: null }
          : { sourceRootInode: group.sourceRootInode! + 1 },
      )
      .where(eq(maintenanceGroups.id, f.groupId))
      .run()
    const preview = await previewMaintenance(
      f.titleId,
      maintenanceConfig(f.titleId).rule,
      now,
    )
    expect(preview.groups[0]).toMatchObject({ candidate: false })
    expect(preview.groups[0]?.reasons).toContain('file_unavailable')
    await mature()
    expect(db.select().from(maintenanceOperations).all()).toHaveLength(0)
    expect(await readFile(f.path, 'utf8')).toBe('test')
  },
)

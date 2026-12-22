import { Buffer } from 'node:buffer'
import { join } from 'node:path'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { getDb, migrateDb } from '../../db/index.ts'
import { torrents } from '../../db/schema.ts'
import type { EngineTorrentDetails } from '../engine/index.ts'
import { setEngineDown, setEngineReady } from '../engine/index.ts'
import {
  INFO_HASH,
  liveStats,
  movieDetails,
  sampleTorrentFile,
} from '../engine/fixtures/index.ts'
import { admitTorrentSpace } from '../storage/index.ts'
import { torrentDir } from '../storage/paths.ts'
import {
  addTorrentFile,
  backfillEnginePrivacy,
  downloadFiles,
  getTorrent,
  prepareStream,
  reconcileEngineStorage,
  TorrentSessionConflictError,
} from './index.ts'

vi.mock('../storage/index.ts', () => ({
  admitTorrentSpace: vi.fn(),
  enforceStorage: vi.fn(async () => {}),
}))

const fetchMock = vi.fn<typeof fetch>()
let inspection: EngineTorrentDetails
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
function row(values: Partial<typeof torrents.$inferInsert> = {}) {
  return getDb()
    .insert(torrents)
    .values({
      infoHash: INFO_HASH,
      name: 'Synthetic Movie',
      source: 'file',
      status: 'ready',
      torrentFile: Buffer.from(sampleTorrentFile()),
      files: movieDetails.files.map(file => ({
        path: file.path,
        size: file.length,
        padding: file.padding,
      })),
      ...values,
    })
    .returning()
    .get()
}
beforeAll(async () => {
  await migrateDb()
})
beforeEach(() => {
  getDb().delete(torrents).run()
  fetchMock.mockReset()
  inspection = movieDetails
  vi.mocked(admitTorrentSpace)
    .mockReset()
    .mockImplementation((request, start) => start(torrentDir(request.torrent)))
  vi.stubGlobal('fetch', ((input, init) => {
    if (new URL(String(input)).pathname === '/torrents/inspect')
      return Promise.resolve(json(inspection))
    return fetchMock(input, init)
  }) satisfies typeof fetch)
  setEngineReady('http://127.0.0.1:4000')
})
afterEach(() => {
  vi.unstubAllGlobals()
  setEngineDown('stopped')
})

it('persists isolation before retry and a stale concurrent playback reuses it', async () => {
  const torrent = row()
  const root = torrentDir(torrent)
  const isolated = join(root, 'torsher', INFO_HASH)
  const dirs: Array<string | null> = []
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (init.method === 'POST' && url.pathname === '/torrents') {
      dirs.push(url.searchParams.get('dir'))
      if (dirs.length === 1) {
        return json(
          { kind: 'storage_path_conflict', message: 'conflict' },
          409,
        )
      }
      expect(getTorrent(torrent.id)?.downloadDir).toBe(isolated)
      return json({ ...movieDetails, dir: isolated })
    }
    return json(liveStats)
  })
  const results = await Promise.all([
    prepareStream(torrent, 0),
    prepareStream(torrent, 0),
  ])
  expect(dirs).toEqual([null, isolated, isolated])
  expect(
    results.every(
      result => result.downloadDir === isolated && result.inEngine,
    ),
  ).toBe(true)
  expect(admitTorrentSpace).toHaveBeenCalledWith(
    expect.objectContaining({
      files: [0],
      torrent: expect.objectContaining({ downloadDir: isolated }),
    }),
    expect.any(Function),
  )
})

it('keeps isolation across a failed retry, without nesting the next attempt', async () => {
  const torrent = row()
  let calls = 0
  fetchMock.mockImplementation(async (input, init = {}) => {
    if (
      init.method === 'POST'
      && new URL(String(input)).pathname === '/torrents'
    ) {
      calls++
      return json(
        {
          kind: calls === 1 ? 'storage_path_conflict' : 'unavailable',
          message: 'failure',
        },
        calls === 1 ? 409 : 503,
      )
    }
    return json(liveStats)
  })
  await expect(prepareStream(torrent, 0)).rejects.toThrow()
  const isolated = getTorrent(torrent.id)!.downloadDir!
  expect(isolated).toBe(join(torrentDir(torrent), 'torsher', INFO_HASH))
  expect(getTorrent(torrent.id)?.inEngine).toBe(false)
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (init.method === 'POST') {
      expect(url.searchParams.get('dir')).toBe(isolated)
      return json({ ...movieDetails, dir: isolated })
    }
    return json(liveStats)
  })
  expect((await prepareStream(torrent, 0)).downloadDir).toBe(isolated)
})

it('uses actual engine directory after a previously accepted add lost its response', async () => {
  const torrent = row({ downloadDir: '/requested' })
  fetchMock.mockImplementation(async (_input, init = {}) =>
    json(
      init.method === 'POST' ? { ...movieDetails, dir: '/actual' } : liveStats,
    ),
  )
  expect((await prepareStream(torrent, 0)).downloadDir).toBe('/actual')
  expect(getTorrent(torrent.id)?.downloadDir).toBe('/actual')
})

it('recovers known paused conflicts before producers and preserves selection, priority and retention', async () => {
  const torrent = row({
    inEngine: true,
    retention: 'keep',
    pauseReason: 'user',
    selectedFiles: [0, 2],
    firstFiles: [2],
    lowFiles: [0],
  })
  const inventory = [
    {
      infoHash: INFO_HASH,
      dir: '/old',
      state: 'conflict',
      conflictingHashes: ['a'.repeat(40)],
    },
    {
      infoHash: 'a'.repeat(40),
      dir: '/old',
      state: 'conflict',
      conflictingHashes: [INFO_HASH],
    },
  ]
  const adds: URL[] = []
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (url.pathname === '/torrents/storage')
      return json(inventory)
    expect(url.pathname).toBe('/torrents')
    expect(init.method).toBe('POST')
    adds.push(url)
    return json({ ...movieDetails, dir: url.searchParams.get('dir') })
  })
  await reconcileEngineStorage()
  expect(adds).toHaveLength(1)
  expect(adds[0]!.searchParams.get('paused')).toBe('true')
  expect(adds[0]!.searchParams.get('first')).toBe('2')
  expect(adds[0]!.searchParams.get('low')).toBe('0')
  expect(getTorrent(torrent.id)).toMatchObject({
    downloadDir: `/old/torsher/${INFO_HASH}`,
    pauseReason: 'user',
    retention: 'keep',
    selectedFiles: [0, 2],
    firstFiles: [2],
    lowFiles: [0],
  })
  expect(admitTorrentSpace).not.toHaveBeenCalled()
})

it('synchronizes an active directory without downloading an unknown DB session', async () => {
  const torrent = row({ downloadDir: '/stale' })
  // An older engine returns the full inventory even for a filtered request.
  fetchMock.mockImplementation(async () =>
    json([
      {
        infoHash: 'b'.repeat(40),
        dir: '/unknown',
        state: 'conflict',
        conflictingHashes: [],
      },
      {
        infoHash: INFO_HASH,
        dir: '/actual',
        state: 'active',
        conflictingHashes: [],
      },
    ]),
  )
  await reconcileEngineStorage()
  expect(getTorrent(torrent.id)).toMatchObject({
    downloadDir: '/actual',
    inEngine: true,
  })
  const requests = fetchMock.mock.calls.map(([input]) => {
    const url = new URL(String(input))
    return url.pathname + url.search
  })
  expect(requests).toEqual([
    '/torrents/storage',
    `/torrents/storage?hash=${INFO_HASH}`,
  ])
})

it('checks fifty synchronized downloads with one inventory request and no database writes', async () => {
  const inventory = Array.from({ length: 50 }, (_, index) => {
    const torrent = row({
      infoHash: index.toString(16).padStart(40, '0'),
      inEngine: true,
      downloadDir: index === 0 ? '/custom' : null,
      pauseReason: index === 0 ? 'user' : null,
    })
    return {
      infoHash: torrent.infoHash,
      dir: torrentDir(torrent),
      state: 'active',
      conflictingHashes: [],
      paused: index === 0,
    }
  })
  fetchMock.mockImplementation(async () => json(inventory))
  await backfillEnginePrivacy()
  fetchMock.mockClear()
  const changes = getDb().$client.prepare('SELECT total_changes()').pluck()
  const before = changes.get()

  await reconcileEngineStorage()

  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    'http://127.0.0.1:4000/torrents/storage',
    expect.objectContaining({ method: 'GET' }),
  )
  expect(changes.get()).toBe(before)
  expect(admitTorrentSpace).not.toHaveBeenCalled()
})

it.each(['disappeared', 'recovered'])(
  'leaves a candidate alone when the engine session %s after the initial inventory',
  async (outcome) => {
    const torrent = row({ inEngine: true, downloadDir: '/actual' })
    const active = {
      infoHash: torrent.infoHash,
      dir: '/actual',
      state: 'active',
      conflictingHashes: [],
    }
    fetchMock.mockResolvedValueOnce(json([active]))
    await backfillEnginePrivacy()
    fetchMock.mockClear()
    const requests: string[] = []
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input))
      requests.push(url.pathname + url.search)
      if (url.searchParams.has('hash'))
        return json(outcome === 'recovered' ? [active] : [])
      return json([{ ...active, dir: '/old', state: 'conflict' }])
    })
    const changes = getDb().$client.prepare('SELECT total_changes()').pluck()
    const before = changes.get()

    await reconcileEngineStorage()

    expect(requests).toEqual([
      '/torrents/storage',
      `/torrents/storage?hash=${torrent.infoHash}`,
    ])
    expect(changes.get()).toBe(before)
    expect(admitTorrentSpace).not.toHaveBeenCalled()
    expect(getTorrent(torrent.id)?.downloadDir).toBe('/actual')
  },
)

it.each(['space', 'add'])(
  'defers one %s failure, continues healthy recovery and retries on the next storage check',
  async (failure) => {
    const blocked = row({ selectedFiles: [0] })
    const healthy = row({ infoHash: 'c'.repeat(40), selectedFiles: [0] })
    const inventory = [blocked, healthy].map(torrent => ({
      infoHash: torrent.infoHash,
      dir: '/old',
      state: 'conflict',
      conflictingHashes: [],
      paused: true,
    }))
    let failing = true
    const added: string[] = []
    vi.mocked(admitTorrentSpace).mockImplementation(
      async ({ torrent }, start) => {
        if (failure === 'space' && failing && torrent.id === blocked.id)
          throw new Error('no space')
        return start(torrentDir(torrent))
      },
    )
    fetchMock.mockImplementation(async (input, init = {}) => {
      const url = new URL(String(input))
      if (url.pathname === '/torrents/storage')
        return json(inventory)
      if (url.pathname.endsWith('/resume'))
        return new Response(null, { status: 204 })
      if (init.method === 'POST' && url.pathname === '/torrents') {
        const hash = url.searchParams.get('dir')!.split('/').pop()!
        if (failure === 'add' && failing && hash === blocked.infoHash)
          return json({ kind: 'storage', message: 'storage unavailable' }, 500)
        added.push(hash)
        const item = inventory.find(item => item.infoHash === hash)!
        item.state = 'active'
        item.paused = false
        return json({
          ...movieDetails,
          infoHash: hash,
          dir: url.searchParams.get('dir'),
        })
      }
      return json(liveStats)
    })
    await expect(reconcileEngineStorage()).resolves.toBeUndefined()
    expect(added).toEqual([healthy.infoHash])
    expect(getTorrent(healthy.id)?.inEngine).toBe(true)
    expect(getTorrent(blocked.id)?.downloadDir).toBe(
      `/old/torsher/${INFO_HASH}`,
    )
    failing = false
    await reconcileEngineStorage()
    expect(added).toEqual([healthy.infoHash, blocked.infoHash])
    expect(getTorrent(blocked.id)?.inEngine).toBe(true)
  },
)

it('repairs a durable paused add interrupted before resume, while preserving user pause intent', async () => {
  const recovering = row({ selectedFiles: [0] })
  const userPaused = row({ infoHash: 'd'.repeat(40), pauseReason: 'user' })
  const inventory = [
    {
      infoHash: recovering.infoHash,
      dir: '/old',
      state: 'conflict',
      conflictingHashes: [],
      paused: true,
    },
    {
      infoHash: userPaused.infoHash,
      dir: '/user',
      state: 'active',
      conflictingHashes: [],
      paused: true,
    },
  ]
  let resumeAttempts = 0
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/torrents/storage')
      return json(inventory)
    if (url.pathname.endsWith('/stats'))
      return json(liveStats)
    if (url.pathname.endsWith('/resume')) {
      expect(url.pathname).toContain(recovering.infoHash)
      if (++resumeAttempts === 1)
        return json({ kind: 'unavailable', message: 'restart' }, 503)
      inventory[0]!.paused = false
      return new Response(null, { status: 204 })
    }
    inventory[0]!.state = 'active'
    inventory[0]!.dir = url.searchParams.get('dir')!
    return json({ ...movieDetails, dir: inventory[0]!.dir, paused: true })
  })
  await reconcileEngineStorage()
  expect(resumeAttempts).toBe(1)
  expect(getTorrent(recovering.id)?.pauseReason).toBeNull()
  expect(inventory[0]!.paused).toBe(true)
  const changes = getDb().$client.prepare('SELECT total_changes()').pluck()
  const before = changes.get()
  await reconcileEngineStorage()
  expect(resumeAttempts).toBe(2)
  expect(inventory[0]!.paused).toBe(false)
  expect(getTorrent(userPaused.id)?.pauseReason).toBe('user')
  expect(changes.get()).toBe(before)
})

it('explicit PLAY resumes an engine technical pause even when DB has no pauseReason', async () => {
  const torrent = row({ inEngine: true })
  let resumed = false
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/resume')) {
      resumed = true
      return new Response(null, { status: 204 })
    }
    return json(
      init.method === 'POST' ? { ...movieDetails, paused: true } : liveStats,
    )
  })
  await prepareStream(torrent, 0)
  expect(resumed).toBe(true)
})

it('sends draft priorities with the first download request and persists them', async () => {
  const torrent = row()
  const adds: URL[] = []
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (init.method === 'POST' && url.pathname === '/torrents') {
      adds.push(url)
      return json(movieDetails)
    }
    return json(liveStats)
  })
  const updated = await downloadFiles(torrent, [0, 2], {
    priorities: [
      { index: 2, priority: 'high' },
      { index: 0, priority: 'low' },
    ],
  })
  expect(adds).toHaveLength(1)
  expect(adds[0]!.searchParams.get('first')).toBe('2')
  expect(adds[0]!.searchParams.get('low')).toBe('0')
  expect(updated).toMatchObject({
    firstFiles: [2],
    lowFiles: [0],
    retention: 'keep',
  })
})

it.each([undefined, []])(
  'preserves saved priorities without overrides (%s)',
  async (priorities) => {
    const torrent = row({
      selectedFiles: [0, 2],
      firstFiles: [2],
      lowFiles: [0],
    })
    fetchMock.mockImplementation(async (input, init = {}) => {
      const url = new URL(String(input))
      if (init.method === 'POST' && url.pathname === '/torrents') {
        expect(url.searchParams.get('first')).toBe('2')
        expect(url.searchParams.get('low')).toBe('0')
        return json(movieDetails)
      }
      return json(liveStats)
    })
    expect(await downloadFiles(torrent, [0, 2], { priorities })).toMatchObject({
      firstFiles: [2],
      lowFiles: [0],
    })
  },
)

it('clears an explicit medium override and retains priorities of other selected files', async () => {
  const torrent = row({
    selectedFiles: [0, 2],
    firstFiles: [2],
    lowFiles: [0],
  })
  fetchMock.mockImplementation(async (input, init = {}) => {
    const url = new URL(String(input))
    if (init.method === 'POST' && url.pathname === '/torrents') {
      expect(url.searchParams.get('first')).toBe('2')
      expect(url.searchParams.has('low')).toBe(false)
      return json(movieDetails)
    }
    return json(liveStats)
  })
  expect(
    await downloadFiles(torrent, [0, 2], {
      priorities: [{ index: 0, priority: 'medium' }],
    }),
  ).toMatchObject({ firstFiles: [2], lowFiles: null })
})

it('leaves saved selection and priorities intact when the download request fails', async () => {
  const torrent = row({ selectedFiles: [0], firstFiles: [0] })
  fetchMock.mockImplementation(async () =>
    json({ kind: 'unavailable', message: 'failure' }, 503),
  )
  await expect(
    downloadFiles(torrent, [0, 2], {
      priorities: [
        { index: 2, priority: 'high' },
        { index: 0, priority: 'low' },
      ],
    }),
  ).rejects.toThrow()
  expect(getTorrent(torrent.id)).toMatchObject({
    selectedFiles: [0],
    firstFiles: [0],
    lowFiles: null,
  })
})

it.each(['user', 'storage'] as const)(
  'preserves %s pause while removing a replaced file, including engine add and priorities',
  async (pauseReason) => {
    const torrent = row({
      inEngine: true,
      retention: 'keep',
      selectedFiles: [0, 2],
      firstFiles: [2],
      lowFiles: [0],
      pauseReason,
    })
    const requests: URL[] = []
    fetchMock.mockImplementation(async (input, init = {}) => {
      const url = new URL(String(input))
      requests.push(url)
      if (init.method === 'POST' && url.pathname === '/torrents')
        return json({ ...movieDetails, paused: true })
      return json(liveStats)
    })
    const result = await downloadFiles(torrent, [0], { origin: 'preserve' })
    expect(result).toMatchObject({
      pauseReason,
      selectedFiles: [0],
      firstFiles: null,
      lowFiles: [0],
      retention: 'keep',
      origin: torrent.origin,
    })
    const add = requests.find(url => url.pathname === '/torrents')!
    expect(add.searchParams.get('paused')).toBe('true')
    expect(requests.some(url => url.pathname.endsWith('/resume'))).toBe(
      false,
    )
  },
)

it.each(['manual', 'follow'] as const)(
  'explicit %s download still resumes a user pause',
  async (origin) => {
    const torrent = row({
      inEngine: true,
      pauseReason: 'user',
      retention: 'keep',
    })
    const requests: URL[] = []
    fetchMock.mockImplementation(async (input, init = {}) => {
      const url = new URL(String(input))
      requests.push(url)
      if (init.method === 'POST' && url.pathname === '/torrents')
        return json({ ...movieDetails, paused: true })
      if (url.pathname.endsWith('/resume'))
        return new Response(null, { status: 204 })
      return json(liveStats)
    })
    expect(await downloadFiles(torrent, [0], { origin })).toMatchObject({
      pauseReason: null,
    })
    expect(
      requests
        .find(url => url.pathname === '/torrents')!
        .searchParams.get('paused'),
    ).not.toBe('true')
    expect(requests.some(url => url.pathname.endsWith('/resume'))).toBe(true)
  },
)

it('deduplicates only an identical private tracker account and preserves its original minimum', async () => {
  const policy = {
    id: 'first',
    name: 'Synthetic Source',
    isPrivate: true,
    minSeedRatio: 1,
    minSeedTimeMinutes: null,
    seedCriteriaMode: 'and' as const,
  }
  inspection = {
    ...movieDetails,
    primaryTrackerHost: 'tracker.example',
    trackerFingerprint: 'a'.repeat(64),
  }
  const bytes = sampleTorrentFile()
  const [a, b] = await Promise.all([
    addTorrentFile(bytes, 'search', policy),
    addTorrentFile(bytes, 'search', { ...policy, minSeedRatio: 2 }),
  ])
  expect(a.torrent.id).toBe(b.torrent.id)
  expect([a.created, b.created].filter(Boolean)).toHaveLength(1)
  const original = a.created ? a.torrent : b.torrent
  expect(original).toMatchObject({
    isPrivate: true,
    fullDownload: true,
    sourceIndexerId: policy.id,
  })
  expect(getTorrent(original.id)?.seedObligations).toEqual(
    original.seedObligations,
  )
  await expect(addTorrentFile(bytes)).rejects.toBeInstanceOf(
    TorrentSessionConflictError,
  )
  inspection = { ...inspection, trackerFingerprint: 'b'.repeat(64) }
  await expect(addTorrentFile(bytes, 'search', policy)).rejects.toBeInstanceOf(
    TorrentSessionConflictError,
  )
})

it('backfills a legacy private restore before admission and retains an independent user pause', async () => {
  const legacy = Buffer.from('d4:infod7:privatei1eee')
  const automatic = row({ torrentFile: legacy, inEngine: true })
  const user = row({
    infoHash: 'd'.repeat(40),
    torrentFile: legacy,
    inEngine: true,
    downloadDir: '/restored',
  })
  inspection = {
    ...movieDetails,
    isPrivate: true,
    primaryTrackerHost: 'tracker.example',
    trackerFingerprint: 'a'.repeat(64),
  }
  const inventory = [automatic, user].map(torrent => ({
    infoHash: torrent.infoHash,
    dir: '/restored',
    state: 'active',
    conflictingHashes: [],
    isPrivate: true,
    awaitingAdmission: true,
    paused: torrent.id === automatic.id ? true : undefined,
    userPaused: torrent.id === user.id,
    startAnnounceState: 'attempted',
  }))
  let available = false
  vi.mocked(admitTorrentSpace).mockImplementation(
    async ({ torrent }, start) => {
      expect(torrent).toMatchObject({
        isPrivate: true,
        fullDownload: true,
        startAnnounceState: 'attempted',
      })
      if (!available)
        throw new Error('full payload does not fit')
      return start(torrentDir(torrent))
    },
  )
  const starts: URL[] = []
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/torrents/storage')
      return json(inventory)
    starts.push(url)
    return new Response(null, { status: 204 })
  })
  await reconcileEngineStorage()
  expect(starts).toHaveLength(0)
  expect(getTorrent(automatic.id)?.seedObligations?.[0]).toMatchObject({
    unknown: true,
  })
  expect(getTorrent(user.id)?.pauseReason).toBe('user')
  available = true
  await reconcileEngineStorage()
  expect(starts.map(url => url.pathname + url.search)).toEqual([
    `/torrents/${automatic.infoHash}/resume?admitted=true`,
  ])
})

it('replaces a rejected private torrent on the same tracker host and rejects unsafe replacements', async () => {
  const policy = {
    id: 'idx-private-replace',
    name: 'Synthetic Source',
    isPrivate: true,
    minSeedRatio: 1,
    minSeedTimeMinutes: null,
    seedCriteriaMode: 'and' as const,
  }
  inspection = {
    ...movieDetails,
    isPrivate: true,
    primaryTrackerHost: 'tracker.example',
    trackerFingerprint: 'a'.repeat(64),
  }
  const initialBytes = sampleTorrentFile()
  const refreshedBytes = Buffer.from(
    'd8:announce27:https://tracker.example/new4:infod7:privatei1eee',
  )
  const { torrent: created } = await addTorrentFile(
    initialBytes,
    'search',
    policy,
  )

  // Healthy private session with another fingerprint is still rejected.
  inspection = { ...inspection, trackerFingerprint: 'b'.repeat(64) }
  await expect(
    addTorrentFile(refreshedBytes, 'search', policy),
  ).rejects.toBeInstanceOf(TorrentSessionConflictError)

  // Put torrent in engine with a live rejected error while DB has no error yet.
  const { eq } = await import('drizzle-orm')
  getDb()
    .update(torrents)
    .set({ inEngine: true, trackerErrorCode: null, downloadDir: '/downloads' })
    .where(eq(torrents.id, created.id))
    .run()

  const calls: Array<{ method: string, path: string }> = []
  let statsErrorCode: string | undefined = 'rejected'
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    calls.push({ method: init?.method ?? 'GET', path: url.pathname })
    if (url.pathname === `/torrents/${created.infoHash}/stats`) {
      return json({
        ...liveStats,
        infoHash: created.infoHash,
        isPrivate: true,
        trackerErrorCode: statsErrorCode,
      })
    }
    if (url.pathname === '/torrents') {
      return json({
        ...inspection,
        dir: '/downloads',
        isPrivate: true,
        fullDownload: true,
        awaitingAdmission: false,
      })
    }
    return new Response(null, { status: 404 })
  })

  // Different tracker host must stay rejected even when trackerErrorCode is rejected.
  inspection = {
    ...inspection,
    primaryTrackerHost: 'other.example',
    trackerFingerprint: 'c'.repeat(64),
  }
  await expect(
    addTorrentFile(refreshedBytes, 'search', policy),
  ).rejects.toBeInstanceOf(TorrentSessionConflictError)

  // Transient transport error must stay rejected.
  statsErrorCode = 'network_error'
  inspection = {
    ...inspection,
    primaryTrackerHost: 'tracker.example',
    trackerFingerprint: 'b'.repeat(64),
  }
  await expect(
    addTorrentFile(refreshedBytes, 'search', policy),
  ).rejects.toBeInstanceOf(TorrentSessionConflictError)

  // Rejected error on same host refreshes both engine and DB.
  statsErrorCode = 'rejected'
  const replaced = await addTorrentFile(refreshedBytes, 'search', policy)
  expect(replaced.created).toBe(false)
  expect(replaced.torrent.id).toBe(created.id)
  expect(replaced.torrent.trackerFingerprint).toBe('b'.repeat(64))
  expect(replaced.torrent.trackerErrorCode).toBeNull()
  expect(
    Buffer.from(replaced.torrent.torrentFile!).equals(refreshedBytes),
  ).toBe(true)
  expect(
    calls.some(call => call.method === 'POST' && call.path === '/torrents'),
  ).toBe(true)
})

it('guards private replacement when engine is down, DB error is stale, or admission is pending', async () => {
  const { eq } = await import('drizzle-orm')
  const { EngineError } = await import('../engine/index.ts')
  const policy = {
    id: 'idx-private-guards',
    name: 'Synthetic Source',
    isPrivate: true,
    minSeedRatio: 1,
    minSeedTimeMinutes: null,
    seedCriteriaMode: 'and' as const,
  }
  inspection = {
    ...movieDetails,
    isPrivate: true,
    primaryTrackerHost: 'tracker.example',
    trackerFingerprint: 'a'.repeat(64),
  }
  const initialBytes = sampleTorrentFile()
  const refreshedBytes = Buffer.from(
    'd8:announce27:https://tracker.example/new4:infod7:privatei1eee',
  )
  const { torrent: created } = await addTorrentFile(
    initialBytes,
    'search',
    policy,
  )
  getDb()
    .update(torrents)
    .set({
      inEngine: true,
      trackerErrorCode: 'rejected',
      downloadDir: '/downloads',
    })
    .where(eq(torrents.id, created.id))
    .run()

  inspection = { ...inspection, trackerFingerprint: 'b'.repeat(64) }

  // 1. Engine down must throw unavailable without modifying DB.
  setEngineDown('stopped')
  await expect(
    addTorrentFile(refreshedBytes, 'search', policy),
  ).rejects.toSatisfy(
    err => err instanceof EngineError && err.kind === 'unavailable',
  )
  expect(getTorrent(created.id)?.trackerFingerprint).toBe('a'.repeat(64))
  expect(getTorrent(created.id)?.trackerErrorCode).toBe('rejected')

  // 2. Stale DB error must not override a healthy live torrent.
  setEngineReady('http://127.0.0.1:4000')
  let awaitingAdmission = false
  let liveError: string | undefined
  const postQueries: string[] = []
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname === `/torrents/${created.infoHash}/stats`) {
      return json({
        ...liveStats,
        infoHash: created.infoHash,
        isPrivate: true,
        paused: awaitingAdmission,
        awaitingAdmission,
        trackerErrorCode: liveError,
      })
    }
    if (url.pathname === '/torrents' && init?.method === 'POST') {
      postQueries.push(url.search)
      return json({
        ...inspection,
        dir: '/downloads',
        isPrivate: true,
        fullDownload: true,
        awaitingAdmission,
      })
    }
    return new Response(null, { status: 404 })
  })
  await expect(
    addTorrentFile(refreshedBytes, 'search', policy),
  ).rejects.toBeInstanceOf(TorrentSessionConflictError)

  // 3. Pending admission must never pass admitted=true during replacement.
  liveError = 'rejected'
  awaitingAdmission = true
  await addTorrentFile(refreshedBytes, 'search', policy)
  expect(postQueries).toHaveLength(1)
  expect(postQueries[0]).not.toContain('admitted=true')
  expect(postQueries[0]).toContain('paused=true')
})

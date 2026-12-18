import { join } from 'node:path'
import { unroutedMethods, usedApiMethods } from '@torsher/demo/coverage'
import type { NotificationList } from '@torsher/api-client'
import { handle } from '@torsher/demo/router'
import { describe, expect, it, vi } from 'vitest'
import './handlers'

describe('panel demo', () => {
  it('answers every request the panel makes', async () => {
    const used = usedApiMethods(join(import.meta.dirname, '..'))

    expect(await unroutedMethods(used)).toEqual([])
  })
})

it('keeps subtitle provider credentials write-only in the settings demo', async () => {
  const request = (path: string, method = 'GET', body?: object) =>
    handle(
      new URL(`http://demo/api/settings/subtitles${path}`),
      { method, body: body && JSON.stringify(body) },
      'Unavailable',
    )
  const saved = await (
    await request('', 'PUT', { subdl: { apiKey: 'demo-key' } })
  ).json()
  expect(saved.subdl).toEqual({ configured: true })
  expect(await (await request('/subdl/test', 'POST')).json()).toEqual({
    kind: 'ready',
    remainingDownloads: 12,
  })
  const read = await (await request('')).json()
  expect(read.subdl).toEqual({
    configured: true,
    connection: { kind: 'ready', remainingDownloads: 12 },
  })
  expect(JSON.stringify(read)).not.toContain('demo-key')
  expect(
    await (await request('', 'PUT', { subdl: { disconnect: true } })).json(),
  ).toMatchObject({ subdl: { configured: false } })
})

async function notifications(query = ''): Promise<NotificationList> {
  const response = await handle(
    new URL(`http://demo/api/notifications${query}`),
    { method: 'GET' },
    'Unavailable',
  )

  return response.json()
}

describe('notification history demo', () => {
  it('filters before pagination and keeps the unread count global', async () => {
    const all = await notifications('?limit=100')
    const first = await notifications('?group=downloads&limit=1')
    const second = await notifications(
      `?group=downloads&limit=1&before=${first.nextCursor}`,
    )

    expect(first.items).toHaveLength(1)
    expect(second.items).toHaveLength(1)
    expect(first.items[0]!.id).not.toBe(second.items[0]!.id)
    expect(
      [...first.items, ...second.items].every(
        item => item.kind === 'download_completed',
      ),
    ).toBe(true)
    expect(first.unread).toBe(all.unread)

    const unread = await notifications('?group=downloads&unread=1')

    expect(unread.items).toHaveLength(1)
    expect(unread.items[0]!.readAt).toBeUndefined()
    expect(unread.nextCursor).toBeUndefined()
  })

  it('places missing releases in Problems, separately from Following', async () => {
    const problems = await notifications('?group=problems')
    const follow = await notifications('?group=follow')

    expect(problems.items.some(item => item.kind === 'follow_missing')).toBe(
      true,
    )
    expect(
      follow.items.every(
        item =>
          item.kind.startsWith('follow_') && item.kind !== 'follow_missing',
      ),
    ).toBe(true)
  })
})

it.each(['showcase', 'panel'])(
  'keeps an out-of-results demo studio saved independently of found evidence in %s',
  async (surface) => {
    const request = (path: string, method = 'GET', body?: object) =>
      handle(
        new URL(`http://demo/api${path}`),
        { method, ...(body ? { body: JSON.stringify(body) } : {}) },
        'Unavailable',
      )
    const list = await (await request('/follows')).json()
    const follow = list.items[0]
    const path = `/follows/${follow.id}`
    const voices
      = surface === 'panel'
        ? `/follows/${follow.id}/voices?season=2`
        : `/titles/${follow.titleId}/follow/voices?season=2`
    const saved = await request(path, 'PATCH', {
      voicePolicy: { mode: 'only', studio: 'Demo Gamma' },
    })
    expect(saved.status).toBe(200)
    expect((await saved.json()).voicePolicy).toEqual({
      mode: 'only',
      studio: 'Demo Studio C',
    })
    const before = await (await request(voices)).json()
    expect(before.items).toContainEqual(
      expect.objectContaining({
        studio: 'Demo Studio C',
        found: false,
        saved: true,
        count: 0,
      }),
    )
    const refreshed = await (await request(`${voices}&refresh=1`)).json()
    expect(
      refreshed.items
        .filter((item: { found: boolean }) => item.found)
        .map((item: { studio: string }) => item.studio),
    ).toEqual(['Demo Studio A', 'Demo Studio B'])
    expect(refreshed.items).toContainEqual(
      expect.objectContaining({
        studio: 'Demo Studio C',
        found: false,
        saved: true,
        count: 0,
      }),
    )
    for (const studio of ['LostFilm', 'Demo Studio typo']) {
      expect(
        (
          await request(path, 'PATCH', {
            voicePolicy: { mode: 'only', studio },
          })
        ).status,
      ).toBe(400)
    }
    expect((await (await request(path)).json()).voicePolicy).toEqual({
      mode: 'only',
      studio: 'Demo Studio C',
    })
  },
)

it('preserves the manager browser address through demo imports, sync and clearing', async () => {
  const request = async (path: string, method: string, body?: object) => {
    const response = await handle(
      new URL(`http://demo/api${path}`),
      { method, ...(body ? { body: JSON.stringify(body) } : {}) },
      'Unavailable',
    )
    expect(response.status).toBe(200)
    return response.json()
  }
  const input = {
    kind: 'prowlarr',
    url: 'http://demo-manager.example:9696',
    apiKey: 'demo',
  }
  const browserUrl = 'https://demo-manager.example/base/'
  const first = await request('/indexer-managers', 'POST', {
    ...input,
    browserUrl,
  })
  const path = `/indexer-managers/${first.manager.id}`
  expect(first.manager.browserUrl).toBe(browserUrl)
  expect((await request(`${path}/sync`, 'POST')).manager.browserUrl).toBe(
    browserUrl,
  )
  expect(
    (await request('/indexer-managers', 'POST', input)).manager.browserUrl,
  ).toBe(browserUrl)
  expect(
    (await request(path, 'PATCH', { browserUrl: null })).browserUrl,
  ).toBeNull()
  expect(
    (
      await request('/indexer-managers', 'POST', {
        ...input,
        browserUrl: 'https://new.example',
      })
    ).manager.browserUrl,
  ).toBe('https://new.example')
  await request(path, 'DELETE')
})

describe('manual torrents in the demo', () => {
  const request = (path: string, method = 'GET', body?: object) =>
    handle(
      new URL(`http://demo/api${path}`),
      { method, ...(body ? { body: JSON.stringify(body) } : {}) },
      'Unavailable',
    )
  it('adds playback torrents without selecting files or changing an existing kept torrent', async () => {
    const added = await (
      await request('/torrents', 'POST', { torrentFile: 'ZGVtbw==' })
    ).json()
    expect(added.status).toBe('ready')
    expect(added.retention).toBe('cache')
    expect(
      added.files.every((file: { selected: boolean }) => !file.selected),
    ).toBe(true)
    expect(added.downloadSpeed).toBe(0)
    const videos = added.files
      .filter((file: { isVideo: boolean }) => file.isVideo)
      .map((file: { index: number }) => file.index)
    await request(`/torrents/${added.id}/download`, 'POST', { files: videos })
    const duplicate = await (
      await request('/torrents', 'POST', {
        magnet: `magnet:?xt=urn:btih:${added.infoHash}`,
      })
    ).json()
    expect(duplicate.id).toBe(added.id)
    expect(duplicate.retention).toBe('keep')
    expect(
      duplicate.files.some((file: { selected: boolean }) => file.selected),
    ).toBe(true)
  })
  it('restores a prepared update from its list and cancels without replacing the torrent', async () => {
    const all = await (await request('/torrents')).json()
    const old = all.items[0]
    const prepared = await (
      await request(`/torrents/${old.id}/updates`, 'POST', {
        torrentFile: 'ZGVtbw==',
      })
    ).json()
    expect(prepared.status).toBe('ready')
    const list = await (await request(`/torrents/${old.id}/updates`)).json()
    expect(list.items[0]).toEqual(prepared)
    const stale = await request(
      `/torrents/${old.id}/updates/${prepared.id}/confirm`,
      'POST',
      { snapshot: 'outdated' },
    )
    expect(stale.status).toBe(409)
    const cancelled = await (
      await request(`/torrents/${old.id}/updates/${prepared.id}`, 'DELETE')
    ).json()
    expect(cancelled.status).toBe('cancelled')
    const after = await (await request('/torrents')).json()
    expect(
      after.items.find((item: { id: string }) => item.id === old.id).name,
    ).toBe(old.name)
  })
  it('reports safe pending states after confirmation and does not auto-select new files', async () => {
    const all = await (await request('/torrents')).json()
    const old = all.items[1]
    const prepared = await (
      await request(`/torrents/${old.id}/updates`, 'POST', {
        torrentFile: 'ZGVtbw==',
      })
    ).json()
    const confirmed = await (
      await request(
        `/torrents/${old.id}/updates/${prepared.id}/confirm`,
        'POST',
        { snapshot: prepared.snapshot },
      )
    ).json()
    expect(confirmed.status).toBe('waiting')
    const status = await (
      await request(`/torrents/${old.id}/updates/${prepared.id}`)
    ).json()
    expect(status.status).toBe('waiting')
    const after = await (await request('/torrents')).json()
    expect(
      after.items
        .find((item: { id: string }) => item.id === old.id)
        .files.map((file: { selected: boolean }) => file.selected),
    ).toEqual(old.files.map((file: { selected: boolean }) => file.selected))
  })
})

it('completes a demo replacement with an unselected new file and inherited storage mode', async () => {
  const request = (path: string, method = 'GET', body?: object) =>
    handle(
      new URL(`http://demo/api${path}`),
      { method, ...(body ? { body: JSON.stringify(body) } : {}) },
      'Unavailable',
    )
  vi.useFakeTimers()
  try {
    const old = await (
      await request('/torrents', 'POST', { torrentFile: 'ZGVtbw==' })
    ).json()
    const update = await (
      await request(`/torrents/${old.id}/updates`, 'POST', {
        torrentFile: 'ZGVtbw==',
      })
    ).json()
    await request(`/torrents/${old.id}/updates/${update.id}/confirm`, 'POST', {
      snapshot: update.snapshot,
    })
    vi.advanceTimersByTime(7000)
    const done = await (
      await request(`/torrents/${old.id}/updates/${update.id}`)
    ).json()
    expect(done.status).toBe('done')
    const all = await (await request('/torrents')).json()
    const next = all.items.find(
      (item: { id: string }) => item.id === done.torrentId,
    )
    expect(next.id).not.toBe(old.id)
    expect(next.retention).toBe(old.retention)
    expect(next.files).toHaveLength(old.files.length + 1)
    expect(next.files.at(-1).selected).toBe(false)
    expect(next.files.at(-1).downloaded).toBe(0)
    expect(
      (await request(`/torrents/${old.id}/updates/${update.id}`, 'DELETE'))
        .status,
    ).toBe(409)
  }
  finally {
    vi.useRealTimers()
  }
})

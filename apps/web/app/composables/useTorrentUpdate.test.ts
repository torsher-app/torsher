import type { TorrentUpdate } from '@torsher/api-client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useTorrentUpdate } from './useTorrentUpdate'

const ready: TorrentUpdate = {
  id: 'update',
  oldTorrentId: 'old',
  nextTorrentId: 'next',
  torrentId: null,
  status: 'ready',
  snapshot: 'reviewed',
  reason: null,
  summary: {
    added: ['Episode 3.mkv'],
    removed: [],
    changed: [],
    carried: 2,
    downloadBytes: 100,
  },
}
function setup() {
  const api = {
    list: vi.fn(async () => ({ items: [] as TorrentUpdate[] })),
    get: vi.fn(async () => ready),
    prepare: vi.fn(async () => ready),
    confirm: vi.fn(async () => ({ ...ready, status: 'waiting' as const })),
    cancel: vi.fn(async () => ({ ...ready, status: 'cancelled' as const })),
  }
  return { api, state: useTorrentUpdate(api) }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())
it('recovers the existing pending operation without preparing a duplicate', async () => {
  const { api, state } = setup()
  api.list.mockResolvedValue({ items: [{ ...ready, status: 'waiting' }] })
  await state.load('old')
  expect(state.operation.value?.status).toBe('waiting')
  await vi.advanceTimersByTimeAsync(2000)
  expect(api.get).toHaveBeenCalledWith('old', 'update')
  expect(api.prepare).not.toHaveBeenCalled()
  state.stop()
})
it('confirms only the reviewed snapshot and refuses cancellation past commit', async () => {
  const { api, state } = setup()
  await state.load('old')
  await state.prepare({ magnet: 'demo' })
  await state.confirm()
  expect(api.confirm).toHaveBeenCalledWith('old', 'update', 'reviewed')
  api.get.mockResolvedValue({ ...ready, status: 'committing' })
  await state.retry()
  await state.cancel()
  await state.confirm()
  expect(api.cancel).not.toHaveBeenCalled()
  expect(api.confirm).toHaveBeenCalledTimes(1)
  state.stop()
})
it('re-reads a failed cancellation instead of claiming the old torrent is restored', async () => {
  const { api, state } = setup()
  await state.load('old')
  await state.prepare({ magnet: 'demo' })
  api.cancel.mockRejectedValueOnce(new Error('conflict'))
  api.get.mockResolvedValue({ ...ready, status: 'committing' })
  await state.cancel()
  expect(state.operation.value?.status).toBe('committing')
  expect(state.error.value).toBe(true)
  state.stop()
})
it('ignores a late response after closing and reopening another torrent', async () => {
  const { api, state } = setup()
  let finish!: (value: TorrentUpdate) => void
  api.prepare.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  await state.load('old')
  const pending = state.prepare({ magnet: 'demo' })
  state.stop()
  await state.load('other')
  finish(ready)
  await pending
  expect(state.operation.value).toBeUndefined()
  expect(state.busy.value).toBe(false)
  state.stop()
})
it('supports retry after a failed discovery without mutating an unknown operation', async () => {
  const { api, state } = setup()
  api.list.mockRejectedValueOnce(new Error('offline'))
  await state.load('old')
  expect(state.error.value).toBe(true)
  await state.confirm()
  await state.cancel()
  expect(api.confirm).not.toHaveBeenCalled()
  expect(api.cancel).not.toHaveBeenCalled()
  await state.retry()
  expect(state.error.value).toBe(false)
  state.stop()
})

it('re-reads the summary after a failed confirm and submits only the new reviewed snapshot', async () => {
  const { api, state } = setup()
  await state.load('old')
  await state.prepare({ magnet: 'demo' })
  api.confirm.mockRejectedValueOnce(new Error('snapshot_changed'))
  api.get.mockResolvedValue({
    ...ready,
    snapshot: 'new-snapshot',
    summary: { ...ready.summary!, added: ['New episode.mkv'] },
  })
  await state.confirm()
  expect(state.operation.value?.snapshot).toBe('new-snapshot')
  expect(state.error.value).toBe(true)
  await state.retry()
  await state.confirm()
  expect(api.confirm).toHaveBeenLastCalledWith('old', 'update', 'new-snapshot')
  state.stop()
})

it('does not regress a committing status when an earlier status retry returns late', async () => {
  const { api, state } = setup()
  await state.load('old')
  await state.prepare({ magnet: 'demo' })
  const earlier = Promise.withResolvers<TorrentUpdate>()
  api.get.mockImplementationOnce(() => earlier.promise)
  const pending = state.retry()
  api.get.mockResolvedValueOnce({ ...ready, status: 'committing' })
  await state.retry()
  earlier.resolve({ ...ready, status: 'preparing' })
  await pending
  expect(state.operation.value?.status).toBe('committing')
  await state.cancel()
  expect(api.cancel).not.toHaveBeenCalled()
  state.stop()
})

it('allows a fresh draft after reopening a completed unchanged result', async () => {
  const { api, state } = setup()
  api.list.mockResolvedValue({ items: [{ ...ready, status: 'unchanged' }] })
  await state.load('old')
  expect(state.operation.value).toBeUndefined()
  await state.prepare({ magnet: 'another-version' })
  expect(api.prepare).toHaveBeenCalledWith('old', {
    magnet: 'another-version',
  })
  state.stop()
})
it('restores a blocked draft for correction without confirming it', async () => {
  const { api, state } = setup()
  api.list.mockResolvedValue({
    items: [{ ...ready, status: 'blocked', reason: 'different_release' }],
  })
  await state.load('old')
  expect(state.operation.value?.status).toBe('blocked')
  await state.confirm()
  expect(api.confirm).not.toHaveBeenCalled()
  await state.cancel()
  expect(state.operation.value?.status).toBe('cancelled')
  state.stop()
})

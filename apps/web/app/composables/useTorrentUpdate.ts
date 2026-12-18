import type {
  CreateTorrentInput,
  TorrentUpdate,
  TorrentUpdateList,
} from '@torsher/api-client'
import { ref, shallowRef } from 'vue'
import { updateCanCancel, updateIsTerminal } from '../lib/torrentUpdate'

interface UpdateApi {
  list: (id: string) => Promise<TorrentUpdateList>
  get: (id: string, updateId: string) => Promise<TorrentUpdate>
  prepare: (id: string, body: CreateTorrentInput) => Promise<TorrentUpdate>
  confirm: (
    id: string,
    updateId: string,
    snapshot: string,
  ) => Promise<TorrentUpdate>
  cancel: (id: string, updateId: string) => Promise<TorrentUpdate>
}

/** The server owns the durable operation. Closing only stops observing it. */
export function useTorrentUpdate(api: UpdateApi) {
  const operation = shallowRef<TorrentUpdate>()
  const busy = ref(false)
  const error = ref(false)
  const loading = ref(false)
  let torrentId: string | undefined
  let generation = 0
  let readSequence = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  function stop() {
    generation++
    clearTimeout(timer)
    busy.value = false
    loading.value = false
  }
  function accept(value: TorrentUpdate) {
    operation.value = value
    clearTimeout(timer)
    if (!updateIsTerminal(value.status)) {
      const run = generation
      timer = setTimeout(() => {
        if (run === generation)
          void refresh()
      }, 2000)
    }
  }
  async function refresh() {
    if (!torrentId)
      return
    const run = generation
    const id = torrentId
    const read = ++readSequence
    try {
      const result = operation.value
        ? await api.get(id, operation.value.id)
        : await api
            .list(id)
            .then(list =>
              list.items.find(
                item =>
                  !updateIsTerminal(item.status) || item.status === 'blocked',
              ),
            )
      if (run !== generation || read !== readSequence)
        return
      error.value = false
      if (result)
        accept(result)
    }
    catch {
      if (run === generation && read === readSequence)
        error.value = true
    }
  }
  async function load(id: string) {
    stop()
    torrentId = id
    operation.value = undefined
    error.value = false
    loading.value = true
    const run = generation
    try {
      await refresh()
    }
    finally {
      if (run === generation)
        loading.value = false
    }
  }
  async function request(runRequest: (id: string) => Promise<TorrentUpdate>) {
    if (!torrentId || busy.value || loading.value)
      return
    const run = ++generation
    busy.value = true
    error.value = false
    clearTimeout(timer)
    try {
      const value = await runRequest(torrentId)
      if (run === generation) {
        accept(value)
      }
    }
    catch {
      if (run === generation) {
        // A lost response may already have changed the server state. Re-read
        // before offering confirm/cancel again, including commit conflicts.
        await refresh()
        if (run === generation) {
          error.value = true
        }
      }
    }
    finally {
      if (run === generation)
        busy.value = false
    }
  }
  function prepare(body: CreateTorrentInput) {
    return request(id => api.prepare(id, body))
  }
  function confirm() {
    const value = operation.value
    if (value?.status !== 'ready' || !value.snapshot)
      return
    const snapshot = value.snapshot
    return request(id => api.confirm(id, value.id, snapshot))
  }
  function cancel() {
    const value = operation.value
    if (!value || !updateCanCancel(value.status))
      return
    return request(id => api.cancel(id, value.id))
  }
  return {
    operation,
    busy,
    loading,
    error,
    load,
    prepare,
    confirm,
    cancel,
    retry: refresh,
    stop,
  }
}

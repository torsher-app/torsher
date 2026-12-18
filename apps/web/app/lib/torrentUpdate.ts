import type { TorrentUpdate } from '@torsher/api-client'

/** Only the server decides when the durable operation crosses commit. */
export function updateCanCancel(status: TorrentUpdate['status']) {
  return [
    'resolving',
    'ready',
    'unchanged',
    'blocked',
    'waiting',
    'preparing',
  ].includes(status)
}

export function updateIsTerminal(status: TorrentUpdate['status']) {
  return ['done', 'cancelled', 'unchanged', 'blocked'].includes(status)
}

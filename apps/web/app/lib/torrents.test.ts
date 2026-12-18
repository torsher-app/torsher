import type { Torrent } from '@torsher/api-client'
import { expect, it } from 'vitest'
import { addedTorrentAction } from './torrents'

const video: Torrent['files'][number] = {
  index: 3,
  path: 'Demo movie.mkv',
  size: 100,
  downloaded: 0,
  isVideo: true,
  selected: false,
  inLibrary: false,
  priority: 'medium',
  downloadingFirst: false,
}
it.each(['ready', 'resolving'] as const)(
  'keeps a playback addition unselected when metadata is %s',
  (status) => {
    expect(
      addedTorrentAction(
        { status, files: status === 'ready' ? [video] : [] },
        false,
        'watch',
      ),
    ).toEqual({ kind: 'open', preselect: false })
  },
)
it('preserves the one-video download shortcut for the default mode', () => {
  expect(
    addedTorrentAction({ status: 'ready', files: [video] }, false, 'download'),
  ).toEqual({ kind: 'download', files: [3] })
})
it.each(['download', 'watch'] as const)(
  'never overwrites an existing torrent through the %s duplicate flow',
  (mode) => {
    expect(
      addedTorrentAction({ status: 'ready', files: [video] }, true, mode),
    ).toEqual({ kind: 'open', preselect: false })
  },
)
it('preselects a download pack only until the owner confirms the file selection', () => {
  expect(
    addedTorrentAction(
      { status: 'ready', files: [video, { ...video, index: 5 }] },
      false,
      'download',
    ),
  ).toEqual({ kind: 'open', preselect: true })
})

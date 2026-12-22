import type { Torrent } from '@torsher/api-client'
import type { Component } from 'vue'
import type { BadgeVariants } from '@/components/ui/badge'
import type { StatusTone } from '~/lib/indexerStatus'
import {
  ArrowDownToLineIcon,
  ArrowUpIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CirclePauseIcon,
  CircleXIcon,
  ClockIcon,
  HardDriveIcon,
  ListEndIcon,
  Loader2Icon,
  PlayIcon,
} from '@lucide/vue'

export type DownloadStatus
  = | 'resolving'
    | 'failed'
    | 'watching'
    | 'queued'
    | 'downloading'
    | 'stalled'
    | 'trackerError'
    | 'paused'
    | 'pausedStorage'
    | 'seeding'
    | 'complete'
    | 'partial'
    | 'idle'

export type DownloadGroup
  = 'attention' | 'active' | 'paused' | 'seeding' | 'complete' | 'idle'

export interface DownloadView {
  status: DownloadStatus
  tone: StatusTone
  icon: Component
  badge: NonNullable<BadgeVariants['variant']>
  group: DownloadGroup
  /** Не качается по причине, которую владелец должен увидеть */
  attention: boolean
  /** Прогресс показываем янтарём, у скачанного — цветом успеха */
  progressTone: 'brand' | 'success' | 'muted'
}

type ViewTorrent = Pick<
  Torrent,
  'status' | 'state' | 'streaming' | 'pauseReason' | 'progress' | 'seeding'
> & {
  seedObligation?: Pick<
    NonNullable<Torrent['seedObligation']>,
    'trackerErrorCode'
  > | null
}

/**
 * Одно место, где состояние раздачи превращается в статус строки, иконку,
 * бейдж и группу. Метаданные важнее движка: без списка файлов раздача
 * ничего не качает. Пауза из-за места — проблема, пауза владельца — нет.
 * Без выбранных файлов полоса — доля на диске, она приглушена: целиком
 * ничего не качается.
 */
export function downloadViewOf(torrent: ViewTorrent): DownloadView {
  const view = stateViewOf(torrent)

  return torrent.progress.wanted > 0
    ? view
    : { ...view, progressTone: 'muted' }
}

function stateViewOf(torrent: ViewTorrent): DownloadView {
  if (torrent.status === 'resolving')
    return view('resolving', 'info', Loader2Icon, 'info', 'active')

  if (torrent.status === 'failed') {
    return view(
      'failed',
      'destructive',
      CircleXIcon,
      'destructive',
      'attention',
      true,
    )
  }

  if (torrent.state === 'paused') {
    return torrent.pauseReason === 'storage'
      ? view(
          'pausedStorage',
          'warning',
          HardDriveIcon,
          'warning',
          'attention',
          true,
        )
      : view(
          'paused',
          'muted',
          CirclePauseIcon,
          'outline',
          'paused',
          false,
          'muted',
        )
  }

  if (
    torrent.streaming
    && ['downloading', 'stalled', 'partial'].includes(torrent.state)
  ) {
    return view('watching', 'info', PlayIcon, 'info', 'active')
  }

  switch (torrent.state) {
    case 'queued':
      return view('queued', 'muted', ListEndIcon, 'outline', 'active')
    case 'downloading':
      return view('downloading', 'info', ArrowDownToLineIcon, 'info', 'active')
    case 'stalled': {
      const code = torrent.seedObligation?.trackerErrorCode
      if (code && code !== 'storage') {
        return view(
          'trackerError',
          'destructive',
          CircleAlertIcon,
          'destructive',
          'attention',
          true,
        )
      }
      return view('stalled', 'warning', ClockIcon, 'warning', 'active')
    }
    case 'seeding':
      return view(
        'seeding',
        'success',
        ArrowUpIcon,
        'success',
        'seeding',
        false,
        'success',
      )
    case 'complete':
      return view(
        'complete',
        'success',
        CircleCheckIcon,
        'success',
        'complete',
        false,
        'success',
      )
    // Просмотренное в кэше движок раздаёт, пока правило не остановило:
    // такая раздача отдаёт, хотя ничего не качает
    case 'partial':
      return view(
        'partial',
        'muted',
        CircleDashedIcon,
        'outline',
        torrent.seeding.stopped === null ? 'seeding' : 'idle',
        false,
        'muted',
      )
    default:
      return view(
        'idle',
        'muted',
        CircleDashedIcon,
        'outline',
        'idle',
        false,
        'muted',
      )
  }
}

function view(
  status: DownloadStatus,
  tone: StatusTone,
  icon: Component,
  badge: DownloadView['badge'],
  group: DownloadGroup,
  attention = false,
  progressTone: DownloadView['progressTone'] = 'brand',
): DownloadView {
  return { status, tone, icon, badge, group, attention, progressTone }
}

/** Файлы, которые качаются целиком, и их размер */
export function selectionOf(torrent: Pick<Torrent, 'files'>) {
  const files = torrent.files.filter(file => file.selected)

  return { files, size: files.reduce((sum, file) => sum + file.size, 0) }
}

/** Доля скачанного из выбранного; без выбора — по всему размеру */
export function progressOf(
  torrent: Pick<Torrent, 'progress' | 'sizeOnDisk' | 'totalSize'>,
) {
  const { downloaded, wanted } = torrent.progress

  if (wanted > 0)
    return Math.min(1, downloaded / wanted)

  return torrent.totalSize > 0
    ? Math.min(1, torrent.sizeOnDisk / torrent.totalSize)
    : 0
}

/** Секунд до конца при текущей скорости; не качается — `null` */
export function etaSeconds(
  torrent: Pick<Torrent, 'progress' | 'downloadSpeed'>,
) {
  const left = torrent.progress.wanted - torrent.progress.downloaded

  if (left <= 0 || torrent.downloadSpeed <= 0)
    return null

  return Math.round(left / torrent.downloadSpeed)
}

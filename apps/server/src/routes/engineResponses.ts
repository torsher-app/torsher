import { logFor, throttleLog } from '../services/logs/index.ts'
import { engineRequestOperations } from '../services/storage/logDiagnostics.ts'
import type { FastifyReply } from 'fastify'
import type { Torrent } from '../db/schema.ts'
import type { EngineTorrentState } from '../services/engine/index.ts'
import type { TorrentSettings } from '../services/torrents/settings.ts'
import { EngineError } from '../services/engine/index.ts'
import { isStreaming } from '../services/storage/index.ts'
import {
  evaluateSeedObligation,
  seedingOf,
} from '../services/torrents/seeding.ts'
import { getTorrentSettings } from '../services/torrents/settings.ts'
import {
  downloadStateOf,
  InsufficientStorageError,
  isVideoFile,
  TorrentObligationError,
  TorrentSessionConflictError,
} from '../services/torrents/index.ts'

/**
 * Ошибка движка → статус: недоступен — 503 с видом причины для текста клиента,
 * отклонил запрос — 400, не дождались — 504, раздача переезжает в другую
 * папку — 409, ответил ошибкой — 502.
 */
export function sendEngineError(
  reply: FastifyReply,
  err: unknown,
  torrent?: Pick<Torrent, 'id' | 'infoHash'>,
) {
  if (err instanceof TorrentObligationError)
    return reply.code(409).send({ message: err.message })
  if (err instanceof TorrentSessionConflictError) {
    return reply
      .code(409)
      .send({ message: err.message, kind: 'torrent_session_conflict' })
  }
  if (err instanceof InsufficientStorageError) {
    return reply.code(507).send({ message: err.message, ...err.shortage })
  }

  if (!(err instanceof EngineError))
    throw err

  const schema = reply.request.routeOptions.schema as
    { operationId?: unknown } | undefined
  const operation
    = engineRequestOperations.safeParse(schema?.operationId).data ?? 'unknown'
  if (
    throttleLog(
      `engine-request:${operation}:${err.kind}:${torrent?.id ?? ''}`,
      60_000,
    )
  ) {
    const fields = {
      event: 'engine.request_failed',
      origin: 'server',
      operation,
      errorKind: err.kind,
      ...(err.status === undefined ? {} : { status: err.status }),
      ...(err.unavailable ? { unavailable: err.unavailable } : {}),
      ...(torrent
        ? { torrentId: torrent.id, infoHash: torrent.infoHash.toLowerCase() }
        : {}),
      requestId: reply.request.id,
    }
    const level
      = err.kind === 'unavailable' && err.unavailable === 'starting'
        ? 'debug'
        : 'warn'
    logFor('engine')[level](fields, 'Engine request failed')
  }

  switch (err.kind) {
    case 'unavailable':
      return reply.code(503).send({
        message: err.message,
        kind: err.unavailable ?? 'starting',
      })
    case 'rejected':
      return reply.code(400).send({ message: err.message })
    case 'timeout':
      return reply.code(504).send({ message: err.message })
    case 'moving':
      return reply.code(409).send({ message: err.message })
    default:
      return reply.code(502).send({ message: err.message })
  }
}

/**
 * Причина отказа для журнала: ответ `sendEngineError` уходит клиенту, а в
 * журнале без этой записи остался бы только код статуса на debug
 */
export function engineFailureOf(
  err: unknown,
): { reason: string, fields: Record<string, string | number> } | undefined {
  if (err instanceof InsufficientStorageError) {
    const { kind, ...numbers } = err.shortage

    return {
      reason: 'not enough space',
      fields: { shortage: kind, ...numbers },
    }
  }

  if (err instanceof EngineError) {
    return {
      reason: `engine ${err.kind}`,
      fields: {
        errorKind: err.kind,
        ...(err.status === undefined ? {} : { engineStatus: err.status }),
        ...(err.unavailable ? { unavailable: err.unavailable } : {}),
      },
    }
  }

  return undefined
}

// Наружу — явно собранный объект: `.torrent` и magnet в ответ не попадают.
// `live` — раздача в движке; нет — данных на диске нет. `placed` — индексы
// файлов, которые лежат в библиотеке. Список передаёт настройки торрента
// один раз на все строки
export function toTorrentResponse(
  torrent: Torrent,
  live?: EngineTorrentState,
  placed: Set<number> = new Set(),
  settings: TorrentSettings = getTorrentSettings(),
) {
  const files = (torrent.files ?? [])
    .map((file, index) => ({ file, index }))
    .filter(({ file }) => !file.padding)
  const selected = new Set(live?.selected ?? torrent.selectedFiles ?? [])
  const first = new Set(torrent.firstFiles ?? [])
  const low = new Set(torrent.lowFiles ?? [])
  const high = new Set(live?.high ?? [])
  const streaming = isStreaming(torrent.id)
  const waiting = files.some(
    ({ file, index }) =>
      selected.has(index) && isVideoFile(file.path) && !placed.has(index),
  )

  return {
    id: torrent.id,
    infoHash: torrent.infoHash,
    name: torrent.name,
    source: torrent.source,
    status: torrent.status,
    error: torrent.error,
    files: files.map(({ file, index }) => ({
      index,
      path: file.path,
      size: file.size,
      isVideo: isVideoFile(file.path),
      downloaded: live?.fileProgress[index] ?? 0,
      selected: selected.has(index),
      priority: first.has(index)
        ? ('high' as const)
        : low.has(index)
          ? ('low' as const)
          : ('medium' as const),
      downloadingFirst: high.has(index),
      inLibrary: placed.has(index),
    })),
    totalSize: files.reduce((sum, { file }) => sum + file.size, 0),
    addedAt: torrent.addedAt.toISOString(),
    lastAccessAt: torrent.lastAccessAt?.toISOString() ?? null,
    titleId: torrent.titleId,
    matchStatus: torrent.matchStatus,
    matchSuggestion: torrent.matchSuggestion,
    retention: torrent.retention,
    isPrivate: torrent.isPrivate || live?.isPrivate === true,
    fullDownload: torrent.fullDownload || live?.fullDownload === true,
    primaryTrackerHost: torrent.primaryTrackerHost,
    seedObligation: evaluateSeedObligation(torrent, live),
    inLibrary: placed.size > 0 && !waiting,
    pauseReason: live?.paused ? (torrent.pauseReason ?? 'user') : null,
    state: downloadStateOf(live, streaming),
    streaming,
    progress: {
      downloaded: live?.wantedCompleted ?? 0,
      wanted: live?.bytesWanted ?? 0,
    },
    sizeOnDisk: live?.bytesCompleted ?? 0,
    downloadSpeed: live?.downloadSpeed ?? 0,
    uploadSpeed: live?.uploadSpeed ?? 0,
    peers: live?.peers ?? { connected: 0, found: 0, seeders: 0 },
    seeding: seedingResponse(torrent, live, settings),
  }
}

function seedingResponse(
  torrent: Torrent,
  live: EngineTorrentState | undefined,
  settings: TorrentSettings,
) {
  const { seed: _seed, ...state } = seedingOf(torrent, live, settings)

  return state
}

import { randomUUID } from 'node:crypto'
import type { FastifyReply } from 'fastify'
import type { RoomSnapshot, WatchTogetherRoom } from './room.ts'

const PULSE_INTERVAL_MS = 5000

/** Streams snapshots only after the caller has bound the request to a current member. */
export function openRoomEvents(
  reply: FastifyReply,
  room: WatchTogetherRoom,
  onClose: () => void,
  onPulse?: (pulseId: string) => void,
  connectionId?: string,
): () => void {
  const response = reply.raw
  let disposed = false
  let blocked = false
  let pending: RoomSnapshot | undefined
  let pulse: ReturnType<typeof setInterval> | undefined
  let unsubscribe: (() => void) | undefined

  function dispose() {
    if (disposed)
      return
    disposed = true
    clearInterval(pulse)
    response.off('close', dispose)
    response.off('drain', drain)
    pending = undefined
    unsubscribe?.()
    onClose()
  }

  function close() {
    if (!disposed && !response.destroyed && !response.writableEnded)
      response.destroy()
    dispose()
  }

  function write(
    event: 'snapshot' | 'pulse',
    data:
      | (RoomSnapshot & { connectionId?: string })
      | { roomEpoch: string, pulseId: string },
  ) {
    blocked = !response.write(
      `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
    )
  }

  function sendSnapshot(snapshot: RoomSnapshot) {
    if (disposed || response.destroyed || response.writableEnded)
      return
    if (blocked) {
      pending = snapshot
      return
    }
    write('snapshot', { ...snapshot, connectionId })
    if (snapshot.phase === 'closed')
      response.end()
  }

  function drain() {
    blocked = false
    const latest = pending
    pending = undefined
    if (latest)
      sendSnapshot(latest)
  }

  if (response.destroyed || response.writableEnded) {
    dispose()
    return close
  }

  reply.hijack()
  response.once('close', dispose)
  for (const [name, value] of Object.entries(reply.getHeaders())) {
    if (value !== undefined)
      response.setHeader(name, value)
  }
  response.statusCode = 200
  response.removeHeader('Content-Length')
  response.removeHeader('Content-Encoding')
  response.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store, no-transform')
  response.setHeader('X-Accel-Buffering', 'no')
  response.flushHeaders()

  pulse = setInterval(() => {
    if (blocked) {
      close()
    }
    else if (!response.destroyed && !response.writableEnded) {
      const pulseId = randomUUID()
      write('pulse', { roomEpoch: room.roomEpoch, pulseId })
      onPulse?.(pulseId)
    }
  }, PULSE_INTERVAL_MS)
  pulse.unref()

  response.on('drain', drain)
  unsubscribe = room.subscribe(sendSnapshot)
  return close
}

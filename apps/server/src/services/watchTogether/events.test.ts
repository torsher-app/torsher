import { once } from 'node:events'
import Fastify from 'fastify'
import type { FastifyReply } from 'fastify'
import { expect, it, vi } from 'vitest'
import { openRoomEvents } from './events.ts'
import { WatchTogetherRoom } from './room.ts'

async function openStream(baseUrl: string) {
  const controller = new AbortController()
  const response = await fetch(`${baseUrl}/events`, {
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(2500)]),
  })
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  async function next(expectedEvent = 'snapshot') {
    while (!buffer.includes('\n\n')) {
      const chunk = await reader.read()
      if (chunk.done)
        return null
      buffer += decoder.decode(chunk.value, { stream: true })
    }
    const end = buffer.indexOf('\n\n')
    const message = buffer.slice(0, end)
    buffer = buffer.slice(end + 2)
    const [event, data] = message.split('\n')
    expect(event).toBe(`event: ${expectedEvent}`)
    expect(data).toMatch(/^data: /)
    return JSON.parse(data!.slice('data: '.length))
  }
  return { response, next, abort: () => controller.abort() }
}

function setup() {
  const host = {
    memberId: 'host',
    profileId: 'profile',
    instanceId: 'instance',
    connectionId: 'connection',
  }
  const room = new WatchTogetherRoom({
    host,
    initialPositionSec: 8,
    durationSec: 120,
  })
  const actor = { ...host, roomEpoch: room.roomEpoch }
  const app = Fastify()
  const onClose = vi.fn()
  function seek(positionSec: number) {
    const { controlVersion } = room.snapshot()
    return room.command(actor, {
      action: 'seek',
      commandId: String(controlVersion),
      controlVersion,
      positionSec,
    })
  }
  return { room, app, seek, onClose }
}

it('flushes current snapshots over HTTP, sends a fresh snapshot after reconnect and releases the subscription', async () => {
  const { app, room, seek, onClose } = setup()
  app.get('/events', (_request, reply) => {
    reply.header('X-Test-Header', 'preserved')
    openRoomEvents(reply, room, onClose)
  })
  const baseUrl = await app.listen({ host: '127.0.0.1', port: 0 })
  const streams: Awaited<ReturnType<typeof openStream>>[] = []
  try {
    const first = await openStream(baseUrl)
    streams.push(first)
    expect(first.response.headers.get('content-type')).toContain(
      'text/event-stream',
    )
    expect(first.response.headers.get('cache-control')).toBe(
      'no-store, no-transform',
    )
    expect(first.response.headers.get('x-accel-buffering')).toBe('no')
    expect(first.response.headers.get('x-test-header')).toBe('preserved')
    expect(first.response.headers.get('content-encoding')).toBeNull()
    expect(await first.next()).toMatchObject({
      stateVersion: 0,
      phase: 'paused',
      anchorPositionSec: 8,
    })
    seek(19)
    expect(await first.next()).toMatchObject({
      stateVersion: 1,
      anchorPositionSec: 19,
    })

    first.abort()
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    seek(33)
    const reconnected = await openStream(baseUrl)
    streams.push(reconnected)
    expect(await reconnected.next()).toMatchObject({
      stateVersion: 2,
      anchorPositionSec: 33,
    })
    room.close()
    expect(await reconnected.next()).toMatchObject({
      stateVersion: 3,
      phase: 'closed',
    })
    expect(await reconnected.next()).toBeNull()
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(2))
  }
  finally {
    for (const stream of streams) stream.abort()
    await app.close()
  }
})

it('keeps only the newest queued snapshot when a write is backpressured', async () => {
  const { app, room, seek, onClose } = setup()
  let raw: FastifyReply['raw'] | undefined
  app.get('/events', (_request, reply) => {
    const response = reply.raw
    raw = response
    const write = response.write.bind(response)
    vi.spyOn(response, 'write').mockImplementationOnce((...args) => {
      write(...args)
      return false
    })
    openRoomEvents(reply, room, onClose)
  })

  const baseUrl = await app.listen({ host: '127.0.0.1', port: 0 })
  let stream: Awaited<ReturnType<typeof openStream>> | undefined
  try {
    stream = await openStream(baseUrl)
    expect(await stream.next()).toMatchObject({ stateVersion: 0 })
    seek(19)
    seek(20)
    seek(21)
    raw!.emit('drain')
    expect(await stream.next()).toMatchObject({
      stateVersion: 3,
      anchorPositionSec: 21,
    })
    room.close()
    expect(await stream.next()).toMatchObject({
      stateVersion: 4,
      phase: 'closed',
    })
  }
  finally {
    stream?.abort()
    await app.close()
  }
})

it('delivers visible pulse events independently of changing room state', async () => {
  const { app, room, onClose } = setup()
  app.get('/events', (_request, reply) => {
    openRoomEvents(reply, room, onClose)
  })
  const baseUrl = await app.listen({ host: '127.0.0.1', port: 0 })
  let stream: Awaited<ReturnType<typeof openStream>> | undefined
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  try {
    stream = await openStream(baseUrl)
    expect(await stream.next()).toMatchObject({ stateVersion: 0 })
    vi.advanceTimersByTime(5000)
    const first = await stream.next('pulse')
    expect(first).toMatchObject({
      roomEpoch: room.roomEpoch,
      pulseId: expect.any(String),
    })
    vi.advanceTimersByTime(5000)
    const next = await stream.next('pulse')
    expect(next).toMatchObject({
      roomEpoch: room.roomEpoch,
      pulseId: expect.any(String),
    })
    expect(next.pulseId).not.toBe(first.pulseId)
    expect(room.snapshot().stateVersion).toBe(0)
    stream.abort()
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce())
  }
  finally {
    stream?.abort()
    await app.close()
    vi.useRealTimers()
  }
})

it('does not subscribe or start a pulse after the response closed during authorization', async () => {
  const { app, room, onClose } = setup()
  const entered = Promise.withResolvers<void>()
  const opened = Promise.withResolvers<void>()
  const subscribe = vi.spyOn(room, 'subscribe')
  const interval = vi.spyOn(globalThis, 'setInterval')
  app.get('/events', async (_request, reply) => {
    const closed = once(reply.raw, 'close')
    entered.resolve()
    await closed

    try {
      const dispose = openRoomEvents(reply, room, onClose)
      dispose()
      dispose()
      opened.resolve()
    }
    catch (error) {
      opened.reject(error)
    }
    return reply
  })

  const baseUrl = await app.listen({ host: '127.0.0.1', port: 0 })
  const controller = new AbortController()
  try {
    const request = fetch(`${baseUrl}/events`, {
      signal: controller.signal,
    }).catch(error => error)
    await entered.promise
    controller.abort()
    await request
    await opened.promise
    expect(subscribe).not.toHaveBeenCalled()
    expect(interval.mock.calls.some(([, delay]) => delay === 5000)).toBe(false)
    expect(onClose).toHaveBeenCalledOnce()
  }
  finally {
    controller.abort()
    interval.mockRestore()
    await app.close()
  }
})

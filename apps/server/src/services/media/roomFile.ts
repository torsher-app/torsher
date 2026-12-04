import type { AddressInfo } from 'node:net'
import type { FileHandle } from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import {
  libraryProbeKey,
  libraryRevisionMatches,
} from '../library/playedSource.ts'
import { parseRange } from '../library/stream.ts'

/** One seekable revision for probe, FFmpeg restarts, and embedded-track reads. */
export class RoomFile {
  private readonly route = `/${randomUUID()}`
  private readonly server = createServer((request, response) => {
    void this.serve(request, response).catch(() => response.destroy())
  })

  private async serve(request: IncomingMessage, response: ServerResponse) {
    if (
      request.url !== this.route
      || (request.method !== 'GET' && request.method !== 'HEAD')
      || !(await this.currentRevision())
    ) {
      response.writeHead(404).end()
      return
    }

    if (response.destroyed)
      return
    const range = parseRange(request.headers.range, this.size)
    if (range === null) {
      response
        .writeHead(416, { 'Content-Range': `bytes */${this.size}` })
        .end()
      return
    }

    const { start, end } = range ?? { start: 0, end: this.size - 1 }
    response.writeHead(range ? 206 : 200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      ...(range
        ? { 'Content-Range': `bytes ${start}-${end}/${this.size}` }
        : {}),
    })
    if (request.method === 'HEAD') {
      response.end()
      return
    }

    // FileHandle.createReadStream owns the descriptor when destroyed, even
    // with autoClose disabled. Positional reads keep seek requests independent.
    const stream = this.stream(start, end)
    stream.on('error', () => response.destroy())
    response.on('close', () => stream.destroy())
    stream.pipe(response)
  }

  private file?: FileHandle
  private closed = false
  private size = 0

  readonly revision: string
  private readonly path: string
  private readonly id: string
  private readonly allowed: () => boolean

  constructor(
    path: string,
    id: string,
    revision: string,
    allowed: () => boolean,
  ) {
    this.path = path
    this.id = id
    this.revision = revision
    this.allowed = allowed
  }

  current() {
    return !this.closed && this.allowed()
  }

  async currentRevision() {
    return (
      this.current()
      && (await libraryRevisionMatches(this.path, this.id, this.revision))
      && this.current()
    )
  }

  stream(start: number, end: number) {
    return Readable.from(this.chunks(start, end))
  }

  private async* chunks(start: number, end: number) {
    const file = this.file!
    for (let position = start; position <= end && !this.closed;) {
      const buffer = Buffer.allocUnsafe(
        Math.min(256 * 1024, end - position + 1),
      )
      const { bytesRead } = await file.read(buffer, 0, buffer.length, position)
      if (!bytesRead)
        return
      position += bytesRead
      yield buffer.subarray(0, bytesRead)
    }
  }

  async prepare(signal: AbortSignal) {
    signal.throwIfAborted()
    const file = await open(
      this.path,
      constants.O_RDONLY | constants.O_NONBLOCK,
    )
    try {
      const info = await file.stat()
      signal.throwIfAborted()
      if (
        !(await this.currentRevision())
        || !info.isFile()
        || !info.size
        || libraryProbeKey(this.id, info) !== this.revision
      ) {
        throw new Error('Room source changed')
      }
      this.file = file
      this.size = info.size
      await new Promise<void>((resolve, reject) => {
        this.server.once('error', reject)
        this.server.listen({ host: '127.0.0.1', port: 0, signal }, () => {
          this.server.off('error', reject)
          resolve()
        })
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        })
      })
      this.server.unref()
      signal.throwIfAborted()
    }
    catch (error) {
      if (this.file === file)
        this.file = undefined
      await file.close()
      throw error
    }
  }

  get ready() {
    return !!this.file && this.server.listening
  }

  get url() {
    const address = this.server.address() as AddressInfo | null
    if (!address || !this.current())
      throw new Error('Room source unavailable')
    return `http://127.0.0.1:${address.port}${this.route}`
  }

  async read(start: number, end: number) {
    if (!this.file || !this.current())
      throw new Error('Room source unavailable')
    const buffer = Buffer.allocUnsafe(end - start)
    const { bytesRead } = await this.file.read(buffer, 0, buffer.length, start)
    return buffer.subarray(0, bytesRead)
  }

  async close() {
    this.closed = true
    this.server.close()
    this.server.closeAllConnections()
    const file = this.file
    this.file = undefined
    await file?.close()
  }
}

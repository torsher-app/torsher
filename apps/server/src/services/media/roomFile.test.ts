import { Buffer } from 'node:buffer'
import { mkdtemp, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { libraryProbeKey } from '../library/playedSource.ts'
import { RoomFile } from './roomFile.ts'

it('serves seekable ranges from the checked file and rejects a replaced path', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'torsher-room-file-'))
  const path = join(dir, 'first.mp4')
  const replacement = join(dir, 'next.mp4')
  const access = new AbortController()
  let input: RoomFile | undefined
  try {
    await writeFile(path, 'original')
    await writeFile(replacement, 'replaced')
    input = new RoomFile(
      path,
      'id',
      libraryProbeKey('id', await stat(path)),
      () => true,
    )
    await input.prepare(access.signal)
    const address = input.url

    const second = await fetch(address, { headers: { Range: 'bytes=3-5' } })
    expect(second.status).toBe(206)
    expect(second.headers.get('content-range')).toBe('bytes 3-5/8')
    expect(await second.text()).toBe('gin')
    const first = await fetch(address, { headers: { Range: 'bytes=0-2' } })
    expect(await first.text()).toBe('ori')

    await rename(replacement, path)
    expect(await input.currentRevision()).toBe(false)
    expect((await fetch(address)).status).toBe(404)
    const stream = input.stream(0, 7)
    const chunks: Uint8Array[] = []
    for await (const chunk of stream) chunks.push(chunk)
    expect(Buffer.concat(chunks).toString()).toBe('original')
  }
  finally {
    access.abort()
    await input?.close()
    await rm(dir, { recursive: true, force: true })
  }
})

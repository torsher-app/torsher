import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useCachedPoster } from './useCachedPoster.ts'

const path = '/api/img/w342/synthetic.jpg'
const request = vi.fn<typeof fetch>()

beforeEach(() => {
  request.mockReset()
  vi.stubGlobal('location', { origin: 'https://showcase.example' })
  vi.stubGlobal('fetch', request)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle() {
  for (let turn = 0; turn < 10; turn++) {
    await nextTick()
  }
}

it('uses only the local cache, releases the blob, and leaves a missed image blank', async () => {
  const image = new Response(null, {
    headers: { 'Content-Type': 'image/jpeg' },
  })
  vi.spyOn(image, 'blob').mockResolvedValue(new Blob(['image']))
  request
    .mockResolvedValueOnce(image)
    .mockResolvedValueOnce(new Response(null, { status: 504 }))
  const createObjectURL = vi
    .spyOn(URL, 'createObjectURL')
    .mockReturnValue('blob:local-poster')
  const revokeObjectURL = vi
    .spyOn(URL, 'revokeObjectURL')
    .mockImplementation(() => {})
  const source = ref(path)
  const scope = effectScope()
  try {
    const poster = scope.run(() => useCachedPoster(() => source.value))!
    await settle()
    expect(request).toHaveBeenCalledOnce()
    const first = request.mock.calls[0]?.[0] as Request
    expect(first).toMatchObject({
      url: 'https://showcase.example/api/img/w342/synthetic.jpg',
      mode: 'same-origin',
      cache: 'only-if-cached',
      redirect: 'error',
    })
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(poster.value).toBe('blob:local-poster')

    source.value = '/api/img/w342/missing.jpg'
    await settle()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-poster')
    expect(request).toHaveBeenCalledTimes(2)
    expect(poster.value).toBeUndefined()
  }
  finally {
    scope.stop()
  }
})

it('does not request posters from another origin', async () => {
  const scope = effectScope()
  try {
    const poster = scope.run(() =>
      useCachedPoster(() => 'https://somewhere.example/poster.jpg'),
    )!
    await settle()
    expect(request).not.toHaveBeenCalled()
    expect(poster.value).toBeUndefined()
  }
  finally {
    scope.stop()
  }
})

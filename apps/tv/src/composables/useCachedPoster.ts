import { shallowRef, watch } from 'vue'

/** A shared list only uses image bytes that this browser already cached. */
export function useCachedPoster(source: () => string | undefined) {
  const poster = shallowRef<string>()

  watch(
    source,
    async (path, _, onCleanup) => {
      poster.value = undefined
      if (!path)
        return

      const controller = new AbortController()
      let objectUrl: string | undefined
      onCleanup(() => {
        controller.abort()
        if (objectUrl)
          URL.revokeObjectURL(objectUrl)
      })

      try {
        const url = new URL(path, location.origin)
        if (url.origin !== location.origin)
          return
        const request = new Request(url, {
          cache: 'only-if-cached',
          mode: 'same-origin',
          redirect: 'error',
          signal: controller.signal,
        })
        // Older TV browsers may ignore the cache option. Leave the placeholder.
        if (request.cache !== 'only-if-cached')
          return
        const response = await fetch(request)
        if (
          !response.ok
          || !response.headers.get('content-type')?.startsWith('image/')
        ) {
          return
        }
        const blob = await response.blob()
        if (controller.signal.aborted)
          return
        objectUrl = URL.createObjectURL(blob)
        poster.value = objectUrl
      }
      catch {
        // A missed or unreadable local image leaves the standard placeholder.
      }
    },
    { immediate: true },
  )

  return poster
}

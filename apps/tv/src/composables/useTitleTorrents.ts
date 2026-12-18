import type { Ref } from 'vue'
import { computed } from 'vue'
import { session } from '../session.ts'
import { getKnownTorrents } from '../lib/knownTorrents.ts'
import { guestSession } from '../lib/guestSession.ts'
import type { KnownTarget } from '../lib/knownTorrents.ts'
import { useResource } from './useResource.ts'

export function useTitleTorrents(
  id: Ref<string>,
  target?: Ref<KnownTarget | null | undefined>,
) {
  const resource = useResource(
    computed(() =>
      id.value && !guestSession.value
        ? `${id.value}:${session.profile?.id ?? ''}:${target?.value?.season ?? ''}:${target?.value?.episode ?? ''}`
        : undefined,
    ),
    (_, signal) =>
      getKnownTorrents(id.value, target?.value ?? undefined, signal),
  )
  return {
    ...resource,
    torrents: computed(() => resource.data.value?.items ?? []),
  }
}

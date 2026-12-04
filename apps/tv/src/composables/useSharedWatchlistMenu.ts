import type { Ref } from 'vue'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { api } from '../api.ts'
import { guestSession } from '../lib/guestSession.ts'
import { isMineViewer, mineViewer } from '../lib/minePersonal.ts'
import { titleActions } from '../titleActions.ts'

const LEASE_MS = 5000
const CHECK_AFTER_MS = 2000

export function useSharedWatchlistMenu(
  active: Ref<boolean>,
  opened: () => boolean,
) {
  const profiles = shallowRef<
    Awaited<ReturnType<typeof api.mine.getSharedWatchlistProfiles>>['profiles']
  >([])
  const previewCount = ref<number>()
  const revision = ref(0)
  const visible = ref(
    typeof document === 'undefined' || document.visibilityState !== 'hidden',
  )

  function updateVisibility() {
    visible.value = document.visibilityState === 'visible'
  }

  onMounted(() => {
    if (typeof document !== 'undefined')
      document.addEventListener?.('visibilitychange', updateVisibility)
  })
  onBeforeUnmount(() => {
    if (typeof document !== 'undefined')
      document.removeEventListener?.('visibilitychange', updateVisibility)
  })

  watch(
    () => titleActions.viewer,
    () => {
      profiles.value = []
    },
    { flush: 'sync' },
  )

  watch(
    [active, () => titleActions.viewer, opened, visible, revision],
    ([enabled, , sharedOpened, pageVisible], _, onCleanup) => {
      const context = mineViewer()
      if (
        __DEMO__
        || !enabled
        || !pageVisible
        || guestSession.value
        || !context
      ) {
        return
      }

      const controller = new AbortController()
      let checkTimer = 0
      let hideTimer = 0
      let deadline = 0
      const ownQuery = { expectedProfileId: context.expectedProfileId }
      const current = () => !controller.signal.aborted && isMineViewer(context)

      function hideCount() {
        previewCount.value = undefined
        window.clearTimeout(checkTimer)
        window.clearTimeout(hideTimer)
        deadline = 0
      }

      onCleanup(() => {
        controller.abort()
        hideCount()
      })

      function renew(started: number, partnerId: string, version: string) {
        deadline = started + LEASE_MS
        window.clearTimeout(hideTimer)
        hideTimer = window.setTimeout(hideCount, deadline - performance.now())
        checkTimer = window.setTimeout(
          () => void check(partnerId, version),
          CHECK_AFTER_MS,
        )
      }

      async function check(partnerId: string, version: string) {
        const started = performance.now()
        try {
          const access = await api.mine.getSharedWatchlistAccess(
            partnerId,
            ownQuery,
            { signal: controller.signal },
          )
          if (!current())
            return
          if (!access.allowed || performance.now() >= deadline) {
            hideCount()
            return
          }
          if (access.policyVersion !== version) {
            hideCount()
            void discover()
            return
          }
          renew(started, partnerId, version)
        }
        catch {
          if (current())
            hideCount()
        }
      }

      async function discover() {
        const started = performance.now()
        try {
          const response = await api.mine.getSharedWatchlistProfiles(ownQuery, {
            signal: controller.signal,
          })
          if (!current())
            return
          profiles.value = response.profiles
          const partner = response.profiles[0]
          if (
            !sharedOpened
            && response.count !== undefined
            && response.policyVersion
            && partner
            && performance.now() < started + LEASE_MS
          ) {
            previewCount.value = response.count
            renew(started, partner.id, response.policyVersion)
          }
        }
        catch {
          // Older servers and viewers without this capability keep their normal Mine.
          if (current())
            profiles.value = []
        }
      }

      void discover()
    },
    { flush: 'sync' },
  )

  function refresh() {
    revision.value++
  }

  return { profiles, previewCount, refresh }
}

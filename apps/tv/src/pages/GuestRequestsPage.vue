<script setup lang="ts">
import type { GuestRequest } from '@torsher/api-client'
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppLoader from '../components/AppLoader.vue'
import AppRail from '../components/AppRail.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { useHeldLoading } from '../composables/useHeldLoading.ts'
import { useFocus } from '../focus/index.ts'

const RAIL_SECTION = 'rail-guest-requests'
const CONTENT_SECTION = 'guest-requests'

const { t } = useI18n()
const router = useRouter()
const focus = useFocus()
const screen = ref<HTMLElement>()
const list = ref<HTMLUListElement>()
const requests = ref<GuestRequest[]>([])
const loading = ref(true)
const showsLoader = useHeldLoading(() => loading.value)
const error = ref(false)
const cancellingId = ref<string>()
let unmounted = false
const states = {
  pending: 'guest.pending',
  approved: 'guest.inProgress',
  declined: 'guest.declined',
  cancelled: 'guest.cancelled',
  fulfilled: 'guest.available',
} as const

function focusRow(index: number, id?: string) {
  const rows = list.value
  if (!rows)
    return false
  const byId = id
    ? rows.querySelector<HTMLElement>(`[data-request="${id}"] [data-focusable]`)
    : undefined
  if (byId && focus.focusOn(byId))
    return true
  const items = rows.querySelectorAll<HTMLLIElement>('li')
  const clamped = items[Math.min(Math.max(index, 0), items.length - 1)]
  const button = clamped?.querySelector<HTMLElement>('[data-focusable]')
  return !!button && focus.focusOn(button)
}

async function load(restore?: {
  id: string
  index: number
  previous: HTMLElement | undefined
}) {
  loading.value = true
  error.value = false
  try {
    requests.value = (await api.guestRequests.getMyGuestRequests()).items
  }
  catch {
    error.value = true
  }
  finally {
    loading.value = false
  }
  if (unmounted || !screen.value?.isConnected)
    return
  await nextTick()
  if (unmounted || !screen.value?.isConnected)
    return
  if (restore) {
    const lost
      = !restore.previous?.isConnected
        || !focus.current()
        || focus.current() === restore.previous
    if (lost) {
      if (!focusRow(restore.index, restore.id))
        focus.activate(CONTENT_SECTION)
    }
    return
  }
  if (requests.value.length > 0 && !focus.current()?.closest('.rail')) {
    focusRow(0)
  }
}

async function cancel(id: string) {
  if (cancellingId.value)
    return
  const index = requests.value.findIndex(item => item.id === id)
  const previous = focus.current()
  cancellingId.value = id
  try {
    await api.guestRequests.deleteMyGuestRequest(id)
    await load({ id, index, previous })
  }
  catch {
    error.value = true
  }
  finally {
    cancellingId.value = undefined
  }
}

onBeforeUnmount(() => {
  unmounted = true
})

void load()
</script>

<template>
  <main ref="screen" class="screen guest-requests">
    <h1 class="guest-requests__title">
      {{ t("guest.myRequests") }}
    </h1>
    <div v-if="showsLoader" class="guest-requests__loader">
      <AppLoader />
    </div>
    <FocusSection
      v-show="!showsLoader"
      :name="CONTENT_SECTION"
      :edges="{ left: RAIL_SECTION }"
      autofocus
    >
      <p v-if="error" class="guest-requests__error" role="alert">
        {{ t("state.unknown.title") }}
      </p>
      <ul v-if="requests.length" ref="list" class="guest-requests__list">
        <li
          v-for="request in requests"
          :key="request.id"
          :data-request="request.id"
          class="guest-requests__item"
        >
          <ActionButton
            v-focusable
            :label="
              request.season
                ? `${request.title} · S${request.season}`
                : request.title
            "
            :value="
              request.available
                ? t('guest.available')
                : request.state === 'fulfilled'
                  ? undefined
                  : t(states[request.state])
            "
            @click="
              router.push({
                path: `/title/${request.titleId}`,
                query: { season: request.season || undefined },
              })
            "
          />
          <ActionButton
            v-if="request.state === 'pending'"
            v-focusable
            :aria-disabled="cancellingId === request.id || undefined"
            :label="t('guest.cancelRequest')"
            @click="cancel(request.id)"
          />
        </li>
      </ul>
      <ButtonRow class="guest-requests__actions">
        <ActionButton
          v-focusable
          :label="t('nav.home')"
          @click="router.replace('/')"
        />
        <ActionButton
          v-if="error"
          v-focusable
          :label="t('state.retry')"
          @click="void load()"
        />
      </ButtonRow>
    </FocusSection>
    <AppRail
      current="guestRequests"
      :section="RAIL_SECTION"
      :content="CONTENT_SECTION"
    />
  </main>
</template>

<style scoped>
.guest-requests {
  max-width: calc(var(--content-x) + var(--u) * 1200);
}

.guest-requests__title {
  margin: 0 0 var(--space-5);
  font-size: var(--font-size-xl);
}

.guest-requests__loader {
  display: flex;
  align-items: center;
  min-height: calc(var(--u) * 240);
}

.guest-requests__error {
  margin: 0 0 var(--space-4);
  color: var(--color-bad);
  font-size: var(--font-size-s);
}

.guest-requests__list {
  margin: 0 0 var(--space-4);
  padding: 0;
  list-style: none;
}

.guest-requests__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: var(--space-2);
}

.guest-requests__item > * {
  margin-right: var(--space-3);
  margin-bottom: var(--space-2);
}

.guest-requests__actions {
  margin-top: var(--space-2);
}
</style>

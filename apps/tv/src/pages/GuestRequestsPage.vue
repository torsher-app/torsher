<script setup lang="ts">
import type { GuestRequest } from '@torsher/api-client'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppLoader from '../components/AppLoader.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'

const { t } = useI18n()
const router = useRouter()
const requests = ref<GuestRequest[]>([])
const loading = ref(true)
const error = ref(false)
const states = {
  pending: 'guest.pending',
  approved: 'guest.inProgress',
  declined: 'guest.declined',
  cancelled: 'guest.cancelled',
  fulfilled: 'guest.available',
} as const

async function load() {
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
}

async function cancel(id: string) {
  try {
    await api.guestRequests.deleteMyGuestRequest(id)
    await load()
  }
  catch {
    error.value = true
  }
}
void load()
</script>

<template>
  <main class="guest-requests">
    <h1>{{ t("guest.myRequests") }}</h1>
    <AppLoader v-if="loading" />
    <FocusSection name="guest-requests" autofocus>
      <p v-if="error" role="alert">
        {{ t("state.unknown.title") }}
      </p>
      <ul>
        <li v-for="request in requests" :key="request.id">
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
            :label="t('guest.cancelRequest')"
            @click="cancel(request.id)"
          />
        </li>
      </ul>
      <ButtonRow>
        <ActionButton
          v-focusable
          :label="t('nav.home')"
          @click="router.replace('/')"
        />
        <ActionButton
          v-if="error"
          v-focusable
          :label="t('state.retry')"
          @click="load"
        />
      </ButtonRow>
    </FocusSection>
  </main>
</template>

<style scoped>
.guest-requests {
  padding: var(--safe-y) var(--safe-x);
}
.guest-requests li {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}
</style>

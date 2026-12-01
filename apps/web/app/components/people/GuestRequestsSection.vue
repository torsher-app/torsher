<script setup lang="ts">
import type { GuestRequest } from '@torsher/api-client'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import ListGroup from '~/components/ListGroup.vue'
import { api } from '~/services/api'

const { t } = useI18n()
const { tvUrl } = useRuntimeConfig().public
const requests = shallowRef<GuestRequest[]>([])
const failure = ref(false)
const loading = ref(false)
const submitting = ref(false)
const states = {
  pending: 'guest.pending',
  approved: 'guest.inProgress',
  declined: 'guest.declined',
  cancelled: 'guest.cancelled',
  fulfilled: 'guest.available',
} as const

function sources(request: GuestRequest) {
  const query = new URLSearchParams({
    download: '1',
    guestRequest: request.id,
  })
  if (request.season)
    query.set('season', String(request.season))
  return `${tvUrl.replace(/\/$/, '')}/#/title/${encodeURIComponent(request.titleId)}/sources?${query.toString()}`
}

async function load() {
  if (loading.value)
    return
  loading.value = true
  failure.value = false
  try {
    requests.value = (
      await withErrorMode('silent', () => api.guestRequests.getGuestRequests())
    ).items
  }
  catch {
    failure.value = true
  }
  finally {
    loading.value = false
  }
}

async function decide(id: string, action: 'decline' | 'observe') {
  if (submitting.value)
    return
  submitting.value = true
  try {
    await withErrorMode('silent', async () => {
      if (action === 'observe')
        await api.guestRequests.observeGuestDownload(id)
      else await api.guestRequests.declineGuestRequest(id)
    })
    await load()
  }
  catch {
    failure.value = true
  }
  finally {
    submitting.value = false
  }
}
onMounted(load)
</script>

<template>
  <section :aria-label="t('guest.requests')">
    <ListGroup :title="t('guest.requests')">
      <template #actions>
        <Button
          variant="ghost"
          size="sm"
          :disabled="loading || submitting"
          @click="load"
        >
          {{ t(failure ? "panel.common.retry" : "sources.refresh") }}
        </Button>
      </template>
    </ListGroup>
    <p v-if="failure" class="px-4 py-3 text-destructive" role="alert">
      {{ t("state.unknown.title") }}
    </p>
    <ul>
      <li
        v-for="request in requests"
        :key="request.id"
        class="flex flex-wrap items-center gap-3 border-b px-4 py-3"
      >
        <div class="min-w-0 flex-1 basis-48 break-words">
          <strong>{{ request.title
          }}<template v-if="request.season">
            · S{{ request.season }}</template></strong>
          <p class="text-sm text-muted-foreground">
            {{ request.account }} · {{ t(states[request.state]) }}
            <template v-if="request.problem === 'manual'">
              · {{ t("guest.manualImport") }}
            </template>
            <template v-if="request.problem === 'space'">
              · {{ t("guest.noSpace") }}
            </template>
          </p>
        </div>
        <Button
          v-if="
            (request.state === 'pending' || request.state === 'approved')
              && request.problem !== 'manual'
          "
          as="a"
          size="sm"
          variant="outline"
          :href="sources(request)"
        >
          {{ t("guest.chooseSource") }}
        </Button>
        <Button
          v-if="request.state === 'pending' && request.hasExistingDownload"
          size="sm"
          variant="outline"
          :disabled="submitting"
          @click="decide(request.id, 'observe')"
        >
          {{ t("guest.attachDownload") }}
        </Button>
        <Button
          v-if="request.state === 'pending'"
          size="sm"
          variant="ghost"
          :disabled="submitting"
          @click="decide(request.id, 'decline')"
        >
          {{ t("guest.decline") }}
        </Button>
      </li>
    </ul>
  </section>
</template>

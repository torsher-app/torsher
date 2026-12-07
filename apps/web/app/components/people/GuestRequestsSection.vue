<script setup lang="ts">
import type { GuestRequest } from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import ListGroup from '~/components/ListGroup.vue'
import LoadingButton from '~/components/LoadingButton.vue'
import { api } from '~/services/api'

const { t } = useI18n()
const { tvUrl } = useRuntimeConfig().public
const requests = shallowRef<GuestRequest[]>([])
const failure = ref(false)
const loading = ref(false)
const activeAction = ref<{ id: string, action: 'decline' | 'observe' } | null>(
  null,
)
const submitting = computed(() => activeAction.value !== null)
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
  activeAction.value = { id, action }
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
    activeAction.value = null
  }
}
onMounted(load)
</script>

<template>
  <section :aria-label="t('guest.requests')">
    <ListGroup :title="t('guest.requests')">
      <template #actions>
        <LoadingButton
          variant="ghost"
          size="sm"
          :loading="loading"
          :disabled="submitting"
          @click="load"
        >
          {{ t(failure ? "panel.common.retry" : "sources.refresh") }}
        </LoadingButton>
      </template>
    </ListGroup>
    <div v-if="failure" class="border-b px-4 py-3">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertDescription>{{ t("state.unknown.title") }}</AlertDescription>
      </Alert>
    </div>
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
          as-child
          size="sm"
          variant="outline"
        >
          <a :href="sources(request)" target="_blank" rel="noopener">
            {{ t("guest.chooseSource") }}
          </a>
        </Button>
        <LoadingButton
          v-if="request.state === 'pending' && request.hasExistingDownload"
          size="sm"
          variant="outline"
          :loading="
            activeAction?.id === request.id
              && activeAction?.action === 'observe'
          "
          :disabled="submitting"
          @click="decide(request.id, 'observe')"
        >
          {{ t("guest.attachDownload") }}
        </LoadingButton>
        <LoadingButton
          v-if="request.state === 'pending'"
          size="sm"
          variant="ghost"
          :loading="
            activeAction?.id === request.id
              && activeAction?.action === 'decline'
          "
          :disabled="submitting"
          @click="decide(request.id, 'decline')"
        >
          {{ t("guest.decline") }}
        </LoadingButton>
      </li>
    </ul>
  </section>
</template>

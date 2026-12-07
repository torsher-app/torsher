<script setup lang="ts">
import type { SubtitleSettings } from '@torsher/api-client'
import { getErrorStatus } from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '~/services/api'
import SubtitleProviderCard from './SubtitleProviderCard.vue'

const { t } = useI18n()
const base = 'panel.settings.playback.subtitles'
const settings = shallowRef<SubtitleSettings>()
const fetched = ref(false)
const failed = ref(false)
const loading = useHeldLoading(() => !fetched.value && !failed.value)

async function load() {
  failed.value = false
  try {
    settings.value = await withErrorMode('silent', () =>
      api.settings.getSubtitleSettings())
    fetched.value = true
  }
  catch (error) {
    if (getErrorStatus(error) === 404)
      fetched.value = true
    else failed.value = true
  }
}

onMounted(load)
</script>

<template>
  <section
    v-if="loading || settings || failed"
    class="grid gap-3"
    aria-labelledby="subtitle-providers-title"
  >
    <header>
      <h2 id="subtitle-providers-title" class="text-base font-semibold">
        {{ t(`${base}.title`) }}
      </h2>
      <p class="max-w-[72ch] text-sm text-muted-foreground">
        {{ t(`${base}.description`) }}
      </p>
    </header>
    <div v-if="loading" class="grid gap-3" aria-busy="true">
      <Skeleton class="h-64 rounded-xl" />
      <Skeleton class="h-44 rounded-xl" />
    </div>
    <template v-else-if="settings">
      <SubtitleProviderCard
        kind="opensubtitles"
        :settings="settings"
        @saved="settings = $event"
      />
      <SubtitleProviderCard
        kind="subdl"
        :settings="settings"
        @saved="settings = $event"
      />
    </template>
    <Alert v-else variant="destructive">
      <CircleAlertIcon />
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-3"
      >
        <span>{{ t("panel.settings.playback.loadError") }}</span>
        <Button variant="outline" size="sm" @click="load">
          {{ t("panel.common.retry") }}
        </Button>
      </AlertDescription>
    </Alert>
  </section>
</template>

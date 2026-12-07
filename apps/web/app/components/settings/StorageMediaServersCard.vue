<script setup lang="ts">
import type {
  LibraryNotifyConnection,
  LibraryNotifyView,
} from '@torsher/api-client'
import type { LibraryNotifyProvider } from '~/lib/libraryNotify'
import { getErrorStatus } from '@torsher/api-client'
import { useDocumentVisibility } from '@vueuse/core'
import { CircleAlertIcon, ServerIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import LoadingButton from '~/components/LoadingButton.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { formatDateTime } from '~/lib/format'
import {
  libraryNotifyErrorKey,
  libraryNotifyName,
  libraryNotifyProviders,
} from '~/lib/libraryNotify'
import { api } from '~/services/api'
import LibraryNotifyDialog from './LibraryNotifyDialog.vue'

const { t, locale } = useI18n()
const visibility = useDocumentVisibility()
const copy = 'panel.settings.storage.mediaServers.'
const view = shallowRef<LibraryNotifyView>()
const editing = ref<LibraryNotifyProvider>()
const deleting = ref<LibraryNotifyProvider>()
const disconnecting = ref<LibraryNotifyProvider>()
const mutating = ref(false)
const problem = ref(false)
const unsupported = ref(false)
const controller = new AbortController()
let revision = 0
let timer: ReturnType<typeof setTimeout> | undefined

const providerRows = computed(() =>
  libraryNotifyProviders.map(provider => ({
    provider,
    connection: view.value?.connections.find(
      item => item.provider === provider,
    ),
  })),
)
const forEdit = computed(() =>
  view.value?.connections.find(item => item.provider === editing.value),
)

function schedule() {
  clearTimeout(timer)
  if (
    visibility.value === 'visible'
    && !unsupported.value
    && !controller.signal.aborted
  ) {
    timer = setTimeout(load, 15_000)
  }
}

async function load() {
  if (mutating.value || controller.signal.aborted)
    return
  const request = ++revision
  try {
    const next = await withErrorMode('silent', () =>
      api.storage.getLibraryNotify({ signal: controller.signal }))
    if (request === revision) {
      view.value = next
      problem.value = false
    }
  }
  catch (err) {
    if (request === revision && !controller.signal.aborted) {
      unsupported.value = getErrorStatus(err) === 404
      problem.value = !unsupported.value
    }
  }
  finally {
    if (request === revision)
      schedule()
  }
}

function showSaved(connection: LibraryNotifyConnection) {
  revision++
  if (view.value) {
    view.value = {
      ...view.value,
      connections: [
        ...view.value.connections.filter(
          item => item.provider !== connection.provider,
        ),
        connection,
      ],
    }
  }
  editing.value = undefined
  problem.value = false
  schedule()
}

async function disconnect(provider: LibraryNotifyProvider) {
  revision++
  mutating.value = true
  disconnecting.value = provider
  try {
    showSaved(
      await withErrorMode('silent', () =>
        api.storage.putLibraryNotify(
          provider,
          { enabled: false },
          { signal: controller.signal },
        )),
    )
  }
  catch {
    problem.value = true
  }
  finally {
    disconnecting.value = undefined
    mutating.value = false
    schedule()
  }
}

async function remove() {
  const provider = deleting.value
  if (!provider)
    return
  revision++
  mutating.value = true
  try {
    await withErrorMode('silent', () =>
      api.storage.deleteLibraryNotify(provider, { signal: controller.signal }))
    if (view.value) {
      view.value = {
        ...view.value,
        connections: view.value.connections.filter(
          item => item.provider !== provider,
        ),
      }
    }
    problem.value = false
  }
  catch {
    problem.value = true
  }
  finally {
    deleting.value = undefined
    mutating.value = false
    schedule()
  }
}

onMounted(load)
watch(visibility, (next) => {
  if (next === 'visible')
    void load()
  else clearTimeout(timer)
})
onBeforeUnmount(() => {
  controller.abort()
  clearTimeout(timer)
})
</script>

<template>
  <Card v-if="!unsupported" class="gap-3 p-5">
    <CardTitle
      class="flex items-center gap-2 text-base font-semibold tracking-tight"
    >
      <ServerIcon class="size-4 text-muted-foreground" aria-hidden="true" />
      {{ t(`${copy}title`) }}
    </CardTitle>

    <Alert v-if="problem" variant="destructive">
      <CircleAlertIcon />
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        {{ t(`${copy}unavailable`) }}
        <Button variant="outline" size="sm" @click="load">
          {{ t("panel.common.retry") }}
        </Button>
      </AlertDescription>
    </Alert>
    <Skeleton v-if="!view && !problem" class="h-16 rounded-lg" />

    <div v-if="view" class="divide-y">
      <div
        v-for="{ provider, connection } in providerRows"
        :key="provider"
        class="grid items-start gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div class="grid min-w-0 gap-1 text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <p class="font-medium">
              {{ libraryNotifyName[provider] }}
            </p>
            <Badge
              v-if="connection"
              :variant="connection.enabled ? 'success' : 'secondary'"
            >
              {{ t(copy + (connection.enabled ? "connected" : "disabled")) }}
            </Badge>
          </div>
          <template v-if="connection">
            <p class="break-all text-muted-foreground">
              {{ connection.server.name }} · {{ connection.url }}
            </p>
            <ul class="grid gap-1 text-xs text-muted-foreground">
              <li
                v-for="binding in connection.bindings"
                :key="binding.folderId + binding.branch"
                class="break-all font-mono"
              >
                {{ binding.localRoot }}/{{ binding.branch }} →
                {{ binding.remoteRoot }}
              </li>
            </ul>
            <p
              v-if="connection.acceptedAt"
              class="text-xs text-muted-foreground"
            >
              {{
                t(`${copy}accepted`, {
                  date: formatDateTime(connection.acceptedAt, locale),
                })
              }}
            </p>
            <p
              v-if="connection.pendingCount"
              class="text-xs text-muted-foreground"
            >
              {{ t(`${copy}queued`, { count: connection.pendingCount }) }}
            </p>
            <p
              v-if="connection.skippedCount"
              class="text-xs text-muted-foreground"
            >
              {{ t(`${copy}skipped`, { count: connection.skippedCount }) }}
            </p>
            <p v-if="connection.retryAt" class="text-xs text-muted-foreground">
              {{
                t(`${copy}retryAt`, {
                  date: formatDateTime(connection.retryAt, locale),
                })
              }}
            </p>
            <p
              v-if="
                connection.errorKind
                  && connection.errorKind !== 'overflow'
                  && connection.errorKind !== 'expired'
              "
              class="text-xs text-destructive"
            >
              {{ t(libraryNotifyErrorKey(connection.errorKind)) }}
            </p>
          </template>
        </div>

        <div class="flex flex-wrap gap-2 sm:justify-end">
          <Button
            variant="outline"
            size="sm"
            :disabled="mutating"
            @click="editing = provider"
          >
            {{
              t(
                connection?.enabled
                  ? "panel.settings.network.routes.edit"
                  : `${copy}connect`,
              )
            }}
          </Button>
          <LoadingButton
            v-if="connection?.enabled"
            variant="ghost"
            size="sm"
            :loading="disconnecting === provider"
            :disabled="mutating"
            @click="disconnect(provider)"
          >
            {{ t(`${copy}disconnect`) }}
          </LoadingButton>
          <Button
            v-if="connection && !connection.enabled"
            variant="ghost"
            size="sm"
            :disabled="mutating"
            @click="deleting = provider"
          >
            {{ t("panel.common.delete") }}
          </Button>
        </div>
      </div>
    </div>
  </Card>

  <LibraryNotifyDialog
    v-if="view && editing"
    :key="editing"
    :provider="editing"
    :connection="forEdit"
    :roots="view.roots"
    @saved="showSaved"
    @close="editing = undefined"
  />

  <AlertDialog
    :open="!!deleting"
    @update:open="!$event && !mutating && (deleting = undefined)"
  >
    <AlertDialogContent
      :class="dialogSheetClass"
      @escape-key-down="mutating && $event.preventDefault()"
    >
      <AlertDialogHeader>
        <AlertDialogTitle>{{ t("panel.common.delete") }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{ deleting && libraryNotifyName[deleting] }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="mutating">
          {{ t("panel.common.cancel") }}
        </AlertDialogCancel>
        <LoadingButton
          variant="destructive"
          :loading="mutating"
          @click="remove"
        >
          {{ t("panel.common.delete") }}
        </LoadingButton>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

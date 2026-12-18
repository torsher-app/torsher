<script setup lang="ts">
import type { Torrent } from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { useI18n } from 'vue-i18n'
import * as z from 'zod'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import LoadingButton from '~/components/LoadingButton.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { readFileAsBase64, TORRENT_FILE_MAX_BYTES } from '~/lib/torrents'
import { updateCanCancel, updateIsTerminal } from '~/lib/torrentUpdate'
import { api } from '~/services/api'

const props = defineProps<{ torrent: Torrent | null }>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const { bytes } = useDownloadStatus()
const kind = ref<'magnet' | 'file'>('magnet')
const update = useTorrentUpdate({
  list: id =>
    withErrorMode('silent', () => api.torrents.getTorrentUpdates(id)),
  get: (id, updateId) =>
    withErrorMode('silent', () => api.torrents.getTorrentUpdate(id, updateId)),
  prepare: (id, body) =>
    withErrorMode('silent', () => api.torrents.postTorrentUpdate(id, body)),
  confirm: (id, updateId, snapshot) =>
    withErrorMode('silent', () =>
      api.torrents.postTorrentUpdateConfirm(id, updateId, { snapshot })),
  cancel: (id, updateId) =>
    withErrorMode('silent', () =>
      api.torrents.deleteTorrentUpdate(id, updateId)),
})
const { operation, error, busy, loading } = update
const accepted = computed(
  () =>
    !!operation.value
    && ['waiting', 'preparing', 'committing', 'relinked', 'activated'].includes(
      operation.value.status,
    ),
)
const finished = computed(
  () =>
    !!operation.value
    && updateIsTerminal(operation.value.status)
    && operation.value.status !== 'blocked',
)

const { handleSubmit, defineField, errors, resetForm, setFieldValue } = useForm(
  {
    validationSchema: computed(() =>
      toTypedSchema(
        z
          .object({
            magnet: z.string().trim().optional(),
            file: z.instanceof(File).optional(),
          })
          .superRefine((value, ctx) => {
            if (
              kind.value === 'file'
              && (!value.file || value.file.size > TORRENT_FILE_MAX_BYTES)
            ) {
              ctx.addIssue({
                code: 'custom',
                path: ['file'],
                message: t('panel.torrents.validation.fileSize'),
              })
            }
            if (
              kind.value === 'magnet'
              && !/^magnet:\?\S*xt=urn:btih:[0-9a-z]{32,40}/i.test(
                value.magnet ?? '',
              )
            ) {
              ctx.addIssue({
                code: 'custom',
                path: ['magnet'],
                message: t('panel.torrents.validation.magnet'),
              })
            }
          }),
      ),
    ),
    initialValues: { magnet: '', file: undefined as File | undefined },
  },
)
const [magnet, magnetProps] = defineField('magnet')
function fileChanged(event: Event) {
  setFieldValue('file', (event.target as HTMLInputElement).files?.[0])
}
watch(open, (value) => {
  update.stop()
  if (!value || !props.torrent)
    return
  resetForm()
  kind.value = 'magnet'
  void update.load(props.torrent.id)
})
onBeforeUnmount(update.stop)
const submit = handleSubmit(async (values) => {
  try {
    await update.prepare(
      kind.value === 'file' && values.file
        ? { torrentFile: await readFileAsBase64(values.file) }
        : { magnet: values.magnet },
    )
  }
  catch {
    error.value = true
  }
})
watch(
  () => operation.value?.status,
  (status, previous) => {
    if (status === 'blocked' && previous !== 'blocked')
      resetForm()
  },
)
async function cancelDraft() {
  if (!operation.value) {
    open.value = false
    return
  }
  await update.cancel()
  if (operation.value?.status === 'cancelled')
    open.value = false
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent :class="dialogSheetClass">
      <DialogHeader>
        <DialogTitle>{{ t("panel.torrents.update.title") }}</DialogTitle>
        <DialogDescription>
          {{ t("panel.torrents.update.description") }}
        </DialogDescription>
      </DialogHeader>
      <Alert v-if="error" variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{{ t("panel.torrents.update.error") }}</AlertTitle>
        <AlertDescription>
          {{ t("panel.torrents.update.errorHint") }}
          <Button variant="link" size="sm" @click="update.retry">
            {{ t("panel.common.retry") }}
          </Button>
        </AlertDescription>
      </Alert>
      <form
        v-if="
          (!operation || operation.status === 'blocked') && !loading && !error
        "
        id="update-torrent"
        class="grid gap-4"
        novalidate
        @submit="submit"
      >
        <RadioGroup v-model="kind" class="grid gap-2 sm:grid-cols-2">
          <Label class="flex items-center gap-2 rounded-lg border p-3"><RadioGroupItem value="magnet" />{{
            t("panel.torrents.addDialog.magnetTitle")
          }}</Label>
          <Label class="flex items-center gap-2 rounded-lg border p-3"><RadioGroupItem value="file" />{{
            t("panel.torrents.addDialog.fileTitle")
          }}</Label>
        </RadioGroup>
        <div v-if="kind === 'magnet'" class="grid gap-2">
          <Label for="update-magnet">{{
            t("panel.torrents.addDialog.magnet")
          }}</Label>
          <Input
            id="update-magnet"
            v-model="magnet"
            v-bind="magnetProps"
            autocomplete="off"
            :aria-invalid="!!errors.magnet"
            aria-describedby="update-magnet-error"
          />
          <p
            v-if="errors.magnet"
            id="update-magnet-error"
            class="text-sm text-destructive"
          >
            {{ errors.magnet }}
          </p>
        </div>
        <div v-if="kind === 'file'" class="grid gap-2">
          <Label for="update-file">{{
            t("panel.torrents.addDialog.file")
          }}</Label>
          <Input
            id="update-file"
            type="file"
            accept=".torrent,application/x-bittorrent"
            :aria-invalid="!!errors.file"
            aria-describedby="update-file-error"
            @change="fileChanged"
          />
          <p
            v-if="errors.file"
            id="update-file-error"
            class="text-sm text-destructive"
          >
            {{ errors.file }}
          </p>
        </div>
      </form>
      <p v-if="loading" role="status">
        {{ t("panel.torrents.update.loading") }}
      </p>
      <div
        v-else-if="operation"
        class="grid gap-4"
        role="status"
        aria-live="polite"
      >
        <p class="font-medium">
          {{ t(`panel.torrents.update.status.${operation.status}`) }}
        </p>
        <p v-if="operation.reason" class="text-sm text-muted-foreground">
          {{
            t(`panel.torrents.update.reasons.${operation.reason}`, {
              settings: t("panel.nav.settings"),
              storage: t("panel.settings.nav.storage"),
            })
          }}
        </p>
        <div
          v-if="operation.summary"
          class="grid gap-3 rounded-lg border bg-muted/50 p-3"
        >
          <p>
            {{
              t("panel.torrents.update.transfer", {
                carried: operation.summary.carried,
                size: bytes(operation.summary.downloadBytes),
              })
            }}
          </p>
          <div
            v-for="summaryKind in ['added', 'removed', 'changed'] as const"
            :key="summaryKind"
          >
            <p class="font-medium">
              {{
                t(
                  `panel.torrents.update.${summaryKind}`,
                  operation.summary[summaryKind].length,
                )
              }}
            </p>
            <ul
              class="mt-1 max-h-32 overflow-auto text-xs text-muted-foreground"
            >
              <li
                v-for="name in operation.summary[summaryKind]"
                :key="name"
                class="break-all"
              >
                {{ name }}
              </li>
            </ul>
          </div>
        </div>
        <p class="text-sm text-muted-foreground">
          {{ t("panel.torrents.update.noAutoDownload") }}
        </p>
      </div>
      <p v-if="accepted" class="text-sm text-muted-foreground">
        {{ t("panel.torrents.update.continues") }}
      </p>
      <DialogFooter>
        <Button v-if="finished" variant="outline" @click="open = false">
          {{ t("panel.common.close") }}
        </Button>
        <template v-else-if="accepted">
          <LoadingButton
            v-if="operation && updateCanCancel(operation.status)"
            variant="outline"
            :loading="busy"
            @click="update.cancel"
          >
            {{ t("panel.torrents.update.cancelOperation") }}
          </LoadingButton>
          <Button variant="outline" @click="open = false">
            {{ t("panel.common.close") }}
          </Button>
        </template>
        <template v-else>
          <LoadingButton variant="outline" :loading="busy" @click="cancelDraft">
            {{ t("panel.common.cancel") }}
          </LoadingButton>
          <LoadingButton
            v-if="operation?.status === 'ready'"
            :loading="busy"
            :disabled="!operation.snapshot || error"
            @click="update.confirm"
          >
            {{ t("panel.torrents.update.action") }}
          </LoadingButton>
          <LoadingButton
            v-else
            form="update-torrent"
            type="submit"
            :loading="busy || operation?.status === 'resolving'"
            :disabled="loading || error || operation?.status === 'resolving'"
          >
            {{ t("panel.torrents.update.prepare") }}
          </LoadingButton>
        </template>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

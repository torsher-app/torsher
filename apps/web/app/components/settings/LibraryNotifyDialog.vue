<script setup lang="ts">
import type {
  LibraryNotifyAddress,
  LibraryNotifyBinding,
  LibraryNotifyCheck,
  LibraryNotifyConnection,
  LibraryNotifyError,
  LibraryNotifyView,
} from '@torsher/api-client'
import type { LibraryNotifyProvider } from '~/lib/libraryNotify'
import { getErrorBody } from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import LoadingButton from '~/components/LoadingButton.vue'
import SecretInput from '~/components/SecretInput.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { libraryNotifyErrorKey, libraryNotifyName } from '~/lib/libraryNotify'
import { httpUrlSchema } from '~/lib/sourceForms'
import { cn } from '~/lib/utils'
import { api } from '~/services/api'
import LibraryNotifyBindings from './LibraryNotifyBindings.vue'

const props = defineProps<{
  provider: LibraryNotifyProvider
  connection?: LibraryNotifyConnection
  roots: LibraryNotifyView['roots']
}>()
const emit = defineEmits<{
  close: []
  saved: [connection: LibraryNotifyConnection]
}>()
const { t } = useI18n()
const id = useId()
const copy = 'panel.settings.storage.mediaServers.'
const contentClass = cn(
  dialogSheetClass,
  'grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-xl',
)
const signal = new AbortController()
const {
  defineField,
  errors,
  handleSubmit,
  setFieldValue,
  validateField,
  isSubmitting,
} = useForm({
  validationSchema: toTypedSchema(
    z.object({
      url: httpUrlSchema(t('panel.sources.validation.url')).refine(
        value => value.length <= 2000,
        t(`${copy}network`),
      ),
      token: z
        .string()
        .trim()
        .max(512, t(`${copy}auth`)),
    }),
  ),
  initialValues: { url: props.connection?.url ?? '', token: '' },
})
const [url, urlAttrs] = defineField('url')
const [token, tokenAttrs] = defineField('token')
const bindings = ref<LibraryNotifyBinding[]>(
  props.connection?.bindings.map(binding => ({ ...binding })) ?? [],
)
const checked = shallowRef<{ url: string, result: LibraryNotifyCheck }>()
const preview = shallowRef<LibraryNotifyAddress>()
const checking = ref(false)
const problem = ref<string>()
let checkedCredential: string | undefined
let clearingCredential = false
const busy = computed(() => checking.value || isSubmitting.value)
const canSave = computed(
  () =>
    checked.value
    && bindings.value.length
    && bindings.value.every(
      binding =>
        binding.libraryId
        && binding.location
        && binding.remoteRoot.trim()
        && props.roots.some(
          root =>
            root.id === binding.folderId && root.path === binding.localRoot,
        )
        && checked.value!.result.libraries.some(
          library =>
            library.id === binding.libraryId
            && library.branches.includes(binding.branch)
            && library.locations.includes(binding.location),
        ),
    ),
)

function forgetCheck() {
  checked.value = undefined
  preview.value = undefined
  checkedCredential = undefined
  problem.value = undefined
}
watch(url, forgetCheck, { flush: 'sync' })
watch(
  token,
  () => {
    if (!clearingCredential)
      forgetCheck()
  },
  { flush: 'sync' },
)

function clearCredentialField() {
  clearingCredential = true
  setFieldValue('token', '', false)
  clearingCredential = false
}

async function report(err: unknown) {
  const body = await getErrorBody<LibraryNotifyError>(err)
  problem.value = libraryNotifyErrorKey(body?.kind)
  return body?.kind
}

function previouslyApproved(address: LibraryNotifyAddress) {
  const current = props.connection
  return (
    current?.url === address.url
    && current.lanAddresses.length === address.addresses.length
    && address.addresses.every(ip => current.lanAddresses.includes(ip))
  )
}

async function check(confirmation?: LibraryNotifyAddress) {
  if (busy.value)
    return
  checking.value = true
  const validated = await Promise.all([
    validateField('url'),
    validateField('token'),
  ])
  if (!validated.every(field => field.valid) || signal.signal.aborted) {
    checking.value = false
    return
  }

  const submittedToken = token.value?.trim() || checkedCredential
  forgetCheck()
  try {
    const address
      = confirmation
        ?? (await withErrorMode('silent', () =>
          api.storage.postLibraryNotifyAddress(
            { url: url.value!.trim() },
            { signal: signal.signal },
          )))
    if (address.private && !confirmation && !previouslyApproved(address)) {
      preview.value = address
      return
    }
    const result = await withErrorMode('silent', () =>
      api.storage.postLibraryNotifyCheck(
        {
          provider: props.provider,
          url: address.url,
          token: submittedToken,
          lanAddresses: address.private ? address.addresses : [],
        },
        { signal: signal.signal },
      ))
    if (props.connection && props.connection.server.id !== result.server.id)
      bindings.value = []
    checkedCredential = submittedToken
    checked.value = { url: address.url, result }
    clearCredentialField()
  }
  catch (err) {
    checkedCredential = submittedToken
    await report(err)
  }
  finally {
    checking.value = false
  }
}

const save = handleSubmit(async () => {
  const current = checked.value
  if (!current || !canSave.value || checking.value)
    return
  problem.value = undefined
  const submittedToken = checkedCredential
  checkedCredential = undefined
  try {
    const saved = await withErrorMode('silent', () =>
      api.storage.putLibraryNotify(
        props.provider,
        {
          url: current.url,
          enabled: true,
          expectedServerId: current.result.server.id,
          lanAddresses: current.result.lanAddresses,
          token: submittedToken,
          bindings: bindings.value.map(binding => ({
            ...binding,
            remoteRoot: binding.remoteRoot.trim(),
          })),
        },
        { signal: signal.signal },
      ))
    emit('saved', saved)
  }
  catch (err) {
    checkedCredential = submittedToken
    await report(err)
  }
})

onBeforeUnmount(() => {
  checkedCredential = undefined
  clearCredentialField()
  signal.abort()
})
</script>

<template>
  <Dialog :open="true" @update:open="!$event && !isSubmitting && emit('close')">
    <DialogContent
      :class="contentClass"
      :show-close-button="!isSubmitting"
      @escape-key-down="isSubmitting && $event.preventDefault()"
      @interact-outside="isSubmitting && $event.preventDefault()"
    >
      <DialogHeader>
        <DialogTitle>{{ libraryNotifyName[provider] }}</DialogTitle>
        <DialogDescription>{{ t(`${copy}checkHelp`) }}</DialogDescription>
      </DialogHeader>

      <form
        :id="`${id}-form`"
        class="-m-1 grid min-h-0 min-w-0 content-start gap-4 overflow-y-auto p-1"
        @submit.prevent="save"
      >
        <Alert v-if="problem" variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>{{ t(problem) }}</AlertDescription>
        </Alert>

        <div class="grid gap-2">
          <Label :for="`${id}-url`">{{ t(`${copy}url`) }}</Label>
          <Input
            :id="`${id}-url`"
            v-model="url"
            v-bind="urlAttrs"
            type="url"
            class="font-mono"
            autocomplete="off"
            spellcheck="false"
            :disabled="busy"
            :aria-invalid="!!errors.url"
          />
          <p v-if="errors.url" class="text-xs text-destructive">
            {{ errors.url }}
          </p>
        </div>
        <div class="grid gap-2">
          <Label :for="`${id}-token`">{{
            t(copy + (provider === "plex" ? "plexToken" : "jellyfinKey"))
          }}</Label>
          <SecretInput
            :id="`${id}-token`"
            v-model="token"
            v-bind="tokenAttrs"
            class="font-mono"
            autocomplete="off"
            :disabled="busy"
            :placeholder="
              connection?.hasToken || checked ? '••••••••' : undefined
            "
            :show-label="t('panel.common.showKey')"
            :hide-label="t('panel.common.hideKey')"
            :aria-invalid="!!errors.token"
          />
          <p v-if="errors.token" class="text-xs text-destructive">
            {{ errors.token }}
          </p>
        </div>

        <div v-if="preview" class="grid min-w-0 gap-2 rounded-lg border p-3">
          <p>{{ t(`${copy}lanHelp`) }}</p>
          <p class="break-all font-mono text-xs text-muted-foreground">
            {{ preview.addresses.join(", ") }}
          </p>
          <p
            v-if="preview.url.startsWith('http:')"
            class="text-xs text-muted-foreground"
          >
            {{ t(`${copy}httpHelp`) }}
          </p>
          <LoadingButton
            type="button"
            variant="outline"
            class="justify-self-start"
            :loading="checking"
            @click="check(preview)"
          >
            {{ t("usenet.confirmAddress") }}
          </LoadingButton>
        </div>
        <LoadingButton
          v-else
          type="button"
          variant="outline"
          class="justify-self-start"
          :loading="checking"
          :disabled="isSubmitting"
          @click="check()"
        >
          {{ t("panel.settings.playback.subtitles.test") }}
        </LoadingButton>

        <template v-if="checked">
          <p class="break-words font-medium">
            {{ checked.result.server.name }} ·
            {{ checked.result.server.version }}
          </p>
          <LibraryNotifyBindings
            v-model="bindings"
            :roots="roots"
            :libraries="checked.result.libraries"
            :disabled="busy"
          />
        </template>
      </form>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="isSubmitting"
          @click="emit('close')"
        >
          {{ t("panel.common.cancel") }}
        </Button>
        <LoadingButton
          type="submit"
          :form="`${id}-form`"
          :loading="isSubmitting"
          :disabled="!canSave || checking"
        >
          {{ t("panel.common.save") }}
        </LoadingButton>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

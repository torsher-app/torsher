<script setup lang="ts">
import type { GuestAccount } from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { useI18n } from 'vue-i18n'
import * as z from 'zod'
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
import { Label } from '@/components/ui/label'
import {
  PinInput,
  PinInputGroup,
  PinInputSeparator,
  PinInputSlot,
} from '@/components/ui/pin-input'
import LoadingButton from '~/components/LoadingButton.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { normalizePairingCode } from '~/lib/profiles'
import { api } from '~/services/api'

const props = defineProps<{
  account: GuestAccount | null
}>()

const emit = defineEmits<{
  connected: [account: GuestAccount]
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const formId = useId()
const serverError = ref(false)

const schema = computed(() =>
  toTypedSchema(
    z.object({
      code: z.string().length(6, t('panel.people.validation.code')),
    }),
  ),
)

const { handleSubmit, defineField, errors, isSubmitting, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { code: '' },
})

const [code] = defineField('code')

const codeChars = computed({
  get: () => (code.value ?? '').split(''),
  set: (chars: string[]) => {
    code.value = normalizePairingCode(chars.join(''))
    serverError.value = false
  },
})

function onPaste(event: ClipboardEvent) {
  codeChars.value = (event.clipboardData?.getData('text') ?? '').split('')
}

watch(open, (isOpen) => {
  if (isOpen) {
    resetForm({ values: { code: '' } })
    serverError.value = false
  }
})

const onSubmit = handleSubmit(async (values) => {
  if (!props.account)
    return
  serverError.value = false

  try {
    const account = props.account
    await withErrorMode('silent', () =>
      api.guests.confirmGuestPairingByOwner(account.id, {
        code: values.code,
      }))
    open.value = false
    toast.success(t('guest.tvConnected'))
    emit('connected', account)
  }
  catch {
    serverError.value = true
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent :class="dialogSheetClass">
      <DialogHeader>
        <DialogTitle>{{ t("guest.connectTv") }}</DialogTitle>
        <DialogDescription>
          {{ t("guest.connectTvText", { name: account?.username ?? "" }) }}
        </DialogDescription>
      </DialogHeader>

      <form :id="formId" class="grid gap-5" novalidate @submit="onSubmit">
        <Alert v-if="serverError" variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>{{ t("guest.tvConnectFailed") }}</AlertDescription>
        </Alert>

        <div class="grid justify-items-center gap-2">
          <Label for="guest-connect-tv-code">{{ t("guest.tvCode") }}</Label>
          <PinInput
            v-model="codeChars"
            aria-describedby="guest-connect-tv-code-hint"
            @paste.capture.prevent.stop="onPaste"
          >
            <PinInputGroup>
              <PinInputSlot
                v-for="index in 3"
                :id="index === 1 ? 'guest-connect-tv-code' : undefined"
                :key="index"
                :index="index - 1"
                autocapitalize="characters"
                autocomplete="off"
                class="h-12 w-10 font-mono text-xl font-medium uppercase sm:w-11"
                :aria-invalid="!!errors.code || serverError || undefined"
              />
            </PinInputGroup>
            <PinInputSeparator class="text-muted-foreground" />
            <PinInputGroup>
              <PinInputSlot
                v-for="index in 3"
                :key="index"
                :index="index + 2"
                autocapitalize="characters"
                autocomplete="off"
                class="h-12 w-10 font-mono text-xl font-medium uppercase sm:w-11"
                :aria-invalid="!!errors.code || serverError || undefined"
              />
            </PinInputGroup>
          </PinInput>
          <p
            id="guest-connect-tv-code-hint"
            class="text-[12.5px]"
            :class="errors.code ? 'text-destructive' : 'text-muted-foreground'"
          >
            {{ errors.code ?? t("panel.people.pair.codeHint") }}
          </p>
        </div>
      </form>

      <DialogFooter>
        <Button
          variant="outline"
          :disabled="isSubmitting"
          @click="open = false"
        >
          {{ t("panel.common.cancel") }}
        </Button>
        <LoadingButton type="submit" :form="formId" :loading="isSubmitting">
          {{ t("guest.connectTv") }}
        </LoadingButton>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

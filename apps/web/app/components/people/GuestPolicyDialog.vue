<script setup lang="ts">
import type {
  GuestAccount,
  GuestPolicyInput,
  Library,
} from '@torsher/api-client'
import { CircleAlertIcon } from '@lucide/vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { useI18n } from 'vue-i18n'
import * as z from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import LoadingButton from '~/components/LoadingButton.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { cn } from '~/lib/utils'
import { api } from '~/services/api'

const props = defineProps<{
  account?: GuestAccount
  reset?: boolean
  libraries: Library[]
  origin: string
}>()
const emit = defineEmits<{
  saved: []
  invite: [
    url: string,
    origin: string,
    kind: 'invite' | 'reset',
    invitationId?: string,
  ]
}>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const formId = useId()
const NO_LIMIT = 'none'
const requiresOrigin = computed(() => !props.account || !!props.reset)

function serverOrigin(input: string) {
  try {
    const url = new URL(input.trim())
    if (
      (url.protocol === 'http:' || url.protocol === 'https:')
      && !url.username
      && !url.password
      && !url.search
      && !url.hash
      && url.pathname === '/'
    ) {
      return url.origin
    }
  }
  catch {
    return undefined
  }
}

const schema = computed(() =>
  toTypedSchema(
    z.object({
      ageLimit: z.enum([NO_LIMIT, '6', '12', '16', '18']),
      libraryIds: z.array(z.string()).max(100),
      canRequest: z.boolean(),
      origin: z
        .string()
        .refine(
          value => !requiresOrigin.value || !!serverOrigin(value),
          t('state.unknown.title'),
        ),
    }),
  ),
)
const {
  handleSubmit,
  resetForm,
  defineField,
  setFieldValue,
  isSubmitting,
  errors,
} = useForm({
  validationSchema: schema,
})
const [ageLimit] = defineField('ageLimit')
const [libraryIds] = defineField('libraryIds')
const [canRequest] = defineField('canRequest')
const [origin] = defineField('origin')
const failed = ref(false)

function setLibrary(id: string, checked: boolean) {
  const current = libraryIds.value ?? []
  setFieldValue(
    'libraryIds',
    checked
      ? [...new Set([...current, id])]
      : current.filter(item => item !== id),
  )
}

watch(open, (visible) => {
  if (!visible)
    return
  failed.value = false
  const account = props.account
  resetForm({
    values: {
      ageLimit: account?.ageLimit
        ? (String(account.ageLimit) as '6' | '12' | '16' | '18')
        : NO_LIMIT,
      libraryIds: [...(account?.libraryIds ?? [])],
      canRequest: account?.canRequest ?? false,
      origin: props.origin,
    },
  })
})

const submit = handleSubmit(async (values) => {
  failed.value = false
  const policy: GuestPolicyInput = {
    ageLimit:
      values.ageLimit !== NO_LIMIT
        ? (Number(values.ageLimit) as NonNullable<GuestPolicyInput['ageLimit']>)
        : null,
    libraryIds: values.libraryIds,
    canRequest: values.canRequest,
  }
  try {
    if (props.account && !props.reset) {
      await withErrorMode('silent', () =>
        api.guests.putGuest(props.account!.id, policy))
    }
    else {
      const base = serverOrigin(values.origin)
      if (!base)
        return
      const reset = !!(props.account && props.reset)
      if (reset) {
        const { token } = await withErrorMode('silent', () =>
          api.guests.resetGuest(props.account!.id))
        emit(
          'invite',
          `${base}/#/guest/reset?token=${encodeURIComponent(token)}`,
          base,
          'reset',
        )
      }
      else {
        const invitation = await withErrorMode('silent', () =>
          api.guests.postGuestInvitation(policy))
        emit(
          'invite',
          `${base}/#/invite?token=${encodeURIComponent(invitation.token)}`,
          base,
          'invite',
          invitation.id,
        )
      }
    }
    open.value = false
    emit('saved')
  }
  catch {
    failed.value = true
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      :class="
        cn(
          dialogSheetClass,
          'grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden',
        )
      "
    >
      <DialogHeader>
        <DialogTitle>
          {{
            reset
              ? t("guest.resetPassword")
              : (account?.username ?? t("guest.invite"))
          }}
        </DialogTitle>
      </DialogHeader>
      <form
        :id="formId"
        class="-m-1 grid min-h-0 content-start gap-4 overflow-y-auto p-1"
        novalidate
        @submit="submit"
      >
        <Alert v-if="failed" variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>{{ t("state.unknown.title") }}</AlertDescription>
        </Alert>
        <div v-if="requiresOrigin" class="grid gap-2">
          <Label for="guest-origin">{{ t("guest.serverAddress") }}</Label>
          <Input
            id="guest-origin"
            v-model="origin"
            type="url"
            :aria-invalid="!!errors.origin || undefined"
          />
          <p v-if="errors.origin" class="text-[12.5px] text-destructive">
            {{ errors.origin }}
          </p>
        </div>
        <fieldset v-if="!reset" class="grid gap-2">
          <legend class="mb-2 text-sm font-medium">
            {{ t("guest.libraries") }}
          </legend>
          <label
            v-for="library in libraries"
            :key="library.id"
            class="flex cursor-pointer items-start gap-2.5 text-[13.5px]"
          >
            <Checkbox
              class="mt-0.5"
              :model-value="(libraryIds ?? []).includes(library.id)"
              @update:model-value="
                (checked) => setLibrary(library.id, checked === true)
              "
            />
            <span>{{ library.name }}</span>
          </label>
        </fieldset>
        <div v-if="!reset" class="grid gap-2">
          <Label for="guest-age">{{
            t("panel.people.profileDialog.ageLimit")
          }}</Label>
          <Select v-model="ageLimit">
            <SelectTrigger id="guest-age" class="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent class="max-w-[var(--reka-select-trigger-width)]">
              <SelectItem :value="NO_LIMIT">
                {{ t("panel.people.profileDialog.noLimits") }}
              </SelectItem>
              <SelectItem
                v-for="age in [6, 12, 16, 18]"
                :key="age"
                :value="String(age)"
              >
                {{ age }}+
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <label
          v-if="!reset"
          class="flex cursor-pointer items-start gap-2.5 text-[13.5px]"
        >
          <Checkbox
            class="mt-0.5"
            :model-value="!!canRequest"
            @update:model-value="canRequest = $event === true"
          />
          <span>{{ t("guest.canRequest") }}</span>
        </label>
      </form>
      <DialogFooter>
        <Button type="button" variant="outline" @click="open = false">
          {{ t("panel.common.cancel") }}
        </Button>
        <LoadingButton type="submit" :form="formId" :loading="isSubmitting">
          {{
            t(
              reset
                ? "guest.resetPassword"
                : account
                  ? "panel.common.save"
                  : "guest.createInvitation",
            )
          }}
        </LoadingButton>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

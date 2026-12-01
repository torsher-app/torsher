<script setup lang="ts">
import type {
  GuestAccount,
  GuestPolicyInput,
  Library,
} from '@torsher/api-client'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { useI18n } from 'vue-i18n'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import LoadingButton from '~/components/LoadingButton.vue'
import { api } from '~/services/api'

const props = defineProps<{
  account?: GuestAccount
  reset?: boolean
  libraries: Library[]
  origin: string
}>()
const emit = defineEmits<{
  saved: []
  invite: [url: string, origin: string, kind: 'invite' | 'reset']
}>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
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
      ageLimit: z.enum(['', '6', '12', '16', '18']),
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
const { handleSubmit, resetForm, defineField, isSubmitting, errors } = useForm({
  validationSchema: schema,
})
const [ageLimit] = defineField('ageLimit')
const [libraryIds] = defineField('libraryIds')
const [canRequest] = defineField('canRequest')
const [origin] = defineField('origin')
const failed = ref(false)

watch(open, (visible) => {
  if (!visible)
    return
  failed.value = false
  const account = props.account
  resetForm({
    values: {
      ageLimit: account?.ageLimit
        ? (String(account.ageLimit) as '6' | '12' | '16' | '18')
        : '',
      libraryIds: [...(account?.libraryIds ?? [])],
      canRequest: account?.canRequest ?? false,
      origin: props.origin,
    },
  })
})

const submit = handleSubmit(async (values) => {
  failed.value = false
  const policy: GuestPolicyInput = {
    ageLimit: values.ageLimit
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
      const reset = props.account && props.reset
      const { token } = await withErrorMode('silent', () =>
        reset
          ? api.guests.resetGuest(props.account!.id)
          : api.guests.postGuestInvitation(policy))
      const path = reset ? '/guest/reset' : '/invite'
      emit(
        'invite',
        `${base}/#${path}?token=${encodeURIComponent(token)}`,
        base,
        reset ? 'reset' : 'invite',
      )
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
    <DialogContent class="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {{
            reset
              ? t("guest.resetPassword")
              : (account?.username ?? t("guest.invite"))
          }}
        </DialogTitle>
      </DialogHeader>
      <form class="grid gap-4" novalidate @submit="submit">
        <p v-if="failed" class="text-destructive" role="alert">
          {{ t("state.unknown.title") }}
        </p>
        <div v-if="requiresOrigin" class="grid gap-2">
          <Label for="guest-origin">{{ t("guest.serverAddress") }}</Label>
          <Input
            id="guest-origin"
            v-model="origin"
            type="url"
            :aria-invalid="!!errors.origin"
          />
          <p v-if="errors.origin" class="text-destructive" role="alert">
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
            class="flex items-center gap-2"
          >
            <input
              v-model="libraryIds"
              type="checkbox"
              :value="library.id"
              class="size-4"
            >
            {{ library.name }}
          </label>
        </fieldset>
        <div v-if="!reset" class="grid gap-2">
          <Label for="guest-age">{{
            t("panel.people.profileDialog.ageLimit")
          }}</Label>
          <select
            id="guest-age"
            v-model="ageLimit"
            class="h-9 rounded-md border bg-background px-3"
          >
            <option value="">
              {{ t("panel.people.profileDialog.noLimits") }}
            </option>
            <option
              v-for="age in [6, 12, 16, 18]"
              :key="age"
              :value="String(age)"
            >
              {{ age }}+
            </option>
          </select>
        </div>
        <label v-if="!reset" class="flex items-center gap-2">
          <input v-model="canRequest" type="checkbox" class="size-4">
          {{ t("guest.canRequest") }}
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" @click="open = false">
            {{ t("panel.common.cancel") }}
          </Button>
          <LoadingButton type="submit" :loading="isSubmitting">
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
      </form>
    </DialogContent>
  </Dialog>
</template>

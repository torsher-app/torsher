<script setup lang="ts">
import type {
  GuestAccount,
  GuestDevice,
  GuestList,
  Library,
} from '@torsher/api-client'
import {
  CircleAlertIcon,
  EllipsisIcon,
  KeyRoundIcon,
  MonitorIcon,
  PencilIcon,
  TvIcon,
  UserXIcon,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import { useI18n } from 'vue-i18n'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import ListGroup from '~/components/ListGroup.vue'
import QrCode from '~/components/QrCode.vue'
import { copyText } from '~/lib/clipboard'
import { formatDateTime } from '~/lib/format'
import { api } from '~/services/api'
import GuestConnectTvDialog from './GuestConnectTvDialog.vue'
import GuestPolicyDialog from './GuestPolicyDialog.vue'
import GuestRequestsSection from './GuestRequestsSection.vue'

const { t, locale } = useI18n()
const { tvUrl } = useRuntimeConfig().public
const guests = shallowRef<GuestList>()
const libraries = shallowRef<Library[]>([])
const editing = ref<GuestAccount>()
const policyOpen = ref(false)
const resetMode = ref(false)
const failure = ref(false)
const pending = ref(false)
const link = ref('')
const linkInvitationId = ref<string>()
const linkLabel = ref('guest.copyLink')
const origin = ref('')
const devicesFor = ref<GuestAccount>()
const devices = shallowRef<GuestDevice[]>([])
const revoke = ref<GuestAccount>()
const connectTvTarget = ref<GuestAccount | null>(null)
const isConnectTvOpen = computed({
  get: () => !!connectTvTarget.value,
  set: (isOpen: boolean) => {
    if (!isOpen)
      connectTvTarget.value = null
  },
})

const invitationStates = {
  pending: 'guest.invitePending',
  expired: 'guest.inviteExpired',
  revoked: 'guest.accessRevoked',
} as const

async function load() {
  failure.value = false
  try {
    const [accounts, available] = await Promise.all([
      withErrorMode('silent', () => api.guests.getGuests()),
      withErrorMode('silent', () => api.libraries.getLibraries()),
    ])
    guests.value = accounts
    libraries.value = available.items
  }
  catch {
    failure.value = true
  }
}

function edit(account?: GuestAccount) {
  resetMode.value = false
  editing.value = account
  policyOpen.value = true
}

function onInvite(
  url: string,
  host: string,
  kind: 'invite' | 'reset',
  invitationId?: string,
) {
  link.value = url
  linkInvitationId.value = invitationId
  linkLabel.value = kind === 'reset' ? 'guest.resetLink' : 'guest.copyLink'
  origin.value = host
}

function clearLink() {
  link.value = ''
  linkInvitationId.value = undefined
}

async function copy() {
  try {
    await copyText(link.value)
    toast.success(t('guest.linkCopied'))
  }
  catch {
    toast.error(t('state.unknown.title'))
  }
}

async function refreshDevices(account: GuestAccount) {
  const result = await withErrorMode('silent', () =>
    api.guests.getGuestDevices(account.id))
  if (devicesFor.value?.id === account.id)
    devices.value = result.devices
}

async function perform(action: () => Promise<unknown>) {
  pending.value = true
  try {
    await action()
  }
  catch {
    toast.error(t('state.unknown.title'))
  }
  finally {
    pending.value = false
  }
}

function passwordReset(account: GuestAccount) {
  editing.value = account
  resetMode.value = true
  policyOpen.value = true
}

function disable(account: GuestAccount) {
  return perform(async () => {
    await withErrorMode('silent', () => api.guests.disableGuest(account.id))
    revoke.value = undefined
    await load()
  })
}

function revokeDevice(account: GuestAccount, device: GuestDevice) {
  return perform(async () => {
    await withErrorMode('silent', () =>
      api.guests.deleteGuestDevice(account.id, device.id))
    await refreshDevices(account)
  })
}

function revokeInvitation(id: string) {
  return perform(async () => {
    await withErrorMode('silent', () => api.guests.deleteGuestInvitation(id))
    if (linkInvitationId.value === id)
      clearLink()
    await load()
  })
}

let deviceRefreshTimer: ReturnType<typeof setTimeout> | undefined

function showDevices(account: GuestAccount) {
  if (devicesFor.value?.id === account.id) {
    devicesFor.value = undefined
    return
  }
  devices.value = []
  devicesFor.value = account
  void perform(() => refreshDevices(account))
}

function onGuestTvConnected(account: GuestAccount) {
  clearTimeout(deviceRefreshTimer)
  if (devicesFor.value?.id !== account.id)
    return
  void perform(() => refreshDevices(account))
  // ТВ забирает сессию при очередном опросе (раз в 3 с), поэтому обновляем список повторно.
  deviceRefreshTimer = setTimeout(() => {
    if (devicesFor.value?.id === account.id)
      void refreshDevices(account)
  }, 3500)
}

onBeforeUnmount(() => {
  clearTimeout(deviceRefreshTimer)
})

onMounted(() => {
  origin.value = new URL(tvUrl, window.location.href).origin
  void load()
})
</script>

<template>
  <section :aria-label="t('guest.group')">
    <ListGroup :title="t('guest.group')">
      <template #actions>
        <Button
          variant="ghost"
          size="sm"
          class="h-7"
          :disabled="!guests"
          @click="edit()"
        >
          {{ t("guest.invite") }}
        </Button>
      </template>
    </ListGroup>
    <div v-if="failure" class="border-b px-4 py-3">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertDescription
          class="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{{ t("state.unknown.title") }}</span>
          <Button variant="outline" size="sm" @click="load">
            {{ t("panel.common.retry") }}
          </Button>
        </AlertDescription>
      </Alert>
    </div>
    <div
      v-if="link"
      class="flex flex-wrap items-center gap-4 border-b px-4 py-3"
    >
      <QrCode
        :value="link"
        :label="t('guest.inviteQrAlt')"
        class="size-28 shrink-0"
      />
      <div class="flex min-w-0 flex-1 basis-60 flex-wrap items-end gap-2">
        <div class="grid min-w-0 flex-1 basis-52 gap-2">
          <Label for="guest-share-link">{{ t(linkLabel) }}</Label>
          <Input id="guest-share-link" :model-value="link" readonly />
        </div>
        <Button variant="outline" @click="copy">
          {{ t("guest.copyLink") }}
        </Button>
        <Button variant="ghost" @click="clearLink">
          {{ t("panel.common.close") }}
        </Button>
      </div>
    </div>
    <ul v-if="guests">
      <li
        v-for="account in guests.accounts"
        :key="account.id"
        class="border-b px-4 py-3"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <strong class="break-words">{{ account.username }}</strong>
            <Badge v-if="!account.active" variant="secondary">
              {{ t("guest.accessRevoked") }}
            </Badge>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                variant="ghost"
                size="icon-sm"
                class="shrink-0 text-muted-foreground"
                :disabled="pending"
                :aria-label="t('guest.actions', { name: account.username })"
              >
                <EllipsisIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-52">
              <DropdownMenuItem @select="edit(account)">
                <PencilIcon aria-hidden="true" />
                {{ t("panel.people.profiles.edit") }}
              </DropdownMenuItem>
              <DropdownMenuItem @select="showDevices(account)">
                <MonitorIcon aria-hidden="true" />
                {{ t("panel.people.devices.group") }}
              </DropdownMenuItem>
              <DropdownMenuItem
                v-if="account.active"
                @select="connectTvTarget = account"
              >
                <TvIcon aria-hidden="true" />
                {{ t("guest.connectTv") }}
              </DropdownMenuItem>
              <DropdownMenuItem @select="passwordReset(account)">
                <KeyRoundIcon aria-hidden="true" />
                {{ t("guest.resetPassword") }}
              </DropdownMenuItem>
              <template v-if="account.active">
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  @select="revoke = account"
                >
                  <UserXIcon aria-hidden="true" />
                  {{ t("guest.revokeAccess") }}
                </DropdownMenuItem>
              </template>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div v-if="revoke?.id === account.id" class="mt-3 flex flex-wrap gap-2">
          <Button
            variant="destructive"
            size="sm"
            :disabled="pending"
            @click="disable(account)"
          >
            {{ t("guest.revokeAccess") }}
          </Button>
          <Button variant="ghost" size="sm" @click="revoke = undefined">
            {{ t("panel.common.cancel") }}
          </Button>
        </div>
        <ul v-if="devicesFor?.id === account.id" class="mt-3 grid gap-2">
          <li
            v-for="device in devices"
            :key="device.id"
            class="flex flex-wrap items-center gap-3"
          >
            <span>{{ t(`panel.people.devices.types.${device.kind}`) }}</span>
            <time :datetime="device.createdAt">{{
              formatDateTime(device.createdAt, locale)
            }}</time>
            <Button
              variant="ghost"
              size="sm"
              :disabled="pending"
              @click="revokeDevice(account, device)"
            >
              {{ t("panel.people.devices.revoke") }}
            </Button>
          </li>
        </ul>
      </li>
      <li
        v-for="invitation in guests.invitations.filter(
          (item) => item.status !== 'accepted',
        )"
        :key="invitation.id"
        class="flex flex-wrap items-center gap-3 border-b px-4 py-3"
      >
        <span>{{
          t(
            invitationStates[
              invitation.status as keyof typeof invitationStates
            ],
          )
        }}</span>
        <time :datetime="invitation.expiresAt">{{
          formatDateTime(invitation.expiresAt, locale)
        }}</time>
        <Button
          v-if="invitation.status === 'pending'"
          variant="outline"
          size="sm"
          :disabled="pending"
          @click="revokeInvitation(invitation.id)"
        >
          {{ t("guest.revokeInvitation") }}
        </Button>
      </li>
    </ul>
    <GuestConnectTvDialog
      v-model:open="isConnectTvOpen"
      :account="connectTvTarget"
      @connected="onGuestTvConnected"
    />
    <GuestPolicyDialog
      v-model:open="policyOpen"
      :account="editing"
      :reset="resetMode"
      :libraries="libraries"
      :origin="origin"
      @saved="load"
      @invite="onInvite"
    />
  </section>
  <GuestRequestsSection />
</template>

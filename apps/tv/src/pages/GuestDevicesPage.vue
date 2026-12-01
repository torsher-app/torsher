<script setup lang="ts">
import type { GuestDevice } from '@torsher/api-client'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { expireSession, session } from '../session.ts'

const { t, locale } = useI18n()
const router = useRouter()
const devices = ref<GuestDevice[]>([])
const code = ref('')
const status = ref('')
const pending = ref(false)

function date(value: string) {
  return new Date(value).toLocaleDateString(locale.value.replace('_', '-'))
}

async function load() {
  if (session.guest?.kind !== 'browser')
    return
  try {
    devices.value = (await api.guests.getMyGuestDevices()).devices
  }
  catch {
    status.value = 'state.unknown.title'
  }
}

async function confirm() {
  if (!code.value.trim() || pending.value)
    return
  pending.value = true
  try {
    await api.guests.confirmGuestPairing({ code: code.value.trim() })
    code.value = ''
    status.value = 'guest.tvConnected'
    await load()
  }
  catch {
    status.value = 'guest.tvConnectFailed'
  }
  finally {
    pending.value = false
  }
}

async function revoke(device: GuestDevice) {
  try {
    await api.guests.deleteMyGuestDevice(device.id)
    if (device.current) {
      expireSession()
      await router.replace('/connect')
    }
    else {
      await load()
    }
  }
  catch {
    status.value = 'state.unknown.title'
  }
}

async function signOut() {
  try {
    await api.guests.signoutGuest()
    expireSession()
    await router.replace('/connect')
  }
  catch {
    status.value = 'state.unknown.title'
  }
}
void load()
</script>

<template>
  <main class="guest-devices">
    <h1>{{ t("panel.people.devices.group") }}</h1>
    <FocusSection name="guest-devices" autofocus>
      <form v-if="session.guest?.kind === 'browser'" @submit.prevent="confirm">
        <label>
          {{ t("guest.tvCode") }}
          <input
            v-model="code"
            v-focusable
            required
            maxlength="32"
            autocomplete="off"
          >
        </label>
        <ActionButton
          v-focusable
          primary
          type="submit"
          :label="t('guest.connectTv')"
          :disabled="pending"
        />
      </form>
      <p v-if="status" role="status">
        {{ t(status) }}
      </p>
      <ul>
        <li v-for="device in devices" :key="device.id">
          <span>{{
            t(
              device.kind === "tv"
                ? "panel.people.devices.types.tv"
                : "panel.people.devices.types.browser",
            )
          }}</span>
          <time :datetime="device.createdAt">{{ date(device.createdAt) }}</time>
          <ActionButton
            v-focusable
            :label="t('panel.people.devices.revoke')"
            @click="revoke(device)"
          />
        </li>
      </ul>
      <ButtonRow>
        <ActionButton
          v-focusable
          :label="t('nav.home')"
          @click="router.replace('/')"
        />
        <ActionButton
          v-focusable
          :label="t('panel.account.logout')"
          @click="signOut"
        />
      </ButtonRow>
    </FocusSection>
  </main>
</template>

<style scoped>
.guest-devices {
  padding: var(--safe-y) var(--safe-x);
}
.guest-devices form,
.guest-devices li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}
.guest-devices input {
  margin-inline: var(--space-3);
  color: var(--color-text);
  background: var(--color-glass);
  padding: var(--space-3);
}

.guest-devices input:focus {
  outline: var(--focus-ring-width) solid var(--color-focus);
}
</style>

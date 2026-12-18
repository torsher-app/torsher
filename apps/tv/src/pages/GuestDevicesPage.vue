<script setup lang="ts">
import type { GuestDevice } from '@torsher/api-client'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppRail from '../components/AppRail.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { useFocus } from '../focus/index.ts'
import { expireSession, session } from '../session.ts'

const RAIL_SECTION = 'rail-guest-devices'
const FORM_SECTION = 'guest-devices-form'
const CONTENT_SECTION = 'guest-devices'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const focus = useFocus()
const screen = ref<HTMLElement>()
const list = ref<HTMLUListElement>()
const devices = ref<GuestDevice[]>([])
const code = ref('')
const status = ref('')
const statusError = ref(false)
const pending = ref(false)
const revokingId = ref<string>()
let unmounted = false

function pad(value: number) {
  return value < 10 ? `0${value}` : String(value)
}

function date(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime()))
    return ''
  const tag = locale.value.replace('_', '-')
  try {
    if (
      typeof Intl !== 'undefined'
      && Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0
    ) {
      return new Intl.DateTimeFormat(tag).format(parsed)
    }
  }
  catch {
    // Ниже — числовой формат для урезанного ICU на ТВ
  }
  return `${pad(parsed.getDate())}.${pad(parsed.getMonth() + 1)}.${parsed.getFullYear()}`
}

async function load() {
  if (session.guest?.kind !== 'browser')
    return
  try {
    devices.value = (await api.guests.getMyGuestDevices()).devices
  }
  catch {
    status.value = 'state.unknown.title'
    statusError.value = true
  }
}

async function confirm() {
  if (!code.value.trim() || pending.value)
    return
  pending.value = true
  statusError.value = false
  try {
    await api.guests.confirmGuestPairing({ code: code.value.trim() })
    code.value = ''
    status.value = 'guest.tvConnected'
    await load()
  }
  catch {
    status.value = 'guest.tvConnectFailed'
    statusError.value = true
  }
  finally {
    pending.value = false
  }
}

async function revoke(device: GuestDevice) {
  if (revokingId.value)
    return
  const index = devices.value.findIndex(item => item.id === device.id)
  const previous = focus.current()
  revokingId.value = device.id
  statusError.value = false
  try {
    await api.guests.deleteMyGuestDevice(device.id)
    if (device.current) {
      expireSession()
      await router.replace('/connect')
      return
    }
    await load()
    if (unmounted || !screen.value?.isConnected)
      return
    await nextTick()
    if (unmounted || !screen.value?.isConnected)
      return
    if (previous && (!previous.isConnected || !focus.current())) {
      const rows = list.value?.querySelectorAll<HTMLLIElement>('li')
      const target
        = rows?.[Math.min(index, rows.length - 1)]?.querySelector<HTMLElement>(
          '[data-focusable]',
        )
      if (!target || !focus.focusOn(target))
        focus.activate(CONTENT_SECTION)
    }
  }
  catch {
    status.value = 'state.unknown.title'
    statusError.value = true
  }
  finally {
    revokingId.value = undefined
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
    statusError.value = true
  }
}

onBeforeUnmount(() => {
  unmounted = true
})

watch(
  () => route.query.code,
  (raw) => {
    if (typeof raw !== 'string')
      return
    const normalized = raw
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6)
    if (!normalized)
      return
    code.value = normalized
    void router.replace({ path: '/guest/devices', query: {} })
  },
  { immediate: true },
)

void load()
</script>

<template>
  <main ref="screen" class="screen guest-devices">
    <h1 class="guest-devices__title">
      {{ t("panel.people.devices.group") }}
    </h1>

    <FocusSection
      v-if="session.guest?.kind === 'browser'"
      :name="FORM_SECTION"
      :edges="{ left: RAIL_SECTION, down: CONTENT_SECTION }"
      class="guest-devices__form-section"
    >
      <form class="guest-devices__form" @submit.prevent="confirm">
        <label class="guest-devices__label" for="guest-tv-code">
          {{ t("guest.tvCode") }}
        </label>
        <input
          id="guest-tv-code"
          v-model="code"
          v-focusable
          class="field guest-devices__input"
          required
          maxlength="32"
          autocomplete="off"
        >
        <ActionButton
          v-focusable
          primary
          type="submit"
          :label="t('guest.connectTv')"
          :aria-disabled="pending || undefined"
        />
      </form>
    </FocusSection>

    <p
      v-if="status"
      class="guest-devices__status"
      :class="{ 'guest-devices__status--error': statusError }"
      role="status"
    >
      {{ t(status) }}
    </p>

    <FocusSection
      :name="CONTENT_SECTION"
      :edges="{
        left: RAIL_SECTION,
        up: session.guest?.kind === 'browser' ? FORM_SECTION : undefined,
      }"
      autofocus
    >
      <ul v-if="devices.length" ref="list" class="guest-devices__list">
        <li
          v-for="device in devices"
          :key="device.id"
          class="guest-devices__item"
        >
          <span class="guest-devices__kind">{{
            t(
              device.kind === "tv"
                ? "panel.people.devices.types.tv"
                : "panel.people.devices.types.browser",
            )
          }}</span>
          <time class="guest-devices__date" :datetime="device.createdAt">{{
            date(device.createdAt)
          }}</time>
          <ActionButton
            v-focusable
            :aria-disabled="revokingId === device.id || undefined"
            :label="t('panel.people.devices.revoke')"
            @click="revoke(device)"
          />
        </li>
      </ul>
      <ButtonRow class="guest-devices__actions">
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

    <AppRail
      current="guestDevices"
      :section="RAIL_SECTION"
      :content="CONTENT_SECTION"
    />
  </main>
</template>

<style scoped>
.guest-devices {
  max-width: calc(var(--content-x) + var(--u) * 1200);
}

.guest-devices__title {
  margin: 0 0 var(--space-5);
  font-size: var(--font-size-xl);
}

.guest-devices__form-section {
  margin-bottom: var(--space-4);
}

.guest-devices__form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.guest-devices__label {
  margin-bottom: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  font-weight: 500;
}

.guest-devices__input {
  width: calc(var(--u) * 520);
  max-width: 100%;
  height: calc(var(--u) * 84);
  margin: 0 0 var(--space-3);
  padding: 0 calc(var(--u) * 26);
  font-size: var(--font-size-m);
  font-weight: 600;
}

.guest-devices__status {
  margin: 0 0 var(--space-4);
  color: var(--color-ok);
  font-size: var(--font-size-s);
}

.guest-devices__status--error {
  color: var(--color-bad);
}

.guest-devices__list {
  margin: 0 0 var(--space-4);
  padding: 0;
  list-style: none;
}

.guest-devices__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: var(--space-3);
}

.guest-devices__kind {
  margin-right: var(--space-3);
  font-weight: 600;
}

.guest-devices__date {
  margin-right: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  font-variant-numeric: tabular-nums;
}

.guest-devices__actions {
  margin-top: var(--space-2);
}
</style>

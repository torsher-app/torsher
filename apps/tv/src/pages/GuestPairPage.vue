<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppLoader from '../components/AppLoader.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { formatCode } from '../lib/pairing.ts'
import { safeNext } from '../lib/session.ts'
import { enterGuest } from '../session.ts'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const code = ref('')
const error = ref(false)
const serverAddress = window.location.origin
let timer: ReturnType<typeof setTimeout> | undefined
let generation = 0

async function start() {
  const active = ++generation
  clearTimeout(timer)
  code.value = ''
  error.value = false
  try {
    const pairing = await api.guests.startGuestPairing()
    if (generation !== active)
      return
    code.value = formatCode(pairing.code)
    const poll = async () => {
      if (generation !== active)
        return
      if (Date.now() >= Date.parse(pairing.expiresAt)) {
        void start()
        return
      }
      try {
        const { status } = await api.guests.claimGuestPairing({
          secret: pairing.secret,
        })
        if (generation !== active)
          return
        if (status === 'paired') {
          const guest = await api.guests.getGuestMe()
          if (generation === active) {
            enterGuest(guest)
            await router.replace(safeNext(route.query.next) ?? '/')
          }
        }
        else {
          timer = setTimeout(poll, 3000)
        }
      }
      catch {
        if (generation === active)
          error.value = true
      }
    }
    timer = setTimeout(poll, 3000)
  }
  catch {
    if (generation === active)
      error.value = true
  }
}
void start()
onBeforeUnmount(() => {
  generation++
  clearTimeout(timer)
})
</script>

<template>
  <main class="guest-pair">
    <h1>{{ t("guest.guestTvSetup") }}</h1>
    <p>{{ t("guest.tvInstructions") }}</p>
    <p>{{ serverAddress }}</p>
    <p v-if="error" role="alert">
      {{ t("guest.tvConnectFailed") }}
    </p>
    <strong v-else-if="code" aria-live="polite">{{ code }}</strong>
    <AppLoader v-else />
    <FocusSection name="guest-pair" autofocus>
      <ButtonRow>
        <ActionButton
          v-if="error"
          v-focusable
          :label="t('state.retry')"
          @click="start"
        />
        <ActionButton
          v-focusable
          :label="t('panel.common.cancel')"
          @click="router.replace({ path: '/connect', query: route.query })"
        />
      </ButtonRow>
    </FocusSection>
  </main>
</template>

<style scoped>
.guest-pair {
  max-width: 48rem;
  margin: auto;
  padding: var(--safe-y) var(--safe-x);
}
.guest-pair strong {
  display: block;
  font-size: var(--font-size-xl);
  margin: var(--space-4) 0;
}
</style>

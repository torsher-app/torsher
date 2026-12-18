<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppIcon from '../components/AppIcon.vue'
import AppLoader from '../components/AppLoader.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import QrCode from '../components/QrCode.vue'
import { formatCode, guestPairUrl } from '../lib/pairing.ts'
import { safeNext } from '../lib/session.ts'
import { enterGuest } from '../session.ts'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const rawCode = ref('')
const code = computed(() => (rawCode.value ? formatCode(rawCode.value) : ''))
const qrUrl = computed(() =>
  rawCode.value ? guestPairUrl(rawCode.value, window.location) : '',
)
const error = ref(false)
const serverAddress = window.location.origin
let timer: ReturnType<typeof setTimeout> | undefined
let generation = 0

async function start() {
  const active = ++generation
  clearTimeout(timer)
  rawCode.value = ''
  error.value = false
  try {
    const pairing = await api.guests.startGuestPairing()
    if (generation !== active)
      return
    rawCode.value = pairing.code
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
    <div class="guest-pair__brand">
      <AppIcon name="brand" />
      <span class="guest-pair__brand-name">Torsher</span>
    </div>

    <div class="guest-pair__body">
      <div class="guest-pair__guide">
        <h1 class="guest-pair__title">
          {{ t("guest.guestTvSetup") }}
        </h1>
        <p class="guest-pair__instructions">
          {{ t("guest.tvInstructions") }}
        </p>
        <p class="guest-pair__address">
          {{ serverAddress }}
        </p>

        <FocusSection name="guest-pair" autofocus>
          <ButtonRow class="guest-pair__actions">
            <ActionButton
              v-if="error"
              v-focusable
              primary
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
      </div>

      <div class="guest-pair__card" aria-live="polite">
        <p v-if="error" class="guest-pair__error" role="alert">
          {{ t("guest.tvConnectFailed") }}
        </p>
        <template v-else-if="code">
          <QrCode
            :value="qrUrl"
            :label="t('guest.qrAlt')"
            class="guest-pair__qr"
          />
          <strong class="guest-pair__code">{{ code }}</strong>
        </template>
        <AppLoader v-else />
      </div>
    </div>
  </main>
</template>

<style scoped>
.guest-pair {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  padding: var(--safe-y) var(--safe-x);
}

.guest-pair__brand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: calc(var(--u) * 64);
  color: var(--color-accent);
  font-size: calc(var(--u) * 40);
}

.guest-pair__brand-name {
  margin-left: calc(var(--u) * 18);
  color: var(--color-text);
  font-size: calc(var(--u) * 30);
  font-weight: 600;
}

.guest-pair__body {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  padding-left: calc(var(--u) * 72);
}

.guest-pair__guide {
  width: calc(var(--u) * 820);
}

.guest-pair__title {
  margin: 0 0 var(--space-4);
  font-size: var(--font-size-xl);
  font-weight: 700;
  line-height: 1.15;
}

.guest-pair__instructions {
  margin: 0 0 var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-size-m);
}

.guest-pair__address {
  margin: 0 0 var(--space-6);
  color: var(--color-accent);
  font-size: var(--font-size-l);
  font-weight: 600;
  word-break: break-all;
}

.guest-pair__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: calc(var(--u) * 720);
  height: calc(var(--u) * 600);
  margin-right: calc(var(--u) * 72);
  padding: var(--space-5);
  border-radius: var(--radius-l);
  background: var(--color-surface);
  text-align: center;
}

.guest-pair__qr {
  width: calc(var(--u) * 320);
  height: calc(var(--u) * 320);
  margin-bottom: var(--space-4);
  border-radius: var(--radius-m);
}

.guest-pair__code {
  margin: 0;
  font-size: calc(var(--u) * 84);
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.guest-pair__error {
  margin: 0;
  color: var(--color-bad);
  font-size: var(--font-size-l);
}
</style>

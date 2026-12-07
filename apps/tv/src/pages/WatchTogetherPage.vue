<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppLoader from '../components/AppLoader.vue'
import AppRail from '../components/AppRail.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { useFocus } from '../focus/index.ts'
import {
  roomCommandId,
  watchTogetherEntry,
  watchTogetherInvitation,
} from '../lib/watchTogether.ts'

const CODE_LENGTH = 6
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const RAIL_SECTION = 'rail-watch-together'
const CONTENT_SECTION = 'watch-together-join'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const invite
  = typeof route.query.invite === 'string' ? route.query.invite : undefined
const clientId = roomCommandId()
const focus = useFocus()
const form = ref<HTMLFormElement>()
const joinButton = ref<InstanceType<typeof ActionButton>>()
const code = ref('')
const error = ref(
  router.options.history.state.watchTogetherUnavailable === true,
)
const pending = ref(false)

watch(pending, async () => {
  const previous = focus.current()
  if (!previous || !form.value?.contains(previous))
    return
  await nextTick()
  if (form.value && !previous.isConnected && !focus.current())
    focus.activate(CONTENT_SECTION)
})

let inactive = false
let attempt = 0
let delay: ReturnType<typeof setTimeout> | undefined

function focusJoinButton() {
  const el = joinButton.value?.$el
  if (el instanceof HTMLElement)
    focus.focusOn(el)
}

function press(digit: number) {
  if (pending.value || code.value.length >= CODE_LENGTH)
    return
  error.value = false
  code.value += String(digit)
  if (code.value.length === CODE_LENGTH)
    void nextTick(focusJoinButton)
}

function erase() {
  if (pending.value || !code.value.length)
    return
  error.value = false
  code.value = code.value.slice(0, -1)
}

function cancelPending() {
  attempt++
  clearTimeout(delay)
  pending.value = false
  void nextTick(() => focus.activate(CONTENT_SECTION))
}

function cancel() {
  if (pending.value) {
    cancelPending()
    return
  }
  inactive = true
  attempt++
  clearTimeout(delay)
  void router.replace('/')
}

async function poll(requestId: string, currentAttempt: number) {
  if (inactive || currentAttempt !== attempt)
    return
  try {
    const result = await api.watchTogether.postWatchTogetherJoinStatus({
      requestId,
      clientId,
    })
    if (inactive || currentAttempt !== attempt)
      return
    if (result.status === 'admitted') {
      watchTogetherEntry.value = result.state
      watchTogetherInvitation.value = undefined
      await router.replace('/play/library/room')
      return
    }
    delay = setTimeout(() => void poll(requestId, currentAttempt), 1000)
  }
  catch {
    if (!inactive && currentAttempt === attempt) {
      pending.value = false
      error.value = true
    }
  }
}

async function join(token?: string) {
  if (pending.value || (!token && !/^\d{6}$/.test(code.value)))
    return
  const currentAttempt = ++attempt
  pending.value = true
  error.value = false
  try {
    const request = await api.watchTogether.postWatchTogetherJoin(
      token ? { token, clientId } : { code: code.value, clientId },
    )
    if (!inactive && currentAttempt === attempt)
      void poll(request.requestId, currentAttempt)
  }
  catch {
    if (!inactive && currentAttempt === attempt) {
      pending.value = false
      error.value = true
    }
  }
}

function onPaste(event: ClipboardEvent) {
  if (pending.value)
    return
  const text = event.clipboardData?.getData('text') ?? ''
  const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH)
  if (!digits)
    return
  event.preventDefault()
  error.value = false
  code.value = digits
  if (digits.length === CODE_LENGTH)
    void nextTick(focusJoinButton)
}

const stopKey = focus.onKey((action) => {
  if (action.type === 'digit') {
    press(action.digit)
    return true
  }
  if (action.type === 'back') {
    if (pending.value) {
      cancelPending()
      return true
    }
    if (code.value.length > 0) {
      erase()
      return true
    }
    return false
  }
  return false
})

onMounted(() => {
  window.addEventListener('paste', onPaste)
  if (invite) {
    void router.replace('/watch-together')
    void join(invite)
  }
})

onBeforeUnmount(() => {
  inactive = true
  attempt++
  clearTimeout(delay)
  stopKey()
  window.removeEventListener('paste', onPaste)
})
</script>

<template>
  <main class="screen join-room">
    <AppRail
      current="watchTogether"
      :section="RAIL_SECTION"
      :content="CONTENT_SECTION"
    />

    <div class="join-room__body">
      <h1 class="join-room__title">
        {{ t("watchTogether.join") }}
      </h1>

      <FocusSection
        :name="CONTENT_SECTION"
        :edges="{ left: RAIL_SECTION }"
        autofocus
      >
        <form ref="form" class="join-room__form" @submit.prevent="join()">
          <template v-if="!pending">
            <span class="join-room__label">{{ t("watchTogether.code") }}</span>
            <div
              class="join-room__cells"
              role="group"
              :aria-label="t('watchTogether.code')"
            >
              <div class="join-room__group">
                <span
                  v-for="index in 3"
                  :key="index"
                  class="join-room__cell"
                  :class="{
                    'join-room__cell--filled': index <= code.length,
                    'join-room__cell--active': index === code.length + 1,
                  }"
                >{{ code[index - 1] ?? "" }}</span>
              </div>
              <div class="join-room__group">
                <span
                  v-for="index in 3"
                  :key="index + 3"
                  class="join-room__cell"
                  :class="{
                    'join-room__cell--filled': index + 3 <= code.length,
                    'join-room__cell--active': index + 3 === code.length + 1,
                  }"
                >{{ code[index + 2] ?? "" }}</span>
              </div>
            </div>

            <div class="join-room__keys">
              <button
                v-for="digit in KEYS"
                :key="digit"
                v-focusable
                class="action join-room__key"
                type="button"
                @click="press(digit)"
              >
                {{ digit }}
              </button>
              <button
                v-focusable
                class="action join-room__key join-room__key--zero"
                type="button"
                @click="press(0)"
              >
                0
              </button>
              <button
                v-focusable
                class="action join-room__key join-room__key--word"
                type="button"
                @click="erase"
              >
                {{ t("profiles.pin.erase") }}
              </button>
            </div>
          </template>

          <div v-else class="join-room__pending">
            <AppLoader />
            <p class="join-room__status" role="status">
              {{ t("watchTogether.pending") }}
            </p>
          </div>

          <p v-if="error" class="join-room__error" role="alert">
            {{ t("watchTogether.unavailable") }}
          </p>

          <ButtonRow center class="join-room__actions">
            <ActionButton
              v-if="!pending"
              ref="joinButton"
              v-focusable
              type="submit"
              primary
              :aria-disabled="code.length !== CODE_LENGTH || undefined"
              :label="t('watchTogether.join')"
              class="join-room__submit"
            />
            <ActionButton
              v-focusable
              :label="t('panel.common.cancel')"
              @click="cancel"
            />
          </ButtonRow>
        </form>
      </FocusSection>
    </div>
  </main>
</template>

<style scoped>
.join-room {
  display: flex;
  align-items: center;
  justify-content: center;
}

.join-room__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: calc(var(--u) * 720);
}

.join-room__title {
  margin: 0 0 var(--space-4);
  font-size: var(--font-size-xl);
  font-weight: 700;
  line-height: 1.1;
  text-align: center;
}

.join-room__form {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.join-room__form > * + * {
  margin-top: var(--space-4);
}

.join-room__label {
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.join-room__cells {
  display: flex;
  align-items: center;
}

.join-room__group {
  display: flex;
}

.join-room__group + .join-room__group {
  margin-left: calc(var(--u) * 28);
}

.join-room__cell + .join-room__cell {
  margin-left: calc(var(--u) * 12);
}

.join-room__cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--u) * 72);
  height: calc(var(--u) * 80);
  border: calc(var(--u) * 3) solid var(--color-line);
  border-radius: var(--radius-m);
  background: var(--color-surface);
  font-size: var(--font-size-l);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  transition:
    border-color var(--motion-fast) var(--motion-easing),
    background-color var(--motion-fast) var(--motion-easing);
}

.join-room__cell--active {
  border-color: var(--color-accent);
}

.join-room__cell--filled {
  background: var(--color-surface-raised);
}

.join-room__keys {
  display: grid;
  grid-template-columns: repeat(3, calc(var(--u) * 168));
  grid-auto-rows: calc(var(--u) * 76);
  grid-gap: calc(var(--u) * 16);
}

.join-room__key {
  justify-content: center;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  font-size: var(--font-size-l);
}

.join-room__key--zero {
  grid-column: 2;
}

.join-room__key--word {
  font-size: var(--font-size-s);
}

.join-room__pending {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-5) 0;
}

.join-room__status {
  margin: var(--space-3) 0 0;
  font-size: var(--font-size-m);
  font-weight: 500;
}

.join-room__error {
  margin: 0;
  color: var(--color-bad);
  font-size: var(--font-size-s);
  text-align: center;
}

.join-room__actions {
  width: 100%;
}

.join-room__submit[aria-disabled='true']:not(:focus) {
  opacity: 0.4;
}
</style>

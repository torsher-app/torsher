<script setup lang="ts">
import { getErrorStatus } from '@torsher/api-client'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import AppIcon from '../components/AppIcon.vue'
import AppLoader from '../components/AppLoader.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { useFocus } from '../focus/index.ts'
import { takeGuestLink } from '../lib/guestLink.ts'
import { safeNext } from '../lib/session.ts'
import { enterGuest } from '../session.ts'

const props = defineProps<{ mode: 'login' | 'invite' | 'reset' }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const focus = useFocus()
const token = props.mode === 'login' ? undefined : takeGuestLink(route.path)
const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)
const usernameInput = ref<HTMLInputElement>()
const passwordInput = ref<HTMLInputElement>()
const action = computed(() =>
  props.mode === 'invite'
    ? 'guest.acceptInvitation'
    : props.mode === 'reset'
      ? 'guest.resetPassword'
      : 'panel.auth.submit',
)

function focusInput(el: HTMLInputElement | undefined) {
  if (!el)
    return
  if (!focus.focusOn(el))
    el.focus()
}

function onUsernameEnter(event: KeyboardEvent) {
  if (!password.value) {
    event.preventDefault()
    focusInput(passwordInput.value)
  }
}

async function submit() {
  if (submitting.value || (props.mode !== 'login' && !token))
    return
  if (props.mode !== 'reset' && !username.value.trim()) {
    error.value = 'panel.auth.validation.usernameRequired'
    focusInput(usernameInput.value)
    return
  }
  if (!password.value) {
    error.value = 'panel.auth.validation.passwordRequired'
    focusInput(passwordInput.value)
    return
  }
  error.value = ''
  submitting.value = true
  try {
    const guest
      = props.mode === 'invite'
        ? await api.guests.acceptGuestInvitation({
            token: token!,
            username: username.value,
            password: password.value,
          })
        : props.mode === 'reset'
          ? await api.guests.acceptGuestReset({
              token: token!,
              password: password.value,
            })
          : await api.guests.signinGuest({
              username: username.value,
              password: password.value,
            })
    enterGuest(guest)
    await router.replace(safeNext(route.query.next) ?? '/')
  }
  catch (err) {
    const status = getErrorStatus(err)
    if (status === 401)
      password.value = ''
    error.value
      = status === 401 && props.mode === 'login'
        ? 'panel.auth.rejected'
        : status === 404 || status === 410
          ? 'guest.invalidLink'
          : 'panel.auth.failed'
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="guest-access">
    <div class="guest-access__brand">
      <AppIcon name="brand" />
      <span class="guest-access__brand-name">Torsher</span>
    </div>

    <div class="guest-access__body">
      <div class="guest-access__card">
        <h1 class="guest-access__title">
          {{ t(mode === "login" ? "guest.signIn" : action) }}
        </h1>
        <FocusSection name="guest-access" autofocus>
          <form
            v-if="mode === 'login' || token"
            novalidate
            class="guest-access__form"
            @submit.prevent="submit"
          >
            <label v-if="mode !== 'reset'" class="guest-access__group">
              <span class="guest-access__label">{{
                t("panel.auth.username")
              }}</span>
              <input
                ref="usernameInput"
                v-model="username"
                v-focusable
                class="field guest-access__field"
                autocomplete="username"
                @input="error = ''"
                @keydown.enter="onUsernameEnter"
              >
            </label>
            <label class="guest-access__group">
              <span class="guest-access__label">{{
                t("panel.auth.password")
              }}</span>
              <input
                ref="passwordInput"
                v-model="password"
                v-focusable
                class="field guest-access__field"
                type="password"
                :autocomplete="
                  mode === 'login' ? 'current-password' : 'new-password'
                "
                @input="error = ''"
              >
            </label>
            <p v-if="error" class="guest-access__error" role="alert">
              {{ t(error) }}
            </p>
            <ButtonRow class="guest-access__actions">
              <ActionButton
                v-focusable
                type="submit"
                primary
                :label="t(action)"
                :aria-disabled="submitting || undefined"
              >
                <template #icon>
                  <AppLoader
                    v-if="submitting"
                    :size="32"
                    class="action-button__icon"
                  />
                </template>
              </ActionButton>
              <ActionButton
                v-focusable
                :label="t('panel.common.cancel')"
                @click="
                  router.replace({ path: '/connect', query: route.query })
                "
              />
            </ButtonRow>
          </form>
          <template v-else>
            <p
              class="guest-access__error guest-access__error--standalone"
              role="alert"
            >
              {{ t("guest.invalidLink") }}
            </p>
            <ButtonRow>
              <ActionButton
                v-focusable
                primary
                :label="t('guest.signIn')"
                @click="
                  router.replace({ path: '/guest/login', query: route.query })
                "
              />
              <ActionButton
                v-focusable
                :label="t('panel.common.cancel')"
                @click="
                  router.replace({ path: '/connect', query: route.query })
                "
              />
            </ButtonRow>
          </template>
        </FocusSection>
      </div>
    </div>
  </main>
</template>

<style scoped>
.guest-access {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  padding: var(--safe-y) var(--safe-x);
  overflow-y: auto;
}

.guest-access__brand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: calc(var(--u) * 64);
  color: var(--color-accent);
  font-size: calc(var(--u) * 40);
}

.guest-access__brand-name {
  margin-left: calc(var(--u) * 18);
  color: var(--color-text);
  font-size: calc(var(--u) * 30);
  font-weight: 600;
}

.guest-access__body {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: var(--space-4) 0;
}

.guest-access__card {
  width: calc(var(--u) * 760);
  max-width: 100%;
  padding: var(--space-5);
  border-radius: var(--radius-l);
  background: var(--color-surface);
}

.guest-access__title {
  margin: 0 0 var(--space-4);
  font-size: var(--font-size-l);
  font-weight: 700;
  line-height: 1.15;
}

.guest-access__form {
  display: flex;
  flex-direction: column;
}

.guest-access__form > * + * {
  margin-top: var(--space-4);
}

.guest-access__group {
  display: flex;
  flex-direction: column;
}

.guest-access__group > * + * {
  margin-top: var(--space-2);
}

.guest-access__label {
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  font-weight: 500;
}

.guest-access__field {
  width: 100%;
  height: calc(var(--u) * 84);
  padding: 0 calc(var(--u) * 26);
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
  font-size: var(--font-size-m);
  font-weight: 500;
}

.guest-access__error {
  margin: var(--space-3) 0 0;
  color: var(--color-bad);
  font-size: var(--font-size-s);
}

.guest-access__error--standalone {
  margin: 0 0 var(--space-4);
}

.guest-access__actions {
  margin-top: var(--space-5);
}
</style>

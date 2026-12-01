<script setup lang="ts">
import { getErrorStatus } from '@torsher/api-client'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import { takeGuestLink } from '../lib/guestLink.ts'
import { safeNext } from '../lib/session.ts'
import { enterGuest } from '../session.ts'

const props = defineProps<{ mode: 'login' | 'invite' | 'reset' }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const token = props.mode === 'login' ? undefined : takeGuestLink(route.path)
const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)
const action = computed(() =>
  props.mode === 'invite'
    ? 'guest.acceptInvitation'
    : props.mode === 'reset'
      ? 'guest.resetPassword'
      : 'panel.auth.submit',
)

async function submit() {
  if (submitting.value || (props.mode !== 'login' && !token))
    return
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
    error.value
      = status === 401 && props.mode === 'login'
        ? 'panel.auth.rejected'
        : status === 404 || status === 410
          ? 'guest.invalidLink'
          : 'panel.auth.failed'
  }
  finally {
    password.value = ''
    submitting.value = false
  }
}
</script>

<template>
  <main class="guest-access">
    <h1>{{ t(mode === "login" ? "guest.signIn" : action) }}</h1>
    <p v-if="mode !== 'login' && !token" role="alert">
      {{ t("guest.invalidLink") }}
    </p>
    <FocusSection name="guest-access" autofocus>
      <form
        v-if="mode === 'login' || token"
        class="guest-access__form"
        @submit.prevent="submit"
      >
        <label v-if="mode !== 'reset'">
          {{ t("panel.auth.username") }}
          <input
            v-model="username"
            v-focusable
            required
            autocomplete="username"
          >
        </label>
        <label>
          {{ t("panel.auth.password") }}
          <input
            v-model="password"
            v-focusable
            required
            type="password"
            :autocomplete="
              mode === 'login' ? 'current-password' : 'new-password'
            "
          >
        </label>
        <p v-if="error" role="alert">
          {{ t(error) }}
        </p>
        <ButtonRow>
          <ActionButton
            v-focusable
            type="submit"
            primary
            :label="t(action)"
            :disabled="submitting"
          />
          <ActionButton
            v-focusable
            :label="t('panel.common.cancel')"
            @click="router.replace('/connect')"
          />
        </ButtonRow>
      </form>
      <ActionButton
        v-else
        v-focusable
        :label="t('guest.signIn')"
        @click="router.replace('/guest/login')"
      />
    </FocusSection>
  </main>
</template>

<style scoped>
.guest-access {
  max-width: 36rem;
  margin: auto;
  padding: var(--safe-y) var(--safe-x);
}
.guest-access__form,
.guest-access__form label {
  display: grid;
  gap: var(--space-3);
}
.guest-access__form input {
  width: 100%;
  padding: var(--space-3);
  font: inherit;
  color: var(--color-text);
  background: var(--color-glass);
}

.guest-access__form input:focus {
  outline: var(--focus-ring-width) solid var(--color-focus);
}
</style>

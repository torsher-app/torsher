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
          <span class="guest-access__label">{{
            t("panel.auth.username")
          }}</span>
          <input
            v-model="username"
            v-focusable
            class="field guest-access__field"
            required
            autocomplete="username"
          >
        </label>
        <label>
          <span class="guest-access__label">{{
            t("panel.auth.password")
          }}</span>
          <input
            v-model="password"
            v-focusable
            class="field guest-access__field"
            required
            type="password"
            :autocomplete="
              mode === 'login' ? 'current-password' : 'new-password'
            "
          >
        </label>
        <p v-if="error" class="guest-access__error" role="alert">
          {{ t(error) }}
        </p>
        <ButtonRow>
          <ActionButton
            v-focusable
            type="submit"
            primary
            :label="t(action)"
            :aria-disabled="submitting || undefined"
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

.guest-access h1 {
  margin: 0 0 var(--space-5);
  font-size: var(--text-title);
  font-weight: 700;
}

.guest-access__form {
  display: flex;
  flex-direction: column;
}

.guest-access__form > * + * {
  margin-top: var(--space-4);
}

.guest-access__form label {
  display: flex;
  flex-direction: column;
}

.guest-access__form label > * + * {
  margin-top: var(--space-2);
}

.guest-access__label {
  font-size: var(--text-caption);
  color: var(--color-muted);
}

.guest-access__field {
  width: 100%;
}

.guest-access__error {
  margin: 0;
  color: var(--color-danger);
}
</style>

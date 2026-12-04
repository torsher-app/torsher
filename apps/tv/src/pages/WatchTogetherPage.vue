<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.ts'
import ActionButton from '../components/ActionButton.vue'
import ButtonRow from '../components/ButtonRow.vue'
import FocusSection from '../components/FocusSection.vue'
import {
  roomCommandId,
  watchTogetherEntry,
  watchTogetherInvitation,
} from '../lib/watchTogether.ts'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const invite
  = typeof route.query.invite === 'string' ? route.query.invite : undefined
const clientId = roomCommandId()
const code = ref('')
const error = ref(false)
const pending = ref(false)
let inactive = false
let delay: ReturnType<typeof setTimeout> | undefined

function cancel() {
  inactive = true
  clearTimeout(delay)
  void router.replace('/')
}

async function poll(requestId: string) {
  if (inactive)
    return
  try {
    const result = await api.watchTogether.postWatchTogetherJoinStatus({
      requestId,
      clientId,
    })
    if (inactive)
      return
    if (result.status === 'admitted') {
      watchTogetherEntry.value = result.state
      watchTogetherInvitation.value = undefined
      await router.replace('/play/library/room')
      return
    }
    delay = setTimeout(() => void poll(requestId), 1000)
  }
  catch {
    if (!inactive) {
      pending.value = false
      error.value = true
    }
  }
}

async function join(token?: string) {
  if (pending.value || (!token && !/^\d{6}$/.test(code.value)))
    return
  pending.value = true
  error.value = false
  try {
    const request = await api.watchTogether.postWatchTogetherJoin(
      token ? { token, clientId } : { code: code.value, clientId },
    )
    if (!inactive)
      void poll(request.requestId)
  }
  catch {
    if (!inactive) {
      pending.value = false
      error.value = true
    }
  }
}

onMounted(() => {
  if (invite) {
    void router.replace('/watch-together')
    void join(invite)
  }
})
onBeforeUnmount(() => {
  inactive = true
  clearTimeout(delay)
})
</script>

<template>
  <main class="join-room">
    <h1>{{ t("watchTogether.join") }}</h1>
    <FocusSection name="watch-together-join" autofocus>
      <form class="join-room__form" @submit.prevent="join()">
        <label v-if="!pending">
          {{ t("watchTogether.code") }}
          <input
            v-model="code"
            v-focusable
            required
            inputmode="numeric"
            autocomplete="off"
            pattern="[0-9]{6}"
            maxlength="6"
          >
        </label>
        <p v-if="pending" role="status">
          {{ t("watchTogether.pending") }}
        </p>
        <p v-if="error" role="alert">
          {{ t("watchTogether.unavailable") }}
        </p>
        <ButtonRow>
          <ActionButton
            v-if="!pending"
            v-focusable
            type="submit"
            primary
            :label="t('watchTogether.join')"
          />
          <ActionButton
            v-focusable
            :label="t('panel.common.cancel')"
            @click="cancel"
          />
        </ButtonRow>
      </form>
    </FocusSection>
  </main>
</template>

<style scoped>
.join-room {
  max-width: 36rem;
  margin: auto;
  padding: var(--safe-y) var(--safe-x);
}

.join-room__form,
.join-room__form label {
  display: grid;
  gap: var(--space-3);
}

.join-room__form input {
  width: 100%;
  padding: var(--space-3);
  font: inherit;
  color: var(--color-text);
  background: var(--color-glass);
}

.join-room__form input:focus {
  outline: var(--focus-ring-width) solid var(--color-focus);
}
</style>

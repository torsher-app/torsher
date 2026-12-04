<script setup lang="ts">
import type { RoomEntry } from '../../lib/watchTogether.ts'
import type { useWatchTogether } from '../../composables/useWatchTogether.ts'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../api.ts'
import { inviteUrl, watchTogetherInvitation } from '../../lib/watchTogether.ts'
import ActionButton from '../ActionButton.vue'
import ButtonRow from '../ButtonRow.vue'
import FocusSection from '../FocusSection.vue'

const props = defineProps<{
  entry: RoomEntry
  controller: ReturnType<typeof useWatchTogether>
}>()
const emit = defineEmits<{ close: [], leave: [] }>()
const { t } = useI18n()
const error = ref(false)
const copying = ref(false)
const address = ref(`${location.origin}${location.pathname}`)
const invite = computed(() => watchTogetherInvitation.value)
const link = computed(
  () => invite.value && inviteUrl(invite.value.token, address.value),
)
const linkInput = ref<HTMLInputElement>()
const host = props.controller.host
let busy = false

async function run(action: () => Promise<unknown>) {
  if (busy)
    return
  busy = true
  error.value = false
  try {
    await action()
    await props.controller.presence()
  }
  catch {
    error.value = true
  }
  finally {
    busy = false
  }
}

function renew() {
  void run(async () => {
    watchTogetherInvitation.value
      = await api.watchTogether.postWatchTogetherInvitation({
        binding: props.entry.binding,
      })
  })
}

async function copy() {
  if (!link.value)
    return
  try {
    await navigator.clipboard.writeText(link.value)
  }
  catch {
    copying.value = true
    requestAnimationFrame(() => {
      linkInput.value?.focus()
      linkInput.value?.select()
    })
  }
}

function moderate(requestId: string, admit: boolean) {
  void run(() =>
    api.watchTogether.postWatchTogetherAdmission({
      binding: props.entry.binding,
      requestId,
      admit,
    }),
  )
}

function kick(targetMemberId: string) {
  void run(() =>
    api.watchTogether.postWatchTogetherKick({
      binding: props.entry.binding,
      targetMemberId,
    }),
  )
}

function toggle() {
  const phase = props.controller.snapshot.value.phase
  void props.controller.command(phase === 'paused' ? 'play' : 'pause')
  emit('close')
}

onMounted(() => void props.controller.presence())
</script>

<template>
  <section class="room-controls" :aria-label="t('watchTogether.watch')">
    <FocusSection name="watch-together-controls" autofocus>
      <h2>{{ t("watchTogether.watch") }}</h2>
      <template v-if="host">
        <p v-if="invite">
          {{ t("watchTogether.code") }} <strong>{{ invite.code }}</strong>
        </p>
        <label v-if="invite" class="room-controls__address">
          {{ t("watchTogether.address") }}
          <input
            v-model="address"
            v-focusable
            type="url"
            :aria-invalid="!link"
            @input="copying = false"
          >
        </label>
        <input
          v-if="copying && link"
          ref="linkInput"
          v-focusable
          readonly
          :value="link"
          :aria-label="t('watchTogether.copy')"
        >
        <ButtonRow>
          <ActionButton
            v-if="invite"
            v-focusable
            :disabled="!link"
            :label="t('watchTogether.copy')"
            @click="copy"
          />
          <ActionButton
            v-focusable
            :label="t('watchTogether.renew')"
            @click="renew"
          />
        </ButtonRow>
        <ul v-if="controller.pending.value.length">
          <li
            v-for="request in controller.pending.value"
            :key="request.requestId"
          >
            <span>{{ request.name }}</span>
            <ButtonRow>
              <ActionButton
                v-focusable
                :label="t('watchTogether.admit')"
                @click="moderate(request.requestId, true)"
              />
              <ActionButton
                v-focusable
                :label="t('watchTogether.decline')"
                @click="moderate(request.requestId, false)"
              />
            </ButtonRow>
          </li>
        </ul>
        <ul>
          <li
            v-for="member in controller.snapshot.value.members.filter(
              (member) => member.role === 'participant',
            )"
            :key="member.memberId"
          >
            <ActionButton
              v-focusable
              :label="t('watchTogether.remove')"
              :value="member.name"
              @click="kick(member.memberId)"
            />
          </li>
        </ul>
      </template>
      <p v-if="error" role="alert">
        {{ t("watchTogether.unavailable") }}
      </p>
      <ButtonRow>
        <ActionButton
          v-if="host"
          v-focusable
          :icon="
            controller.snapshot.value.phase === 'paused' ? 'play' : 'pause'
          "
          :label="
            t(
              controller.snapshot.value.phase === 'paused'
                ? 'title.watch'
                : 'panel.logs.filters.pause',
            )
          "
          @click="toggle"
        />
        <ActionButton
          v-focusable
          :label="t('common.back')"
          @click="emit('close')"
        />
        <ActionButton
          v-focusable
          :label="t(host ? 'watchTogether.end' : 'watchTogether.leave')"
          @click="emit('leave')"
        />
      </ButtonRow>
    </FocusSection>
  </section>
</template>

<style scoped>
.room-controls {
  position: absolute;
  top: var(--safe-y);
  right: var(--safe-x);
  width: 36rem;
  max-width: calc(100% - var(--safe-x) * 2);
  max-height: calc(100% - var(--safe-y) * 2);
  overflow: auto;
  z-index: 5;
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.room-controls ul {
  padding: 0;
  list-style: none;
}

.room-controls__address {
  display: block;
  margin-bottom: var(--space-2);
}

.room-controls input {
  width: 100%;
  color: inherit;
  background: var(--color-glass);
}
</style>

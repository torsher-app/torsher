<script setup lang="ts">
import type { RoomEntry } from '../../lib/watchTogether.ts'
import type { useWatchTogether } from '../../composables/useWatchTogether.ts'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../api.ts'
import { NATIVE_WHEEL_ATTRIBUTE, useFocus } from '../../focus/index.ts'
import { formatCode } from '../../lib/pairing.ts'
import { inviteUrl, watchTogetherInvitation } from '../../lib/watchTogether.ts'
import { platform } from '../../platform/index.ts'
import ActionButton from '../ActionButton.vue'
import ButtonRow from '../ButtonRow.vue'
import FocusSection from '../FocusSection.vue'
import PlayerPanel from './PlayerPanel.vue'

const props = defineProps<{
  entry: RoomEntry
  controller: ReturnType<typeof useWatchTogether>
}>()
const emit = defineEmits<{ close: [], leave: [] }>()
const { t } = useI18n()
const focus = useFocus()
const isTv = platform === 'tv'
const controls = ref<HTMLElement>()
const error = ref(false)
const copying = ref(false)
const copied = ref(false)
const address = ref(`${location.origin}${location.pathname}`)
const invite = computed(() => watchTogetherInvitation.value)
const link = computed(
  () => invite.value && inviteUrl(invite.value.token, address.value),
)
const linkInput = ref<HTMLInputElement>()
const host = props.controller.host
const members = computed(() => props.controller.snapshot.value.members)
let busy = false
let copiedTimer: ReturnType<typeof setTimeout> | undefined

watch(
  [props.controller.pending, members, invite, host, copying, link],
  async () => {
    const previous = focus.current()
    if (!previous || !controls.value?.contains(previous))
      return
    await nextTick()
    if (controls.value && !previous.isConnected && !focus.current())
      focus.activate('watch-together-controls')
  },
)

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
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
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
onBeforeUnmount(() => clearTimeout(copiedTimer))
</script>

<template>
  <PlayerPanel :title="t('watchTogether.watch')" @close="emit('close')">
    <div ref="controls" class="room" :[NATIVE_WHEEL_ATTRIBUTE]="true">
      <FocusSection
        name="watch-together-controls"
        autofocus
        class="room__section"
      >
        <template v-if="host">
          <div v-if="invite" class="room__code-card">
            <span class="room__code-label">{{ t("watchTogether.code") }}</span>
            <strong class="room__code-value">{{
              formatCode(invite.code)
            }}</strong>
          </div>

          <ButtonRow v-if="!isTv && invite" class="room__row">
            <ActionButton
              v-focusable
              :icon="copied ? 'check' : undefined"
              :aria-disabled="!link || undefined"
              :label="t('watchTogether.copy')"
              @click="copy"
            />
          </ButtonRow>
          <ButtonRow class="room__row">
            <ActionButton
              v-focusable
              :label="t('watchTogether.renew')"
              @click="renew"
            />
          </ButtonRow>

          <template v-if="!isTv && invite">
            <label class="room__address">
              <span class="room__field-label">{{
                t("watchTogether.address")
              }}</span>
              <input
                v-model="address"
                v-focusable
                class="field room__field"
                type="url"
                :aria-invalid="!link || undefined"
                @input="copying = false"
              >
            </label>
            <input
              v-if="copying && link"
              ref="linkInput"
              v-focusable
              class="field room__field room__field--copy"
              readonly
              :value="link"
              :aria-label="t('watchTogether.copy')"
            >
          </template>

          <ul v-if="controller.pending.value.length" class="room__list">
            <li
              v-for="request in controller.pending.value"
              :key="request.requestId"
              class="room__request"
            >
              <span class="room__request-name">{{ request.name }}</span>
              <ButtonRow class="room__row">
                <ActionButton
                  v-focusable
                  primary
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
        </template>

        <ul v-if="members.length" class="room__list">
          <li
            v-for="member in members"
            :key="member.memberId"
            class="room__member"
          >
            <span class="room__member-info">
              <span
                class="room__status-dot"
                :data-status="member.status"
                aria-hidden="true"
              />
              <span class="room__member-name">{{ member.name }}</span>
            </span>
            <ActionButton
              v-if="host && member.role === 'participant'"
              v-focusable
              icon-only
              icon="close"
              class="room__kick"
              :label="t('watchTogether.remove')"
              @click="kick(member.memberId)"
            />
          </li>
        </ul>

        <p v-if="error" class="room__error" role="alert">
          {{ t("watchTogether.unavailable") }}
        </p>

        <div class="room__footer">
          <ButtonRow v-if="host" class="room__row">
            <ActionButton
              v-focusable
              primary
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
          </ButtonRow>
          <ButtonRow class="room__row">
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
        </div>
      </FocusSection>
    </div>
  </PlayerPanel>
</template>

<style scoped>
.room {
  height: 100%;
  margin: calc(var(--focus-ring-gap) * -1);
  padding: var(--focus-ring-gap);
  overflow-y: auto;
}

.room::-webkit-scrollbar {
  display: none;
}

.room__section {
  display: flex;
  flex-direction: column;
}

.room__section > * + * {
  margin-top: var(--space-3);
}

.room__code-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-4) var(--space-5);
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
  text-align: center;
}

.room__code-label {
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.room__code-value {
  font-size: calc(var(--u) * 72);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.room__address {
  display: flex;
  flex-direction: column;
}

.room__field-label {
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.room__field {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-m);
  background: var(--color-glass);
  font-size: var(--font-size-s);
}

.room__field[aria-invalid='true'] {
  box-shadow: 0 0 0 calc(var(--u) * 2) var(--color-bad);
}

.room__field[aria-invalid='true']:focus {
  box-shadow: 0 0 0 var(--focus-ring-width) var(--color-focus);
}

.room__list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.room__list > * + * {
  margin-top: var(--space-2);
}

.room__request {
  display: flex;
  flex-direction: column;
  padding: var(--space-3);
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
}

.room__request-name {
  margin-bottom: var(--space-2);
  font-weight: 600;
}

.room__member {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
}

.room__member-info {
  display: flex;
  align-items: center;
  min-width: 0;
}

.room__member-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.room__status-dot {
  flex-shrink: 0;
  width: calc(var(--u) * 14);
  height: calc(var(--u) * 14);
  margin-right: var(--space-2);
  border-radius: 50%;
  background: var(--color-text-muted);
}

.room__status-dot[data-status='ready'] {
  background: var(--color-ok);
}

.room__status-dot[data-status='preparing'],
.room__status-dot[data-status='buffering'],
.room__status-dot[data-status='catchingUp'] {
  background: var(--color-warn);
}

.room__status-dot[data-status='disconnected'] {
  background: var(--color-bad);
}

.room__kick {
  flex-shrink: 0;
  justify-content: center;
  width: calc(var(--u) * 64);
  height: calc(var(--u) * 64);
  margin-left: var(--space-3);
  margin-right: 0;
  padding: 0;
  font-size: calc(var(--u) * 28);
}

.room__error {
  margin: 0;
  color: var(--color-bad);
  font-size: var(--font-size-s);
}

.room__footer {
  display: flex;
  flex-direction: column;
  margin-top: var(--space-2);
}

.room__footer > * + * {
  margin-top: var(--space-2);
}
</style>

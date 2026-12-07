<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '../../api.ts'
import { useCatalogLanguage } from '../../composables/useCatalogLanguage.ts'
import { useFocus } from '../../focus/index.ts'
import { rowAt, windowOf } from '../../lib/gridWindow.ts'
import { isMineViewer, mineViewer } from '../../lib/minePersonal.ts'
import { session } from '../../session.ts'
import { titleActions } from '../../titleActions.ts'
import ActionButton from '../ActionButton.vue'
import FocusSection from '../FocusSection.vue'
import MineSectionHeader from '../MineSectionHeader.vue'
import PinPad from '../PinPad.vue'
import PosterCard from '../PosterCard.vue'
import PosterSkeleton from '../PosterSkeleton.vue'
import ScreenState from '../ScreenState.vue'

type Profiles = Awaited<
  ReturnType<typeof api.mine.getSharedWatchlistProfiles>
>['profiles']
type SharedWatchlist = Awaited<ReturnType<typeof api.mine.getSharedWatchlist>>

const props = defineProps<{ active: boolean, profiles: Profiles }>()
const emit = defineEmits<{
  returnSections: []
  count: [value: number | undefined]
}>()
const { t } = useI18n()
const router = useRouter()
const focus = useFocus()
const language = useCatalogLanguage()

const CONTENT = 'mine-shared-watchlist'
const ACTIONS = 'mine-shared-watchlist-actions'
const LEASE_MS = 5000
const CHECK_AFTER_MS = 2000
const COLUMNS = 4

const root = ref<HTMLElement>()
const viewport = ref<HTMLElement>()
const grid = ref<HTMLElement>()
const partnerId = ref<string>()
const picking = ref(false)
const confirming = ref(false)
const visible = ref(document.visibilityState === 'visible')
const result = shallowRef<SharedWatchlist>()
watch(
  () => (result.value?.allowed ? result.value.items.length : undefined),
  count => emit('count', count),
  {
    immediate: true,
    flush: 'sync',
  },
)
const failed = ref(false)
const changingPermission = ref(false)
const rowStep = ref(0)
const offset = ref(0)
const rows = computed(() =>
  Math.ceil((result.value?.items.length ?? 0) / COLUMNS),
)
const windowed = computed(() =>
  windowOf(rowAt(offset.value, rowStep.value, rows.value), rows.value),
)
const cards = computed(() =>
  (result.value?.items ?? [])
    .slice(windowed.value.start * COLUMNS, windowed.value.end * COLUMNS)
    .map(item => ({
      ...item,
      originalTitle: item.title,
      kind: 'movie' as const,
    })),
)
const gridPadding = computed(() => ({
  paddingTop: `${windowed.value.start * rowStep.value}px`,
  paddingBottom: `${(rows.value - windowed.value.end) * rowStep.value}px`,
}))

function measureRows() {
  const cards = grid.value?.querySelectorAll<HTMLElement>(
    '[data-shared-title]',
  )
  if (cards?.[COLUMNS])
    rowStep.value = cards[COLUMNS].offsetTop - cards[0]!.offsetTop
}

function scrollTo(top: number) {
  offset.value = top
  if (viewport.value)
    viewport.value.scrollTop = top
}

const partner = computed(() => {
  if (picking.value)
    return undefined
  return (
    props.profiles.find(profile => profile.id === partnerId.value)
    ?? (props.profiles.length === 1 ? props.profiles[0] : undefined)
  )
})

let request: AbortController | undefined
let permission: AbortController | undefined
let leaseTimer = 0
let pollTimer = 0
let deadline = 0
let returningTitle: string | undefined
let focusPending = false

function clearList() {
  request?.abort()
  request = undefined
  window.clearTimeout(leaseTimer)
  window.clearTimeout(pollTimer)
  deadline = 0
  result.value = undefined
}

function keepFocus() {
  if (root.value?.contains(focus.current() ?? null))
    focusPending = true
}

function focusContent() {
  if (!props.active || !visible.value)
    return
  if (confirming.value) {
    returningTitle = undefined
    focusPending = false
    focus.activate('pin-keys')
    return
  }
  const returning
    = returningTitle
      && [
        ...(root.value?.querySelectorAll<HTMLElement>('[data-shared-title]')
          ?? []),
      ].find(button => button.dataset.sharedTitle === returningTitle)
  if (returning && focus.focusOn(returning)) {
    returningTitle = undefined
    focusPending = false
  }
  else if (result.value || failed.value || !partner.value) {
    returningTitle = undefined
    focusPending = false
    focus.activate(CONTENT) || focus.activate(ACTIONS)
  }
  else {
    focusPending = true
  }
}

async function restoreFocus() {
  await nextTick()
  if (focusPending || returningTitle)
    focusContent()
}

function showError() {
  keepFocus()
  clearList()
  failed.value = true
  void restoreFocus()
}

function matches(
  controller: AbortController,
  context: ReturnType<typeof mineViewer>,
  id: string,
) {
  return (
    !controller.signal.aborted
    && request === controller
    && props.active
    && visible.value
    && partner.value?.id === id
    && isMineViewer(context)
  )
}

function renew(started: number, check: () => void) {
  deadline = started + LEASE_MS
  window.clearTimeout(leaseTimer)
  window.clearTimeout(pollTimer)
  leaseTimer = window.setTimeout(
    showError,
    Math.max(0, deadline - performance.now()),
  )
  pollTimer = window.setTimeout(check, CHECK_AFTER_MS)
}

async function checkAccess(
  controller: AbortController,
  context: NonNullable<ReturnType<typeof mineViewer>>,
  id: string,
  version: string,
) {
  if (!matches(controller, context, id))
    return
  const started = performance.now()
  try {
    const access = await api.mine.getSharedWatchlistAccess(
      id,
      { expectedProfileId: context.expectedProfileId },
      { signal: controller.signal },
    )
    if (!matches(controller, context, id))
      return
    if (performance.now() >= Math.min(deadline, started + LEASE_MS)) {
      showError()
      return
    }
    if (!access.allowed || access.policyVersion !== version) {
      void load()
      return
    }
    renew(started, () => void checkAccess(controller, context, id, version))
  }
  catch {
    if (matches(controller, context, id))
      showError()
  }
}

async function readList(
  controller: AbortController,
  context: NonNullable<ReturnType<typeof mineViewer>>,
  id: string,
) {
  if (!matches(controller, context, id))
    return
  const started = performance.now()
  try {
    const next = await api.mine.getSharedWatchlist(
      id,
      {
        expectedProfileId: context.expectedProfileId,
        language: language.value,
      },
      { signal: controller.signal },
    )
    if (!matches(controller, context, id))
      return
    if (next.allowed) {
      const version = next.policyVersion
      if (!version || performance.now() >= started + LEASE_MS) {
        showError()
        return
      }
      renew(started, () => void checkAccess(controller, context, id, version))
    }
    else if (next.needsPartnerPermission && !next.canGrant) {
      pollTimer = window.setTimeout(
        () => void readList(controller, context, id),
        CHECK_AFTER_MS,
      )
    }
    const previous = result.value
    if (
      previous
      && (previous.allowed !== next.allowed || previous.canGrant !== next.canGrant)
    ) {
      keepFocus()
    }
    result.value = next
    const index = next.items.findIndex(item => item.id === returningTitle)
    const top = index >= 0 ? Math.floor(index / COLUMNS) * rowStep.value : 0
    offset.value = top
    await nextTick()
    if (matches(controller, context, id)) {
      measureRows()
      scrollTo(top)
      void restoreFocus()
    }
  }
  catch {
    if (matches(controller, context, id))
      showError()
  }
}

function load() {
  keepFocus()
  clearList()
  failed.value = false
  const id = partner.value?.id
  const context = mineViewer()
  if (!id || !context || !props.active || !visible.value) {
    void restoreFocus()
    return
  }
  const controller = new AbortController()
  request = controller
  void readList(controller, context, id)
  if (focusPending) {
    void nextTick(() => {
      if (
        focusPending
        && props.active
        && visible.value
        && !result.value
        && !failed.value
        && !confirming.value
        && !focus.current()
      ) {
        focus.activate(CONTENT)
      }
    })
  }
}

function cancelPermission() {
  permission?.abort()
  permission = undefined
  changingPermission.value = false
  confirming.value = false
}

function exitPin() {
  cancelPermission()
  focusPending = true
  void restoreFocus()
}

async function verify(pin: string) {
  const context = mineViewer()
  const selected = partner.value
  if (!context || !selected || !props.active || !visible.value)
    return
  const controller = new AbortController()
  permission = controller
  try {
    await api.mine.putSharedWatchlistPermission(
      selected.id,
      { expectedProfileId: context.expectedProfileId, pin },
      { signal: controller.signal },
    )
  }
  finally {
    if (permission === controller)
      permission = undefined
  }
}

function finishPin() {
  cancelPermission()
  focusPending = true
  void load()
}

async function revoke() {
  const context = mineViewer()
  const selected = partner.value
  if (!context || !selected || changingPermission.value)
    return
  clearList()
  focusPending = true
  void nextTick(() => {
    if (
      focusPending
      && props.active
      && visible.value
      && !result.value
      && !failed.value
      && !confirming.value
      && !focus.current()
    ) {
      focus.activate(CONTENT)
    }
  })
  const controller = new AbortController()
  permission = controller
  changingPermission.value = true
  try {
    await api.mine.deleteSharedWatchlistPermission(
      selected.id,
      { expectedProfileId: context.expectedProfileId },
      { signal: controller.signal },
    )
    if (!controller.signal.aborted && isMineViewer(context))
      void load()
  }
  catch {
    if (!controller.signal.aborted && isMineViewer(context))
      showError()
  }
  finally {
    if (permission === controller) {
      permission = undefined
      changingPermission.value = false
    }
  }
}

function choose(id: string) {
  scrollTo(0)
  returningTitle = undefined
  focusPending = true
  partnerId.value = id
  picking.value = false
}

function chooseAnother() {
  focusPending = true
  picking.value = true
}

function open(id: string) {
  if (!result.value?.allowed || performance.now() >= deadline)
    return
  returningTitle = id
  void router.push(`/title/${id}`)
}

function ownsFocus() {
  const current = focus.current()
  return (
    !!root.value?.contains(current ?? null)
    || ((focusPending || changingPermission.value) && !current)
  )
}

function returnToSections() {
  focusPending = false
  emit('returnSections')
}

const stopKey = focus.onKey((action) => {
  if (action.type !== 'back' || !props.active || !ownsFocus())
    return false
  if (picking.value && partnerId.value) {
    picking.value = false
    focusPending = true
  }
  else {
    returnToSections()
  }
  return true
})

function visibilityChanged() {
  visible.value = document.visibilityState === 'visible'
}

watch(
  () => titleActions.viewer,
  () => {
    returningTitle = undefined
    focusPending = false
    partnerId.value = undefined
    picking.value = false
  },
  { flush: 'sync' },
)

watch(
  [
    () => props.active,
    () => partner.value?.id,
    () => titleActions.viewer,
    language,
    visible,
  ],
  () => {
    cancelPermission()
    void load()
  },
  { immediate: true, flush: 'sync' },
)

onMounted(() => {
  document.addEventListener('visibilitychange', visibilityChanged)
  window.addEventListener('resize', measureRows)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibilityChanged)
  window.removeEventListener('resize', measureRows)
  stopKey()
  cancelPermission()
  clearList()
})

defineExpose({ focusContent, pinActive: confirming })
</script>

<template>
  <div ref="root" class="shared-watchlist">
    <MineSectionHeader
      class="shared-watchlist__header"
      :title="t('mine.sharedWatchlist.title')"
    >
      <template v-if="partner" #actions>
        <FocusSection
          v-if="!confirming"
          :name="ACTIONS"
          class="shared-watchlist__actions"
          :edges="{ left: 'mine-sections', down: CONTENT }"
        >
          <ActionButton
            v-if="profiles.length > 1"
            v-focusable
            class="shared-watchlist__partner"
            chip
            :label="t('mine.sharedWatchlist.changeProfile')"
            :value="partner.name"
            @click="chooseAnother"
          />
          <span v-else class="shared-watchlist__partner">{{
            partner.name
          }}</span>
          <ActionButton
            v-if="result?.canRevoke"
            v-focusable
            chip
            :aria-disabled="changingPermission || undefined"
            :label="t('mine.sharedWatchlist.revoke')"
            @click="revoke"
          />
        </FocusSection>
        <div v-else class="shared-watchlist__actions">
          <span class="shared-watchlist__partner">{{ partner.name }}</span>
        </div>
      </template>

      <template #content>
        <div
          ref="viewport"
          class="shared-watchlist__content"
          :class="{ 'shared-watchlist__content--pin': confirming }"
          @scroll.passive="offset = viewport?.scrollTop ?? 0"
        >
          <PinPad
            v-if="confirming && session.profile"
            :profile="session.profile"
            :verify="verify"
            compact
            :edges="{ left: 'mine-sections' }"
            @cancel="exitPin"
            @done="finishPin"
          />
          <FocusSection
            v-else
            :name="CONTENT"
            :edges="{ left: 'mine-sections', up: ACTIONS }"
          >
            <template v-if="!partner">
              <h3>{{ t("mine.sharedWatchlist.chooseProfile") }}</h3>
              <div class="shared-watchlist__choices">
                <ActionButton
                  v-for="profile in profiles"
                  :key="profile.id"
                  v-focusable
                  :label="profile.name"
                  @click="choose(profile.id)"
                />
              </div>
            </template>

            <ScreenState v-else-if="failed" kind="unknown" @retry="load" />

            <div v-else-if="!result" aria-busy="true">
              <div class="shared-watchlist__grid" aria-hidden="true">
                <PosterSkeleton v-for="index in 4" :key="index" />
              </div>
              <ActionButton
                v-focusable
                :label="t('common.back')"
                @click="returnToSections"
              />
            </div>

            <template v-else-if="!result.allowed">
              <p v-if="result.needsPartnerPermission">
                {{
                  t("mine.sharedWatchlist.needsPermission", {
                    name: partner.name,
                  })
                }}
              </p>
              <template v-if="result.canGrant">
                <p>{{ t("mine.sharedWatchlist.futureMatches") }}</p>
                <p>
                  {{
                    t("mine.sharedWatchlist.openProfile", {
                      name: partner.name,
                    })
                  }}
                </p>
                <ActionButton
                  v-focusable
                  primary
                  :label="t('mine.sharedWatchlist.allow')"
                  @click="confirming = true"
                />
              </template>
              <ActionButton
                v-else
                v-focusable
                :label="t('common.back')"
                @click="returnToSections"
              />
            </template>

            <template v-else-if="result.items.length === 0">
              <p>{{ t("mine.sharedWatchlist.empty") }}</p>
              <ActionButton
                v-focusable
                :label="t('common.back')"
                @click="returnToSections"
              />
            </template>

            <div
              v-else
              ref="grid"
              class="shared-watchlist__grid"
              :style="gridPadding"
            >
              <PosterCard
                v-for="card in cards"
                :key="card.id"
                :card="card"
                caption
                cached-image-only
                :badges="false"
                :actions="false"
                :data-shared-title="card.id"
                @select="open(card.id)"
              />
            </div>
          </FocusSection>
        </div>
      </template>
    </MineSectionHeader>
  </div>
</template>

<style scoped>
.shared-watchlist__actions,
.shared-watchlist__choices {
  display: flex;
  align-items: center;
}

.shared-watchlist__header :deep(.mine-header__actions) {
  align-self: flex-start;
}

.shared-watchlist__actions {
  min-height: var(--mine-title-height);
  padding-right: var(--safe-x);
}

.shared-watchlist__actions > * + * {
  margin-left: var(--space-2);
}

.shared-watchlist__actions :deep(.chip) {
  margin-right: 0;
}

.shared-watchlist__actions :deep(.action-button--valued) {
  height: auto;
  min-height: calc(var(--u) * 64);
  padding: calc(var(--u) * 8) calc(var(--u) * 26);
  border-radius: calc(var(--u) * 40);
}

.shared-watchlist__actions :deep(.action-button__text) {
  line-height: 1.15;
}

.shared-watchlist__partner {
  max-width: calc(var(--action-max-width) - var(--space-6) * 2);
}

span.shared-watchlist__partner {
  max-width: calc(var(--action-max-width) - var(--space-6));
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}

.shared-watchlist__choices {
  flex-wrap: wrap;
}

.shared-watchlist__choices :deep(.action) {
  margin-bottom: var(--space-2);
}

.shared-watchlist__content {
  position: absolute;
  top: calc(var(--mine-content-top) - var(--focus-ring-gap));
  right: 0;
  bottom: 0;
  left: calc(var(--focus-ring-gap) * -1);
  overflow-y: auto;
  padding: var(--focus-ring-gap) 0 calc(var(--u) * 160) var(--focus-ring-gap);
}

.shared-watchlist__content--pin {
  padding-bottom: var(--safe-y);
}

.shared-watchlist__content p {
  max-width: calc(var(--u) * 820);
  color: var(--color-text-muted);
}

.shared-watchlist__content::-webkit-scrollbar {
  display: none;
}

.shared-watchlist__grid {
  display: grid;
  grid-template-columns: repeat(4, var(--poster-width));
  grid-gap: calc(var(--u) * 36) calc(var(--u) * 34);
}
</style>

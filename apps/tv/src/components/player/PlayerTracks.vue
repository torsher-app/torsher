<script setup lang="ts">
import type { Playback } from '@torsher/api-client'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NATIVE_WHEEL_ATTRIBUTE, useFocus } from '../../focus/index.ts'
import AppLoader from '../AppLoader.vue'
import FocusSection from '../FocusSection.vue'
import PanelRow from './PanelRow.vue'
import PlayerPanel from './PlayerPanel.vue'
import PlayerSubtitleSearch from './PlayerSubtitleSearch.vue'

export interface TrackOption {
  id: string
  label: string
  /** Вторая строка: тип озвучки, кодек, каналы, битрейт */
  detail?: string
  selected: boolean
}

const props = defineProps<{
  kind: 'audio' | 'subtitles'
  options: TrackOption[]
  /** Под заголовком: какой файл играет */
  caption?: string
  offsetMs?: number
  savingOffset?: boolean
  sessionId?: string
  search?: Playback['subtitleSearch']
  removable?: boolean
  subtitleBusy?: boolean
}>()

const emit = defineEmits<{
  select: [id: string]
  offset: [change: number | 'reset']
  apply: [id: string]
  remove: []
  close: []
  searchClosed: []
}>()

const { t, locale } = useI18n()
const focus = useFocus()
const listElement = ref<HTMLElement>()
const timing = ref(false)
const searching = ref(false)
const searchPanel = ref<InstanceType<typeof PlayerSubtitleSearch>>()
const pendingOffsetKey = ref<string>()
const removing = ref(false)
const actions = [
  { change: -500, key: 'earlier' },
  { change: 500, key: 'later' },
  { change: -100, key: 'earlierFine' },
  { change: 100, key: 'laterFine' },
  { change: 'reset', key: 'reset' },
] as const

const busy = computed(() => props.kind === 'subtitles' && !!props.subtitleBusy)

watch(
  () => props.savingOffset,
  (saving) => {
    if (!saving)
      pendingOffsetKey.value = undefined
  },
)

watch(
  () => props.subtitleBusy,
  (value) => {
    if (!value)
      removing.value = false
  },
)

watch(
  () => props.removable,
  async (removable, was) => {
    if (removable || !was)
      return
    const previous = focus.current()
    await nextTick()
    if (
      !searching.value
      && !timing.value
      && (!previous?.isConnected || !focus.current())
    ) {
      const target = listElement.value?.querySelector<HTMLElement>(
        '.panel-row[aria-pressed="true"], [data-subtitle-search]',
      )
      if (!target || !focus.focusOn(target))
        focus.activate('player-tracks')
    }
  },
  { flush: 'pre' },
)

const offsetLabel = computed(() => {
  const offset = props.offsetMs ?? 0
  const seconds = (offset / 1000).toLocaleString(
    locale.value.replace('_', '-'),
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    },
  )
  return t('player.subtitleTiming.value', {
    seconds: offset > 0 ? `+${seconds}` : seconds,
  })
})

function openSearch() {
  if (busy.value)
    return
  searching.value = true
}

function selectTrack(id: string) {
  if (busy.value)
    return
  emit('select', id)
}

function selectOffset(key: string, change: number | 'reset') {
  if (props.savingOffset)
    return
  pendingOffsetKey.value = key
  emit('offset', change)
}

function removeDownloaded() {
  if (busy.value)
    return
  removing.value = true
  emit('remove')
}

async function openTiming() {
  if (busy.value)
    return
  timing.value = true
  await nextTick()
  focus.activate('player-tracks')
}

function back() {
  if (searching.value) {
    if (!searchPanel.value?.back()) {
      searching.value = false
      emit('searchClosed')
      void nextTick(() => restoreFocus('[data-subtitle-search]'))
    }
    return true
  }
  if (!timing.value)
    return false
  timing.value = false
  void nextTick(() => restoreFocus('[data-subtitle-timing]'))
  return true
}

function restoreFocus(selector: string) {
  const row = document.querySelector<HTMLElement>(selector)
  if (row)
    focus.focusOn(row)
}

defineExpose({ back })
</script>

<template>
  <PlayerSubtitleSearch
    v-if="searching && search && sessionId"
    :key="sessionId"
    ref="searchPanel"
    :session-id="sessionId"
    :search="search"
    :applying="!!subtitleBusy"
    @apply="emit('apply', $event)"
    @close="emit('close')"
  />
  <PlayerPanel
    v-else
    :title="timing ? t('player.subtitleTiming.title') : t(`player.${kind}`)"
    :caption="timing ? offsetLabel : caption"
    @close="emit('close')"
  >
    <div
      ref="listElement"
      class="tracks__list"
      :[NATIVE_WHEEL_ATTRIBUTE]="true"
    >
      <FocusSection
        :key="timing ? 'timing' : kind"
        name="player-tracks"
        autofocus
        :aria-busy="(timing ? savingOffset : busy) || undefined"
      >
        <template v-if="timing">
          <PanelRow
            v-for="action in actions"
            :key="action.key"
            :label="t(`player.subtitleTiming.${action.key}`)"
            :aria-disabled="savingOffset || undefined"
            @select="selectOffset(action.key, action.change)"
          >
            <template
              v-if="savingOffset && pendingOffsetKey === action.key"
              #trailing
            >
              <AppLoader :size="28" />
            </template>
          </PanelRow>
        </template>
        <template v-else>
          <PanelRow
            v-if="kind === 'subtitles' && search?.providers.length"
            data-subtitle-search
            :label="t('player.subtitleSearch.title')"
            :aria-disabled="busy || undefined"
            @select="openSearch"
          />
          <PanelRow
            v-for="option in options"
            :key="option.id"
            :label="option.label"
            :detail="option.detail"
            check
            :selected="option.selected"
            :aria-disabled="busy || undefined"
            @select="selectTrack(option.id)"
          />
          <PanelRow
            v-if="kind === 'subtitles' && offsetMs !== undefined"
            data-subtitle-timing
            :label="t('player.subtitleTiming.title')"
            :detail="offsetLabel"
            :aria-disabled="busy || undefined"
            @select="openTiming"
          />
          <PanelRow
            v-if="kind === 'subtitles' && removable"
            :label="t('player.subtitleSearch.remove')"
            :aria-disabled="busy || undefined"
            @select="removeDownloaded"
          >
            <template v-if="busy && removing" #trailing>
              <AppLoader :size="28" />
            </template>
          </PanelRow>
        </template>
      </FocusSection>
    </div>
  </PlayerPanel>
</template>

<style scoped>
.tracks__list {
  height: 100%;
  margin: 0 calc(var(--focus-ring-gap) * -1);
  padding: calc(var(--u) * 6) var(--focus-ring-gap);
  overflow-y: auto;
}

.tracks__list::-webkit-scrollbar {
  display: none;
}
</style>

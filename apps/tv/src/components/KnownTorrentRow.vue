<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSourceLabels } from '../composables/useSourceLabels.ts'
import { downloadPercent } from '../lib/download.ts'
import type { KnownTorrent } from '../lib/knownTorrents.ts'
import AppIcon from './AppIcon.vue'

/**
 * Добавленная раздача в «Источниках»: 3-колоночная сетка в том же ритме, что
 * и строка библиотеки (`LibraryRow`) — статус и имя, бейджи релиза и файлов,
 * размер и действие.
 */
const props = defineProps<{
  torrent: KnownTorrent
  current?: boolean
  download?: boolean
}>()
const emit = defineEmits<{ select: [] }>()

const { t } = useI18n()
const { sizeLabel, voiceLabel } = useSourceLabels()

const statusText = computed(() => {
  if (props.torrent.downloading) {
    return t('download.state.downloading', {
      n: downloadPercent(props.torrent.downloadProgress ?? 0),
    })
  }

  return t(
    props.torrent.status === 'resolving'
      ? 'sources.knownResolving'
      : props.torrent.needsReload
        ? 'sources.knownReload'
        : props.torrent.retention === 'keep'
          ? 'sources.knownKept'
          : 'sources.knownCache',
  )
})

const coverage = computed(() => {
  const seasons = props.torrent.seasons

  if (seasons.length === 0)
    return ''

  return seasons.length > 1
    ? `S${seasons[0]}–${seasons[seasons.length - 1]}`
    : `S${seasons[0]}`
})

const badges = computed(
  () =>
    [
      coverage.value,
      props.torrent.quality,
      props.torrent.voice ? voiceLabel(props.torrent.voice) : '',
    ].filter(Boolean) as string[],
)

const filesText = computed(() =>
  props.torrent.fileCount > 0
    ? t('download.files', props.torrent.fileCount)
    : '',
)

const sizeText = computed(() =>
  props.torrent.size > 0 ? sizeLabel(props.torrent.size) : '',
)

const actionText = computed(() =>
  t(
    props.current
      ? 'player.source.current'
      : props.download || props.torrent.targetFileIndex === null
        ? 'sources.knownFiles'
        : 'title.watch',
  ),
)
</script>

<template>
  <button
    v-focusable
    class="known-torrent"
    :class="{
      'known-torrent--downloading': torrent.downloading,
      'source--current': current,
    }"
    type="button"
    @click="emit('select')"
  >
    <span class="known-torrent__lead">
      <span class="known-torrent__status">
        <AppIcon
          :name="torrent.downloading ? 'download' : 'source'"
          class="known-torrent__icon"
        />
        <span class="known-torrent__status-text">{{ statusText }}</span>
      </span>
      <span class="known-torrent__name">{{ torrent.name }}</span>
    </span>
    <span class="known-torrent__body">
      <span v-if="badges.length" class="known-torrent__badges">
        <span
          v-for="badge in badges"
          :key="badge"
          class="known-torrent__badge"
        >{{ badge }}</span>
      </span>
      <span v-if="filesText" class="known-torrent__dim">{{ filesText }}</span>
    </span>
    <span class="known-torrent__side">
      <span v-if="sizeText" class="known-torrent__size">{{ sizeText }}</span>
      <span class="known-torrent__dim">{{ actionText }}</span>
    </span>
  </button>
</template>

<style scoped>
/* Сетка и фокус — как у строки библиотеки (`LibraryRow`) и раздачи (`SourceRow`) */
.known-torrent {
  display: grid;
  grid-template-columns: 1fr minmax(calc(var(--u) * 200), auto) calc(var(--u) * 240);
  grid-column-gap: calc(var(--u) * 32);
  align-items: center;
  width: 100%;
  margin-bottom: var(--space-1);
  padding: calc(var(--u) * 22) calc(var(--u) * 28);
  border: 0;
  border-radius: calc(var(--u) * 16);
  background: var(--color-surface-raised);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  transition: transform var(--motion-base) var(--motion-easing);
}

.known-torrent:focus {
  --bump-scale: 1.02;

  background: var(--color-focus);
  color: var(--color-bg);
  transform: scale(var(--bump-scale));
}

.known-torrent__lead,
.known-torrent__body,
.known-torrent__side {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.known-torrent__side {
  align-items: flex-end;
  text-align: right;
}

.known-torrent__status {
  display: flex;
  align-items: center;
  color: var(--color-text);
  font-size: var(--font-size-m);
  font-weight: 600;
}

.known-torrent--downloading .known-torrent__status {
  color: var(--color-accent);
}

.known-torrent__icon {
  flex-shrink: 0;
  margin-right: calc(var(--u) * 10);
}

.known-torrent__status-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.known-torrent__name {
  overflow: hidden;
  color: var(--color-text-dim);
  font-size: var(--font-size-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.known-torrent__dim {
  color: var(--color-text-dim);
  font-size: var(--font-size-s);
}

.known-torrent__badges {
  display: flex;
  flex-wrap: wrap;
}

.known-torrent__badges:not(:last-child) {
  margin-bottom: calc(var(--u) * 8);
}

.known-torrent__badge {
  margin: 0 calc(var(--u) * 10) calc(var(--u) * 4) 0;
  padding: calc(var(--u) * 2) calc(var(--u) * 12);
  border: calc(var(--u) * 2) solid var(--color-line);
  border-radius: var(--radius-s);
  font-size: calc(var(--u) * 20);
  font-weight: 600;
}

.known-torrent__size {
  font-size: var(--font-size-m);
  font-variant-numeric: tabular-nums;
}

.known-torrent:focus .known-torrent__status,
.known-torrent:focus .known-torrent__name,
.known-torrent:focus .known-torrent__dim {
  color: var(--color-bg);
}

.known-torrent:focus .known-torrent__badge {
  border-color: var(--color-bg);
}
</style>

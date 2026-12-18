<script setup lang="ts">
import type { Torrent } from '@torsher/api-client'
import {
  ArrowDownToLineIcon,
  ChevronRightIcon,
  CircleXIcon,
  CopyIcon,
  EllipsisIcon,
  FileIcon,
  FilmIcon,
  LibraryIcon,
  ListEndIcon,
  MonitorPlayIcon,
  PauseIcon,
  PinIcon,
  PinOffIcon,
  PlayIcon,
  RefreshCwIcon,
  RotateCwIcon,
  ScrollTextIcon,
  Trash2Icon,
  TriangleAlertIcon,
  XIcon,
} from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import LoadingButton from '~/components/LoadingButton.vue'
import DownloadFilePriority from './DownloadFilePriority.vue'
import UpdateTorrentDialog from './UpdateTorrentDialog.vue'
import { formatDateTime, formatDuration, formatRelative } from '~/lib/format'
import { releaseMetaOf } from '~/lib/releaseMeta'
import { playerUrl } from '~/lib/torrents'
import DownloadSeedRule from './DownloadSeedRule.vue'
import DownloadStatusIcon from './DownloadStatusIcon.vue'
import FixMatchDialog from '~/components/library/FixMatchDialog.vue'
import RemoveLibraryDialog from './RemoveLibraryDialog.vue'
import { copyText } from '~/lib/clipboard'
import { logsRouteForId } from '~/lib/logs'
import { keepOpenOnListClick } from '~/lib/sheet'

const props = defineProps<{
  torrent: Torrent | null
  now: number
  // Открыта после добавления: видео отмечены заранее, «Скачать выбранные» — один клик
  preselect?: boolean
}>()

const emit = defineEmits<{
  close: []
  delete: []
}>()

const { t, locale } = useI18n()
const { tvUrl } = useRuntimeConfig().public
const status = useDownloadStatus()
const actions = useDownloadActions()

// Пока лист уезжает, в нём остаётся последняя раздача, а не пустота
const shown = shallowRef<Torrent | null>(props.torrent)
const title = useTitleInfo(() => shown.value?.titleId ?? null)
const { selection, draftPriorities } = useDownloadSelection(
  () => props.torrent,
  () => props.preselect,
)

watch(
  () => props.torrent,
  (torrent) => {
    if (torrent)
      shown.value = torrent
  },
)

const view = computed(() => (shown.value ? status.viewOf(shown.value) : null))
const label = computed(() => (view.value ? status.label(view.value) : ''))
const problem = computed(() => (view.value ? status.problem(view.value) : ''))
const selected = computed(() =>
  shown.value ? status.selected(shown.value) : null,
)
const release = computed(() =>
  shown.value ? releaseMetaOf(shown.value) : null,
)
const isBusy = computed(() => !!shown.value && actions.isBusy(shown.value.id))
const canPause = computed(
  () => shown.value?.status === 'ready' && shown.value.state !== 'idle',
)
const isPaused = computed(() => shown.value?.state === 'paused')
const canRetry = computed(
  () => shown.value?.status === 'failed' && shown.value.source === 'magnet',
)
// Порядок закачки есть, только когда недокачанных выбранных файлов больше одного
const pendingFiles = computed(
  () =>
    shown.value?.files.filter(
      file => file.selected && file.downloaded < file.size,
    ).length ?? 0,
)
const hasLibraryFiles = computed(
  () => !!shown.value?.files.some(file => file.inLibrary),
)
const isRemoveOpen = ref(false)
const isUpdateOpen = ref(false)
const isMatchOpen = ref(false)
const torrentsStore = useTorrents()

async function saveTitle(titleId: string | null) {
  const torrent = shown.value

  if (!torrent)
    return

  await torrentsStore.setTitle(torrent.id, titleId)
  toast.success(
    t(
      titleId
        ? 'panel.torrents.match.saved'
        : 'panel.torrents.match.ignoredToast',
    ),
    { description: torrent.name },
  )
}
const suggestion = useTitleInfo(() => shown.value?.matchSuggestion ?? null)

// Без тайтла: распознаётся, похоже на подсказку, не узнан или «не фильм»
const matchText = computed(() => {
  const torrent = shown.value

  if (!torrent || torrent.titleId)
    return ''

  if (torrent.matchStatus === 'unsure') {
    return suggestion.value
      ? t('panel.torrents.match.unsure', {
          title: [suggestion.value.title, suggestion.value.year]
            .filter(Boolean)
            .join(', '),
        })
      : t('panel.torrents.match.pending')
  }

  if (torrent.matchStatus === 'unmatched' || torrent.matchStatus === 'ignored')
    return t(`panel.torrents.match.${torrent.matchStatus}`)

  return t(
    torrent.status === 'ready'
      ? 'panel.torrents.match.pending'
      : 'panel.torrents.match.waiting',
  )
})
const { ratio: formatRatio } = useSeedRuleText()
const obligationStatus = computed(() => {
  const obligation = shown.value?.seedObligation
  if (!obligation)
    return null
  if (obligation.unknown)
    return 'unknown'
  if (obligation.trackerErrorCode && obligation.trackerErrorCode !== 'storage')
    return 'failed'
  if (obligation.met)
    return 'met'
  if (!obligation.verifiedComplete)
    return 'incomplete'
  if (!obligation.leftZeroAccepted)
    return 'awaiting'
  return null
})
function seedTime(seconds: number) {
  return seconds > 0
    ? formatDuration(seconds, locale.value)
    : new Intl.NumberFormat(locale.value.replace('_', '-'), {
        style: 'unit',
        unit: 'minute',
        unitDisplay: 'short',
      }).format(0)
}

// «Отдано 1,2 ГБ · рейтинг 0,4»; остановленная раздача говорит почему
const seedingText = computed(() => {
  const seeding = shown.value?.seeding

  if (!seeding)
    return ''

  return seeding.ratio === null
    ? t('panel.torrents.card.seedingUploaded', {
        uploaded: status.bytes(seeding.uploaded),
      })
    : t('panel.torrents.card.seedingRatio', {
        uploaded: status.bytes(seeding.uploaded),
        ratio: formatRatio(seeding.ratio),
      })
})
const seedingStop = computed(() => {
  const seeding = shown.value?.seeding

  return seeding?.stopped
    ? t(`panel.torrents.card.stopped.${seeding.stopped}`, {
        ratio: formatRatio(seeding.ratio ?? 0),
      })
    : ''
})

const storageText = computed(() => {
  if (shown.value?.seedObligation && !shown.value.seedObligation.met)
    return t('panel.torrents.privatePolicy.protected')
  if (shown.value?.inLibrary)
    return t('panel.torrents.card.storageLibrary')

  return t(
    shown.value?.retention === 'keep'
      ? 'panel.torrents.card.storageKeep'
      : 'panel.torrents.card.storageCache',
  )
})

const isSelectionChanged = computed(() => {
  const torrent = shown.value

  if (!torrent)
    return false

  const current = torrent.files
    .filter(file => file.selected)
    .map(file => file.index)

  return (
    current.length !== selection.value.size
    || current.some(index => !selection.value.has(index))
  )
})

// Уже качается целиком то, что выбрано, — повторно «Скачать» не нужно
const canDownload = computed(
  () =>
    shown.value?.status === 'ready'
    && selection.value.size > 0
    && (isSelectionChanged.value
      || shown.value.state === 'idle'
      || shown.value.state === 'partial'),
)

const allFilesSelected = computed(() => {
  const files = shown.value?.files ?? []
  return (
    files.length > 0 && files.every(file => selection.value.has(file.index))
  )
})

const draftSelectionSummary = computed(() => {
  const files = shown.value?.files ?? []
  if (files.length <= 1 || selection.value.size === 0)
    return ''

  const selectedFiles = files.filter(file => selection.value.has(file.index))
  if (selectedFiles.length === 0)
    return ''

  const totalBytes = selectedFiles.reduce((sum, file) => sum + file.size, 0)
  return `${t('panel.torrents.progressOf', {
    done: selectedFiles.length,
    total: files.length,
  })} · ${status.bytes(totalBytes)}`
})

function selectAllFiles() {
  if (!shown.value)
    return
  selection.value = new Set(shown.value.files.map(file => file.index))
}

function clearAllFiles() {
  selection.value = new Set()
  draftPriorities.value = new Map()
}

function toggleFile(index: number, checked: boolean | 'indeterminate') {
  const next = new Set(selection.value)

  if (checked === true) {
    next.add(index)
  }
  else {
    next.delete(index)
    const priorities = new Map(draftPriorities.value)
    priorities.delete(index)
    draftPriorities.value = priorities
  }

  selection.value = next
}

function priorityOf(file: Torrent['files'][number]) {
  return draftPriorities.value.get(file.index) ?? file.priority
}

function setPriority(
  file: Torrent['files'][number],
  priority: Torrent['files'][number]['priority'],
) {
  if (shown.value && file.selected) {
    void actions.setPriority(shown.value, file.index, priority)
    return
  }
  const priorities = new Map(draftPriorities.value)
  priorities.set(file.index, priority)
  draftPriorities.value = priorities
}

async function onDownload() {
  const torrent = shown.value
  if (!torrent)
    return

  const priorities = [...draftPriorities.value]
    .filter(([index]) => selection.value.has(index))
    .map(([index, priority]) => ({ index, priority }))
  const updated = await actions.download(
    torrent,
    [...selection.value].sort((a, b) => a - b),
    priorities.length ? priorities : undefined,
  )
  if (updated && shown.value?.id === torrent.id)
    draftPriorities.value = new Map()
}

function filePercent(downloaded: number, size: number) {
  return size > 0 ? Math.floor((downloaded / size) * 100) : 0
}

async function copyInfoHash() {
  if (!shown.value)
    return
  try {
    await copyText(shown.value.infoHash)
    toast.success(t('panel.torrents.card.hashCopied'))
  }
  catch {
    toast.error(t('panel.torrents.card.hashCopyFailed'))
  }
}

// Строка списка переключает карточку, пустое место под строками закрывает её
function onInteractOutside(event: Event) {
  keepOpenOnListClick(event, '[data-downloads-list]')
}
</script>

<template>
  <Sheet
    :open="!!torrent"
    :modal="false"
    @update:open="(isOpen) => !isOpen && emit('close')"
  >
    <SheetContent
      side="right"
      :show-close-button="false"
      class="gap-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[440px] md:data-[side=right]:inset-y-2 md:data-[side=right]:right-2 md:data-[side=right]:h-auto md:rounded-r-xl md:border"
      @interact-outside="onInteractOutside"
    >
      <template v-if="shown && view">
        <header
          class="flex h-12 shrink-0 items-center gap-2 border-b pr-2 pl-4"
        >
          <DownloadStatusIcon
            :view="view"
            :label="label"
            class="-translate-y-px"
          />
          <SheetTitle class="min-w-0 flex-1 truncate text-[15px] font-semibold">
            {{ title?.title ?? shown.name }}
          </SheetTitle>
          <SheetDescription class="sr-only">
            {{ label }}
          </SheetDescription>
          <Button
            variant="ghost"
            size="icon-sm"
            :aria-label="t('panel.common.close')"
            @click="emit('close')"
          >
            <XIcon />
          </Button>
        </header>

        <div
          class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4"
        >
          <Alert
            v-if="problem"
            :variant="view.tone === 'destructive' ? 'destructive' : 'warning'"
          >
            <CircleXIcon v-if="view.tone === 'destructive'" />
            <TriangleAlertIcon v-else />
            <AlertTitle>{{ label }}</AlertTitle>
            <AlertDescription>
              {{ problem }}
              <NuxtLink
                v-if="view.status === 'pausedStorage'"
                to="/settings/storage"
                class="mt-1 block font-medium text-foreground underline underline-offset-3"
              >
                {{ t("panel.torrents.storageLink") }}
              </NuxtLink>
            </AlertDescription>
          </Alert>

          <Alert v-else-if="view.status === 'queued'" variant="info">
            <ListEndIcon />
            <AlertTitle>{{ label }}</AlertTitle>
            <AlertDescription>
              {{ t("panel.torrents.card.queued") }}
              <NuxtLink
                to="/settings/torrent"
                class="mt-1 block font-medium text-foreground underline underline-offset-3"
              >
                {{ t("panel.torrents.card.queuedLink") }}
              </NuxtLink>
            </AlertDescription>
          </Alert>

          <dl
            class="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 text-[13.5px]"
          >
            <dt class="text-muted-foreground">
              {{ t("panel.torrents.card.status") }}
            </dt>
            <dd class="flex flex-wrap items-center gap-2">
              <Badge :variant="view.badge">
                {{ label }}
              </Badge>
              <span class="text-muted-foreground tabular-nums">
                {{ status.numbers(shown, view) }}
              </span>
            </dd>
            <dt class="self-start text-muted-foreground">
              {{ t("panel.torrents.card.title") }}
            </dt>
            <dd class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <a
                v-if="shown.titleId"
                :href="`${tvUrl.replace(/\/$/, '')}/#/title/${encodeURIComponent(shown.titleId)}`"
                target="_blank"
                rel="noopener"
                class="underline underline-offset-3"
              >
                {{
                  title
                    ? [title.title, title.year].filter(Boolean).join(", ")
                    : "\u00A0"
                }}
              </a>
              <span
                v-else
                :class="{
                  'text-muted-foreground': shown.matchStatus !== 'unsure',
                }"
              >{{ matchText }}</span>
              <span
                v-if="shown.status === 'ready'"
                class="flex flex-wrap gap-x-3 gap-y-1"
              >
                <LoadingButton
                  v-if="!shown.titleId && shown.matchStatus === 'unsure'"
                  variant="link"
                  size="sm"
                  class="h-auto p-0 text-xs underline underline-offset-3"
                  :loading="isBusy"
                  @click="actions.confirmMatch(shown)"
                >
                  {{ t("panel.torrents.match.confirm") }}
                </LoadingButton>
                <Button
                  variant="link"
                  size="sm"
                  class="h-auto p-0 text-xs text-muted-foreground underline underline-offset-3 hover:text-foreground"
                  @click="isMatchOpen = true"
                >
                  {{
                    t(
                      shown.titleId
                        ? "panel.torrents.match.change"
                        : "panel.torrents.match.fix",
                    )
                  }}
                </Button>
              </span>
            </dd>
            <dt class="text-muted-foreground">
              {{ t("panel.torrents.card.size") }}
            </dt>
            <dd class="tabular-nums">
              {{
                [
                  release?.episodes,
                  release?.quality,
                  status.bytes(shown.totalSize),
                ]
                  .filter(Boolean)
                  .join(" · ")
              }}
            </dd>
            <dt class="text-muted-foreground">
              {{ t("panel.torrents.card.wanted") }}
            </dt>
            <dd class="tabular-nums">
              {{
                shown.fullDownload
                  ? status.bytes(shown.totalSize)
                  : selected
                    ? `${selected.count} · ${status.bytes(selected.size)}`
                    : t("panel.torrents.card.wantedNone")
              }}
            </dd>
            <template v-if="shown.progress.wanted > 0">
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.onDisk") }}
              </dt>
              <dd class="tabular-nums">
                {{ status.bytes(shown.sizeOnDisk) }}
              </dd>
            </template>
            <template v-if="shown.state !== 'idle'">
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.speed") }}
              </dt>
              <dd class="tabular-nums">
                ↓ {{ status.speed(shown.downloadSpeed) }} · ↑
                {{ status.speed(shown.uploadSpeed) }}
              </dd>
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.peers") }}
              </dt>
              <dd class="tabular-nums">
                {{ t("panel.torrents.card.peersValue", shown.peers) }}
              </dd>
              <dt class="self-start text-muted-foreground">
                {{ t("panel.torrents.card.seeding") }}
              </dt>
              <dd class="grid gap-0.5">
                <span class="tabular-nums">{{ seedingText }}</span>
                <span
                  v-if="seedingStop"
                  class="text-[12.5px] text-muted-foreground"
                >{{ seedingStop }}</span>
              </dd>
            </template>
            <dt class="self-start text-muted-foreground">
              {{ t("panel.torrents.card.storage") }}
            </dt>
            <dd>
              {{ storageText }}
            </dd>
            <template v-if="shown.seedObligation">
              <dt class="self-start text-muted-foreground">
                {{ t("panel.torrents.privatePolicy.requirement") }}
              </dt>
              <dd class="grid gap-1">
                <Badge variant="secondary">
                  {{ t("panel.torrents.privatePolicy.private") }}
                </Badge>
                <span
                  v-if="shown.primaryTrackerHost"
                  class="break-all text-muted-foreground"
                >
                  {{ shown.primaryTrackerHost }}
                </span>
                <span v-if="obligationStatus">
                  {{ t(`panel.torrents.privatePolicy.${obligationStatus}`) }}
                </span>
                <span
                  v-if="
                    shown.seedObligation.unknown
                      && shown.seedObligation.trackerErrorCode
                      && shown.seedObligation.trackerErrorCode !== 'storage'
                  "
                >
                  {{ t("panel.torrents.privatePolicy.failed") }}
                </span>
                <span class="text-muted-foreground tabular-nums">
                  {{
                    t("panel.torrents.privatePolicy.estimate", {
                      ratio:
                        shown.seedObligation.ratio === null
                          ? "—"
                          : formatRatio(shown.seedObligation.ratio),
                      time: seedTime(shown.seedObligation.seededSeconds),
                    })
                  }}
                </span>
                <div
                  v-for="requirement in shown.seedObligation.requirements.filter(
                    (item) => item.ratio !== null || item.minutes !== null,
                  )"
                  :key="requirement.origin"
                  class="grid gap-0.5"
                >
                  <span>{{
                    t(`panel.torrents.privatePolicy.${requirement.origin}`)
                  }}</span>
                  <span class="text-muted-foreground tabular-nums">
                    {{
                      [
                        requirement.ratio === null
                          ? null
                          : formatRatio(requirement.ratio),
                        requirement.minutes === null
                          ? null
                          : seedTime(requirement.minutes * 60),
                      ]
                        .filter((value) => value !== null)
                        .join(" · ")
                    }}
                  </span>
                  <span
                    v-if="
                      requirement.ratio !== null && requirement.minutes !== null
                    "
                    class="text-muted-foreground"
                  >
                    {{ t(`panel.sources.privatePolicy.${requirement.mode}`) }}
                  </span>
                </div>
              </dd>
            </template>
          </dl>

          <details :key="shown.id" class="group/details">
            <summary
              class="w-fit cursor-pointer list-none rounded-sm text-xs font-medium text-muted-foreground outline-none select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
            >
              <span class="flex items-center gap-1">
                <ChevronRightIcon
                  class="size-3.5 transition-transform group-open/details:rotate-90"
                  aria-hidden="true"
                />
                {{ t("panel.torrents.card.details") }}
              </span>
            </summary>
            <dl
              class="mt-2 grid grid-cols-[112px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-lg border bg-muted/40 px-3 py-2.5 text-[13px]"
            >
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.infoHash") }}
              </dt>
              <dd class="flex min-w-0 items-center gap-1">
                <code class="min-w-0 flex-1 break-all text-xs">{{
                  shown.infoHash
                }}</code>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  class="shrink-0 text-muted-foreground"
                  :aria-label="t('panel.torrents.card.copyHash')"
                  @click="copyInfoHash"
                >
                  <CopyIcon />
                </Button>
              </dd>
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.added") }}
              </dt>
              <dd :title="formatDateTime(shown.addedAt, locale)">
                {{ formatRelative(shown.addedAt, locale, now) }}
              </dd>
              <dt class="text-muted-foreground">
                {{ t("panel.torrents.card.watched") }}
              </dt>
              <dd
                :title="
                  shown.lastAccessAt
                    ? formatDateTime(shown.lastAccessAt, locale)
                    : undefined
                "
              >
                {{
                  shown.lastAccessAt
                    ? formatRelative(shown.lastAccessAt, locale, now)
                    : t("panel.torrents.card.never")
                }}
              </dd>
            </dl>
          </details>

          <DownloadSeedRule
            v-if="shown.status === 'ready' && shown.retention === 'keep'"
            :torrent="shown"
          />

          <section v-if="shown.status === 'ready'" class="grid gap-2">
            <div class="grid gap-1">
              <div
                class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
              >
                <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h3 class="text-xs font-medium text-muted-foreground">
                    {{ t("panel.torrents.card.files") }}
                  </h3>
                  <span
                    v-if="draftSelectionSummary"
                    class="text-xs text-muted-foreground tabular-nums"
                  >
                    {{ draftSelectionSummary }}
                  </span>
                </div>
                <div
                  v-if="shown.files.length > 1"
                  class="flex flex-wrap items-center gap-x-3 gap-y-1"
                >
                  <Button
                    v-if="!allFilesSelected"
                    variant="link"
                    size="sm"
                    class="h-auto p-0 text-xs"
                    :disabled="isBusy"
                    @click="selectAllFiles"
                  >
                    {{ t("files.selectAll") }}
                  </Button>
                  <Button
                    v-if="selection.size > 0"
                    variant="link"
                    size="sm"
                    class="h-auto p-0 text-xs"
                    :disabled="isBusy"
                    @click="clearAllFiles"
                  >
                    {{ t("files.clearAll") }}
                  </Button>
                </div>
              </div>
              <p
                v-if="!shown.fullDownload"
                class="text-[12.5px] text-muted-foreground"
              >
                {{ t("panel.torrents.card.filesHint") }}
              </p>
            </div>
            <ul class="grid rounded-lg border">
              <li
                v-for="file in shown.files"
                :key="file.index"
                class="grid grid-cols-[16px_16px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 border-b px-3 py-2 text-[13px] last:border-b-0"
              >
                <Checkbox
                  :id="`download-file-${file.index}`"
                  :model-value="selection.has(file.index)"
                  :disabled="isBusy"
                  :aria-label="
                    t('panel.torrents.selectFile', { name: file.path })
                  "
                  @update:model-value="
                    (checked) => toggleFile(file.index, checked)
                  "
                />
                <component
                  :is="file.isVideo ? FilmIcon : FileIcon"
                  class="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <label
                  :for="`download-file-${file.index}`"
                  class="min-w-0 cursor-pointer truncate"
                  :class="{ 'text-muted-foreground': !file.isVideo }"
                  :title="file.path"
                >
                  <span
                    v-if="release?.fileEpisodes.get(file.index)"
                    class="mr-1.5 font-medium tabular-nums"
                  >{{ release.fileEpisodes.get(file.index) }}</span>{{ file.path }}
                </label>
                <span class="flex items-center justify-end gap-1">
                  <DownloadFilePriority
                    v-if="
                      selection.has(file.index) && file.downloaded < file.size
                    "
                    :file="file"
                    :model-value="priorityOf(file)"
                    :disabled="isBusy"
                    @update:model-value="setPriority(file, $event)"
                  />
                  <Button
                    v-if="file.isVideo"
                    as="a"
                    variant="ghost"
                    size="icon-sm"
                    class="size-7"
                    :href="playerUrl(tvUrl, shown.id, file.index)"
                    target="_blank"
                    rel="noopener"
                    :aria-label="
                      t('panel.torrents.openFile', { name: file.path })
                    "
                  >
                    <MonitorPlayIcon />
                  </Button>
                </span>
                <span
                  class="col-start-3 text-xs text-muted-foreground tabular-nums"
                >
                  {{ status.bytes(file.size) }}
                  <template v-if="file.downloaded > 0">
                    ·
                    {{
                      t("panel.torrents.percent", {
                        value: filePercent(file.downloaded, file.size),
                      })
                    }}
                  </template>
                  <template v-if="file.downloadingFirst && pendingFiles > 1">
                    ·
                    <span class="text-foreground">{{
                      t("panel.torrents.downloadingFirst")
                    }}</span>
                  </template>
                  <template v-if="file.inLibrary">
                    ·
                    <LibraryIcon
                      class="inline size-3 align-[-2px] text-success"
                      aria-hidden="true"
                    />
                    {{ t("panel.torrents.inLibrary") }}
                  </template>
                </span>
              </li>
            </ul>
          </section>
        </div>

        <footer class="flex shrink-0 items-center gap-2 border-t p-3">
          <Tooltip v-if="shown.status === 'ready'">
            <TooltipTrigger as-child>
              <LoadingButton
                size="sm"
                :loading="isBusy"
                :disabled="!canDownload"
                :aria-label="t('panel.torrents.download')"
                @click="onDownload"
              >
                <ArrowDownToLineIcon aria-hidden="true" />
                <span class="hidden min-[400px]:inline">{{
                  t("panel.torrents.card.downloadAction")
                }}</span>
              </LoadingButton>
            </TooltipTrigger>
            <TooltipContent>{{ t("panel.torrents.download") }}</TooltipContent>
          </Tooltip>
          <LoadingButton
            v-if="canRetry"
            size="sm"
            :loading="isBusy"
            @click="actions.retry(shown)"
          >
            <RotateCwIcon aria-hidden="true" />
            {{ t("panel.torrents.retry") }}
          </LoadingButton>
          <Tooltip v-if="shown.status === 'ready'">
            <TooltipTrigger as-child>
              <Button
                variant="outline"
                size="sm"
                :disabled="isBusy"
                :aria-label="
                  t(
                    shown.retention === 'keep'
                      ? 'panel.torrents.unkeep'
                      : 'panel.torrents.keep',
                  )
                "
                @click="actions.toggleKeep(shown)"
              >
                <component
                  :is="shown.retention === 'keep' ? PinOffIcon : PinIcon"
                  aria-hidden="true"
                />
                <span class="hidden min-[400px]:inline">{{
                  t(
                    shown.retention === "keep"
                      ? "panel.torrents.unkeep"
                      : "panel.torrents.keep",
                  )
                }}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {{
                t(
                  shown.retention === "keep"
                    ? "panel.torrents.unkeep"
                    : "panel.torrents.keep",
                )
              }}
            </TooltipContent>
          </Tooltip>
          <Tooltip v-if="shown.status === 'ready' || hasLibraryFiles">
            <TooltipTrigger as-child>
              <Button
                variant="outline"
                size="sm"
                :disabled="isBusy"
                :aria-label="t('panel.torrents.update.title')"
                @click="isUpdateOpen = true"
              >
                <RefreshCwIcon aria-hidden="true" />
                <span class="hidden min-[400px]:inline">{{
                  t("panel.torrents.update.action")
                }}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {{ t("panel.torrents.update.title") }}
            </TooltipContent>
          </Tooltip>
          <div class="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button
                  variant="outline"
                  size="icon-sm"
                  :aria-label="
                    t('panel.torrents.actions', { name: shown.name })
                  "
                >
                  <EllipsisIcon aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-auto min-w-48">
                <DropdownMenuItem
                  v-if="canPause"
                  :disabled="isBusy"
                  @select="actions.togglePause(shown)"
                >
                  <component
                    :is="isPaused ? PlayIcon : PauseIcon"
                    aria-hidden="true"
                  />
                  {{
                    t(
                      isPaused
                        ? "panel.torrents.resume"
                        : "panel.torrents.pause",
                    )
                  }}
                </DropdownMenuItem>
                <DropdownMenuItem
                  v-if="hasLibraryFiles"
                  :disabled="isBusy"
                  @select="isRemoveOpen = true"
                >
                  <LibraryIcon aria-hidden="true" />
                  {{ t("panel.torrents.removeLibrary") }}
                </DropdownMenuItem>
                <DropdownMenuItem as-child>
                  <NuxtLink :to="logsRouteForId(shown.infoHash)">
                    <ScrollTextIcon aria-hidden="true" />
                    {{ t("panel.nav.logs") }}
                  </NuxtLink>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  @select="emit('delete')"
                >
                  <Trash2Icon aria-hidden="true" />
                  {{ t("panel.common.delete") }}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </footer>
      </template>
    </SheetContent>
  </Sheet>
  <UpdateTorrentDialog v-model:open="isUpdateOpen" :torrent="shown" />
  <RemoveLibraryDialog v-model:open="isRemoveOpen" :torrent="shown" />
  <FixMatchDialog
    v-model:open="isMatchOpen"
    :name="shown?.name ?? null"
    :current="shown?.titleId ?? shown?.matchSuggestion ?? null"
    :save="saveTitle"
  />
</template>

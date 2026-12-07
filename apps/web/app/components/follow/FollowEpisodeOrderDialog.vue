<script setup lang="ts">
import type {
  FollowEpisodeOrder,
  FollowEpisodeOrderCatalog,
  FollowEpisodeOrderExample,
  FollowEpisodeOrderReleases,
  FollowSummary,
} from '@torsher/api-client'
import { getErrorMessage, getErrorStatus } from '@torsher/api-client'
import { CircleAlertIcon, InfoIcon, SearchIcon } from '@lucide/vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import LoadingButton from '~/components/LoadingButton.vue'
import { dialogSheetClass } from '~/lib/dialog'
import { formatDate, formatDateTime } from '~/lib/format'
import { cn } from '~/lib/utils'
import { api } from '~/services/api'

type OrderError
  = | 'load'
    | 'unavailable'
    | 'action'
    | 'mismatch'
    | 'title_mismatch'
    | 'no_release_group'
    | 'invalid_numbering'
    | 'number_out_of_order'

const props = defineProps<{
  followId: string
  mode?: FollowSummary['mode']
  configured?: boolean
}>()

const emit = defineEmits<{
  changed: []
}>()

const MISMATCH_ERRORS: Record<string, OrderError> = {
  title_mismatch: 'title_mismatch',
  no_release_group: 'no_release_group',
  invalid_numbering: 'invalid_numbering',
  number_out_of_order: 'number_out_of_order',
}

const { t, locale } = useI18n()
const open = ref(false)
const loading = ref(false)
const disabling = ref(false)
const state = shallowRef<FollowEpisodeOrder>()
const error = ref<OrderError>()
const fieldPrefix = useId()
const emptyValues = {
  groupId: '',
  releaseTitle: '',
  season: undefined,
  episode: undefined,
}
const results = shallowRef<FollowEpisodeOrderReleases>()
const example = shallowRef<FollowEpisodeOrderExample>()
const lastExample = shallowRef<FollowEpisodeOrderExample>()
const lastCoordinates = shallowRef<{ season: number, episode: number }>()
const catalog = shallowRef<FollowEpisodeOrderCatalog>()
const catalogLoading = ref(false)
const catalogUnavailable = ref(false)
const searching = ref(false)
const previewing = ref(false)
let opening = 0

const { defineField, handleSubmit, resetForm, isSubmitting, meta } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      groupId: z.union([
        z.literal('custom'),
        z.string().regex(/^[a-f\d]{24}$/i),
      ]),
      releaseTitle: z.string().trim().min(1).max(500),
      season: z.number().int().positive().optional(),
      episode: z.number().int().positive().optional(),
    }),
  ),
  initialValues: emptyValues,
})
const [groupId] = defineField('groupId')
const [releaseTitle, releaseTitleProps] = defineField('releaseTitle')
const [season] = defineField('season')
const [episode] = defineField('episode')
const orders = computed(() => state.value?.orders ?? [])
const ordersUnavailable = computed(() => state.value?.orders === null)
const onlyOrder = computed(() =>
  orders.value.length === 1 ? orders.value[0] : undefined,
)
const custom = computed(() => groupId.value === 'custom')
const orderMode = computed(() => (custom.value ? 'custom' : 'tmdb'))
const replacingOrder = computed(
  () =>
    !!state.value?.savedOrderId
    && !!groupId.value
    && groupId.value !== state.value.savedOrderId,
)
const selectedRelease = computed(() =>
  results.value?.items.find(item => item.title === releaseTitle.value),
)
const showFoundReleases = computed(() => {
  const items = results.value?.items
  if (!items?.length)
    return false
  return items.length > 1 || items[0]!.title !== releaseTitle.value?.trim()
})
const showingSaved = computed(
  () =>
    !example.value
    && !meta.value.dirty
    && !replacingOrder.value
    && !!state.value?.confirmation,
)
const coordinates = computed(
  () =>
    example.value
    ?? (showingSaved.value ? state.value?.confirmation : undefined),
)
const displayedExample = computed(
  () => example.value ?? (previewing.value ? lastExample.value : undefined),
)
const displayedCoordinates = computed(
  () =>
    coordinates.value ?? (previewing.value ? lastCoordinates.value : undefined),
)
const savedCatalogEpisode = computed(() => {
  const episodeNumber = custom.value
    ? episode.value
    : state.value?.confirmation?.episode
  if (!showingSaved.value || !episodeNumber)
    return undefined
  return catalog.value?.episodes.find(item => item.number === episodeNumber)
})
const resolvedAbsolute = computed(
  () =>
    displayedExample.value?.absolute
    ?? (showingSaved.value ? state.value?.confirmation?.absolute : undefined),
)
const resolvedName = computed(
  () => displayedExample.value?.name || savedCatalogEpisode.value?.name || '',
)
const resolvedReleaseGroup = computed(
  () =>
    displayedExample.value?.releaseGroup
    ?? (showingSaved.value ? state.value?.releaseGroup : undefined),
)
const airDate = computed(() => {
  const raw
    = displayedExample.value?.airDate ?? savedCatalogEpisode.value?.airDate
  if (!raw)
    return undefined

  const date = `${raw}T00:00:00`
  return Number.isFinite(Date.parse(date))
    ? formatDate(date, locale.value)
    : undefined
})
const episodeCode = computed(() => {
  const item = displayedCoordinates.value
  return item
    ? `S${String(item.season).padStart(2, '0')}E${String(item.episode).padStart(2, '0')}`
    : ''
})
const busy = computed(() => isSubmitting.value || disabling.value)
const canPreview = computed(
  () =>
    !!releaseTitle.value?.trim()
    && (custom.value
      ? !!season.value
      && !!episode.value
      && !catalogLoading.value
      && !catalogUnavailable.value
      : orders.value.some(order => order.id === groupId.value)),
)
const canSave = computed(
  () =>
    (meta.value.dirty || replacingOrder.value)
    && canPreview.value
    && !!example.value
    && !searching.value
    && !previewing.value,
)

const errorText = computed(() => {
  switch (error.value) {
    case 'load':
      return t('panel.follow.episodeOrder.loadError')
    case 'title_mismatch':
      return t('panel.follow.episodeOrder.errors.titleMismatch')
    case 'no_release_group':
      return t('panel.follow.episodeOrder.errors.noGroup')
    case 'invalid_numbering':
      return t('panel.follow.episodeOrder.errors.invalidNumbering')
    case 'number_out_of_order':
      return t('panel.follow.episodeOrder.errors.outOfOrder')
    case 'mismatch':
      return t('panel.follow.episodeOrder.mismatch')
    case 'unavailable':
      return t('state.unavailable.title')
    case 'action':
      return t('follow.errors.save')
    default:
      return ''
  }
})

watch(
  [groupId, releaseTitle, season, episode],
  () => {
    example.value = undefined
    error.value = undefined
  },
  { flush: 'sync' },
)

watch(
  [open, custom, season, () => state.value?.confirmation?.season],
  async ([visible, isCustom, selectedSeason, savedSeason], _, onCleanup) => {
    const targetSeason = isCustom ? selectedSeason : savedSeason
    if (!visible || (!isCustom && !savedSeason))
      return
    let current = true
    onCleanup(() => {
      current = false
    })
    catalogLoading.value = true
    catalogUnavailable.value = false
    try {
      const result = await withErrorMode('silent', () =>
        api.follows.getFollowEpisodeOrderCatalog(props.followId, {
          season: targetSeason,
        }))
      if (current)
        catalog.value = result
    }
    catch {
      if (current)
        catalogUnavailable.value = true
    }
    finally {
      if (current)
        catalogLoading.value = false
    }
  },
)

let loadRevision = 0

async function loadOrder() {
  if (!open.value)
    return
  const expectedOpen = opening
  const expectedLoad = ++loadRevision
  const isCurrent = () =>
    open.value && expectedOpen === opening && expectedLoad === loadRevision

  error.value = undefined
  loading.value = true
  state.value = undefined
  results.value = undefined
  lastExample.value = undefined
  lastCoordinates.value = undefined
  catalog.value = undefined
  catalogUnavailable.value = false
  catalogLoading.value = false
  searching.value = false
  previewing.value = false
  resetForm({ values: emptyValues })
  try {
    const result = await withErrorMode('silent', () =>
      api.follows.getFollowEpisodeOrder(props.followId))
    if (!isCurrent())
      return
    state.value = result
    const confirmation = result.confirmation
    const useCustom
      = result.savedOrderId === 'custom'
        || (result.orders !== null && !result.orders.length)
    resetForm({
      values: {
        groupId: useCustom
          ? 'custom'
          : (orders.value.find(order => order.id === result.savedOrderId)
              ?.id
              ?? onlyOrder.value?.id
              ?? ''),
        releaseTitle: confirmation?.releaseTitle ?? '',
        season:
          result.savedOrderId === 'custom' ? confirmation?.season : undefined,
        episode:
          result.savedOrderId === 'custom' ? confirmation?.episode : undefined,
      },
    })
  }
  catch {
    if (isCurrent())
      error.value = 'load'
  }
  finally {
    if (isCurrent())
      loading.value = false
  }
}

watch(open, (visible) => {
  opening++
  loadRevision++
  if (visible)
    void loadOrder()
})

async function handleOrderError(cause: unknown) {
  const status = getErrorStatus(cause)
  if (status === 422) {
    const code = await getErrorMessage(cause)
    error.value = MISMATCH_ERRORS[code] ?? 'mismatch'
    return
  }
  error.value = status === 503 ? 'unavailable' : 'action'
}

async function preview() {
  if (!canPreview.value || busy.value || previewing.value)
    return

  const group = groupId.value!
  const title = releaseTitle.value!.trim()
  const selectedSeason = season.value
  const selectedEpisode = episode.value
  const opened = opening
  const current = () =>
    opened === opening
    && groupId.value === group
    && releaseTitle.value?.trim() === title
    && season.value === selectedSeason
    && episode.value === selectedEpisode
  if (example.value)
    lastExample.value = example.value
  if (coordinates.value)
    lastCoordinates.value = coordinates.value
  previewing.value = true
  example.value = undefined
  error.value = undefined
  try {
    const result = await withErrorMode('silent', () =>
      api.follows.postFollowEpisodeOrderPreview(props.followId, {
        groupId: group,
        releaseTitle: title,
        ...(group === 'custom'
          ? { season: selectedSeason, episode: selectedEpisode }
          : {}),
      }))
    if (current()) {
      example.value = result
      lastExample.value = result
      lastCoordinates.value = result
    }
  }
  catch (cause) {
    if (current()) {
      lastExample.value = undefined
      lastCoordinates.value = undefined
      await handleOrderError(cause)
    }
  }
  finally {
    if (opened === opening)
      previewing.value = false
  }
}

function setOrderMode(value: unknown) {
  if (value !== 'tmdb' && value !== 'custom')
    return
  if (value === orderMode.value)
    return
  lastExample.value = undefined
  lastCoordinates.value = undefined
  groupId.value
    = value === 'custom'
      ? 'custom'
      : (orders.value.find(order => order.id === state.value?.savedOrderId)
          ?.id
          ?? onlyOrder.value?.id
          ?? '')
  if (value === 'tmdb' && groupId.value && releaseTitle.value?.trim())
    void nextTick(() => preview())
}

function chooseOrder(value: string) {
  if (value === groupId.value)
    return
  if (example.value)
    lastExample.value = example.value
  if (coordinates.value)
    lastCoordinates.value = coordinates.value
  groupId.value = value
  if (releaseTitle.value?.trim())
    void nextTick(() => preview())
}

function chooseSeason(value: string) {
  const next = Number(value)
  if (next === season.value)
    return
  lastCoordinates.value = undefined
  episode.value = undefined
  season.value = next
}

function chooseEpisode(value: string) {
  const next = Number(value)
  if (next === episode.value && (example.value || showingSaved.value))
    return
  if (example.value)
    lastExample.value = example.value
  if (coordinates.value)
    lastCoordinates.value = coordinates.value
  episode.value = next
  if (releaseTitle.value?.trim())
    void preview()
}

async function selectRelease(title: string) {
  if (!title)
    return
  const changed = releaseTitle.value !== title
  if (!changed && example.value)
    return
  releaseTitle.value = title
  if (custom.value && changed) {
    lastCoordinates.value = undefined
    season.value = undefined
    episode.value = undefined
    return
  }
  if (!custom.value)
    await preview()
}

async function findReleases() {
  if (searching.value || previewing.value || busy.value)
    return

  const opened = opening
  searching.value = true
  error.value = undefined
  try {
    const result = await withErrorMode('silent', () =>
      api.follows.getFollowEpisodeOrderReleases(props.followId))
    if (opened !== opening)
      return
    results.value = result
    if (
      result.items.length === 1
      && (!releaseTitle.value?.trim()
        || result.items[0]!.title === releaseTitle.value)
    ) {
      await selectRelease(result.items[0]!.title)
    }
  }
  catch {
    if (opened === opening)
      results.value = { status: 'unavailable', items: [] }
  }
  finally {
    if (opened === opening)
      searching.value = false
  }
}

const save = handleSubmit(async (form) => {
  const checked = example.value
  if (!canSave.value || disabling.value || !checked)
    return

  error.value = undefined
  try {
    await withErrorMode('silent', () =>
      api.follows.putFollowEpisodeOrder(props.followId, {
        groupId: form.groupId,
        releaseTitle: form.releaseTitle,
        season: checked.season,
        episode: checked.episode,
        tmdbEpisodeId: checked.tmdbEpisodeId,
        revision: state.value?.revision ?? null,
      }))
    open.value = false
    toast.success(t('panel.settings.follow.saved'))
    emit('changed')
  }
  catch (cause) {
    await handleOrderError(cause)
  }
})

function onSubmit() {
  if (canSave.value)
    void save()
  else if (!example.value && canPreview.value)
    void preview()
}

async function disable() {
  if (busy.value || !state.value?.savedOrderId)
    return
  disabling.value = true
  error.value = undefined
  try {
    await withErrorMode('silent', () =>
      api.follows.deleteFollowEpisodeOrder(props.followId))
    open.value = false
    toast.success(t('panel.follow.episodeOrder.disabled'))
    emit('changed')
  }
  catch {
    error.value = 'action'
  }
  finally {
    disabling.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger as-child>
      <Button variant="outline" size="sm">
        {{
          t(
            configured
              ? "panel.follow.episodeOrder.edit"
              : "panel.follow.episodeOrder.configure",
          )
        }}
      </Button>
    </DialogTrigger>
    <DialogContent
      :class="
        cn(
          dialogSheetClass,
          'grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden',
        )
      "
      :show-close-button="!busy"
      @escape-key-down="busy && $event.preventDefault()"
      @interact-outside="busy && $event.preventDefault()"
    >
      <DialogHeader>
        <DialogTitle>{{ t("panel.follow.episodeOrder.title") }}</DialogTitle>
        <DialogDescription>
          {{ t("panel.follow.episodeOrder.description") }}
        </DialogDescription>
      </DialogHeader>
      <form
        :id="`${fieldPrefix}-form`"
        class="-m-1 grid min-h-0 min-w-0 content-start gap-4 overflow-y-auto p-1"
        @submit.prevent="onSubmit"
      >
        <Alert v-if="mode === 'notify'" variant="warning">
          <InfoIcon />
          <AlertDescription>
            {{ t("panel.follow.episodeOrder.notifyWarning") }}
          </AlertDescription>
        </Alert>

        <Skeleton v-if="loading" class="h-28 w-full" aria-busy="true" />
        <template v-else>
          <p
            v-if="ordersUnavailable"
            role="status"
            class="text-[13px] text-muted-foreground"
          >
            {{ t("state.unavailable.title") }}
          </p>
          <p
            v-else-if="state && state.orders?.length === 0"
            class="text-[13px] text-muted-foreground"
          >
            {{ t("panel.follow.episodeOrder.empty") }}
          </p>

          <div v-if="state && !ordersUnavailable" class="grid min-w-0 gap-4">
            <Tabs
              v-if="orders.length"
              :model-value="orderMode"
              class="w-full min-w-0"
              @update:model-value="setOrderMode"
            >
              <TabsList class="w-full">
                <TabsTrigger
                  value="tmdb"
                  :disabled="busy || previewing || searching"
                >
                  {{ t("panel.follow.episodeOrder.modeTmdb") }}
                </TabsTrigger>
                <TabsTrigger
                  value="custom"
                  :disabled="busy || previewing || searching"
                >
                  {{ t("panel.follow.episodeOrder.custom") }}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <dl
              v-if="!custom && onlyOrder"
              class="grid min-w-0 gap-1 text-[13.5px]"
            >
              <dt class="font-medium">
                {{ t("panel.follow.episodeOrder.order") }}
              </dt>
              <dd class="text-muted-foreground">
                {{ onlyOrder.name }}
              </dd>
            </dl>
            <div
              v-else-if="!custom && orders.length"
              class="grid min-w-0 gap-2"
            >
              <Label :for="`${fieldPrefix}-order`">{{
                t("panel.follow.episodeOrder.order")
              }}</Label>
              <Select
                :model-value="groupId"
                :disabled="busy || previewing"
                @update:model-value="chooseOrder(String($event))"
              >
                <SelectTrigger
                  :id="`${fieldPrefix}-order`"
                  class="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
                >
                  <SelectValue
                    :placeholder="t('panel.follow.episodeOrder.order')"
                  />
                </SelectTrigger>
                <SelectContent class="max-w-[var(--reka-select-trigger-width)]">
                  <SelectItem
                    v-for="order in orders"
                    :key="order.id"
                    :value="order.id"
                  >
                    {{ order.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="grid min-w-0 gap-2.5">
              <div class="flex min-w-0 items-center justify-between gap-2">
                <Label :for="`${fieldPrefix}-release`">{{
                  t("panel.follow.episodeOrder.releaseTitle")
                }}</Label>
                <LoadingButton
                  type="button"
                  variant="outline"
                  size="xs"
                  class="shrink-0"
                  :loading="searching"
                  :disabled="busy || previewing"
                  @click="findReleases"
                >
                  <SearchIcon aria-hidden="true" />
                  {{ t("panel.follow.episodeOrder.findReleases") }}
                </LoadingButton>
              </div>

              <Input
                :id="`${fieldPrefix}-release`"
                v-model="releaseTitle"
                v-bind="releaseTitleProps"
                class="w-full min-w-0"
                :disabled="busy || previewing"
                :placeholder="t('panel.follow.episodeOrder.releasePlaceholder')"
                maxlength="500"
                autocomplete="off"
                spellcheck="false"
              />

              <div
                v-if="selectedRelease"
                class="flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground"
              >
                <a
                  v-if="selectedRelease.detailsUrl"
                  :href="selectedRelease.detailsUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="underline underline-offset-2"
                >
                  {{ selectedRelease.indexer }}
                </a>
                <span v-else>{{ selectedRelease.indexer }}</span>
                <span v-if="selectedRelease.publishedAt">{{
                  formatDateTime(selectedRelease.publishedAt, locale)
                }}</span>
              </div>

              <div
                v-if="showFoundReleases && results"
                class="grid min-w-0 gap-1.5"
              >
                <Label
                  :for="`${fieldPrefix}-release-choice`"
                  class="text-xs text-muted-foreground"
                >
                  {{ t("panel.follow.episodeOrder.foundReleases") }}
                </Label>
                <Select
                  :model-value="selectedRelease?.title ?? ''"
                  :disabled="busy || searching || previewing"
                  @update:model-value="selectRelease(String($event))"
                >
                  <SelectTrigger
                    :id="`${fieldPrefix}-release-choice`"
                    class="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
                  >
                    <SelectValue
                      :placeholder="
                        t('panel.follow.episodeOrder.foundPlaceholder')
                      "
                    />
                  </SelectTrigger>
                  <SelectContent
                    class="max-w-[var(--reka-select-trigger-width)]"
                  >
                    <SelectItem
                      v-for="item in results.items"
                      :key="item.title"
                      :value="item.title"
                    >
                      {{ item.title }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p
                v-else-if="results && !results.items.length"
                role="status"
                class="text-[13px] text-muted-foreground"
              >
                {{
                  t(
                    results.status === "ready"
                      ? "sources.empty.nothing.title"
                      : results.status === "no_indexers"
                        ? "follow.studio.noIndexers"
                        : "sources.empty.failed.title",
                  )
                }}
              </p>
            </div>

            <template v-if="custom">
              <p class="text-[13px] text-muted-foreground">
                {{ t("panel.follow.episodeOrder.customHint") }}
              </p>
              <div v-if="catalog?.seasons.length" class="grid min-w-0 gap-2">
                <Label :for="`${fieldPrefix}-season`">{{
                  t("panel.library.episodes.season")
                }}</Label>
                <Select
                  :model-value="season?.toString()"
                  :disabled="busy || previewing"
                  @update:model-value="chooseSeason(String($event))"
                >
                  <SelectTrigger
                    :id="`${fieldPrefix}-season`"
                    class="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
                  >
                    <SelectValue
                      :placeholder="t('panel.library.episodes.season')"
                    />
                  </SelectTrigger>
                  <SelectContent
                    class="max-w-[var(--reka-select-trigger-width)]"
                  >
                    <SelectItem
                      v-for="item in catalog.seasons"
                      :key="item.number"
                      :value="String(item.number)"
                    >
                      {{ item.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div
                v-if="
                  season
                    && catalog?.episodes.length
                    && !catalogLoading
                    && !catalogUnavailable
                "
                class="grid min-w-0 gap-2"
              >
                <Label :for="`${fieldPrefix}-episode`">{{
                  t("panel.follow.episodeOrder.episode")
                }}</Label>
                <Select
                  :model-value="episode?.toString()"
                  :disabled="busy || previewing"
                  @update:model-value="chooseEpisode(String($event))"
                >
                  <SelectTrigger
                    :id="`${fieldPrefix}-episode`"
                    class="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
                  >
                    <SelectValue
                      :placeholder="t('panel.follow.episodeOrder.episode')"
                    />
                  </SelectTrigger>
                  <SelectContent
                    class="max-w-[var(--reka-select-trigger-width)]"
                  >
                    <SelectItem
                      v-for="item in catalog.episodes"
                      :key="item.number"
                      :value="String(item.number)"
                    >
                      {{
                        `E${String(item.number).padStart(2, "0")} · ${item.name}`
                      }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Skeleton
                v-if="catalogLoading"
                class="h-9 w-full"
                aria-busy="true"
              />
              <p
                v-else-if="catalogUnavailable"
                role="status"
                class="text-[13px] text-muted-foreground"
              >
                {{ t("state.unavailable.title") }}
              </p>
            </template>

            <div
              v-if="displayedCoordinates"
              class="grid gap-1.5 rounded-lg border bg-muted/30 p-3 text-[13px] transition-opacity"
              :class="previewing && 'opacity-60'"
              role="status"
            >
              <p class="font-medium">
                {{ t("panel.follow.episodeOrder.episode") }}
              </p>
              <p class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span class="font-mono">{{
                  resolvedAbsolute
                    ? `${resolvedAbsolute} → ${episodeCode}`
                    : episodeCode
                }}</span>
                <span v-if="resolvedName">{{ resolvedName }}</span>
                <span v-if="airDate" class="text-muted-foreground">{{
                  airDate
                }}</span>
              </p>
              <p
                v-if="resolvedReleaseGroup"
                class="text-[12.5px] text-muted-foreground"
              >
                {{
                  t("panel.follow.episodeOrder.releaseGroup", {
                    group: resolvedReleaseGroup,
                  })
                }}
              </p>
              <p
                v-if="custom && resolvedAbsolute"
                class="text-[12.5px] text-muted-foreground"
              >
                {{
                  t("panel.follow.episodeOrder.customFrom", {
                    number: resolvedAbsolute,
                  })
                }}
              </p>
            </div>
            <LoadingButton
              v-else-if="canPreview"
              type="button"
              variant="outline"
              class="justify-self-start"
              :loading="previewing"
              :disabled="busy || searching"
              @click="preview"
            >
              {{ t("panel.follow.episodeOrder.check") }}
            </LoadingButton>
          </div>
          <Alert v-if="error" variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{{ errorText }}</AlertDescription>
          </Alert>
        </template>
      </form>
      <DialogFooter>
        <LoadingButton
          v-if="state?.savedOrderId"
          type="button"
          variant="outline"
          :loading="disabling"
          :disabled="isSubmitting"
          @click="disable"
        >
          {{ t("panel.follow.episodeOrder.disable") }}
        </LoadingButton>
        <DialogClose as-child>
          <Button type="button" variant="outline" :disabled="busy">
            {{ t("panel.common.close") }}
          </Button>
        </DialogClose>
        <Button
          v-if="!loading && (ordersUnavailable || (!state && error === 'load'))"
          type="button"
          @click="loadOrder"
        >
          {{ t("panel.common.retry") }}
        </Button>
        <LoadingButton
          v-else-if="state && !ordersUnavailable"
          :form="`${fieldPrefix}-form`"
          type="submit"
          :loading="isSubmitting"
          :disabled="!canSave || disabling"
        >
          {{ t("panel.common.save") }}
        </LoadingButton>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

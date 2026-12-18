<script setup lang="ts">
import type {
  AddonSources,
  AudioTrack,
  SourceCandidate,
  TitleSources,
} from '@torsher/api-client'
import type { Quality, SourceSort, SourceView } from '../lib/sources.ts'
import {
  computed,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  toRef,
  watch,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '../api.ts'
import { session } from '../session.ts'
import {
  selectedSourcePreset,
  selectSourcePreset,
  sourcePresetStore,
} from '../sourcePreset.ts'
import type { PanelOption } from './OptionsPanel.vue'
import ActionButton from './ActionButton.vue'
import AppIcon from './AppIcon.vue'
import AppLoader from './AppLoader.vue'
import LibraryRow from './LibraryRow.vue'
import LibraryVersionPicker from './LibraryVersionPicker.vue'
import { useLibraryPicker } from '../composables/useLibraryPicker.ts'
import FocusSection from './FocusSection.vue'
import OptionsPanel from './OptionsPanel.vue'
import SourceRow from './SourceRow.vue'
import { useCatalogLanguage } from '../composables/useCatalogLanguage.ts'
import KnownTorrentRow from './KnownTorrentRow.vue'
import { useTitleTorrents } from '../composables/useTitleTorrents.ts'
import type { KnownTorrent } from '../lib/knownTorrents.ts'
import { useCatalogTitle } from '../composables/useCatalogTitle.ts'
import { useHeldLoading } from '../composables/useHeldLoading.ts'
import { useResource } from '../composables/useResource.ts'
import { useSourceLabels } from '../composables/useSourceLabels.ts'
import { useTitleLibrary } from '../composables/useTitleLibrary.ts'
import { useTitleSeason } from '../composables/useTitleSections.ts'
import { useTitleProgress } from '../composables/useTitleProgress.ts'
import { NATIVE_WHEEL_ATTRIBUTE, useFocus } from '../focus/index.ts'
import { coversEpisode } from '../lib/episodes.ts'
import {
  activeVoiceFilter,
  allIndexersFailed,
  arrangeCandidates,
  isQuality,
  minutesSince,
  profileParts,
  qualityOptions,
  seasonOptions,
  videoClassLabel,
} from '../lib/sources.ts'
import {
  libraryChoices,
  libraryFilesFor,
  sourceLibraryChoice,
} from '../lib/library.ts'
import { loadSourceView, saveSourceView } from '../lib/sourceView.ts'
import { formatYears } from '../lib/titleInfo.ts'
import { noteHasSources } from '../serverSources.ts'

/** Что играет плеер, из которого открыт экран */
export interface PlayingSource {
  // У фильма сезона и серии нет
  season?: number
  episode?: number
  // Файл библиотеки, а не раздача
  library: boolean
  mediaFileId?: string
  torrentId?: string
}

/** С чем выбрана раздача: «Файлы» встают на сезон фильтра */
export interface SourceChoice {
  rankingDecisionId?: string
  query?: string
  season?: number
  // Озвучка раздачи, которую играет плеер: по ней узнаём студию дорожки без названия
  playingVoice?: AudioTrack | null
}

/**
 * Экран источников тайтла: все раздачи всех сезонов, история просмотра,
 * сортировка и фильтры. Один и тот же для карточки тайтла и для плеера: из
 * плеера — раздачи этой серии, играющая отмечена и в фокусе. Что делает выбор
 * раздачи, решает экран, который его открыл.
 */
const props = defineProps<{
  id: string
  // Открыли с «Скачать»: выбранная раздача откроет «Файлы» с отметками
  download?: boolean
  season?: string
  episode?: string
  addonSeason?: string
  addonEpisode?: string
  cycleId?: string
  playing?: PlayingSource
  // Раздачу подключают: лоадер на её строке
  opening?: string
  addonOpening?: string
}>()

const emit = defineEmits<{
  select: [candidate: SourceCandidate, choice: SourceChoice]
  addon: [candidateId: string, target: { season?: number, episode?: number }]
  library: [
    fileId: string,
    title: { season?: number | null, episode?: number | null },
  ]
  known: [
    torrent: KnownTorrent,
    target: { season?: number, episode?: number },
    choice: SourceChoice,
  ]
  back: []
}>()

const { t } = useI18n()
const language = useCatalogLanguage()
const router = useRouter()
const focus = useFocus()
const id = toRef(props, 'id')
const { title } = useCatalogTitle(id)
const {
  progress,
  status: progressStatus,
  refresh: refreshProgress,
} = useTitleProgress(id)
const { voiceLabel, historyOf } = useSourceLabels()

// Секции слоя плеера — свои: «Источники» в KeepAlive помнят фокус в своих
const prefix = props.playing ? 'player-sources' : 'sources'
const sectionName = (part: string) => `${prefix}-${part}`

const isSeries = computed(() => title.value?.kind === 'series')
// Явная серия из карточки остаётся целью после неудачного поиска.
const explicitEpisode = computed(() =>
  props.season !== undefined && props.episode !== undefined
    ? { season: Number(props.season), episode: Number(props.episode) }
    : undefined,
)

const targetEpisode = computed(() => {
  const season = props.playing?.season ?? explicitEpisode.value?.season
  const episode = props.playing?.episode ?? explicitEpisode.value?.episode
  return season !== undefined && episode !== undefined
    ? { season, episode }
    : undefined
})
const addonEpisode = computed(
  () =>
    targetEpisode.value
    ?? (props.addonSeason !== undefined && props.addonEpisode !== undefined
      ? {
          season: Number(props.addonSeason),
          episode: Number(props.addonEpisode),
        }
      : undefined),
)
const addonsActive = ref(true)
const addonsEnabled = computed(
  () =>
    addonsActive.value
    && !props.download
    && !props.cycleId
    && !!title.value?.hasAddonStreams
    && (!isSeries.value || !!addonEpisode.value),
)
const addonRequest = useResource<AddonSources>(
  computed(() =>
    addonsEnabled.value
      ? JSON.stringify([
          id.value,
          addonEpisode.value,
          language.value,
          session.profile?.id,
        ])
      : undefined,
  ),
  (_, signal) =>
    api.titles.getTitleAddonSources(
      id.value,
      {
        season: addonEpisode.value?.season?.toString(),
        episode: addonEpisode.value?.episode?.toString(),
        language: language.value,
      },
      { signal },
    ),
)
const addonItems = computed(() => addonRequest.data.value?.items ?? [])
const addonsFailed = computed(
  () =>
    addonRequest.status.value === 'error' || addonRequest.data.value?.failed,
)
const {
  torrents: knownTorrents,
  status: knownStatus,
  retry: retryKnown,
} = useTitleTorrents(id, targetEpisode)
const showAllSources = ref(false)
const scopeLabel = computed(() =>
  targetEpisode.value
    ? t('sources.episodeScope', targetEpisode.value)
    : t('sources.titleScope'),
)

const storedView = loadSourceView(props.id)
// Вид, сохранённый до классов разрешения (`1080i`, `480p`), — на «любое»
const view = ref<Partial<SourceView>>({
  ...storedView,
  quality: isQuality(storedView.quality) ? storedView.quality : undefined,
})
const query = computed(() => view.value.query)
// Из плеера сезон задан серией: фильтр сезона экрана тайтла здесь не действует
const seasonFilter = computed(() =>
  props.playing || explicitEpisode.value ? undefined : view.value.season,
)

// Обновить — мимо кэша сервера; ключ меняется, и запрос уходит заново
const nonce = ref(0)
let forceRefresh = false
const { data: sources, status } = useResource<TitleSources>(
  computed(
    () =>
      `${id.value}:${nonce.value}:${query.value ?? ''}:${session.profile?.id ?? ''}:${selectedSourcePreset.value ?? ''}`,
  ),
  async (_, signal) => {
    const profileId = session.profile?.id
    const presetId = selectedSourcePreset.value
    const refresh = forceRefresh

    forceRefresh = false

    const result = await api.titles.getTitleSources(
      id.value,
      {
        all: '1',
        refresh: refresh ? '1' : undefined,
        query: query.value,
        presetId,
      },
      { signal },
    )
    sourcePresetStore.reconcile(profileId, presetId, result.presets)
    return result
  },
)

function refresh() {
  forceRefresh = true
  nonce.value += 1
  if (addonsEnabled.value)
    void addonRequest.retry()
}

// Источников на сервере нет: экран — только строка библиотеки, без поиска
// раздач, профиля и фильтров
const noSources = computed(() => sources.value?.indexers.total === 0)

watch(sources, (value) => {
  if (value)
    noteHasSources(value.indexers.total > 0)
})

// Время для «обновлено N мин назад» берём при открытии экрана
const openedAt = new Date()

const sort = computed<SourceSort>(
  () => view.value.sort ?? (isSeries.value ? 'seasons' : 'best'),
)

function setView(patch: Partial<SourceView>) {
  view.value = { ...view.value, ...patch }
  saveSourceView(props.id, view.value)
}

const controlsSection = ref<InstanceType<typeof FocusSection>>()

function resetFilters() {
  setView({
    season: props.playing ? view.value.season : undefined,
    voice: undefined,
    quality: undefined,
  })

  // Сброс пропадает из-под фокуса: фокус встаёт на последний чип рядом
  nextTick(() => {
    const el = controlsSection.value?.$el as HTMLElement | undefined
    const chips = el?.querySelectorAll<HTMLElement>('.chip')
    const last = chips?.[chips.length - 1]

    if (!last || !focus.focusOn(last))
      focus.activate(sectionName('controls'))
  })
}

// «Скачать сезон N» — список сразу по этому сезону
watch(
  () => (props.download ? props.season : undefined),
  (season) => {
    if (season && Number(season) !== view.value.season)
      setView({ season: Number(season) })
  },
  { immediate: true },
)

// Поиск для экрана: показавшийся лоадер держится минимум, шапка и список
// приходят вместе с ним одним шагом
const searching = useHeldLoading(
  () => status.value === 'loading' || status.value === 'idle',
)

// Из плеера — только раздачи, где есть эта серия
const candidates = computed(() => {
  const all = sources.value?.candidates ?? []
  const target = targetEpisode.value
  return !target || showAllSources.value
    ? all
    : all.filter(item => coversEpisode(item, target.season, target.episode))
})
const voiceFilter = computed(() =>
  activeVoiceFilter(sources.value?.audio, view.value.voice),
)
const rows = computed(() =>
  arrangeCandidates(candidates.value, {
    ...view.value,
    sort: sort.value,
    season: seasonFilter.value,
    voice: voiceFilter.value,
  }),
)
const seasons = computed(() =>
  isSeries.value && !props.playing && !explicitEpisode.value
    ? seasonOptions(candidates.value)
    : [],
)
const qualities = computed<Quality[]>(() => qualityOptions(candidates.value))

// История может отставать: текущая раздача определяется ID самого плеера
function isCurrent(candidate: SourceCandidate) {
  return (
    !!props.playing?.torrentId
    && !props.playing.library
    && candidate.torrentId === props.playing.torrentId
  )
}

function qualityLabel(quality: Quality) {
  return quality === 'unknown'
    ? t('sources.unknownQuality')
    : videoClassLabel(quality)
}
const voices = computed(() => sources.value?.voices ?? [])

const sorts = computed<SourceSort[]>(() =>
  isSeries.value
    ? ['seasons', 'best', 'seeders', 'size', 'date']
    : ['best', 'seeders', 'size', 'date'],
)
const SORT_LABEL: Record<SourceSort, string> = {
  seasons: 'sources.sortSeasons',
  best: 'sources.sortBest',
  seeders: 'sources.sortSeeders',
  size: 'sources.sortSize',
  date: 'sources.sortDate',
}

// Сортировка и фильтры — одной строкой кнопок, выбор — в правой панели: список
// остаётся на весь экран
type Control = 'preset' | 'query' | 'sort' | 'season' | 'voice' | 'quality'

const panel = ref<Control>()
let panelOpener: HTMLElement | undefined

const voiceName = computed(() => {
  const option = voices.value.find(item => item.key === view.value.voice)

  return option ? voiceLabel(option) : ''
})

// «Запрос» есть всегда, и пока идёт поиск, и без раздач: это запасной путь,
// когда по названиям из TMDB ничего не нашлось
const controls = computed(() => {
  const list: { id: Control, label: string }[] = [
    {
      id: 'query',
      label: t('sources.controlQuery', {
        value: query.value ?? t('sources.query.autoValue'),
      }),
    },
  ]

  if (sources.value?.presets) {
    const metadata = sources.value.presets
    const effective = metadata.items.find(
      item => item.id === metadata.effectiveId,
    )
    list.push({
      id: 'preset',
      label: t('sources.controlPreset', { name: effective?.name ?? '' }),
    })
  }

  if (candidates.value.length === 0)
    return list

  list.push({
    id: 'sort',
    label: t('sources.controlSort', { value: t(SORT_LABEL[sort.value]) }),
  })

  if (seasons.value.length > 1) {
    list.push({
      id: 'season',
      label: t('sources.controlSeason', {
        value: seasonFilter.value ?? t('sources.anySeason'),
      }),
    })
  }

  if (voices.value.length > 0) {
    list.push({
      id: 'voice',
      label: t('sources.controlVoice', {
        value: voiceName.value || t('sources.anyVoice'),
      }),
    })
  }

  if (qualities.value.length > 1) {
    list.push({
      id: 'quality',
      label: t('sources.controlQuality', {
        value: view.value.quality
          ? qualityLabel(view.value.quality)
          : t('sources.anyQuality'),
      }),
    })
  }

  return list
})

// Строке чипов не хватает места — сжимаются длинные значения, а короткие
// («Сезон: 1», «Запрос: авто», «Качество: любое») остаются целиком. Сжатие
// идёт пропорционально квадрату лишних символов: самый длинный чип отдаёт
// почти всё
const CHIP_KEEP_CHARS = 16

function chipShrink(label: string) {
  return Math.max(0, label.length - CHIP_KEEP_CHARS) ** 2
}

const panelTitle = computed(() =>
  panel.value ? t(`sources.panel.${panel.value}`) : '',
)

// Готовые строки сервера; своя строка зрителя, которой среди них нет, — тоже пункт
const queryOptions = computed<PanelOption[]>(() => {
  const current = query.value
  const suggestions = sources.value?.query.suggestions ?? []
  const values
    = current && !suggestions.includes(current)
      ? [current, ...suggestions]
      : suggestions

  return [
    {
      id: 'auto',
      label: t('sources.query.auto'),
      hint: t('sources.query.autoHint'),
      selected: !current,
    },
    ...values.map(value => ({
      id: `q:${value}`,
      label: value,
      selected: current === value,
    })),
  ]
})

const queryDraft = ref('')

function submitDraft() {
  const value = queryDraft.value.trim()

  if (value)
    choose(`q:${value}`)
}

const panelOptions = computed<PanelOption[]>(() => {
  switch (panel.value) {
    case 'preset': {
      const metadata = sources.value?.presets
      if (!metadata)
        return []
      const defaultName
        = metadata.items.find(item => item.id === metadata.defaultId)?.name
          ?? ''
      return [
        {
          id: 'default',
          label: t('sources.presetDefault', { name: defaultName }),
          selected: !selectedSourcePreset.value,
        },
        ...metadata.items.map(item => ({
          id: `preset:${item.id}`,
          label: item.name,
          selected: selectedSourcePreset.value === item.id,
        })),
      ]
    }
    case 'query':
      return queryOptions.value
    case 'sort':
      return sorts.value.map(item => ({
        id: item,
        label: t(SORT_LABEL[item]),
        selected: sort.value === item,
      }))
    case 'season':
      return [
        {
          id: 'all',
          label: t('sources.allSeasons'),
          selected: view.value.season === undefined,
        },
        ...seasons.value.map(item => ({
          id: String(item),
          label: t('sources.seasonN', { n: item }),
          selected: view.value.season === item,
        })),
      ]
    case 'voice':
      return [
        {
          id: 'all',
          label: t('sources.allVoices'),
          selected: !view.value.voice,
        },
        ...voices.value.map(item => ({
          id: item.key,
          label: voiceLabel(item),
          selected: view.value.voice === item.key,
        })),
      ]
    case 'quality':
      return [
        {
          id: 'all',
          label: t('sources.allQualities'),
          selected: !view.value.quality,
        },
        ...qualities.value.map(item => ({
          id: item,
          label:
            item === 'unknown'
              ? t('sources.unknownQualityOption')
              : videoClassLabel(item),
          selected: view.value.quality === item,
        })),
      ]
    default:
      return []
  }
})

function openPanel(id: Control) {
  panelOpener = focus.current() ?? undefined
  queryDraft.value = query.value ?? ''
  panel.value = id
}

function closePanel() {
  panel.value = undefined

  nextTick(() => {
    if (panelOpener?.isConnected)
      focus.focusOn(panelOpener)
    else focus.activate(sectionName('list'))
  })
}

function choose(id: string) {
  const all = id === 'all'

  switch (panel.value) {
    case 'preset':
      selectSourcePreset(id === 'default' ? undefined : id.slice(7))
      break
    case 'query':
      setView({ query: all || id === 'auto' ? undefined : id.slice(2) })
      break
    case 'sort':
      setView({ sort: id as SourceSort })
      break
    case 'season':
      setView({ season: all ? undefined : Number(id) })
      break
    case 'voice':
      setView({ voice: all ? undefined : id })
      break
    case 'quality':
      setView({ quality: all ? undefined : (id as Quality) })
      break
  }

  closePanel()
}

// Файлы библиотеки для строки «В библиотеке»: по выбранному сезону, если он
// есть; из плеера — файл этой серии
const { libraryFiles } = useTitleLibrary(id)
const libraryRowFiles = computed(() => {
  if (explicitEpisode.value)
    return libraryFilesFor(libraryFiles.value, explicitEpisode.value)
  const season = props.playing
    ? props.playing.episode === undefined
      ? undefined
      : (props.playing.season ?? null)
    : seasonFilter.value
  const episode = props.playing?.episode

  return libraryFiles.value.filter(
    file =>
      (season === undefined || (file.season ?? 0) === (season ?? 0))
      && (episode === undefined
        || (file.episode !== null
          && episode >= file.episode
          && episode <= (file.episodeTo ?? file.episode))),
  )
})

const hasFilter = computed(
  () =>
    seasonFilter.value !== undefined
    || !!voiceFilter.value
    || !!view.value.quality,
)

const emptyKind = computed(() => {
  if (!sources.value || rows.value.length > 0)
    return undefined

  if (noSources.value) {
    return addonsEnabled.value
      || libraryRowFiles.value.length > 0
      || knownTorrents.value.length > 0
      || knownStatus.value !== 'ready'
      ? undefined
      : 'notInLibrary'
  }

  if (hasFilter.value)
    return 'filtered'

  if (allIndexersFailed(sources.value))
    return 'failed'

  return query.value ? 'nothingQuery' : 'nothing'
})

// Поиск ничего не дал: следующий шаг — уточнить, что искать
const canRefine = computed(
  () =>
    emptyKind.value === 'nothing'
    || emptyKind.value === 'nothingQuery'
    || emptyKind.value === 'failed',
)

const headerMeta = computed(() => {
  if (!sources.value || searching.value || noSources.value)
    return ''

  const minutes = minutesSince(sources.value.updatedAt, openedAt)

  return [
    t('sources.count', candidates.value.length),
    minutes === 0
      ? t('sources.updatedNow')
      : t('sources.updated', { n: minutes }),
  ].join(' · ')
})

// По этому правилу выбрана раздача с меткой «По профилю»
const profileLine = computed(() => {
  if (!sources.value || searching.value || noSources.value)
    return ''

  const { qualities, voiceTypes, moreVoices } = profileParts(
    sources.value.profile,
  )

  const voices = voiceTypes.map(type => t(`sources.voiceTypes.${type}`))
  return t('sources.profilePreferences', {
    qualities: qualities.join(' → '),
    languages: (sources.value.profile.audioLanguages ?? [sources.value.audio])
      .map(language => t(`audioLanguages.${language}`))
      .join(' → '),
    voices: [...voices, ...(moreVoices ? ['…'] : [])].join(' → '),
  })
})

// История: что и какой раздачей смотрели последний раз; OK — её «Файлы» на этой серии
const history = computed(() => historyOf(progress.value))
// У раздачи без качества и озвучки в имени строке нечего добавить
const historyText = computed(() =>
  history.value?.line
    ? t('sources.history', { line: history.value.line })
    : t('sources.lastWatched'),
)

function openHistory() {
  const value = history.value

  if (!value?.torrentId)
    return

  router.push({
    path: `/title/${props.id}/files/${value.torrentId}`,
    query: {
      season: value.season ? String(value.season) : undefined,
      episode: value.episode ? String(value.episode) : undefined,
    },
  })
}

// Длительность для битрейта: фильм — свой, сериал — серия выбранного сезона
const runtimeSeason = computed(() =>
  isSeries.value
    ? (props.playing?.season
      ?? seasonFilter.value
      ?? title.value?.seasons?.[0]?.number)
    : undefined,
)
const { season: runtimeSource } = useTitleSeason(id, runtimeSeason)
const runtime = computed(() =>
  isSeries.value
    ? runtimeSource.value?.episodes.find(item => item.runtime)?.runtime
    : title.value?.runtime,
)

const libraryPicker = useLibraryPicker((fileId, target) => {
  emit('library', fileId, target)
})
const librarySelection = libraryPicker.selection

// Версии только целевого фильма/эпизода, а не все серии сезона.
function playLibrary() {
  const resume = progress.value?.resume
  // В libraryRoute сезон спецвыпуска опущен, но номер эпизода сохранён.
  const target = props.playing
    ? { season: props.playing.season ?? null, episode: props.playing.episode }
    : resume
  const choice = props.playing
    ? libraryChoices(libraryRowFiles.value, isSeries.value, target)
    : sourceLibraryChoice(
        libraryRowFiles.value,
        isSeries.value,
        resume,
        explicitEpisode.value,
      )

  libraryPicker.open({
    ...choice,
    currentId: props.playing?.mediaFileId ?? resume?.mediaFileId,
  })
}

function select(candidate: SourceCandidate) {
  emit('select', candidate, {
    rankingDecisionId: sources.value?.rankingDecisionId,
    query: query.value,
    season: seasonFilter.value,
    playingVoice: candidates.value.find(isCurrent)?.voice,
  })
}

function selectKnown(item: KnownTorrent) {
  emit('known', item, targetEpisode.value ?? {}, {
    season: seasonFilter.value,
    playingVoice: candidates.value.find(isCurrent)?.voice,
  })
}

// История — на экране тайтла; в плеере на её месте подпись о позиции
const showsHistory = computed(
  () => !props.playing && !explicitEpisode.value && !!history.value?.torrentId,
)

// Порядок секций сверху вниз: из него — переходы стрелками вверх и вниз
const order = computed(() => {
  const list: string[] = []

  if (showsHistory.value)
    list.push(sectionName('history'))

  if (!noSources.value)
    list.push(sectionName('controls'))

  list.push(sectionName('list'))

  return list
})

function edgesOf(part: string) {
  const index = order.value.indexOf(sectionName(part))

  return {
    up: index > 0 ? order.value[index - 1] : sectionName('back'),
    down: order.value[index + 1],
  }
}

const listSection = ref<InstanceType<typeof FocusSection>>()

// Фокус в список: из плеера — на играющую раздачу, иначе на запомненную
function focusList() {
  const el = listSection.value?.$el as HTMLElement | undefined
  const current = props.playing
    ? el?.querySelector<HTMLElement>('.source--current, .library-row--current')
    : undefined

  if (!current || !focus.focusOn(current))
    focus.activate(sectionName('list'))
}

// Пока идёт поиск, фокус стоит на заглушке; список показался — встаём в него
watch(addonItems, async (items) => {
  if (!items.length || !noSources.value || libraryRowFiles.value.length)
    return
  await nextTick()
  const list = listSection.value?.$el as HTMLElement | undefined
  const active = focus.current()
  if (list && (!active || !active.isConnected))
    focusList()
})
watch(searching, (value) => {
  if (!value)
    nextTick(focusList)
})
watch(
  () => addonRequest.status.value,
  (value) => {
    if (value !== 'loading' && noSources.value && !focus.current()?.isConnected)
      nextTick(focusList)
  },
)

// Раздачи уже в кэше: список на месте сразу
onMounted(() => {
  if (!searching.value)
    nextTick(focusList)
})

// Возврат из «Файлов»: экран в KeepAlive, фокус — на той же раздаче
let returning = false
onDeactivated(() => {
  addonsActive.value = false
  returning = true
})
onActivated(() => {
  addonsActive.value = true
  if (returning) {
    returning = false
    void refreshProgress()
  }
  nextTick(() => {
    focus.activate(sectionName('list'))
    snapRowPitch()
  })
})

/**
 * Строки раздач — с целым шагом в пикселях. Размеры в `u` дробные, и каждая
 * строка иначе стояла бы на своей доле пикселя: текст браузер прижимает к
 * пикселю, а значки — нет, и они плавали бы по вертикали от строки к строке.
 * Строки одной структуры и одной высоты, поэтому хватает одной мерки.
 */
function snapRowPitch() {
  const el = listSection.value?.$el as HTMLElement | undefined

  if (!el)
    return

  el.style.removeProperty('--source-row-height')
  el.style.removeProperty('--source-row-gap')

  // Строка в фокусе увеличена transform: меряем любую другую
  const rowsEls = Array.from(el.querySelectorAll<HTMLElement>('.source'))
  const row
    = rowsEls.find(item => item !== document.activeElement) ?? rowsEls[0]

  if (!row)
    return

  const height = Math.ceil(row.getBoundingClientRect().height)
  const gap = Math.round(Number.parseFloat(getComputedStyle(row).marginBottom))

  el.style.setProperty('--source-row-height', `${height}px`)
  el.style.setProperty('--source-row-gap', `${gap}px`)
}

watch(rows, () => nextTick(snapRowPitch))
onMounted(() => window.addEventListener('resize', snapRowPitch))
onBeforeUnmount(() => window.removeEventListener('resize', snapRowPitch))

const meta = computed(() => {
  const value = title.value

  if (!value)
    return ''

  return [
    formatYears(value, t('title.ongoing')),
    t(value.kind === 'movie' ? 'title.movie' : 'title.series'),
    value.seasons?.length ? t('title.seasonCount', value.seasons.length) : '',
  ]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <div class="sources">
    <img
      v-if="title?.backdrop"
      class="sources__backdrop"
      :src="title.backdrop"
      alt=""
      decoding="async"
    >
    <div class="sources__shade" />

    <FocusSection :name="sectionName('back')" :edges="{ down: order[0] }">
      <button
        v-focusable
        class="screen-back"
        type="button"
        @click="emit('back')"
      >
        <AppIcon name="chevronLeft" />
        <span class="screen-back__label">{{ t("common.back") }}</span>
      </button>
    </FocusSection>

    <aside v-if="title" class="sources__card">
      <img
        v-if="title.poster"
        class="sources__poster"
        :src="title.poster"
        :alt="title.title"
        decoding="async"
      >
      <h1 class="sources__name">
        {{ title.title }}
      </h1>
      <p class="sources__meta">
        {{ meta }}
      </p>
      <p v-if="title.overview" class="sources__overview">
        {{ title.overview }}
      </p>
    </aside>

    <section class="sources__main" :[NATIVE_WHEEL_ATTRIBUTE]="true">
      <header class="sources__head">
        <h2 class="sources__title">
          {{ t(download ? "download.sourcesTitle" : "sources.title") }} ·
          {{ scopeLabel }}
        </h2>
        <p class="sources__head-meta">
          <!-- Пустая строка держит высоту, пока раздачи ищутся: ниже ничего не сдвигается -->
          {{ headerMeta || "\u00A0" }}
          <span
            v-if="sources && sources.indexers.failed.length > 0"
            class="sources__warn"
          >
            ·
            {{
              t("sources.failed", {
                failed: sources.indexers.failed.length,
                total: sources.indexers.total,
              })
            }}
          </span>
        </p>
        <p
          v-if="showAllSources || (sources && !sources.presets)"
          class="sources__head-meta sources__profile"
        >
          {{
            showAllSources
              ? t("sources.allForEpisode", targetEpisode!)
              : profileLine || "\u00A0"
          }}
        </p>
      </header>

      <!-- Из плеера на месте истории — что будет со сменой раздачи: высота та же -->
      <p v-if="playing" class="history history--empty">
        <AppIcon name="source" class="history__icon" />
        {{ t("player.source.keepsPosition") }}
      </p>
      <FocusSection
        v-else-if="showsHistory"
        :name="sectionName('history')"
        class="sources__history-row"
        :edges="edgesOf('history')"
      >
        <button v-focusable class="history" type="button" @click="openHistory">
          <AppIcon name="recent" class="history__icon" />
          {{ historyText }}
        </button>
      </FocusSection>
      <!-- «Нет истории» — только когда прогресс уже пришёл: без подмены текста, высота держится -->
      <p v-else class="history history--empty">
        <template
          v-if="
            history || progressStatus === 'ready' || progressStatus === 'error'
          "
        >
          <AppIcon name="recent" class="history__icon" />
          {{ history ? historyText : t("sources.historyEmpty") }}
        </template>
      </p>

      <FocusSection
        ref="controlsSection"
        :name="sectionName('controls')"
        class="sources__controls"
        :edges="edgesOf('controls')"
      >
        <ActionButton
          v-if="targetEpisode && !noSources"
          v-focusable
          chip
          :label="t(showAllSources ? 'sources.showEpisode' : 'sources.showAll')"
          @click="showAllSources = !showAllSources"
        />
        <!-- Без источников фильтровать нечего: строка пустая, но на месте -->
        <ActionButton
          v-for="control in noSources ? [] : controls"
          :key="control.id"
          v-focusable
          chip
          :label="control.label"
          :style="{ flexShrink: chipShrink(control.label) }"
          @click="openPanel(control.id)"
        />
        <!-- Сброс — значком: строка фильтров не должна переноситься -->
        <ActionButton
          v-if="hasFilter && !noSources"
          v-focusable
          chip
          icon-only
          icon="close"
          :label="t('sources.resetFilters')"
          class="sources__reset"
          @click="resetFilters"
        />
      </FocusSection>

      <FocusSection
        ref="listSection"
        :name="sectionName('list')"
        class="sources__list"
        :edges="edgesOf('list')"
        autofocus
      >
        <!-- Файл из библиотеки — первым и сразу: поиск раздач ему не нужен.
             В режиме загрузки каждая строка по OK качает — строки, которая
             играет, там нет; без источников качать нечего, и строка остаётся -->
        <LibraryRow
          v-if="(!download || noSources) && libraryRowFiles.length > 0"
          :files="libraryRowFiles"
          :current="playing?.library"
          @select="playLibrary"
        />

        <div
          v-if="knownTorrents.length"
          class="sources__known"
          :class="{ 'sources__known--divided': addonsEnabled || !noSources }"
        >
          <p class="sources__known-title">
            {{ t("sources.knownTitle") }}
          </p>
          <KnownTorrentRow
            v-for="item in knownTorrents"
            :key="item.torrentId"
            :torrent="item"
            :download="download"
            :current="playing?.torrentId === item.torrentId && !playing.library"
            @select="selectKnown(item)"
          />
        </div>
        <div v-if="knownStatus === 'error'" class="sources__state" role="alert">
          <p class="sources__state-title">
            {{ t("sources.knownError") }}
          </p>
          <ActionButton
            v-focusable
            :label="t('player.retry')"
            @click="retryKnown"
          />
        </div>

        <div
          v-if="addonsEnabled"
          class="sources__addons"
          :aria-label="t('addons.title')"
        >
          <p class="sources__addons-title">
            {{ t("addons.title") }}
          </p>
          <p v-if="addonsFailed" class="sources__state-text" role="status">
            {{ t("addons.partialFailure") }}
          </p>
          <div
            v-if="addonRequest.status.value === 'loading'"
            class="sources__state"
          >
            <AppLoader :label="t('watch.searching')" />
          </div>
          <p
            v-else-if="!addonItems.length && !addonsFailed"
            class="sources__state-text"
          >
            {{ t("sources.empty.nothing.title") }}
          </p>
          <button
            v-for="candidate in addonItems"
            :key="candidate.id"
            v-focusable
            type="button"
            class="sources__addon"
            :aria-busy="addonOpening === candidate.id"
            :aria-disabled="!!addonOpening || undefined"
            @click="
              !addonOpening && emit('addon', candidate.id, addonEpisode ?? {})
            "
          >
            <span class="sources__addon-name">{{ candidate.name }}</span>
            <span class="sources__addon-meta">
              <span class="sources__state-text">
                {{
                  [candidate.addonName, candidate.quality]
                    .filter(Boolean)
                    .join(" · ")
                }}
              </span>
              <AppLoader
                v-if="addonOpening === candidate.id"
                :size="32"
                class="sources__addon-loader"
              />
            </span>
          </button>
          <ActionButton
            v-if="noSources && addonRequest.status.value !== 'loading'"
            v-focusable
            :label="t('sources.refresh')"
            @click="addonRequest.retry()"
          />
        </div>
        <div
          v-if="searching"
          v-focusable
          class="sources__state sources__state--loading"
          tabindex="-1"
        >
          <AppLoader :label="t('watch.searching')" />
        </div>

        <div v-else-if="status === 'error'" class="sources__state">
          <p class="sources__state-title">
            {{ t("watch.searchFailed") }}
          </p>
          <ActionButton
            v-focusable
            :label="t('sources.refresh')"
            @click="refresh"
          />
        </div>

        <template v-else>
          <div v-if="emptyKind" class="sources__state">
            <p class="sources__state-title">
              {{ t(`sources.empty.${emptyKind}.title`) }}
            </p>
            <p class="sources__state-text">
              {{ t(`sources.empty.${emptyKind}.text`, { query }) }}
            </p>
            <ActionButton
              v-if="canRefine"
              v-focusable
              :label="t('sources.query.action')"
              @click="openPanel('query')"
            />
          </div>

          <SourceRow
            v-for="candidate in rows"
            :key="candidate.id"
            :candidate="candidate"
            :runtime="runtime"
            :current="isCurrent(candidate)"
            :loading="opening === candidate.id"
            :audio="sources?.audio"
            @select="select(candidate)"
          />

          <div v-if="!noSources" class="sources__footer">
            <ActionButton
              v-focusable
              :label="t('sources.refresh')"
              @click="refresh"
            />
          </div>
        </template>
      </FocusSection>
    </section>

    <LibraryVersionPicker
      v-if="librarySelection"
      :files="librarySelection.files"
      :current-id="librarySelection.currentId"
      @select="libraryPicker.select"
      @close="libraryPicker.close"
    />

    <OptionsPanel
      v-if="panel"
      :title="panelTitle"
      :options="panelOptions"
      @select="choose"
      @close="closePanel"
    >
      <template v-if="panel === 'query'" #top>
        <input
          v-model="queryDraft"
          v-focusable
          class="field sources__query-input"
          type="search"
          enterkeyhint="search"
          :aria-label="t('sources.query.placeholder')"
          :placeholder="t('sources.query.placeholder')"
          @keydown.enter="submitDraft"
        >
        <p class="sources__query-note">
          {{ t("sources.query.note") }}
        </p>
      </template>
    </OptionsPanel>
  </div>
</template>

<style scoped>
.sources__addons {
  margin-bottom: var(--space-3);
}

.sources__addons-title {
  margin: 0 0 calc(var(--u) * 12);
  font-size: var(--font-size-m);
  font-weight: 700;
}

.sources__addon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: calc(var(--u) * 76);
  margin-bottom: var(--space-1);
  padding: calc(var(--u) * 20) calc(var(--u) * 28);
  text-align: left;
  color: var(--color-text);
  border: 0;
  border-radius: calc(var(--u) * 16);
  background: var(--color-surface-raised);
  font: inherit;
  transition: transform var(--motion-base) var(--motion-easing);
}

.sources__addon:focus {
  --bump-scale: 1.02;

  color: var(--color-bg);
  background: var(--color-focus);
  outline: none;
  transform: scale(var(--bump-scale));
}

.sources__addon[aria-disabled='true']:not(:focus) {
  opacity: 0.6;
}

.sources__addon-name {
  min-width: 0;
  margin-right: calc(var(--u) * 16);
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sources__addon-meta {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.sources__addon-loader {
  flex-shrink: 0;
  margin-left: var(--space-2);
}

.sources__addon .sources__state-text {
  margin: 0;
  color: var(--color-text-muted);
}

.sources__addon:focus .sources__state-text {
  color: var(--color-bg);
}

.sources__known {
  margin-bottom: var(--space-3);
}

.sources__known--divided {
  padding-bottom: var(--space-3);
  border-bottom: calc(var(--u) * 2) solid var(--color-line);
}

.sources__known--divided :deep(.known-torrent:last-child) {
  margin-bottom: 0;
}

.sources__known-title {
  margin: 0 0 calc(var(--u) * 12);
  font-size: var(--font-size-m);
  font-weight: 700;
}

.sources {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  background: var(--color-bg);
}

.sources__backdrop,
.sources__shade {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.sources__backdrop {
  object-fit: cover;
  opacity: 0.35;
}

.sources__shade {
  background-image: linear-gradient(90deg, rgba(11, 13, 18, 0.7) 0%, var(--color-bg) 34%);
}

/* Слева — о чём экран: постер, название, мета и описание тайтла */
.sources__card {
  position: absolute;
  top: calc(var(--u) * 150);
  left: var(--safe-x);
  width: calc(var(--u) * 420);
}

.sources__poster {
  display: block;
  width: calc(var(--u) * 260);
  margin-bottom: calc(var(--u) * 28);
  border-radius: var(--radius-m);
}

.sources__name {
  margin: 0 0 calc(var(--u) * 12);
  font-size: var(--font-size-l);
  font-weight: 700;
  line-height: 1.15;
}

.sources__meta {
  margin: 0 0 calc(var(--u) * 20);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.sources__overview {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  line-height: 1.45;
  -webkit-line-clamp: 8;
  -webkit-box-orient: vertical;
}

/* Справа — раздачи: шапка, история, сортировка и фильтры, список */
.sources__main {
  position: absolute;
  top: var(--safe-y);
  right: var(--safe-x);
  bottom: 0;
  left: calc(var(--u) * 600);
  display: flex;
  flex-direction: column;
}

.sources__title {
  margin: 0;
  font-size: var(--font-size-l);
  font-weight: 700;
}

.sources__head-meta {
  margin: calc(var(--u) * 8) 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.sources__profile {
  margin-top: calc(var(--u) * 4);
  color: var(--color-text-dim);
}

.sources__warn {
  color: var(--color-warn);
}

.sources__history-row {
  margin-top: calc(var(--u) * 24);
}

.history {
  display: flex;
  align-items: center;
  min-height: calc(var(--u) * 64);
  margin: 0;
  padding: 0 calc(var(--u) * 26);
  border: 0;
  border-radius: calc(var(--u) * 16);
  background: var(--color-glass);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-s);
  font-weight: 500;
  text-align: left;
}

.history:focus {
  --bump-scale: 1.02;

  background: var(--color-focus);
  color: var(--color-bg);
  transform: scale(var(--bump-scale));
}

.history--empty {
  margin-top: calc(var(--u) * 24);
  color: var(--color-text-dim);
  background: transparent;
  padding-left: 0;
}

.history__icon {
  margin-right: calc(var(--u) * 14);
}

.sources__controls {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  margin-top: calc(var(--u) * 20);
  padding: calc(var(--u) * 6) 0;
}

/* Шесть чипов (выбран сезон, есть сброс) помещаются целиком: поля и шаг
   меньше общих. Значения длиннее строки — сжимаются длинные (`chipShrink`),
   а не сброс: значение обрезается многоточием */
.sources__controls .chip {
  min-width: 0;
  margin-right: calc(var(--u) * 10);
  padding: 0 calc(var(--u) * 18);
}

.sources__controls .chip:last-child {
  margin-right: 0;
}

/* Длинное значение («Озвучка: HDRezka Studio») обрезается, а не переносит строку */
/* Предел — у текста, а не у строки: строка с max-width 100% сжимается вместе с чипом */
.sources__controls :deep(.action-button__text) {
  max-width: calc(var(--u) * 340);
}

.sources__query-input {
  width: 100%;
  height: calc(var(--u) * 88);
  padding: 0 calc(var(--u) * 28);
  font-size: var(--font-size-m);
  font-weight: 600;
}

.sources__query-note {
  margin: calc(var(--u) * 14) 0 calc(var(--u) * 24);
  color: var(--color-text-dim);
  font-size: calc(var(--u) * 22);
}

.sources__controls .sources__reset {
  flex-shrink: 0;
  justify-content: center;
  width: calc(var(--u) * 64);
  padding: 0;
  font-size: calc(var(--u) * 30);
}

/* Строки прокручиваются нативно: движок фокуса зовёт scrollIntoView */
.sources__list {
  flex: 1;
  margin: calc(var(--u) * 12) calc(var(--focus-ring-gap) * -1) 0;
  padding: calc(var(--u) * 12) var(--focus-ring-gap) calc(var(--u) * 54);
  overflow-y: auto;
}

.sources__list::-webkit-scrollbar {
  display: none;
}

.sources__state {
  padding: calc(var(--u) * 40) 0;
}

/* Поиск идёт — лоадер по центру списка */
.sources__state--loading {
  display: flex;
  justify-content: center;
  padding-top: calc(var(--u) * 120);
}

.sources__state-title {
  margin: 0 0 calc(var(--u) * 12);
  font-size: var(--font-size-m);
  font-weight: 600;
}

.sources__state-text {
  max-width: calc(var(--u) * 1000);
  margin: 0 0 calc(var(--u) * 24);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.sources__footer {
  margin-top: calc(var(--u) * 24);
}
</style>

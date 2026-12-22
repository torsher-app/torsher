<script setup lang="ts">
import type { RoomEntry } from '../lib/watchTogether.ts'
import ActionButton from '../components/ActionButton.vue'
import { isWebos } from '../platform/webos.ts'
import WatchTogetherControls from '../components/player/WatchTogetherControls.vue'
import { useWatchTogether } from '../composables/useWatchTogether.ts'
import {
  roomSupported,
  watchTogetherEntry,
  watchTogetherInvitation,
} from '../lib/watchTogether.ts'

import {
  playbackResume,
  sourceReturnRoute,
  sourceReturnState,
} from '../lib/sourceReturn.ts'
import type {
  Continuation,
  LibraryFile,
  SourceCandidate,
  UpNext,
} from '@torsher/api-client'
import { getErrorStatus } from '@torsher/api-client'
import type { AutomaticPlayback } from '../lib/continue.ts'
import { useContinuationConsent } from '../composables/useContinuationConsent.ts'
import {
  continuationBaseline,
  continuationQualityCheck,
} from '../lib/continuationQuality.ts'
import OptionsPanel from '../components/OptionsPanel.vue'
import type { KeyAction } from '../focus/index.ts'
import type { StageStep } from '../lib/player.ts'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  watchEffect,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { HistoryState } from 'vue-router'
import PlayerBuffering from '../components/player/PlayerBuffering.vue'
import PlayerLamp from '../components/player/PlayerLamp.vue'
import PlayerSkip from '../components/player/PlayerSkip.vue'
import { currentSkip } from '../lib/skipSegments.ts'
import PlayerOsd from '../components/player/PlayerOsd.vue'
import PlayerPauseScreen from '../components/player/PlayerPauseScreen.vue'
import PlayerPrompt from '../components/player/PlayerPrompt.vue'
import PlayerStage from '../components/player/PlayerStage.vue'
import AppIcon from '../components/AppIcon.vue'
import AppToast from '../components/AppToast.vue'
import FocusSection from '../components/FocusSection.vue'
import SourcesScreen from '../components/SourcesScreen.vue'
import LibraryVersionPicker from '../components/LibraryVersionPicker.vue'
import { useLibraryPicker } from '../composables/useLibraryPicker.ts'
import { libraryChoices, libraryFilesFor } from '../lib/library.ts'
import { guestSession } from '../lib/guestSession.ts'
import type { SourceChoice } from '../components/SourcesScreen.vue'
import PlayerEpisodes from '../components/player/PlayerEpisodes.vue'
import PlayerSettings from '../components/player/PlayerSettings.vue'
import PlayerTracks from '../components/player/PlayerTracks.vue'
import PlayerUpNext from '../components/player/PlayerUpNext.vue'
import type {
  PlaybackRestart,
  PlayerError,
  PlayerFailure,
} from '../composables/usePlayback.ts'
import { api } from '../api.ts'
import { useCatalogLanguage } from '../composables/useCatalogLanguage.ts'
import { useHls } from '../composables/useHls.ts'
import type {
  DiagnosticContext,
  DiagnosticInput,
} from '../diagnostics/index.ts'
import {
  activationTrigger,
  currentDiagnosticContext,
  diagnostic,
  diagnosticAction,
  diagnosticError,
  diagnosticMedia,
  diagnosticParams,
  diagnosticRoute,
  diagnosticSnapshot,
} from '../diagnostics/index.ts'
import { mediaSnapshot } from '../diagnostics/media.ts'
import { networkSnapshot } from '../diagnostics/network.ts'
import { diagnosticPlaybackMode, upNextGate } from '../diagnostics/player.ts'
import { useAddonSelection } from '../composables/useAddonSelection.ts'
import {
  addonLaunchOf,
  addonPlaybackRoute,
  addonSourcesRoute,
} from '../lib/addonPlayback.ts'
import { usePlayback } from '../composables/usePlayback.ts'
import { usePlayerTracks } from '../composables/usePlayerTracks.ts'
import { usePlayerOsd } from '../composables/usePlayerOsd.ts'
import { usePlayerFullscreen } from '../composables/usePlayerFullscreen.ts'
import { usePlaybackSpeed } from '../composables/usePlaybackSpeed.ts'
import { usePlayerArt } from '../composables/usePlayerArt.ts'
import { useFocus } from '../focus/index.ts'
import {
  backAction,
  bufferingStep,
  bufferProgress,
  canDimPause,
  canRetry,
  clampTime,
  countdownOf,
  endedEarly,
  errorKeyOf,
  formatGigabytes,
  freshBudget,
  isPeerCount,
  mediaFailureAction,
  nextRetry,
  PAUSED_METADATA_MS,
  playbackCacheAtPosition,
  playerBufferedSeconds,
  playerPrompt,
  settleBudget,
  stallAction,
  STATS_STALE_MS,
  streamLive,
  UP_NEXT_SECONDS,
  upNextVisible,
  videoTimePolicy,
} from '../lib/player.ts'
import {
  automaticEpisodeRoute,
  episodeCode,
  libraryRoute,
  withPlaybackCycle,
} from '../lib/continue.ts'
import {
  LOADER_DELAY_MS,
  loaderHoldMs,
  STAGE_MIN_VISIBLE_MS,
} from '../lib/loader.ts'
import { goBack } from '../lib/navigation.ts'
import { titleRefOf } from '../lib/sources.ts'
import {
  hasNativePlayer,
  hasWatchTogetherBridge,
} from '../platform/android.ts'
import { platform } from '../platform/index.ts'
import {
  attachNativeVideo,
  nativeClockOffset,
  nativePlaybackSnapshot,
  setNativeVideoSource,
} from '../platform/nativeVideo.ts'
import {
  playbackObservation,
  stagePlaybackObservation,
  takePlaybackObservation,
} from '../lib/playbackObservation.ts'
import { captureTitleViewer, isTitleViewer } from '../titleActions.ts'
import { heardStudio, unconfirmedStudio } from '../lib/tracks.ts'
import { useTitleTorrents } from '../composables/useTitleTorrents.ts'
import type { KnownTorrent } from '../lib/knownTorrents.ts'
import { knownTorrentRoute } from '../lib/knownTorrents.ts'
import { lacksSources } from '../serverSources.ts'
import { session, updatePlayerSettings } from '../session.ts'
import type { ViewingRestart } from '../lib/viewingRestart.ts'
import {
  restartScope,
  stageViewingRestart,
  viewingRestartFor,
} from '../lib/viewingRestart.ts'

const props = defineProps<{
  // Файл раздачи — `torrentId` и `fileIndex`, файл библиотеки — `mediaFileId`
  torrentId?: string
  fileIndex?: string
  mediaFileId?: string
  addonInstance?: string
  // Открыт из карточки тайтла: позиция сохраняется по серии, а не по файлу
  titleId?: string
  season?: string
  episode?: string
  start?: string
  restartRequest?: string
  cycleId?: string
  roomEntry?: RoomEntry
  // Озвучка, которую слушали в прошлой раздаче: после смены раздачи
  voice?: string
  automatic?: AutomaticPlayback
}>()

// Позиция сохраняется по ходу просмотра, а не только на выходе: ТВ могут выключить
const SAVE_EVERY_S = 10

const { t, locale } = useI18n()
const router = useRouter()
const diagnosticContext = currentDiagnosticContext()
const focus = useFocus()
const isLibrary = !!props.mediaFileId
const addon = !!props.addonInstance
const addons = useAddonSelection()
const playbackTitle = titleRefOf(props.titleId, props.season, props.episode)
const profileId = session.profile?.id
const viewingScope
  = profileId && playbackTitle
    ? restartScope(profileId, playbackTitle, props.cycleId)
    : undefined
const historyEntry = JSON.stringify([
  router.currentRoute.value.path,
  router.options.history.state.position,
])
const player = usePlayback(
  props.addonInstance
    ? { addonLaunchId: addonLaunchOf(props.addonInstance) }
    : props.mediaFileId
      ? { mediaFileId: props.mediaFileId }
      : { torrentId: props.torrentId!, fileIndex: Number(props.fileIndex) },
  playbackTitle,
  props.voice,
  diagnosticContext,
  profileId,
  props.cycleId,
  props.roomEntry?.binding,
)
const { playback, stats } = player
const observationViewer = captureTitleViewer()
const observationScope
  = viewingScope && JSON.stringify([observationViewer, viewingScope])
const observation
  = !props.roomEntry && !addon && !guestSession.value
    ? (takePlaybackObservation(
        router.options.history.state.playbackObservation,
        observationScope,
      ) ?? playbackObservation(() => isTitleViewer(observationViewer)))
    : undefined
let observationHandoff: string | undefined
let observationPlaying = false

function stageObservationHandoff() {
  if (observation && observationScope) {
    observationHandoff = stagePlaybackObservation(
      observationScope,
      observation,
    )
    observation.suspend()
  }
  return observationHandoff ?? null
}
// Пиры и скорость — только у раздачи: файл библиотеки играется с диска
const shownStats = computed(() => (isLibrary ? undefined : stats.value))
// Серии сериала в библиотеке: следующая серия и выбор серии играют их сразу
const libraryFiles = ref<LibraryFile[]>([])

if (isLibrary && props.titleId) {
  api.titles
    .getTitleLibrary(props.titleId)
    .then((result) => {
      libraryFiles.value = result.files
    })
    .catch(() => {
      // Без списка следующая серия ищется, как у раздачи
    })
}

function libraryFileOf(season: number, episode: number) {
  return libraryFilesFor(libraryFiles.value, { season, episode })[0]
}

// Экран подготовки: кадр, логотип и серия тайтла — если плеер открыт из карточки
const season = props.season ? Number(props.season) : undefined
const episode = props.episode ? Number(props.episode) : undefined
const { torrents: knownTorrents } = useTitleTorrents(
  computed(() => props.titleId ?? ''),
)
// Даже без индексаторов библиотечному видео можно сменить версию.
const hasLibraryVersions = computed(
  () =>
    libraryChoices(libraryFiles.value, episode !== undefined, {
      season: season ?? null,
      episode,
    }).files.length > 1,
)
const {
  art,
  episodeOverview,
  subtitle: artSubtitle,
  reload: reloadArt,
} = usePlayerArt(props.titleId, season, episode)

// Название на сцене: тайтл из каталога, пока его нет — имя из ответа сервера
const stageTitle = computed(
  () =>
    art.value?.title
    ?? playback.value?.title
    ?? player.pending.value?.title
    ?? '',
)

const root = ref<HTMLElement>()
const video = ref<HTMLVideoElement>()
const fullscreen = usePlayerFullscreen({
  target: root,
  video,
  enabled: platform === 'web',
})
// Ошибка сети — повтор; разбор сегментов не удался — ошибка медиа
const hls = useHls((kind, detail) => {
  withActivePlayback(() => {
    diagnosticError(
      'hls',
      undefined,
      kind === 'network'
        ? 'hls_network'
        : kind === 'media'
          ? 'hls_media'
          : 'hls_other',
      { ...diagnosticContext, session: playback.value?.sessionId },
    )
    if (kind === 'network')
      recover('unknown')
    else if (kind === 'media')
      void onMediaFailure({ detail })
    else failAt('unknown', { detail })
  })
})

// starting — запрашиваем адрес, buffering — ждём первые кадры, playing —
// видео хоть раз пошло
const phase = ref<'starting' | 'buffering' | 'playing'>('starting')
// Продолжили с сохранённого места без вопроса: в OSD кнопка «С начала», пока
// зритель сам не выбрал позицию
const fromStart = ref(false)
const stalled = ref(false)
const paused = ref(false)
const restarting = ref(false)
let leaving = false
let roomPauseHandled = false
const attachedSession = ref<string>()
const roomClockReady = computed(() => {
  const current = playback.value
  return (
    !!current
    && current.sessionId === attachedSession.value
    && (current.mode === 'direct' || hls.clockReady())
  )
})
const room
  = props.roomEntry
    && useWatchTogether(
      props.roomEntry,
      () => {
        const element = video.value
        const current = playback.value
        const generation = current?.roomMediaGeneration
        if (
          !element
          || generation === undefined
          || restarting.value
          || current?.sessionId !== attachedSession.value
        ) {
          return undefined
        }
        const webosMse = isWebos()
        return {
          element,
          generation,
          sourceTime: hls.sourceTime,
          mediaTime: hls.mediaTime,
          clockReady: roomClockReady.value,
          seekOnly: hasNativePlayer || webosMse,
          webosMse,
          native: hasNativePlayer
            ? (nativePlaybackSnapshot(element) ?? null)
            : undefined,
          nativeSeekLimit: hls.nativeSeekLimit(element.duration),
        }
      },
      () => {
        resetViewingSamples()
        player.captureCheckpoint('seek')
      },
      () => exit(true),
      () => {
        if (!leaving && !roomPauseHandled)
          void save('pause')
      },
    )
const roomError = ref(false)
const openingRoom = ref(false)
let roomErrorTimer: ReturnType<typeof setTimeout> | undefined
function canCreateRoom() {
  return (
    roomSupported()
    && isLibrary
    && !!playbackTitle
    && !props.cycleId
    && phase.value === 'playing'
    && !restarting.value
    && roomClockReady.value
  )
}

const roomAction = computed(() =>
  room
    ? t('watchTogether.watch')
    : canCreateRoom()
      ? t('watchTogether.create')
      : undefined,
)

async function openRoom() {
  if (room) {
    openPanel('room')
    return
  }
  const sessionId = playback.value?.sessionId
  const el = video.value
  if (!sessionId || !el || el.seeking || openingRoom.value || !canCreateRoom())
    return
  const native = hasNativePlayer ? nativePlaybackSnapshot(el) : undefined
  if (hasNativePlayer && !native)
    return
  openingRoom.value = true
  clearTimeout(roomErrorTimer)
  roomError.value = false
  try {
    const created = await api.watchTogether.postWatchTogetherCreate({
      sessionId,
      positionSec: hls.sourceTime(native?.time ?? el.currentTime),
    })
    if (leaving || playback.value?.sessionId !== sessionId) {
      void api.watchTogether
        .postWatchTogetherLeave({ binding: created.binding })
        .catch(() => {})
      return
    }
    watchTogetherEntry.value = created
    watchTogetherInvitation.value = created.invitation
    await router.replace('/play/library/room')
  }
  catch {
    roomError.value = true
    clearTimeout(roomErrorTimer)
    roomErrorTimer = setTimeout(() => {
      roomError.value = false
    }, 6000)
  }
  finally {
    openingRoom.value = false
  }
}

if (room) {
  watch(
    () => room.snapshot.value.phase,
    (phase) => {
      if (phase !== 'paused') {
        roomPauseHandled = false
      }
      else if (video.value?.paused) {
        showRoomPause()
      }
    },
    { flush: 'sync' },
  )
  watch(room.ended, (closed) => {
    if (closed && !leaving)
      exit()
  })
  watch(
    () => session.profile?.id,
    (id) => {
      if (id !== profileId && !leaving)
        exit()
    },
  )
}
const position = ref(0)
const tracks = usePlayerTracks(playback, video, position, restartWith)
const voiceNotice = ref('')
let pendingVoiceNotice = ''
const duration = ref(Number.NaN)
type Panel
  = | 'audio'
    | 'subtitles'
    | 'episodes'
    | 'source'
    | 'settings'
    | 'versions'
    | 'room'

const panel = ref<Panel | null>(null)
if (room) {
  watch(room.needsGesture, async (needed) => {
    const status = 'player-room-status'
    const hadStatusFocus = focus
      .current()
      ?.closest(`[data-focus-section="${status}"]`)
    await nextTick()
    if (leaving || panel.value || needed !== room.needsGesture.value)
      return
    if (needed)
      focus.activate(status)
    else if (hadStatusFocus && !focus.current())
      restorePlaybackFocus()
  })
}
const settingsPanel = ref<InstanceType<typeof PlayerSettings>>()
const tracksPanel = ref<InstanceType<typeof PlayerTracks>>()
const subtitleActionSession = ref<string>()
const subtitleBusy = computed(
  () =>
    !!subtitleActionSession.value
    && playback.value?.sessionId === subtitleActionSession.value,
)
const subtitleSearch = computed(() => playback.value?.subtitleSearch)
const subtitleSearchLabel = computed(
  () =>
    tracks.subtitlesLabel.value
    ?? (subtitleSearch.value?.providers.length ? t('player.subtitlesOff') : null),
)
const offsetWriteSession = ref<string>()
const savingSubtitleOffset = computed(
  () =>
    !!offsetWriteSession.value
    && playback.value?.sessionId === offsetWriteSession.value,
)
const now = ref(new Date())
// One current torrent sample feeds every visible statistic. The clock only triggers
// reevaluation: a response can arrive between its ticks.
const osdStats = computed(() => {
  void now.value
  const receivedAt = player.statsReceivedAt()
  const age = Date.now() - receivedAt
  return !player.statsFailed.value
    && receivedAt > 0
    && Number.isFinite(age)
    && age >= 0
    && age <= STATS_STALE_MS
    ? shownStats.value
    : undefined
})
const bufferingSince = ref(Date.now())
// First-response grace belongs to this polling generation, including seeks.
const statsPollingSince = ref(Date.now())
// Смена дорожки перезапуском: до нового потока на экране сцена с лоадером, а
// клавиши, кроме Back, не работают — перемотка потерялась бы при старте
// Поток оборвался: ждём паузу перед повтором или идёт сам повтор
const reconnecting = ref(false)
// Пиры есть, но раздача не успевает, а повторы кончились: ждём с подписью
const slow = ref(false)

let startAt = 0
let savedAt = 0
let viewingBaseline: number | undefined
let observedAdvance = false
let clockTimer: ReturnType<typeof setInterval> | undefined
let offKey: (() => void) | undefined
// Поток хоть раз ставился в видео: повтор продолжает его с места зрителя, а
// не с сохранённого на сервере
let begun = false
// Запуск перезапуском: устаревший после `await` уходит, не трогая видео
let launch = 0
let seekGeneration = 0
let budget = freshBudget()
let retryTimer: ReturnType<typeof setTimeout> | undefined
// Пауза зрителя или свёрнутого приложения, а не остановка потока плеером
const returnedPlayback = playbackResume(
  router.options.history.state.resumePlayback,
)
let sourcePanelReturn = router.options.history.state.sourcePanelReturn === true
// Пассивный показ OSD указкой не отменяет уже выполненный шаг Back.
let controlsDismissedByBack = false

function resetBack() {
  controlsDismissedByBack = false
}

let viewerPaused = returnedPlayback?.paused ?? false
// Перезапуск на паузе зрителя: новый поток ждёт на той же паузе
let keepPaused = returnedPlayback?.paused ?? false
// Новый поток ждёт на паузе: на экран плеера он выходит с метаданными, когда
// видео уже на нужной позиции. По возврату в приложение снимается только пауза
// от сворачивания (`hidden`), пауза зрителя (`viewer`) остаётся
let startPausedBy: 'viewer' | 'hidden' | null = null
let metadataTimer: ReturnType<typeof setTimeout> | undefined
// Дорожки, с которыми запрошен перезапуск: если он сорвался, повтор берёт их,
// а не прежние из сессии
let requested: PlaybackRestart | undefined
let requestedViewingRestart: ViewingRestart | undefined

// Сторож прогресса: состояние с прошлого тика
let armed = false
let armedAt = 0
let lastTime = 0
let progressAt = 0
let peersSince = 0
let playingSince: number | null = null

const knownDuration = computed(() =>
  playback.value?.mode === 'hls' && playback.value.duration
    ? playback.value.duration
    : Number.isFinite(duration.value)
      ? duration.value
      : (playback.value?.duration ?? Number.NaN),
)

const osd = usePlayerOsd({
  canAutoHide: () => !paused.value && !panel.value,
  canDim: () =>
    canDimPause({
      phase: phase.value,
      paused: paused.value,
      restarting: restarting.value,
      panelOpen: !!panel.value,
      // Удержанную при повторе ошибку отсекают `restarting` и фаза старта
      error: player.status.value === 'error',
    }),
  position: () => position.value,
  duration: () => knownDuration.value,
  // OSD мог появиться вместе с переходом в `playing`: таймлайн ещё не в DOM
  onShow: () =>
    void nextTick(() => {
      if (panel.value || room?.needsGesture.value)
        return
      if ((room && !room.host.value) || !focus.activate('player-timeline'))
        focus.activate('player-buttons')
    }),
  onSeek: seekTo,
})

const step = computed<StageStep>(() => {
  void now.value
  if (reconnecting.value)
    return 'reconnecting'

  if (isLibrary || addon)
    return 'buffering'

  if (
    slow.value
    && osdStats.value?.activity === 'downloading'
    && isPeerCount(osdStats.value.peers.connected)
    && osdStats.value.peers.connected > 0
  ) {
    return 'slow'
  }

  return bufferingStep(
    osdStats.value ?? null,
    Date.now()
    - (osdStats.value ? bufferingSince.value : statsPollingSince.value),
    !player.statsFailed.value && (!shownStats.value || !!osdStats.value),
  )
})

const stalledStatus = computed(() => ({
  step:
    step.value === 'slow' || step.value === 'reconnecting'
      ? step.value
      : 'buffering',
  connected:
    osdStats.value?.activity === 'downloading'
    && isPeerCount(osdStats.value.peers.connected)
      ? osdStats.value.peers.connected
      : undefined,
}))

// Actual player ranges include the native adapter's snapshot.buffered range.
const bufferSeconds = computed(() => {
  // buffered is a live platform value rather than a Vue dependency.
  void now.value
  void position.value
  return playerBufferedSeconds(video.value)
})
const serverCache = computed(() => {
  void now.value
  return playbackCacheAtPosition({
    stats: stats.value,
    position: phase.value === 'playing' ? position.value : startAt,
    receivedAt: player.statsReceivedAt(),
    now: Date.now(),
    failed: player.statsFailed.value,
  })
})
const cacheSeconds = computed(() => {
  const until = serverCache.value?.bufferedUntilSeconds
  return until === undefined || until === null || until < position.value
    ? null
    : until - position.value
})

const trackOptions = computed(() =>
  panel.value === 'audio'
    ? tracks.audioOptions.value
    : tracks.subtitleOptions.value,
)

// Настройки профиля — вид субтитров и автопереход; скорость живёт до
// перезапуска витрины и переходит на следующую серию
const speed = usePlaybackSpeed()
const playerSettings = computed(
  () =>
    session.profile?.player ?? {
      autoNext: true,
      subtitleSize: 'm' as const,
      subtitleBackground: 'box' as const,
    },
)
const stopDiagnosticMedia = diagnosticMedia(() => {
  const media = mediaSnapshot(
    video.value,
    hasNativePlayer,
    playback.value,
    hls.diagnosticState(),
    tracks.selection(),
  )
  return {
    media,
    network: networkSnapshot({
      media,
      stats: stats.value,
      receivedAt: player.statsReceivedAt(),
      offset: player.statsOffset(),
      failed: player.statsFailed.value,
      now: Date.now(),
      library: isLibrary,
      torrentId: props.torrentId,
      fileIndex: Number(props.fileIndex),
      size: playback.value?.size,
      duration: knownDuration.value,
    }),
    context: { ...diagnosticContext, session: playback.value?.sessionId },
    active: phase.value === 'playing' && !paused.value && !document.hidden,
    stalled: stalled.value,
  }
})
watch([phase, paused, stalled], () =>
  diagnosticSnapshot(stalled.value ? 'buffering' : 'transition'))
const language = useCatalogLanguage()

watch(speed, (value) => {
  if (video.value)
    video.value.playbackRate = value
})

// Прямой адрес файла для VLC и Infuse — с origin витрины
const externalLink = computed(() =>
  playback.value?.externalUrl
    ? new URL(playback.value.externalUrl, location.href).href
    : '',
)

// Следующая вышедшая серия и её файл в этой раздаче: спрашиваем при старте
const nextAired = ref<UpNext['next']>(null)
// Без источников серию, которой нет ни в раздаче, ни в библиотеке, не найти:
// её не предлагаем
const upNext = computed(() => {
  const next = nextAired.value

  if (!next || next.file || !lacksSources() || art.value?.hasAddonStreams)
    return next

  return libraryFileOf(next.season, next.episode)
    || knownTorrents.value.some(
      item =>
        item.status === 'resolving'
        || item.files.some(
          file =>
            file.season === next.season
            && file.episode !== null
            && next.episode >= file.episode
            && next.episode <= (file.episodeTo ?? file.episode),
        ),
    )
    ? next
    : null
})
// Видео дошло до конца само, а не оборвалось
const ended = ref(false)
const upNextDismissed = ref(false)
// Уходим к другой серии или раздаче: второй переход не начинаем
const consent = useContinuationConsent(
  run => run === launch && !leaving,
  diagnosticContext,
)
const qualityChoice = consent.pending

if (props.titleId && season && episode) {
  api.titles
    .getTitleUpNext(
      props.titleId,
      {
        season: String(season),
        episode: String(episode),
        torrentId: props.torrentId,
        language: language.value,
      },
      diagnosticParams(diagnosticContext),
    )
    .then((result) => {
      diagnostic(
        {
          event: 'upnext.received',
          outcome: leaving ? 'stale' : 'accepted',
          available: !!result.next,
        },
        diagnosticContext,
      )
      nextAired.value = result.next
    })
    .catch(() => {
      diagnostic(
        { event: 'upnext.received', outcome: 'failed', available: false },
        diagnosticContext,
      )
      // Без ответа плашки нет: серию можно выбрать в «Сериях»
    })
}

if (!(props.titleId && season && episode)) {
  diagnostic(
    { event: 'upnext.received', outcome: 'unknown', available: false },
    diagnosticContext,
  )
}

const remaining = computed(() => knownDuration.value - position.value)

const errorKey = computed(() =>
  errorKeyOf({
    error: player.error.value,
    engineKind: player.engineKind.value,
    storageKind: player.storage.value?.kind,
    reasons: playback.value?.reasons,
  }),
)

// Цифры места — в гигабайтах: так их видит панель
const errorParams = computed(() => {
  const storage = player.storage.value
  const gigabytes = (bytes = 0) => formatGigabytes(bytes, locale.value)

  return {
    needed: gigabytes(storage?.needed),
    available: gigabytes(storage?.available),
    free: gigabytes(storage?.free),
    reserve: gigabytes(storage?.minFree),
    limit: gigabytes(storage?.cacheLimit),
  }
})

/**
 * «Повторить» оставляет ошибку на экране, пока новый запуск идёт дольше
 * задержки лоадера (`--loader-delay`): если сервер сразу ответит той же
 * ошибкой, экран не мигнёт сценой подготовки, а фокус останется на кнопке.
 * Текст снимается заранее: запуск сбрасывает ошибку и её подробности.
 */
const heldError = ref<{ title: string, text: string } | null>(null)
// Ошибку уже продержали всю задержку, или экран подготовки до плеера уже
// показывал торшер: торшер и чип встают без второй паузы
const instantLoader = ref(history.state?.loaderShown === true)
let retryHoldTimer = 0

function holdError() {
  heldError.value = {
    title: t(`${errorKey.value}.title`),
    text: t(`${errorKey.value}.text`, errorParams.value),
  }
  clearTimeout(retryHoldTimer)
  retryHoldTimer = window.setTimeout(() => {
    if (heldError.value && player.status.value === 'loading')
      instantLoader.value = true

    heldError.value = null
  }, LOADER_DELAY_MS)
}

// Тот же отказ, пока ошибку ещё держали: экран не менялся, и отклик —
// тряска кнопки «Повторить»
const retryRejections = ref(0)

watch(
  () => player.viewingConflict?.value,
  (conflict) => {
    if (conflict) {
      if (room) {
        exit()
        return
      }
      observation?.end('replaced')
      hls.detach()
      video.value?.pause()
    }
  },
)

watch(
  () => player.status.value,
  (status) => {
    if (status === 'error')
      observation?.end('error')

    if (status === 'error' && heldError.value)
      retryRejections.value++

    if (status !== 'loading')
      heldError.value = null
  },
)

const promptError = computed(() =>
  player.status.value !== 'error' && heldError.value
    ? heldError.value
    : {
        title: t(`${errorKey.value}.title`),
        text: addon
          ? t('addons.videoUnavailable')
          : t(`${errorKey.value}.text`, errorParams.value),
      },
)

const showsError = computed(
  () => player.status.value === 'error' || heldError.value !== null,
)

// «Назад» под указкой: видна вместе с OSD и на экранах до старта. У окна
// ошибки своя кнопка «Назад» — вторая сверху не нужна, и пока ошибку держат
// при повторе, тоже
const backVisible = computed(
  () => !showsError.value && (phase.value !== 'playing' || osd.visible.value),
)

const dismissedSkip = ref<string | null>(null)
const activeSkip = computed(() =>
  currentSkip(
    playback.value?.skipSegments,
    position.value,
    knownDuration.value,
  ),
)
const showsSkip = computed(
  () =>
    phase.value === 'playing'
    && !restarting.value
    && !showsError.value
    && !panel.value
    && !!activeSkip.value
    && dismissedSkip.value !== activeSkip.value.id,
)
const skipLabel = computed(() =>
  showsSkip.value
    ? t(
        activeSkip.value!.kind === 'intro'
          ? 'player.skipIntro'
          : 'player.skipCredits',
      )
    : undefined,
)
watch(
  () => activeSkip.value?.id,
  () => {
    dismissedSkip.value = null
  },
)
watch(
  showsSkip,
  (visible) => {
    if (
      !visible
      && !panel.value
      && osd.visible.value
      && focus.current()?.closest('.player-skip-action')
    ) {
      void nextTick(() => {
        if (!panel.value && osd.visible.value)
          focus.activate('player-timeline')
      })
    }
  },
  { flush: 'sync' },
)

function skipCurrent() {
  const segment = currentSkip(
    playback.value?.skipSegments,
    video.value ? hls.sourceTime(video.value.currentTime) : position.value,
    knownDuration.value,
  )
  if (!segment || !showsSkip.value || segment.id !== activeSkip.value?.id)
    return
  seekTo(segment.end)
}

const showsUpNext = computed(
  () =>
    phase.value === 'playing'
    && !restarting.value
    && !showsError.value
    && !panel.value
    && upNextVisible({
      available: !!upNext.value,
      dismissed: upNextDismissed.value,
      ended: ended.value,
      remaining: remaining.value,
      credits: activeSkip.value?.kind === 'credits',
    }),
)

let everDisplayed = false
let summarySent = false
let bufferingAt: number | undefined
let bufferingMs = 0
let bufferingCount = 0
const playedSessions = new Set<string>()
const nextGate = computed(() =>
  upNextGate({
    available: !!upNext.value,
    hasTarget: !!nextAired.value,
    displayed: showsUpNext.value,
    dismissed: upNextDismissed.value,
    playing: phase.value === 'playing',
    restarting: restarting.value,
    error: showsError.value,
    panel: !!panel.value,
    credits: activeSkip.value?.kind === 'credits',
    ended: ended.value,
    duration: knownDuration.value,
  }),
)
function nextSnapshot() {
  return {
    available: !!upNext.value,
    displayed: showsUpNext.value,
    gate: nextGate.value,
    position: Math.max(0, position.value),
    duration: Math.max(0, knownDuration.value),
    remaining: Math.max(0, remaining.value),
    thresholdSeconds: 60,
    countdownSeconds: 30,
    autoNext: playerSettings.value.autoNext,
  }
}
function dismissNext(trigger: 'pointer' | 'remote') {
  diagnostic(
    { event: 'upnext.dismissed', ...nextSnapshot(), trigger },
    diagnosticContext,
  )
  upNextDismissed.value = true
}
watch(
  [showsUpNext, nextGate],
  () => {
    everDisplayed ||= showsUpNext.value
    diagnostic(
      { event: 'upnext.visibility', ...nextSnapshot() },
      diagnosticContext,
    )
  },
  { immediate: true },
)
watch(stalled, (value) => {
  if (value) {
    bufferingAt = Date.now()
    bufferingCount++
    diagnostic(
      {
        event: 'playback.buffering',
        state: 'started',
        session: playback.value?.sessionId,
      },
      diagnosticContext,
    )
  }
  else if (bufferingAt !== undefined) {
    const durationMs = Math.min(1_000_000, Date.now() - bufferingAt)
    bufferingMs += durationMs
    bufferingAt = undefined
    diagnostic(
      {
        event: 'playback.buffering',
        state: 'ended',
        durationMs,
        session: playback.value?.sessionId,
      },
      diagnosticContext,
    )
  }
})
function playerSummary(
  reason: Extract<DiagnosticInput, { event: 'player.summary' }>['reason'],
) {
  if (summarySent)
    return
  summarySent = true
  const total = Math.min(
    1_000_000,
    bufferingMs + (bufferingAt === undefined ? 0 : Date.now() - bufferingAt),
  )
  diagnostic(
    {
      event: 'upnext.visibility',
      ...nextSnapshot(),
      summary: true,
      everDisplayed,
      trigger: 'exit',
    },
    diagnosticContext,
  )
  diagnostic(
    {
      event: 'playback.buffering',
      state: 'summary',
      durationMs: total,
      count: bufferingCount,
    },
    diagnosticContext,
  )
  diagnostic(
    {
      event: 'player.summary',
      reason,
      position: Math.max(0, position.value),
      duration: Math.max(0, knownDuration.value),
      upnextAvailable: !!upNext.value,
      upnextDisplayed: everDisplayed,
      bufferingMs: total,
      bufferingCount,
    },
    diagnosticContext,
    true,
  )
}
function backDiagnostic(
  outcome: Extract<DiagnosticInput, { event: 'player.back' }>['outcome'],
) {
  diagnostic(
    {
      event: 'player.back',
      outcome,
      position: Math.max(0, position.value),
      remaining: Math.max(0, remaining.value),
    },
    diagnosticAction(diagnosticContext),
    true,
  )
}

// Одна и та же подсказка рисуется поверх видео и принимает OK/Back пульта.
const prompt = computed(() => playerPrompt(showsUpNext.value, showsSkip.value))

// Без автоперехода отсчёта нет: плашка ждёт OK
const upNextCountdown = computed(() => {
  if (!playerSettings.value.autoNext)
    return null

  return ended.value ? 0 : countdownOf(remaining.value)
})

const visibleUpNextCountdown = computed(() =>
  upNextCountdown.value !== null && upNextCountdown.value <= UP_NEXT_SECONDS
    ? upNextCountdown.value
    : null,
)

const upNextElapsed = computed(() =>
  Math.min(1, Math.max(0, 1 - remaining.value / UP_NEXT_SECONDS)),
)

// Отсчёт дошёл до нуля — переход, даже если `ended` не придёт: старые ТВ на
// прямом потоке кончают файл не всегда
watch(upNextCountdown, (value) => {
  if (value === 0 && showsUpNext.value && !paused.value)
    void playNext('countdown')
})

const showsStage = computed(
  () => showsError.value || phase.value !== 'playing' || restarting.value,
)

// Задержку снимаем, только пока сцена на экране: сменить её у идущей анимации
// появления значит снова спрятать торшер. Следующая сцена — снова с задержкой
watch(showsStage, (shown) => {
  if (!shown)
    instantLoader.value = false
})

/**
 * Торшер и статус на сцене: с какого момента и с какой задержкой проявляются.
 * По ним решается, уйти в видео сразу или подержать сцену (`loaderHoldMs`)
 */
const showsLoader = computed(
  () => showsStage.value && !showsError.value && !qualityChoice.value,
)
let loaderSince = 0
let loaderDelay = LOADER_DELAY_MS
// Сколько файла было скачано, когда подготовка началась: от него считается
// реакция декоративного света (`bufferProgress`)
let downloadedAtStage: number | null = null

watch(
  showsLoader,
  (shown) => {
    if (!shown)
      return

    loaderSince = performance.now()
    loaderDelay = instantLoader.value ? 0 : LOADER_DELAY_MS
    downloadedAtStage = null
  },
  { immediate: true },
)

// Уходящая сцена замирает: подпись и свет не меняются во время растворения
const stageStep = ref<StageStep>(step.value)
const stageStats = shallowRef(osdStats.value)

watchEffect(() => {
  if (!showsLoader.value)
    return

  stageStep.value = step.value
  stageStats.value = osdStats.value
})

const stageProgress = computed(() => {
  const file = stageStats.value?.file

  if (
    !file
    || stageStats.value?.activity !== 'downloading'
    || !Number.isFinite(file.downloaded)
    || file.downloaded < 0
  ) {
    return 0
  }

  downloadedAtStage ??= file.downloaded

  return bufferProgress(0, file.downloaded - downloadedAtStage)
})

/**
 * Видео готово, а торшер только что показался: сцена держится, пока он не
 * пробудет на экране `STAGE_MIN_VISIBLE_MS`, видео ждёт на первом кадре.
 * Пауза плеера, а не зрителя: `onPause` и сторож её не видят
 */
let holding = false
// На каждый запуск — одно удержание: после него сразу в видео
let held = false
let holdTimer: ReturnType<typeof setTimeout> | undefined
// Продолжаем не с начала: после растворения сцены OSD показывает, где мы
let osdAfterStage = false

function holdStage(ms: number) {
  holding = true
  held = true
  video.value?.pause()
  holdTimer = setTimeout(() => {
    holding = false
    holdTimer = undefined
    play()
  }, ms)
}

function cancelHold() {
  clearTimeout(holdTimer)
  holdTimer = undefined
  holding = false
}

function onStageGone() {
  if (osdAfterStage && phase.value === 'playing' && !showsStage.value)
    osd.show()

  osdAfterStage = false
}

// Без ffmpeg браузер может принять только аудиодорожку видеофайла.
// Native bridge не передаёт HTML-размеры, его ошибки приходят отдельно.
let pictureWaitStarted: number | undefined
const PICTURE_WAIT_MS = 5000
const AUDIO_SWITCH_GRACE_MS = 10_000
let audioSwitchedAt: number | undefined
function awaitingPicture() {
  const el = video.value
  return (
    !hasNativePlayer
    && playback.value?.mode === 'direct'
    && playback.value.reasons.includes('ToolsMissing')
    && el?.videoWidth === 0
    && el.videoHeight === 0
  )
}

function failWithoutPicture() {
  failAt('unsupported', {})
  cancelHold()
  video.value?.pause()
}

function save(
  reason:
    'exit' | 'next' | 'source_switch' | 'pause' | 'checkpoint' = 'checkpoint',
  context: DiagnosticContext = diagnosticContext,
  checkpoint?: ReturnType<typeof player.captureCheckpoint>,
  kind: NonNullable<
    ReturnType<typeof player.captureCheckpoint>['viewing']
  >['kind'] = reason === 'source_switch' || reason === 'pause'
    ? reason
    : reason === 'exit' || reason === 'next'
      ? 'stop'
      : 'pause',
) {
  const sharedPosition = room?.observedPosition()
  if (room && (!room.canCheckpoint() || sharedPosition === undefined))
    return Promise.resolve()
  if (
    !awaitingPicture()
    && videoTimePolicy({ phase: phase.value, restarting: restarting.value }).save
  ) {
    return player.saveWatchState(
      sharedPosition ?? osd.scrub.value?.target ?? position.value,
      knownDuration.value,
      reason,
      context,
      checkpoint ?? checkpointSession(kind),
    )
  }

  return Promise.resolve()
}

function checkpointSession(
  kind: NonNullable<
    ReturnType<typeof player.captureCheckpoint>['viewing']
  >['kind'],
) {
  // An uncommitted timeline preview is useful as a resume position, but
  // cannot provide evidence that playback reached its suggested target.
  const event = osd.scrub.value ? 'seek' : kind
  return player.captureCheckpoint(
    event,
    tracks.appliedAudioStream(hasNativePlayer),
  )
}

function resetViewingSamples() {
  viewingBaseline = undefined
  observedAdvance = false
}

function automaticContext(): AutomaticPlayback {
  const video = playback.value?.media?.video
  return {
    kind: 'continuation',
    ...(video?.width
      && video.height && {
      current: {
        file: props.mediaFileId
          ? { kind: 'library' as const, mediaFileId: props.mediaFileId }
          : {
              kind: 'torrent' as const,
              torrentId: props.torrentId!,
              fileIndex: Number(props.fileIndex),
            },
        video: {
          width: video.width,
          height: video.height,
          basis: 'probe' as const,
        },
      },
    }),
  }
}

let automaticLibrary = false
let libraryDiagnosticContext: DiagnosticContext = diagnosticContext
const libraryPicker = useLibraryPicker((fileId, target, explicit) => {
  void switchToLibrary(
    fileId,
    target,
    automaticLibrary && !explicit ? automaticContext() : undefined,
    libraryDiagnosticContext,
  )
})
const librarySelection = libraryPicker.selection

function closeLibraryPicker() {
  backDiagnostic('close_panel')
  libraryPicker.close()
  closePanel()
}

/**
 * Другая серия, не выходя из плеера: позиция этой сохраняется до перехода,
 * иначе новый запуск прочитал бы старую. Файл в этой раздаче — сразу плеер,
 * иначе экран подготовки ищет раздачу с той же озвучкой
 */
async function switchTo(
  target: {
    season: number
    episode: number
    fileIndex?: number
  },
  context: DiagnosticContext = diagnosticAction(diagnosticContext),
) {
  if (leaving || !props.titleId)
    return

  const files = isLibrary ? libraryFilesFor(libraryFiles.value, target) : []

  if (files.length) {
    if (files.length > 1) {
      if (librarySelection.value)
        return

      // Отмена выбора не должна повторно запускать окончившийся отсчёт.
      upNextDismissed.value = true
      panel.value = 'versions'
      osd.show()
    }

    automaticLibrary = true
    libraryDiagnosticContext = context
    libraryPicker.open(
      { files, target, currentId: props.mediaFileId, titleId: props.titleId },
      context,
    )
    return
  }

  if (guestSession.value)
    return

  leaving = true
  const run = ++launch
  playerSummary('next')
  await save('next', context)
  if (run !== launch)
    return

  const title = {
    id: props.titleId,
    season: target.season,
    episode: target.episode,
    fileIndex: target.fileIndex,
  }
  const progress = await api.titles
    .getTitleProgress(
      props.titleId,
      {
        language: language.value,
        season: String(target.season),
        episode: String(target.episode),
      },
      diagnosticParams(context),
    )
    .catch(() => undefined)
  if (run !== launch)
    return
  const release = progress?.seasonReleases.find(
    item => item.season === season && item.torrentId === props.torrentId,
  )
  const voice = heardStudio(tracks.audioTrack.value, release?.voice)
  const next = upNext.value
  const file
    = next?.season === target.season && next.episode === target.episode
      ? next.file
      : null

  observation?.end('replaced')
  void router.replace(
    diagnosticRoute(
      withPlaybackCycle(
        automaticEpisodeRoute(
          title,
          file,
          props.torrentId,
          automaticContext(),
          voice,
        ),
        props.cycleId,
      ),
      context,
    ),
  )
}

function playNext(
  trigger: 'remote' | 'pointer' | 'countdown' | 'ended' | 'OSD_next' = 'remote',
) {
  if (room || !upNext.value || leaving)
    return
  const context = diagnosticAction(diagnosticContext)
  diagnostic(
    {
      event: 'upnext.selected',
      ...nextSnapshot(),
      trigger,
      season: upNext.value.season,
      episode: upNext.value.episode,
    },
    context,
    true,
  )
  return switchTo(upNext.value, context)
}

/**
 * Другая раздача той же серии: позиция серии сохранится и продолжится в ней,
 * озвучка — та, что слышно сейчас, если она там есть
 */
async function switchSource(candidate: SourceCandidate, choice: SourceChoice) {
  addons.cancel()
  if (candidate.torrentId === props.torrentId && !isLibrary) {
    closePanel()
    return
  }

  if (leaving || !props.titleId)
    return

  const context = Object.freeze({
    ...diagnosticAction(diagnosticContext),
    rankingDecisionId: choice.rankingDecisionId,
  })
  diagnostic(
    {
      event: 'selection.activated',
      slot: 'source',
      trigger: activationTrigger(),
      titleId: props.titleId,
      candidateId: candidate.id,
    },
    context,
    true,
  )
  leaving = true
  const run = ++launch
  playerSummary('source_switch')
  const sourceReturn = sourceReturnState(
    router.currentRoute.value,
    position.value,
    viewerPaused,
  )
  await save('source_switch', context)
  if (run !== launch)
    return
  void router.replace({
    path: `/title/${props.titleId}/play`,
    state: {
      diagnostic: { ...context },
      sourceReturn,
      sourcePanelReturn: null,
      playbackObservation: stageObservationHandoff(),
      resumePlayback: null,
    },
    query: {
      season: props.season,
      episode: props.episode,
      candidate: candidate.id,
      cycleId: props.cycleId,
      q: choice.query,
      voice: heardStudio(tracks.audioTrack.value, choice.playingVoice),
    },
  })
}

async function switchAddon(
  candidateId: string,
  target: { season?: number, episode?: number },
) {
  if (!props.titleId || leaving || addons.opening.value)
    return

  const titleId = props.titleId
  const result = await addons.open(titleId, candidateId)
  if (!result || leaving || panel.value !== 'source')
    return

  leaving = true
  const run = ++launch
  const context = diagnosticAction(diagnosticContext)
  const resumePlayback = { position: position.value, paused: viewerPaused }
  playerSummary('source_switch')
  await save('source_switch', context)
  if (run !== launch)
    return
  observation?.end('replaced')
  const route = addonPlaybackRoute(result, { id: titleId, ...target })
  void router.replace({
    ...route,
    state: {
      diagnostic: { ...context },
      sourcePanelReturn: null,
      resumePlayback,
    },
  })
}

// Строка «В библиотеке» экрана источников: файл этой серии с диска
async function switchToLibrary(
  fileId: string,
  title: { season?: number | null, episode?: number | null },
  automatic?: AutomaticPlayback,
  context: DiagnosticContext = diagnosticAction(diagnosticContext),
) {
  if (
    fileId === props.mediaFileId
    && (title.season ?? undefined) === season
    && (title.episode ?? undefined) === episode
  ) {
    closePanel()
    return
  }

  if (leaving || !props.titleId)
    return

  leaving = true
  const run = ++launch
  playerSummary(automatic ? 'next' : 'source_switch')
  await save(automatic ? 'next' : 'source_switch', context)
  if (run !== launch)
    return
  const sameTitle
    = (title.season ?? undefined) === season
      && (title.episode ?? undefined) === episode
  if (!sameTitle)
    observation?.end('replaced')
  const route = diagnosticRoute(
    withPlaybackCycle(
      libraryRoute(
        fileId,
        { id: props.titleId, ...title },
        automatic,
        automatic ? heardStudio(tracks.audioTrack.value, undefined) : undefined,
      ),
      props.cycleId,
    ),
    context,
  )
  void router.replace(
    sameTitle
      ? {
          ...route,
          state: {
            ...('state' in route ? (route.state as HistoryState) : undefined),
            playbackObservation: stageObservationHandoff(),
          },
        }
      : route,
  )
}

async function switchKnown(
  item: KnownTorrent,
  target: { season?: number, episode?: number },
  choice: SourceChoice,
) {
  if (item.torrentId === props.torrentId && !isLibrary) {
    closePanel()
    return
  }
  if (leaving || !props.titleId)
    return
  leaving = true
  const run = ++launch
  const context = diagnosticAction(diagnosticContext)
  const sourceReturn = sourceReturnState(
    router.currentRoute.value,
    position.value,
    viewerPaused,
  )
  playerSummary('source_switch')
  await save('source_switch', context)
  if (run !== launch)
    return
  const route = knownTorrentRoute(props.titleId, item, target)
  void router.replace({
    ...route,
    query: {
      ...route.query,
      voice: heardStudio(tracks.audioTrack.value, choice.playingVoice),
    },
    state: {
      diagnostic: { ...context },
      sourceReturn,
      sourcePanelReturn: null,
      resumePlayback: null,
    },
  })
}

function exit(unavailable = false) {
  if (room && leaving)
    return
  const checkpoint = checkpointSession('stop')
  backDiagnostic('exit')
  playerSummary('exit')
  launch++
  leaving = true
  consent.cancel()
  void fullscreen.exit()
  if (room) {
    void save('exit', diagnosticContext, checkpoint)
    if (!unavailable)
      room.leave()
    hls.detach()
    player.close()
    if (unavailable) {
      void router.replace({
        path: '/watch-together',
        state: { watchTogetherUnavailable: true },
      })
    }
    else if (props.titleId) {
      void router.replace(`/title/${props.titleId}`)
    }
    else {
      goBack(router, () => void router.replace('/'))
    }
    return
  }
  observation?.end('user_exit')
  hls.detach()
  player.close()
  save('exit', diagnosticContext, checkpoint)

  const sourceReturn
    = props.titleId
      && sourceReturnRoute(router.options.history.state.sourceReturn, props.titleId)
  if (sourceReturn) {
    void router.replace(sourceReturn)
    return
  }
  goBack(router, () => void router.replace('/'))
}

function backFromPlayer() {
  // Before startup, Back cancels the exact manual selection. Once it plays,
  // Back opens Sources for the new player, matching candidate switches.
  if (
    props.titleId
    && phase.value === 'playing'
    && sourceReturnRoute(router.options.history.state.sourceReturn, props.titleId)
  ) {
    sourcePanelReturn = true
  }
  if (!sourcePanelReturn || !props.titleId) {
    exit()
    return
  }

  sourcePanelReturn = false
  void router.replace({
    path: router.currentRoute.value.path,
    query: router.currentRoute.value.query,
    state: { sourceReturn: null, sourcePanelReturn: null },
    force: true,
  })
  openPanel('source')
}

function play() {
  if (room) {
    if (room.needsGesture.value)
      room.enablePlayback()
    else if (room.host.value)
      void room.command('play')
    return
  }
  video.value?.play().catch(() => {})
}

function pauseFromControl() {
  const el = video.value
  if (!el)
    return

  if (!el.paused && !leaving && !restarting.value && !document.hidden)
    observation?.requestPause()
  el.pause()
}

function toggle() {
  if (room) {
    if (room.needsGesture.value) {
      room.enablePlayback()
    }
    else if (room.host.value) {
      void room.command(
        room.snapshot.value.phase === 'paused' ? 'play' : 'pause',
      )
    }
    osd.show()
    return
  }
  const el = video.value

  if (!el || phase.value !== 'playing')
    return

  if (el.paused)
    play()
  else pauseFromControl()

  osd.show()
}

let pendingSeek:
  | { from: number, to: number, trigger: 'remote' | 'pointer' | 'automatic' }
  | undefined
function onSeeked() {
  observation?.discontinuity()
  if (!pendingSeek)
    return
  diagnostic(
    {
      event: 'playback.seek',
      ...pendingSeek,
      to: Math.max(
        0,
        video.value ? hls.sourceTime(video.value.currentTime) : pendingSeek.to,
      ),
    },
    diagnosticContext,
  )
  pendingSeek = undefined
}

function onSeeking() {
  observation?.discontinuity()
  if (room || pendingSeek)
    return
  resetViewingSamples()
  save('checkpoint', diagnosticContext, undefined, 'seek')
}
function seekTo(
  seconds: number,
  trigger: 'remote' | 'pointer' | 'automatic' = 'remote',
) {
  const el = video.value

  if (!el || !Number.isFinite(seconds))
    return

  const target = clampTime(seconds, knownDuration.value)
  if (room) {
    void room.command('seek', target)
    return
  }

  observation?.discontinuity()
  pendingSeek = { from: hls.sourceTime(el.currentTime), to: target, trigger }
  el.currentTime = hls.mediaTime(target)
  position.value = target
  seekGeneration++
  startStats()
  fromStart.value = false

  if (target < knownDuration.value - 1)
    ended.value = false
  resetViewingSamples()
  save('checkpoint', diagnosticContext, undefined, 'seek')
}

// Кнопка пропадает из-под фокуса: он уходит на таймлайн
function playFromStart() {
  if (room) {
    seekTo(0)
    return
  }
  if (playback.value?.viewing && viewingScope) {
    void restartWith(
      { ...tracks.selection(), startPosition: 0 },
      stageViewingRestart(viewingScope, historyEntry),
    )
  }
  else {
    seekTo(0)
  }
  void nextTick(() => focus.activate('player-timeline'))
}

function hasLeftInPanel() {
  const el = focus.current()
  if (el?.closest('[data-focus-section="player-seasons"]'))
    return !!el.previousElementSibling
  if (!el?.closest('[data-focus-section="watch-together-controls"]'))
    return false

  const row = el.closest('.button-row')
  if (!row)
    return false
  for (const candidate of row.querySelectorAll<HTMLElement>(
    '[data-focusable]',
  )) {
    if (candidate === el)
      return false
    if (candidate.getClientRects().length && !candidate.matches(':disabled'))
      return true
  }
  return false
}

function closePanelFromScreen() {
  backDiagnostic('close_panel')
  closePanel()
}

function backFromPanelStep() {
  if (panel.value === 'settings')
    return settingsPanel.value?.back()
  if (panel.value === 'subtitles')
    return tracksPanel.value?.back()
  return false
}

let trackSelectionGeneration = 0
function invalidateTrackSelection() {
  trackSelectionGeneration++
}

function closePanel() {
  addons.cancel()
  invalidateTrackSelection()
  librarySelection.value = undefined
  panel.value = null
  restorePlaybackFocus()
  osd.scheduleHide()
}

function restorePlaybackFocus() {
  if (room?.needsGesture.value) {
    focus.activate('player-room-status')
  }
  else if (phase.value === 'playing' && !showsError.value) {
    if (!focus.activate('player-buttons') && room)
      focus.activate('player-timeline')
  }
  else {
    focus.activate(showsError.value ? 'player-prompt' : 'player-back')
  }
}

function onMedia(
  key: Extract<KeyAction, { type: 'media' }>['key'],
  held: boolean,
) {
  if (key === 'stop') {
    exit()
  }
  else if (key === 'forward' || key === 'rewind') {
    if (!room || room.host.value)
      osd.step(key === 'forward' ? 1 : -1, held)
  }
  else if (key === 'play') {
    play()
  }
  else if (key === 'pause') {
    if (room) {
      if (room.host.value)
        void room.command('pause')
    }
    else {
      pauseFromControl()
    }
  }
  else {
    toggle()
  }
}

/**
 * Клавиши плеера раньше движка фокуса: ← → перематывают, когда OSD скрыт или
 * фокус на таймлайне, OK при скрытом OSD — пауза, Back — в два шага.
 */
function onKey(action: KeyAction, event: KeyboardEvent) {
  if (action.type !== 'back')
    resetBack()

  if (qualityChoice.value)
    return false
  if (phase.value !== 'playing' || restarting.value || showsError.value) {
    if (action.type !== 'back')
      return false

    if (panel.value) {
      backDiagnostic('close_panel')
      closePanel()
    }
    else {
      backFromPlayer()
    }
    return true
  }

  // Затемнённая пауза: первое нажатие только возвращает OSD с прежним фокусом.
  // Медиакнопки — явное действие и работают сразу
  if (osd.dimmed.value && action.type !== 'media') {
    if (action.type === 'back')
      backDiagnostic('wake_osd')
    osd.wake()
    return true
  }

  if (action.type === 'back') {
    // Из выбора настройки — к списку, а не из панели
    if (backFromPanelStep()) {
      backDiagnostic('settings_step')
      return true
    }

    if (prompt.value === 'skip' && !osd.visible.value) {
      backDiagnostic('dismiss_skip')
      dismissedSkip.value = activeSkip.value!.id
      return true
    }

    if (prompt.value === 'upNext' && !osd.visible.value) {
      backDiagnostic('dismiss_upnext')
      dismissNext('remote')
      return true
    }

    const next = backAction({
      panelOpen: !!panel.value,
      osdVisible: osd.visible.value && !controlsDismissedByBack,
    })

    if (next === 'closePanel') {
      backDiagnostic('close_panel')
      closePanel()
    }
    else if (next === 'hideOsd') {
      backDiagnostic('hide_osd')
      controlsDismissedByBack = true
      osd.hide()
    }
    else {
      backFromPlayer()
    }

    return true
  }

  // Влево из панели, где левее ничего нет, — к фильму: панель закрывается.
  // Источники — экран целиком, а не панель сбоку: их закрывает только Back
  if (
    panel.value
    && panel.value !== 'source'
    && action.type === 'move'
    && action.direction === 'left'
    && !hasLeftInPanel()
  ) {
    // Из шага настройки — сначала к списку, как Back
    if (!backFromPanelStep())
      closePanel()

    return true
  }

  if (panel.value)
    return false

  if (action.type === 'media') {
    onMedia(action.key, event.repeat)
    osd.show()
    return true
  }

  const hidden = !osd.visible.value
  // Фокус движка, а не DOM: под указкой фокус экрана «тихий», без DOM-фокуса
  const onTimeline = !!focus
    .current()
    ?.closest('[data-focus-section="player-timeline"]')

  if (
    action.type === 'move'
    && (action.direction === 'left' || action.direction === 'right')
  ) {
    if ((!room || room.host.value) && (hidden || onTimeline)) {
      osd.step(action.direction === 'right' ? 1 : -1, event.repeat)
      return true
    }
  }

  // Плашка «Следующая серия»: OK — сразу к ней
  if (hidden && action.type === 'enter') {
    if (prompt.value === 'skip')
      skipCurrent()
    else if (prompt.value === 'upNext')
      void playNext()
    else toggle()

    return true
  }

  osd.show()

  // Первое нажатие только показывает OSD
  return hidden
}

async function begin(from: number) {
  const run = launch
  const el = video.value
  const current = playback.value

  if (!el || !current?.streamUrl)
    return
  // The webOS system player can acknowledge a seek while showing a keyframe.
  if (room && isWebos() && current.mode !== 'hls') {
    room.unavailable()
    return
  }
  attachedSession.value = undefined
  room?.mediaChanged()
  pendingSeek = undefined
  observationPlaying = false
  observation?.begin(current)
  resetViewingSamples()
  tracks.resetAppliedAudio()

  // Свёрнутое приложение ставит паузу и на остановленном видео, без события
  // `pause`: поток не должен стартовать в фоне
  const stayPaused = !!room || keepPaused || document.hidden

  begun = true
  startPausedBy
    = room || keepPaused ? 'viewer' : document.hidden ? 'hidden' : null
  keepPaused = false
  clearTimeout(metadataTimer)

  if (stayPaused)
    metadataTimer = setTimeout(onMetadataTimeout, PAUSED_METADATA_MS)

  startAt = from
  pictureWaitStarted = undefined
  audioSwitchedAt = undefined
  // Новая позиция — новый отсчёт докачанного
  downloadedAtStage = null
  held = false
  cancelHold()
  restarting.value = false
  reconnecting.value = false
  // Пауза от остановки прежнего потока снимается: новый играет, и сторож его
  // видит. Зритель был на паузе — новый поток ждёт на ней, как обычная пауза
  paused.value = stayPaused
  phase.value = 'buffering'
  position.value = from
  bufferingSince.value = Date.now()

  // Нативный плеер оболочки сам играет HLS: hls.js ему не нужен
  if (current.mode === 'hls' && !hasNativePlayer) {
    let attached: boolean
    try {
      attached = await hls.attach(
        el,
        current.streamUrl,
        from,
        current.hlsTimestampOffset,
      )
    }
    catch (err) {
      if (run !== launch || leaving || restarting.value)
        return
      throw err
    }
    if (run !== launch || leaving || restarting.value)
      return
    if (!attached) {
      if (room)
        room.unavailable()
      else player.fail('unsupported')
      return
    }
    if (room && !hls.usesHlsJs()) {
      room.unavailable()
      return
    }
  }
  else if (hasNativePlayer) {
    if (hasWatchTogetherBridge && current.mode === 'hls')
      hls.attachNative(current.hlsTimestampOffset, () => nativeClockOffset(el))
    else hls.detach()
    setNativeVideoSource(el, current.streamUrl, current.mode === 'hls')
  }
  else {
    hls.detach()
    el.src = current.streamUrl
  }
  attachedSession.value = current.sessionId
  room?.mediaChanged()

  // Приложение могли свернуть, пока подключался hls.js
  if (stayPaused || paused.value || document.hidden)
    return

  // Свернули и вернули за время подключения: пауза по метаданным устарела
  startPausedBy = null

  // Без жеста пользователя браузер может не дать играть со звуком:
  // тогда видео ждёт на паузе с OSD, OK запускает
  el.play().catch((err: unknown) => {
    if (run !== launch || leaving || restarting.value)
      return
    if (err instanceof Error && err.name === 'NotAllowedError') {
      phase.value = 'playing'
      paused.value = true
      osd.show()
    }
  })
}

function onPromptChoice(choice: 'retry' | 'back') {
  if (choice === 'retry' && addon && props.titleId) {
    const checkpoint = checkpointSession('stop')
    leaving = true
    launch++
    void save('exit', diagnosticContext, checkpoint).finally(() => {
      const before = router.options.history.state.back
      const route = addonSourcesRoute(props.titleId!, playbackTitle)
      if (
        typeof before === 'string'
        && router.resolve(before).fullPath === router.resolve(route).fullPath
      ) {
        router.back()
      }
      else {
        void router.replace(route)
      }
    })
    return
  }
  if (choice === 'back') {
    backFromPlayer()
  }
  else {
    holdError()
    budget = freshBudget()
    slow.value = false
    keepPaused = false
    relaunch()
  }
}

// Откуда продолжать: до первых кадров позиция ещё не пришла от видео
function resumeAt() {
  return (
    osd.scrub.value?.target
    ?? (phase.value === 'playing' ? position.value : startAt)
  )
}

// Тот же файл с теми же дорожками с места остановки; до первого потока —
// обычный запуск с сохранённого места
function relaunch() {
  if (leaving)
    return

  if (begun)
    void restartWith(requested ?? tracks.selection(), requestedViewingRestart)
  else void start()
}

/** Остановить поток до нового: позиция сохраняется до отключения hls.js */
function holdStream() {
  observationPlaying = false
  observation?.suspend()
  resetViewingSamples()
  save('checkpoint', diagnosticContext, undefined, 'source_switch')
  // Не снимается при ошибке нового старта: при выходе остаётся позиция,
  // сохранённая выше, а не 0 от отцепленного видео
  restarting.value = true
  attachedSession.value = undefined
  room?.mediaChanged()

  if (panel.value)
    closePanel()

  clearTimeout(metadataTimer)
  cancelHold()

  // Прежняя сессия закрывается при перезапуске: hls.js грузил бы её сегменты,
  // получал 404 и ронял экран посреди смены дорожки
  hls.detach()
  video.value?.pause()
}

/**
 * Озвучка или субтитры, которые плеер не переключит сам, и повтор после
 * сбоя: новый поток с этими дорожками с текущего места
 */
async function restartWith(
  change: PlaybackRestart,
  restartViewing?: ViewingRestart,
) {
  if (!restarting.value)
    keepPaused = viewerPaused
  const run = ++launch
  const at = change.startPosition ?? resumeAt()

  requested = change
  requestedViewingRestart = restartViewing
  reloadArt()
  holdStream()
  const startup = player.start(
    { ...change, startPosition: at },
    restartViewing,
  )
  // Проба тоже может ждать пиров: статистика нужна до playback.ready.
  // start() уже сменил generation, поэтому опрос принадлежит новой попытке.
  startStats()
  const outcome = await startup

  if (run !== launch)
    return

  if (outcome === 'ready') {
    requested = undefined
    requestedViewingRestart = undefined
    await begin(at)
  }
  else if (outcome === 'retry') {
    recover()
  }
  else if (outcome === 'error') {
    player.stopStats()
  }
}

/**
 * Сбой на нашей стороне: повтор из бюджета после паузы, а когда бюджет
 * исчерпан — ошибка экрана (`cause`; без неё — ошибка последнего запуска)
 */
function recover(cause?: PlayerError, failure: PlayerFailure = {}) {
  if (
    leaving
    || qualityChoice.value
    || retryTimer !== undefined
    || player.status.value === 'error'
  ) {
    return
  }

  const next = nextRetry(budget, Date.now())

  if (!next) {
    reconnecting.value = false
    failAt(cause, failure)
    return
  }

  budget = next.budget

  // Во время перезапуска видео стоит из-за него, а пауза зрителя уже запомнена
  if (!restarting.value)
    keepPaused = viewerPaused

  holdStream()
  reconnecting.value = true
  retryTimer = setTimeout(() => {
    retryTimer = undefined
    relaunch()
  }, next.delayMs)
}

/**
 * Поток на паузе так и не дал метаданные: сторож на паузе выключен, поэтому
 * это сбой. В свёрнутом приложении проверка откладывается: повтор в фоне
 * тратил бы бюджет, и зритель вернулся бы к ошибке
 */
function onMetadataTimeout() {
  if (qualityChoice.value)
    return
  const el = video.value

  if (document.hidden) {
    metadataTimer = setTimeout(onMetadataTimeout, PAUSED_METADATA_MS)
    return
  }

  metadataTimer = undefined

  if (
    el
    && el.readyState < el.HAVE_METADATA
    && phase.value === 'buffering'
    && !restarting.value
  ) {
    recover('unknown')
  }
}

/**
 * Раз в секунду, пока плеер хочет играть: растёт ли `currentTime`, жива ли
 * статистика движка, есть ли пиры. Решение — `stallAction`.
 */
function watchProgress() {
  const el = video.value
  const at = Date.now()
  const active
    = !!el
      && !qualityChoice.value
      && player.status.value === 'ready'
      && (phase.value === 'buffering' || phase.value === 'playing')
      && !paused.value
      && !restarting.value
      && !holding
      && !osd.scrub.value
      && retryTimer === undefined

  if (!el || !active) {
    armed = false
    playingSince = null
    return
  }

  if (!armed) {
    armed = true
    armedAt = progressAt = peersSince = at
    lastTime = el.currentTime
    return
  }

  if (el.currentTime !== lastTime) {
    lastTime = el.currentTime
    progressAt = at
    playingSince ??= at
    slow.value = false
  }
  else {
    playingSince = null
  }

  budget = settleBudget(budget, playingSince, at)

  const current = stats.value
  const peers = current ? current.peers.connected : null

  if (!peers)
    peersSince = at

  const action = stallAction({
    now: at,
    statsAt: Math.max(player.statsReceivedAt(), armedAt),
    peers,
    aheadSeconds: props.mediaFileId
      ? Math.max(0, knownDuration.value - position.value)
      : (cacheSeconds.value ?? 0),
    stuckMs: at - progressAt,
    peersMs: at - peersSince,
    budgetLeft: canRetry(budget, at),
  })

  if (action === 'retry')
    recover('unknown')
  else if (action === 'slow')
    slow.value = true
}

let savingTrack = false
async function applySubtitleResult(resultId: string) {
  const current = playback.value
  if (subtitleBusy.value || !current)
    return
  const { sessionId } = current
  const generation = trackSelectionGeneration
  const isCurrent = () =>
    !leaving
    && playback.value?.sessionId === sessionId
    && panel.value === 'subtitles'
    && generation === trackSelectionGeneration

  subtitleActionSession.value = sessionId
  try {
    const track = await api.playback.postPlaybackSubtitleApply(sessionId, {
      resultId,
    })
    if (!isCurrent())
      return
    await api.playback.getPlaybackSubtitles(sessionId, track.id, {
      from: String(Math.max(0, Math.floor(position.value))),
    })
    if (!isCurrent())
      return
    await api.playback.putPlaybackPreferences(sessionId, {
      subtitle: track.id,
    })
    if (!isCurrent())
      return
    tracks.setSubtitleTrack(track.id, track)
    tracks.selectSubtitles(track.id)
    closePanel()
  }
  catch (error) {
    if (isCurrent()) {
      voiceNotice.value = t(
        getErrorStatus(error) === 429
          ? 'player.subtitleSearch.quota'
          : 'player.subtitleSearch.applyFailed',
      )
    }
  }
  finally {
    if (subtitleActionSession.value === sessionId)
      subtitleActionSession.value = undefined
  }
}

async function removeDownloadedSubtitle() {
  const current = playback.value
  const trackId = tracks.downloadedSubtitle.value
  if (subtitleBusy.value || !current || !trackId)
    return
  const { sessionId } = current
  subtitleActionSession.value = sessionId
  try {
    await api.playback.deletePlaybackSubtitle(sessionId, trackId)
    if (!leaving && playback.value?.sessionId === sessionId)
      tracks.setSubtitleTrack(trackId, null)
  }
  catch {
    if (!leaving && playback.value?.sessionId === sessionId)
      voiceNotice.value = t('player.subtitleSearch.removeFailed')
  }
  finally {
    if (subtitleActionSession.value === sessionId)
      subtitleActionSession.value = undefined
  }
}

async function onSubtitleOffset(change: number | 'reset') {
  const current = playback.value
  const trackId = tracks.selection().subtitle
  const previous = tracks.subtitleOffset.value
  if (
    savingSubtitleOffset.value
    || !current
    || !trackId
    || previous === undefined
  ) {
    return
  }

  const offsetMs
    = change === 'reset'
      ? 0
      : Math.min(30_000, Math.max(-30_000, previous + change))
  if (offsetMs === previous)
    return

  const isCurrent = () =>
    !leaving && playback.value?.sessionId === current.sessionId
  offsetWriteSession.value = current.sessionId
  try {
    const saved = await api.playback.putPlaybackSubtitleOffset(
      current.sessionId,
      trackId,
      { offsetMs },
    )
    if (isCurrent())
      tracks.rememberSubtitleOffset(trackId, saved.offsetMs)
  }
  catch {
    // Keep the last saved timing if the write is rejected.
  }
  finally {
    if (offsetWriteSession.value === current.sessionId)
      offsetWriteSession.value = undefined
  }
}

async function onTracksSelect(id: string) {
  if (savingTrack)
    return
  const current = playback.value
  const kind = panel.value
  if (kind !== 'audio' && kind !== 'subtitles')
    return
  const generation = trackSelectionGeneration
  if (current?.media && (props.titleId || props.mediaFileId)) {
    savingTrack = true
    try {
      await api.playback.putPlaybackPreferences(
        current.sessionId,
        kind === 'audio'
          ? { audioStream: Number(id) }
          : { subtitle: id === 'off' ? null : id },
      )
    }
    catch (error) {
      voiceNotice.value = t('player.trackSaveFailed')
      // Older servers have no persistence endpoint; playback still works.
      if (getErrorStatus(error) !== 404)
        return
    }
    finally {
      savingTrack = false
    }
    if (
      leaving
      || generation !== trackSelectionGeneration
      || current !== playback.value
      || kind !== panel.value
    ) {
      return
    }
  }
  if (kind === 'audio') {
    audioSwitchedAt = Date.now()
    tracks.selectAudio(id)
  }
  else {
    tracks.selectSubtitles(id)
  }
  closePanel()
}

function openPanel(kind: Panel) {
  if (room && kind !== 'audio' && kind !== 'subtitles' && kind !== 'room')
    return
  resetBack()
  panel.value = kind
  osd.hold()

  // Источники закрывают фильм целиком: он ждёт на паузе
  if (kind === 'source') {
    const el = video.value
    if (el && !el.paused) {
      observationPlaying = false
      observation?.suspend()
    }
    cancelHold()
    viewerPaused = true
    paused.value = true
    el?.pause()

    // Back доступен ещё до старта: на паузе playing не придёт,
    // поэтому готовый поток выходит из сцены по метаданным.
    if (phase.value === 'starting' || restarting.value) {
      keepPaused = true
    }
    else if (phase.value === 'buffering') {
      startPausedBy = 'viewer'
      clearTimeout(metadataTimer)
      if (el && el.readyState >= el.HAVE_METADATA)
        showPaused()
      else metadataTimer = setTimeout(onMetadataTimeout, PAUSED_METADATA_MS)
    }
  }
}

function onLoadedMetadata() {
  const el = video.value

  // Teardown can queue media events on a detached video after the ref is cleared.
  if (leaving || !el)
    return

  clearTimeout(metadataTimer)
  duration.value = el.duration
  const rate = room ? 1 : speed.value
  if (el.defaultPlaybackRate !== rate)
    el.defaultPlaybackRate = rate
  if (el.playbackRate !== rate)
    el.playbackRate = rate
  tracks.refresh()

  if (!room && startAt > 0)
    el.currentTime = hls.mediaTime(clampTime(startAt, knownDuration.value))

  if (startPausedBy)
    showPaused()
}

/** Новый поток ждёт на паузе: экран плеера с OSD вместо сцены */
function showPaused() {
  clearTimeout(metadataTimer)
  startPausedBy = null
  paused.value = true
  phase.value = 'playing'
  osd.show()
}

// Действие зрителя на живом потоке: прошлые сбои забыты
function onViewerAction() {
  if (
    streamLive({
      phase: phase.value,
      restarting: restarting.value,
      failed: player.status.value === 'error',
    })
  ) {
    budget = freshBudget()
  }
}

function onPlay() {
  observation?.suspend()
  onViewerAction()
  ended.value = false

  // `playing` при пустом буфере может не прийти: сторож должен видеть и
  // такой запуск
  paused.value = false
  viewerPaused = false
}

function onPlaying() {
  if (awaitingPicture())
    pictureWaitStarted ??= Date.now()

  const id = playback.value?.sessionId
  if (id && !playedSessions.has(id)) {
    playedSessions.add(id)
    diagnostic(
      {
        event: 'playback.playing',
        session: id,
        mode: diagnosticPlaybackMode(playback.value),
        position: Math.max(0, position.value),
        width: video.value?.videoWidth,
        height: video.value?.videoHeight,
      },
      diagnosticContext,
      true,
    )
  }
  if (holding)
    return

  if (pendingVoiceNotice) {
    voiceNotice.value = pendingVoiceNotice
    pendingVoiceNotice = ''
  }

  if (phase.value !== 'playing') {
    const hold = held
      ? 0
      : loaderHoldMs(loaderSince, performance.now(), {
          delay: loaderDelay,
          minVisible: STAGE_MIN_VISIBLE_MS,
        })

    if (hold > 0) {
      holdStage(hold)
      return
    }

    // Сцена растворяется в видео; таймлайн — только вместе с OSD, и на старте
    // с начала его нет
    phase.value = 'playing'
    osdAfterStage = startAt > 0
  }

  observationPlaying = !leaving && !document.hidden
  observation?.discontinuity()
  stalled.value = false
  paused.value = false
  viewerPaused = false
  osd.scheduleHide()
}

function onWaiting() {
  observationPlaying = false
  observation?.discontinuity()
  if (phase.value === 'playing')
    stalled.value = true
}

function showRoomPause() {
  if (
    !room
    || leaving
    || roomPauseHandled
    || room.snapshot.value.phase !== 'paused'
    || room.isHidden()
  ) {
    return
  }
  roomPauseHandled = true
  paused.value = true
  osd.show()
  void save('pause')
}

function onPause() {
  if (room) {
    paused.value = true
    showRoomPause()
    return
  }
  if (holding || player.viewingConflict?.value)
    return

  // Паузу при перезапуске ставит сам плеер, конец файла ставит её перед
  // `ended` — ранний `ended` это обрыв, а браузер — при ошибке источника:
  // ни то, ни другое не пауза зрителя, и повтор не должен стартовать на паузе
  if (!restarting.value && !video.value?.error) {
    viewerPaused = !video.value?.ended

    if (viewerPaused)
      onViewerAction()
  }

  observationPlaying = false
  const el = video.value
  const native = el && hasNativePlayer ? nativePlaybackSnapshot(el) : undefined
  if (
    !leaving
    && !restarting.value
    && !document.hidden
    && el?.paused
    && !el.error
    && !el.ended
    && (!hasNativePlayer || (native?.foreground && native.paused && !native.ended))
  ) {
    observation?.confirmPause()
  }
  else {
    observation?.suspend()
  }

  paused.value = true
  osd.show()
  save('pause')
}

function onTimeUpdate() {
  const el = video.value

  // Teardown can queue media events on a detached video after the ref is cleared.
  if (leaving || !el || player.viewingConflict?.value)
    return

  // До метаданных `currentTime` нового потока — 0, а не позиция
  if (
    el.readyState < el.HAVE_METADATA
    || !videoTimePolicy({ phase: phase.value, restarting: restarting.value }).track
  ) {
    return
  }

  if (awaitingPicture()) {
    if (
      pictureWaitStarted !== undefined
      && Date.now() - pictureWaitStarted >= PICTURE_WAIT_MS
      && !showsError.value
    ) {
      failWithoutPicture()
    }
    return
  }
  pictureWaitStarted = undefined

  position.value = Math.min(
    hls.sourceTime(el.currentTime),
    Number.isFinite(knownDuration.value) ? knownDuration.value : Infinity,
  )

  if (
    el.paused
    || el.seeking
    || pendingSeek
    || stalled.value
    || osd.scrub.value
  ) {
    return
  }

  if (observationPlaying && !holding && !document.hidden) {
    const native = hasNativePlayer ? nativePlaybackSnapshot(el) : undefined
    if (!hasNativePlayer || (native?.playing && native.foreground)) {
      observation?.motion(
        native ? hls.sourceTime(native.time) : position.value,
      )
    }
  }

  const first = playback.value?.viewing && viewingBaseline === undefined
  const advance
    = viewingBaseline !== undefined
      && position.value > viewingBaseline
      && !observedAdvance
  if (first || advance || Math.abs(el.currentTime - savedAt) >= SAVE_EVERY_S) {
    savedAt = el.currentTime
    viewingBaseline = position.value
    observedAdvance ||= advance
    save('checkpoint', diagnosticContext, undefined, 'playback')
  }
}

function withActivePlayback(handle: () => void) {
  if (leaving || restarting.value)
    return
  if (!room) {
    handle()
    return
  }
  const run = launch
  // The server can close the media session before the room update arrives.
  void room.confirmActive().then((active) => {
    if (active && run === launch && !leaving && !restarting.value)
      handle()
  })
}

// Код 2 — сеть (движок упал, поток оборвался), остальное — ошибка медиа.
// При перезапуске прежний поток обрывается намеренно
function onError() {
  const error = video.value?.error
  withActivePlayback(() => {
    clearTimeout(metadataTimer)
    diagnosticError(
      hasNativePlayer ? 'native' : 'media',
      undefined,
      error?.code === 1
        ? 'media_aborted'
        : error?.code === 2
          ? 'media_network'
          : error?.code === 3
            ? 'media_decode'
            : error?.code === 4
              ? 'media_source'
              : 'unknown',
      { ...diagnosticContext, session: playback.value?.sessionId },
    )
    if (error?.code === 2)
      recover('unknown')
    else
      void onMediaFailure({ mediaError: error?.code, detail: error?.message })
  })
}

function currentAudioCodec() {
  if (tracks.audioTrack.value?.codec)
    return tracks.audioTrack.value.codec
  const audio = playback.value?.media?.audio
  if (!audio?.length)
    return null
  const stream = playback.value?.audioStream
  return (
    (
      audio.find(track => track.index === stream)
      ?? audio.find(track => track.default)
      ?? audio[0]
    )?.codec ?? null
  )
}

/** Плеер не разобрал данные: повтор или ошибка — по `mediaFailureAction` */
async function onMediaFailure(failure: PlayerFailure) {
  const attempt = launch
  const seekAttempt = seekGeneration
  const time = phase.value === 'playing' ? position.value : startAt
  const fresh = await player.freshStats(time)

  if (
    attempt !== launch
    || seekAttempt !== seekGeneration
    || restarting.value
    || player.status.value === 'error'
    || Math.abs((phase.value === 'playing' ? position.value : startAt) - time) > 5
  ) {
    return
  }

  const badPieces = fresh?.badPieces ?? 0
  const cache = fresh?.file.playbackCache
  const verifiedToEnd
    = !!props.mediaFileId
      || (cache?.sampledAtSeconds === time
        && cache.verifiedToEnd
        && cache.contiguousEndOffset === fresh?.file.size)
  const allowDecodeFallback
    = phase.value !== 'playing'
      || verifiedToEnd
      || (audioSwitchedAt !== undefined
        && Date.now() - audioSwitchedAt <= AUDIO_SWITCH_GRACE_MS)
  if (
    player.fallbackAudioCodec(
      currentAudioCodec(),
      { ...failure, position: time },
      badPieces,
      allowDecodeFallback,
    )
  ) {
    relaunch()
    return
  }

  const { action, cause } = mediaFailureAction({
    badPieces,
    verifiedToEnd,
  })

  if (action === 'retry')
    recover(cause, failure)
  else failAt(cause, failure)
}

/** Ошибка экрана с позицией: сервер запишет, на какой секунде встало */
function failAt(kind: PlayerError | undefined, failure: PlayerFailure) {
  diagnostic(
    {
      event: 'playback.error',
      session: playback.value?.sessionId,
      outcome: 'failed',
      position: Math.max(0, position.value),
    },
    diagnosticContext,
    true,
  )
  player.fail(kind, { ...failure, position: position.value })
}

// Старые ТВ на обрыв прямого потока отвечают не ошибкой, а концом файла.
// Настоящий конец серии — переход к следующей или пауза с OSD и плашкой
function onEnded() {
  if (room)
    return
  const el = video.value

  if (restarting.value || !el)
    return

  if (awaitingPicture()) {
    failWithoutPicture()
    return
  }

  if (
    endedEarly(
      hls.sourceTime(el.currentTime),
      hls.sourceTime(el.duration),
      knownDuration.value,
    )
  ) {
    recover('unknown')
    return
  }

  if (
    !leaving
    && el.ended
    && (!hasNativePlayer || nativePlaybackSnapshot(el)?.ended)
  ) {
    observationPlaying = false
    observation?.end('completed')
  }

  ended.value = true
  position.value = Math.min(
    hls.sourceTime(el.currentTime),
    Number.isFinite(knownDuration.value) ? knownDuration.value : Infinity,
  )
  save('checkpoint', diagnosticContext, undefined, 'stop')

  if (upNext.value && playerSettings.value.autoNext && !upNextDismissed.value)
    void playNext('ended')
  else osd.show()
}

let pointer: { x: number, y: number } | undefined

function onPointer(event: MouseEvent) {
  if (event.type === 'click')
    resetBack()

  // Chromium может прислать mousemove после скрытия OSD без движения указки.
  // Такое событие не должно снова показать управление и перехватить следующий Back.
  if (event.type === 'mousemove') {
    const moved
      = !pointer || pointer.x !== event.screenX || pointer.y !== event.screenY

    pointer = { x: event.screenX, y: event.screenY }

    if (!moved)
      return
  }

  if (phase.value !== 'playing' || restarting.value || showsError.value) {
    return
  }

  // Клик по затемнённой паузе, как и клавиша, только возвращает OSD
  if (osd.dimmed.value) {
    osd.wake()
    return
  }

  osd.show()

  const target = event.target as Element | null

  if (
    event.type === 'click'
    && !panel.value
    && !target?.closest('[data-focusable]')
  ) {
    toggle()
  }
}

function onRoomVisibility() {
  const el = video.value
  room?.visibilityChanged(
    el && hasNativePlayer ? nativePlaybackSnapshot(el) : undefined,
  )
}

function onVisibility() {
  if (room) {
    onRoomVisibility()
    return
  }
  const el = video.value

  if (!document.hidden) {
    // Свернули до метаданных: на паузе они могли так и не прийти, и сцена с
    // лоадером осталась бы навсегда. Поток стартует заново, сторож его видит.
    // Пауза зрителя остаётся: её стережёт таймер метаданных
    if (
      el
      && phase.value === 'buffering'
      && !restarting.value
      && startPausedBy === 'hidden'
      && el.readyState < el.HAVE_METADATA
    ) {
      clearTimeout(metadataTimer)
      startPausedBy = null
      paused.value = false
      play()
    }

    return
  }

  observationPlaying = false
  observation?.suspend()
  cancelHold()
  onViewerAction()
  el?.pause()

  // На паузе `playing` не придёт: без этого после возврата осталась бы сцена
  // с лоадером. Метаданные уже есть — сразу пауза с OSD, нет — по ним
  if (phase.value === 'buffering' && !restarting.value) {
    startPausedBy ??= 'hidden'
    paused.value = true

    if (el && el.readyState >= el.HAVE_METADATA)
      showPaused()
  }
}

function startStats() {
  statsPollingSince.value = Date.now()
  player.pollStats(() => ({
    time: Math.max(0, phase.value === 'playing' ? position.value : startAt),
    intervalMs: phase.value === 'playing' && !stalled.value ? 2000 : 1000,
  }))
}

const qualityOptions = computed(() => [
  {
    id: 'watch',
    label: t('player.quality.watch', { quality: qualityChoice.value?.quality }),
    selected: false,
  },
  { id: 'sources', label: t('player.quality.sources'), selected: false },
  { id: 'back', label: t('player.back'), selected: false },
])
function chooseQuality(choice: string) {
  const pending = qualityChoice.value
  if (!pending || pending.run !== launch || leaving)
    return
  if (choice === 'watch') {
    consent.accept()
  }
  else if (choice === 'sources' && props.titleId) {
    diagnostic(
      {
        event: 'continuation.consent',
        outcome: 'sources',
        generation: pending.run,
      },
      diagnosticContext,
      true,
    )
    launch++
    leaving = true
    consent.cancel()
    player.close()
    void router.replace({
      path: `/title/${props.titleId}/sources`,
      query: { season: props.season, episode: props.episode },
    })
  }
  else {
    diagnostic(
      {
        event: 'continuation.consent',
        outcome: 'exit',
        generation: pending.run,
      },
      diagnosticContext,
      true,
    )
    exit()
  }
}

const initialRestart = viewingScope
  ? viewingRestartFor(viewingScope, props.restartRequest, historyEntry)
  : undefined
let openingRestart = initialRestart?.consumed ? undefined : initialRestart
let roomRestart
  = room?.host.value && viewingScope
    ? stageViewingRestart(viewingScope, historyEntry)
    : undefined
let startFromBeginning
  = !!openingRestart
    || (props.start === '0'
      && !props.restartRequest
      && initialRestart?.consumed !== true)

async function start() {
  resetBack()
  const run = ++launch

  phase.value = 'starting'
  // Каждый запуск и повтор заодно перезапрашивает тайтл, сорвавшийся вместе
  // с сервером: иначе сцена так и осталась бы без кадра и названия
  reloadArt()
  let continuation: Continuation | undefined
  if (props.automatic && props.titleId && props.season && props.episode) {
    const progress = await api.titles
      .getTitleProgress(props.titleId, {
        language: language.value,
        season: props.season,
        episode: props.episode,
      })
      .catch(() => undefined)
    continuation = progress?.continuation
  }
  if (run !== launch || leaving)
    return
  const fromBeginning = startFromBeginning && !returnedPlayback
  const startup = player.start(
    room
      ? { startPosition: room.snapshot.value.anchorPositionSec }
      : returnedPlayback
        ? { startPosition: returnedPlayback.position }
        : fromBeginning
          ? { startPosition: 0 }
          : undefined,
    room ? roomRestart : fromBeginning ? openingRestart : undefined,
  )
  startStats()
  const outcome = await startup
  if (outcome === 'ready') {
    startFromBeginning = false
    openingRestart = undefined
    roomRestart = undefined
  }

  if (run !== launch || leaving)
    return

  if (outcome === 'retry')
    recover()

  if (outcome !== 'ready') {
    if (outcome === 'error')
      player.stopStats()
    return
  }

  // Сервер не даёт позицию в самом начале и в хвосте файла: там с начала
  const from
    = returnedPlayback?.position
      ?? (fromBeginning ? 0 : (playback.value?.startPosition ?? 0))

  fromStart.value = from > 0
  diagnostic(
    {
      event: 'continuation.consent',
      outcome: props.automatic ? 'quality_checked' : 'manual',
      generation: run,
      baselineHeight:
        continuationBaseline(continuation, props.automatic?.current)?.video?.height ?? undefined,
      candidateHeight: playback.value?.media?.video?.height ?? undefined,
    },
    diagnosticContext,
  )
  const qualityCheck = props.automatic
    ? continuationQualityCheck(
        continuationBaseline(continuation, props.automatic.current),
        playback.value?.media?.video,
        props.mediaFileId
          ? { kind: 'library', mediaFileId: props.mediaFileId }
          : {
              kind: 'torrent',
              torrentId: props.torrentId!,
              fileIndex: Number(props.fileIndex),
            },
      )
    : { quality: null, outcome: 'manual' as const }
  diagnostic(
    {
      event: 'continuation.consent',
      outcome: qualityCheck.outcome,
      generation: run,
    },
    diagnosticContext,
  )
  if (
    !(await consent.confirm(qualityCheck.quality, run))
    || run !== launch
    || leaving
  ) {
    return
  }
  pendingVoiceNotice = playback.value?.preferenceMismatch?.length
    ? t('player.trackUnavailable')
    : playback.value?.preferenceMismatch === undefined
      && props.automatic
      && unconfirmedStudio(props.voice, playback.value)
      ? t('player.voiceUnconfirmed', { studio: props.voice })
      : ''
  void begin(from)
}

let detachNative: (() => void) | undefined

function onPageHide() {
  if (!observationHandoff)
    observation?.end('user_exit')
}

function observationPauseTick() {
  const el = video.value
  if (!observation || !el || leaving || restarting.value)
    return

  const native = hasNativePlayer ? nativePlaybackSnapshot(el) : undefined
  if (document.hidden || (native && !native.foreground)) {
    observationPlaying = false
    observation.suspend()
  }
  else if (el.paused && (!hasNativePlayer || native?.paused)) {
    observation.tickPaused()
  }
}

onMounted(() => {
  if (returnedPlayback) {
    void router.replace({
      path: router.currentRoute.value.path,
      query: router.currentRoute.value.query,
      state: { resumePlayback: null },
      force: true,
    })
  }
  if (hasNativePlayer && video.value)
    detachNative = attachNativeVideo(video.value)

  offKey = focus.onKey(onKey)
  clockTimer = setInterval(() => {
    now.value = new Date()
    watchProgress()
    observationPauseTick()
  }, 1000)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  room?.start()
  if (room?.host.value && watchTogetherInvitation.value)
    openPanel('room')
  void start()
})

onBeforeUnmount(() => {
  const exiting = leaving
  onPageHide()
  leaving = true
  stopDiagnosticMedia()
  playerSummary('unmounted')
  consent.cancel()
  if (!exiting)
    save('checkpoint', diagnosticContext, undefined, 'stop')
  offKey?.()
  clearInterval(clockTimer)
  clearTimeout(retryTimer)
  clearTimeout(retryHoldTimer)
  clearTimeout(metadataTimer)
  clearTimeout(roomErrorTimer)
  clearTimeout(holdTimer)
  launch++
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('pagehide', onPageHide)
  player.stopStats()

  // Без этого браузер держит соединение с потоком, и движок качает дальше под позицией
  const el = video.value

  hls.detach()

  if (el) {
    el.removeAttribute('src')
    el.load()
  }

  detachNative?.()
})
</script>

<template>
  <main
    ref="root"
    class="player"
    @mousemove="onPointer"
    @click.capture="resetBack"
    @click="onPointer"
  >
    <video
      ref="video"
      class="player__video"
      preload="auto"
      @loadedmetadata="onLoadedMetadata"
      @play="onPlay"
      @playing="onPlaying"
      @seeking="onSeeking"
      @seeked="onSeeked"
      @waiting="onWaiting"
      @pause="onPause"
      @timeupdate="onTimeUpdate"
      @error="onError"
      @ended="onEnded"
      @nativevisibilitychange="onRoomVisibility"
    />
    <div
      v-if="
        roomError
          || (room
            && (room.disconnected.value
              || room.needsGesture.value
              || room.snapshot.value.phase === 'preparing'))
      "
      class="player__room-status"
      :class="{
        'player__room-status--below-osd':
          phase === 'playing' && osd.visible.value && !panel,
      }"
      role="status"
    >
      <span>{{
        t(
          roomError
            ? "watchTogether.unavailable"
            : room?.disconnected.value
              ? "watchTogether.reconnect"
              : "watchTogether.preparing",
        )
      }}</span>
      <FocusSection v-if="room?.needsGesture.value" name="player-room-status">
        <ActionButton
          v-focusable
          icon="play"
          :label="t('title.watch')"
          @click="room.enablePlayback()"
        />
      </FocusSection>
    </div>

    <!--
      До первого кадра и при ошибке — одна сцена: фон и шапка не перерисовываются
      между фазами. В видео сцена уходит растворением
    -->
    <Transition name="player-stage" @after-leave="onStageGone">
      <PlayerStage
        v-if="showsStage"
        :style="instantLoader ? { '--loader-delay': '0ms' } : undefined"
        :title="stageTitle"
        :backdrop="art?.backdrop"
        :logo="art?.logo"
        :subtitle="artSubtitle"
      >
        <PlayerPrompt
          v-if="showsError"
          :title="promptError.title"
          :text="promptError.text"
          :busy="
            heldError && player.status.value === 'loading' ? 'retry' : undefined
          "
          :rejections="retryRejections"
          :actions="[
            {
              id: 'retry',
              label: t(addon ? 'resolve.toSources' : 'player.retry'),
            },
            { id: 'back', label: t('player.back') },
          ]"
          @choose="onPromptChoice"
        />

        <template v-else-if="showsLoader">
          <PlayerLamp
            :step="stageStep"
            :connected="
              isPeerCount(stageStats?.peers.connected)
                ? stageStats!.peers.connected
                : 0
            "
            :progress="stageProgress"
          />
          <PlayerBuffering :step="stageStep" :stats="stageStats" />
        </template>
      </PlayerStage>
    </Transition>

    <SourcesScreen
      v-if="panel === 'source' && titleId"
      :id="titleId"
      class="player__sources"
      :playing="{
        season,
        episode,
        library: isLibrary,
        mediaFileId,
        torrentId,
      }"
      :cycle-id="cycleId"
      :addon-opening="addons.opening.value"
      @select="switchSource"
      @addon="switchAddon"
      @known="switchKnown"
      @library="switchToLibrary"
      @back="closePanelFromScreen"
    />

    <template
      v-if="playback && phase === 'playing' && !restarting && !showsError"
    >
      <p v-if="stalled" class="player__stall" role="status">
        <span class="player__spinner" aria-hidden="true" />
        {{ t(`player.steps.${stalledStatus.step}`)
        }}<template v-if="stalledStatus.connected !== undefined">
          · {{ t("player.peers", stalledStatus.connected) }}
        </template>
      </p>

      <PlayerOsd
        :visible="osd.visible.value"
        :title="stageTitle"
        :subtitle="artSubtitle || playback.fileName"
        :position="position"
        :duration="knownDuration"
        :speed="room ? 1 : speed"
        :buffer-end="
          Number.isFinite(bufferSeconds) ? position + bufferSeconds : position
        "
        :scrub-target="osd.scrub.value?.target ?? null"
        :paused="paused"
        :stats="osdStats"
        :buffer-seconds="bufferSeconds"
        :cache-seconds="cacheSeconds"
        :verified-to-end="serverCache?.verifiedToEnd === true"
        :stalled="stalled"
        :now="now"
        :audio-label="tracks.audioLabel.value"
        :subtitles-label="subtitleSearchLabel"
        :from-start="!room && fromStart"
        :room-label="roomAction"
        :room-badge="room?.host.value ? room.pending.value.length : 0"
        :room-busy="openingRoom"
        :transport-locked="!!room && !room.host.value"
        :show-settings="!room"
        :fullscreen-available="fullscreen.supported.value"
        :fullscreen="fullscreen.active.value"
        :titled="
          !room
            && !!titleId
            && (!lacksSources()
              || art?.hasAddonStreams
              || hasLibraryVersions
              || knownTorrents.length > 0)
        "
        :series="!room && !!(titleId && season && episode)"
        :source-label="tracks.caption.value ?? ''"
        :has-next="!room && !!upNext"
        :skip-label="room ? undefined : skipLabel"
        @room="openRoom"
        @skip="skipCurrent"
        @toggle="toggle"
        @seek="seekTo($event * knownDuration, 'pointer')"
        @tracks="openPanel"
        @panel="openPanel"
        @next="playNext('OSD_next')"
        @from-start="playFromStart"
        @fullscreen="fullscreen.toggle"
      />

      <PlayerSkip
        v-if="!room && prompt === 'skip' && !osd.visible.value"
        :label="skipLabel!"
        @skip="skipCurrent"
      />
      <PlayerUpNext
        v-if="!room && prompt === 'upNext' && upNext"
        :code="episodeCode(upNext.season, upNext.episode)"
        :title="upNext.title"
        :still="upNext.still"
        :countdown="visibleUpNextCountdown"
        :elapsed="upNextElapsed"
        @play="playNext('pointer')"
        @cancel="dismissNext(activationTrigger())"
      />

      <WatchTogetherControls
        v-if="room && roomEntry && panel === 'room'"
        :controller="room"
        :entry="roomEntry"
        @leave="exit()"
        @close="closePanel"
      />

      <PlayerTracks
        v-if="panel === 'audio' || panel === 'subtitles'"
        ref="tracksPanel"
        :key="`${panel}:${playback?.sessionId ?? ''}`"
        :kind="panel"
        :options="trackOptions"
        :caption="tracks.caption.value"
        :offset-ms="tracks.subtitleOffset.value"
        :saving-offset="savingSubtitleOffset"
        :session-id="playback?.sessionId"
        :search="subtitleSearch"
        :removable="
          subtitleSearch?.canRemove && !!tracks.downloadedSubtitle.value
        "
        :subtitle-busy="subtitleBusy"
        @select="onTracksSelect"
        @offset="onSubtitleOffset"
        @apply="applySubtitleResult"
        @remove="removeDownloadedSubtitle"
        @search-closed="invalidateTrackSelection"
        @close="closePanelFromScreen"
      />
      <PlayerEpisodes
        v-else-if="panel === 'episodes' && titleId && season && episode"
        :title-id="titleId"
        :seasons="art?.seasons ?? []"
        :season="season"
        :episode="episode"
        :torrent-id="torrentId"
        :only-library-files="guestSession ? libraryFiles : undefined"
        @select="switchTo"
        @close="closePanelFromScreen"
      />
      <LibraryVersionPicker
        v-else-if="panel === 'versions' && librarySelection"
        :files="librarySelection.files"
        :current-id="librarySelection.currentId"
        @select="libraryPicker.select"
        @close="closeLibraryPicker"
      />
      <PlayerSettings
        v-else-if="panel === 'settings'"
        ref="settingsPanel"
        :speed="speed"
        :settings="playerSettings"
        :link="externalLink"
        @speed="speed = $event"
        @update="updatePlayerSettings"
        @close="closePanelFromScreen"
      />
    </template>

    <AppToast
      :message="addons.failed.value ? t('addons.videoUnavailable') : ''"
      @hide="addons.cancel"
    />

    <p
      v-if="phase === 'playing' && tracks.subtitleHtml.value"
      class="player__subtitles"
      :class="[
        `player__subtitles--${playerSettings.subtitleSize}`,
        `player__subtitles--${playerSettings.subtitleBackground}`,
        {
          'player__subtitles--lifted': osd.visible.value,
          'player__subtitles--higher':
            playerSettings.subtitlePosition === 'higher',
          'player__subtitles--dimmed':
            playerSettings.subtitleColor === 'dimmed',
        },
      ]"
    >
      <!-- Разметку реплики чистит subtitleHtml: остаются только i, b, u -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <span class="player__cue" v-html="tracks.subtitleHtml.value" />
    </p>

    <PlayerPauseScreen
      v-if="playback && phase === 'playing' && !showsError"
      :visible="osd.dimmed.value"
      :title="stageTitle"
      :logo="art?.logo"
      :subtitle="artSubtitle"
      :overview="episodeOverview || art?.overview || ''"
    />

    <FocusSection
      name="player-back"
      class="player__back-section"
      :class="{ 'player__back-section--visible': backVisible && !panel }"
      :edges="{
        down: room && !room.host.value ? 'player-buttons' : 'player-timeline',
      }"
      manual-scroll
    >
      <button
        v-focusable
        class="player__back"
        type="button"
        @click="backFromPlayer"
      >
        <AppIcon name="chevronLeft" />
        <span class="player__back-label">{{ t("common.back") }}</span>
      </button>
    </FocusSection>
  </main>
  <OptionsPanel
    v-if="qualityChoice"
    :title="t('player.quality.title')"
    :subtitle="t('player.quality.text')"
    :options="qualityOptions"
    @select="chooseQuality"
    @close="exit"
  />
  <AppToast :message="voiceNotice" @hide="voiceNotice = ''" />
</template>

<style scoped>
.player {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  background: #000000;
}

.player__room-status {
  position: absolute;
  top: var(--safe-y);
  left: 50%;
  z-index: 6;
  display: flex;
  align-items: center;
  transform: translateX(-50%);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-m);
  background: var(--color-glass);
  transition: top var(--motion-base) var(--motion-easing);
}

.player__room-status--below-osd {
  top: calc(var(--safe-y) + var(--u) * 144);
}

.player__room-status > * + * {
  margin-left: var(--space-3);
}

.player__room-status :deep(.action) {
  margin-right: 0;
}

.player__video {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #000000;
}

/* Нативный плеер Android TV рисует кадр под страницей. Сам <video> без
   источника WebView закрыл бы серым постером — он только принимает события */
:global(.native-video .player) {
  background: transparent;
}

:global(.native-video .player__video) {
  visibility: hidden;
}

/* Сцена растворяется над уже идущим видео: анимируется только её opacity,
   само видео не трогаем — на ТВ оно бывает отдельным аппаратным слоем */
.player-stage-leave-active {
  transition: opacity 400ms var(--motion-easing);
  pointer-events: none;
}

.player-stage-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .player-stage-leave-active {
    transition: none;
  }
}

/* Короткая подгрузка после перемотки плашкой не мелькает: видна через
   --loader-delay, как лоадеры; анимируется только opacity — transform центрирует */
.player__stall {
  opacity: 0;
  animation: player-stall-appear var(--motion-fast) var(--motion-easing) var(--loader-delay) forwards;
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  margin: 0;
  padding: calc(var(--u) * 14) calc(var(--u) * 28);
  border-radius: calc(var(--u) * 32);
  background: rgba(0, 0, 0, 0.6);
  font-size: var(--font-size-s);
  transform: translate(-50%, -50%);
}

@keyframes player-stall-appear {
  to {
    opacity: 1;
  }
}

.player__spinner {
  width: calc(var(--u) * 24);
  height: calc(var(--u) * 24);
  margin-right: calc(var(--u) * 14);
  border: calc(var(--u) * 4) solid var(--color-line);
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: player-spin 900ms linear infinite;
}

/* Источники — экран целиком поверх фильма, субтитров и кнопки «Назад» */
.player__sources {
  z-index: 10;
}

.player__subtitles {
  position: absolute;
  right: var(--safe-x);
  bottom: calc(var(--u) * 110);
  left: var(--safe-x);
  margin: 0;
  text-align: center;
  pointer-events: none;
  transition: transform var(--motion-base) var(--motion-easing);
}

/* С OSD реплика поднимается над таймлайном и кнопками */
.player__subtitles--lifted {
  transform: translateY(calc(var(--u) * -230));
}

.player__subtitles--higher {
  bottom: calc(var(--u) * 180);
}

.player__subtitles--dimmed .player__cue {
  color: var(--color-text-muted);
}

.player__cue {
  padding: calc(var(--u) * 4) calc(var(--u) * 16);
  border-radius: calc(var(--u) * 8);
  font-size: calc(var(--u) * 46);
  font-weight: 600;
  line-height: 1.45;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

/* Размер и подложка субтитров — из настроек профиля */
.player__subtitles--s .player__cue {
  font-size: calc(var(--u) * 38);
}

.player__subtitles--l .player__cue {
  font-size: calc(var(--u) * 58);
}

.player__subtitles--box .player__cue {
  background: rgba(0, 0, 0, 0.55);
}

.player__subtitles--shadow .player__cue {
  text-shadow:
    0 0 calc(var(--u) * 4) #000000,
    0 calc(var(--u) * 2) calc(var(--u) * 6) rgba(0, 0, 0, 0.9);
}

/* «Назад» появляется и прячется вместе с OSD */
.player__back-section {
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--motion-base) var(--motion-easing);
}

.player__back-section--visible {
  opacity: 1;
  pointer-events: auto;
}

.player__back {
  position: absolute;
  z-index: 5;
  top: var(--safe-y);
  left: calc(var(--u) * 28);
  display: flex;
  align-items: center;
  height: calc(var(--u) * 64);
  padding: 0 calc(var(--u) * 26) 0 calc(var(--u) * 18);
  border: 0;
  border-radius: calc(var(--u) * 32);
  background: var(--color-glass);
  color: var(--color-text);
  font: inherit;
  font-size: calc(var(--u) * 32);
}

.player__back:focus {
  --bump-scale: var(--focus-scale);

  background: var(--color-focus);
  color: var(--color-bg);
}

.player__back:focus {
  transform: scale(var(--bump-scale));
}

.player__back-label {
  margin-left: calc(var(--u) * 10);
  font-size: var(--font-size-s);
  font-weight: 600;
}

@keyframes player-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>

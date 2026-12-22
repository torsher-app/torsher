import type { TorrentStats } from '@torsher/api-client'
import { formatBitrate } from './sources.ts'

/**
 * Шаги экрана буферизации: `connecting` — движок ищет пиров,
 * `waitingPeers` — движок пока не нашёл участников,
 * `connectingPeers` — адреса найдены, соединений пока нет,
 * `buffering` — получаем данные или готовим уже скачанные.
 */
export type BufferingStep
  = | 'connecting'
    | 'connectingPeers'
    | 'waitingPeers'
    | 'buffering'
    | 'reconnecting'

/** Шаг на сцене подготовки: ещё повтор после сбоя и медленная раздача */
export type StageStep = BufferingStep | 'slow'

// Столько ищем пиров молча, дальше говорим, что ждём
export const WAITING_PEERS_AFTER_MS = 15_000
// Статистика молчит дольше — не отвечает сервер или движок
export const STATS_STALE_MS = 15_000
// Масштаб реакции декоративного света на пришедшие байты.
export const BUFFER_TARGET_BYTES = 16 * 1024 * 1024

export function bufferingStep(
  stats: Pick<
    TorrentStats,
    'activity' | 'peers' | 'downloadSpeed' | 'downloadSpeedMeasured' | 'file'
  > | null,
  waitedMs: number,
  statsFresh = true,
): BufferingStep {
  if (!statsFresh || (!stats && waitedMs >= STATS_STALE_MS))
    return 'reconnecting'

  if (!stats || stats.activity !== 'downloading')
    return 'connecting'

  if (
    (isPeerCount(stats.peers.connected) && stats.peers.connected > 0)
    || (stats.downloadSpeedMeasured !== false
      && Number.isFinite(stats.downloadSpeed)
      && stats.downloadSpeed > 0)
    || stats.file.playbackCache?.verifiedToEnd === true
  ) {
    return 'buffering'
  }

  if (waitedMs < WAITING_PEERS_AFTER_MS)
    return 'connecting'

  if (!isPeerCount(stats.peers.connected) || !isPeerCount(stats.peers.found))
    return 'connecting'

  return stats.peers.found > 0 ? 'connectingPeers' : 'waitingPeers'
}

/** Decorative lamp intensity from arriving bytes; never a media readiness percentage. */
export function bufferProgress(bufferedAhead: number, gained = 0) {
  const bytes = Math.max(bufferedAhead, gained)

  return Math.min(0.99, Math.max(0, bytes / BUFFER_TARGET_BYTES))
}

export type BackAction = 'closePanel' | 'hideOsd' | 'exit'

/** Back в два шага: сначала прячет то, что поверх видео, вторым нажатием выходит */
export function backAction(state: {
  panelOpen: boolean
  osdVisible: boolean
}): BackAction {
  if (state.panelOpen)
    return 'closePanel'

  return state.osdVisible ? 'hideOsd' : 'exit'
}

/** Перемотка при удержании ускоряется: чем дольше держат, тем крупнее шаг (секунд) */
export function seekStep(heldMs: number) {
  if (heldMs < 1000)
    return 10

  if (heldMs < 3000)
    return 30

  if (heldMs < 6000)
    return 60

  return 120
}

// Шаг при удержании — не чаще этого, сколько бы раз ТВ ни повторял нажатие
export const SCRUB_TICK_MS = 250
// Отдельные нажатия копятся и уходят в плеер одним переходом: торренту
// дешевле одна перемотка, чем пять
export const SCRUB_COMMIT_MS = 700

export interface Scrub {
  target: number
  direction: 1 | -1
  startedAt: number
  steppedAt: number
}

export function clampTime(time: number, duration: number) {
  const end = Number.isFinite(duration) && duration > 0 ? duration - 1 : time

  return Math.max(0, Math.min(time, end))
}

/** Нажатие ← или →: первый шаг от текущей позиции или от уже набранной цели */
export function pressScrub(
  scrub: Scrub | null,
  position: number,
  direction: 1 | -1,
  now: number,
  duration: number,
): Scrub {
  const from = scrub ? scrub.target : position
  const startedAt
    = scrub && scrub.direction === direction ? scrub.startedAt : now

  return {
    target: clampTime(from + direction * seekStep(0), duration),
    direction,
    startedAt,
    steppedAt: now,
  }
}

/** Повтор удерживаемой клавиши: шаг растёт со временем удержания */
export function holdScrub(scrub: Scrub, now: number, duration: number): Scrub {
  if (now - scrub.steppedAt < SCRUB_TICK_MS)
    return scrub

  return {
    ...scrub,
    target: clampTime(
      scrub.target + scrub.direction * seekStep(now - scrub.startedAt),
      duration,
    ),
    steppedAt: now,
  }
}

/** Capture a range snapshot before sampling the live native/HTML clock. */
export function playerBufferedSeconds(video: HTMLVideoElement | undefined) {
  if (!video)
    return Number.NaN
  const ranges = video.buffered
  const position = video.currentTime
  if (
    !Number.isFinite(position)
    || position < 0
    || !Number.isInteger(ranges.length)
    || ranges.length < 0
  ) {
    return Number.NaN
  }
  let endAtPosition: number | undefined
  for (let i = 0; i < ranges.length; i++) {
    const start = ranges.start(i)
    const end = ranges.end(i)
    if (
      !Number.isFinite(start)
      || !Number.isFinite(end)
      || start < 0
      || end < start
    ) {
      return Number.NaN
    }
    if (start <= position && end >= position)
      endAtPosition = Math.max(endAtPosition ?? end, end)
  }
  return endAtPosition === undefined ? 0 : endAtPosition - position
}

/** Only a fresh sample near the current playback position can describe its cache. */
export function playbackCacheAtPosition(input: {
  stats: TorrentStats | undefined
  position: number
  receivedAt: number
  now: number
  failed: boolean
}) {
  const cache = input.stats?.file.playbackCache
  const age = input.now - input.receivedAt
  if (
    !cache
    || input.failed
    || !Number.isFinite(age)
    || input.receivedAt <= 0
    || age < 0
    || age > STATS_STALE_MS
    || !Number.isFinite(input.position)
    || !Number.isFinite(cache.sampledAtSeconds)
    || input.position < cache.sampledAtSeconds - 1
    || input.position > cache.sampledAtSeconds + age / 1000 + 5
  ) {
    return null
  }
  return cache
}

/** Throughput bars are an estimate; a small cache lower bound proves no shortage. */
export type NetworkState
  = | { kind: 'done' }
    | { kind: 'signal', level: 0 | 1 | 2 | 3 | 4 | undefined, low: boolean }

export function networkState(input: {
  speed: number
  size: number
  duration: number
  verifiedToEnd?: boolean
  stalled?: boolean
  playerBufferSeconds?: number
  cacheSeconds?: number | null
}): NetworkState {
  const { speed, size, duration } = input
  if (input.verifiedToEnd)
    return { kind: 'done' }
  const bitrate
    = Number.isFinite(size)
      && size > 0
      && Number.isFinite(duration)
      && duration > 0
      ? size / duration
      : 0
  const speedKnown = Number.isFinite(speed) && speed >= 0
  const ratio = speedKnown && bitrate > 0 ? speed / bitrate : 0
  const level
    = ratio >= 2 ? 4 : ratio >= 1.3 ? 3 : ratio >= 1 ? 2 : ratio > 0 ? 1 : 0
  // Either measurement can rule out a torrent shortage. Small or unknown
  // cache lower bounds alone cannot establish one.
  const enoughPlayerBuffer
    = Number.isFinite(input.playerBufferSeconds)
      && input.playerBufferSeconds! >= 60
  const enoughCache
    = Number.isFinite(input.cacheSeconds) && input.cacheSeconds! >= 60
  return {
    kind: 'signal',
    level: speedKnown && bitrate > 0 ? level : undefined,
    low:
      !!input.stalled
      && speedKnown
      && bitrate > 0
      && ratio < 1
      && !enoughPlayerBuffer
      && !enoughCache,
  }
}

/** Окно, в котором фатальные ошибки медиа hls.js считаются одной серией */
export const MEDIA_ERROR_WINDOW_MS = 3000

/**
 * Что делать с фатальной ошибкой медиа hls.js, зная время прежних. Без
 * предела `recoverMediaError` на битом сегменте зацикливается: первая —
 * восстановление, вторая подряд — ещё и смена аудиокодека (лечит
 * несовпадение HE-AAC и AAC), третья подряд — отказ.
 */
export function mediaErrorAction(
  previous: number[],
  now: number,
): 'recover' | 'swapAndRecover' | 'fail' {
  const recent = previous.filter(
    at => now - at < MEDIA_ERROR_WINDOW_MS,
  ).length

  return recent === 0 ? 'recover' : recent === 1 ? 'swapAndRecover' : 'fail'
}

/**
 * Учитывать ли `currentTime` видео (`track`) и сохранять ли позицию (`save`).
 * При перезапуске дорожки hls.js отцепляется, и `currentTime` падает в 0: это
 * не просмотр, позиция остаётся прежней и не сохраняется, пока не пойдёт новый
 * поток. До первых кадров позицию не сохраняем: просмотра ещё не было.
 */
export function videoTimePolicy(state: {
  phase: 'starting' | 'buffering' | 'playing'
  restarting: boolean
}) {
  return {
    track: !state.restarting,
    save: !state.restarting && state.phase === 'playing',
  }
}

// Паузы перед повторами серии, секунд: дальше — последняя
const RETRY_DELAYS_S = [2, 5, 10, 20, 30]
// Столько с первого сбоя серии плеер повторяет сам: перекрывает худший
// перезапуск движка вместе с восстановлением раздач
export const RETRY_WINDOW_MS = 180_000
// Столько непрерывного воспроизведения — и прошлые сбои забыты
export const RETRY_RESET_MS = 60_000
// Поток стартовал на паузе: сторож выключен, и без метаданных за это время
// он считается сбоем
export const PAUSED_METADATA_MS = 20_000

/** Пауза перед повтором номер `attempt` (с нуля) */
export function retryDelay(attempt: number) {
  return RETRY_DELAYS_S[Math.min(attempt, RETRY_DELAYS_S.length - 1)]! * 1000
}

/** Бюджет повторов: серия сбоев с первого и число попыток в ней */
export interface RetryBudget {
  firstFailureAt: number | null
  attempts: number
}

export function freshBudget(): RetryBudget {
  return { firstFailureAt: null, attempts: 0 }
}

export function canRetry(budget: RetryBudget, now: number) {
  return (
    budget.firstFailureAt === null
    || now - budget.firstFailureAt < RETRY_WINDOW_MS
  )
}

/** Сбой: следующая попытка и пауза перед ней; `null` — бюджет исчерпан */
export function nextRetry(budget: RetryBudget, now: number) {
  if (!canRetry(budget, now))
    return null

  return {
    budget: {
      firstFailureAt: budget.firstFailureAt ?? now,
      attempts: budget.attempts + 1,
    },
    delayMs: retryDelay(budget.attempts),
  }
}

/**
 * Поток живой: видео хоть раз пошло, а плеер не перезапускает его, не ждёт
 * повтора и не показывает ошибку. Пауза или «играть» зрителя на таком потоке
 * начинают новую серию повторов; сбои на паузе считаются по обычным часам
 */
export function streamLive(state: {
  phase: 'starting' | 'buffering' | 'playing'
  restarting: boolean
  failed: boolean
}) {
  return state.phase === 'playing' && !state.restarting && !state.failed
}

/** `playingSince` — с какого момента `currentTime` растёт без остановки */
export function settleBudget(
  budget: RetryBudget,
  playingSince: number | null,
  now: number,
) {
  return playingSince !== null && now - playingSince >= RETRY_RESET_MS
    ? freshBudget()
    : budget
}

// Столько данных впереди у движка значат, что стоит не раздача, а конвейер
const AHEAD_ENOUGH_S = 30
const STUCK_WITH_DATA_MS = 20_000
// Столько стоим при живых пирах, прежде чем начать поток заново
const STUCK_WITH_PEERS_MS = 120_000

/**
 * Сторож прогресса, раз в секунду, пока плеер хочет играть. `retry` — сбой
 * на нашей стороне, поток начинается заново; `wait` — ждём (пиров нет или
 * ещё рано судить); `slow` — пиры есть, но раздача не успевает, а повторы
 * кончились: ждём дальше с честной подписью, это не ошибка.
 */
export function stallAction(input: {
  now: number
  /** Когда статистика движка пришла в последний раз */
  statsAt: number
  /** Подключённые пиры; `null` — статистики ещё не было */
  peers: number | null
  /** Секунд видео впереди позиции, скачанных движком подряд */
  aheadSeconds: number
  /** Сколько `currentTime` не растёт */
  stuckMs: number
  /** Сколько пиры подключены без перерыва */
  peersMs: number
  budgetLeft: boolean
}): 'ok' | 'wait' | 'retry' | 'slow' {
  const { now, statsAt, peers, aheadSeconds, stuckMs, peersMs, budgetLeft }
    = input

  // Молчит только статистика, а видео идёт — просмотр не трогаем
  if (now - statsAt > STATS_STALE_MS) {
    if (stuckMs >= STUCK_WITH_DATA_MS)
      return 'retry'

    return stuckMs > 0 ? 'wait' : 'ok'
  }

  // Данные есть, а видео стоит — даже без пиров: файл мог скачаться целиком
  if (aheadSeconds >= AHEAD_ENOUGH_S && stuckMs >= STUCK_WITH_DATA_MS)
    return 'retry'

  if (!peers)
    return 'wait'

  // Пиры только что подключились после простоя: даём им то же время
  if (Math.min(stuckMs, peersMs) >= STUCK_WITH_PEERS_MS)
    return budgetLeft ? 'retry' : 'slow'

  return stuckMs > 0 ? 'wait' : 'ok'
}

/**
 * Что делать со сбоем запуска: `retry` — сбой сети, сервера или движка,
 * который пройдёт сам; `fail` — причина не наша (нет входа, раздачи,
 * метаданных, места), повтор даст то же.
 */
export function startErrorAction(error: {
  /** HTTP-статус; `undefined` — ответа не было */
  status: number | undefined
  /** Имя ошибки без ответа: `TypeError` — сеть, `TimeoutError` — таймаут */
  name?: string
  /** `kind` ответа 503 */
  engineKind?: string
}): 'retry' | 'fail' {
  const { status, name, engineKind } = error

  if (status === 503)
    return engineKind === 'not_installed' ? 'fail' : 'retry'

  if (status === 502 || status === 504)
    return 'retry'

  if (status !== undefined)
    return 'fail'

  return name === 'TypeError' || name === 'TimeoutError' ? 'retry' : 'fail'
}

/**
 * Returns the audio codec to exclude from `device.audio` when direct playback
 * fails native decoding and can fall back to HLS transcoding to AAC.
 */
export function directAudioFallbackCodec(input: {
  mode: 'direct' | 'hls' | null | undefined
  reasons: readonly string[] | undefined
  mediaError: number | undefined
  audioCodec: string | null | undefined
  deviceAudio: readonly string[] | undefined
  deviceHls: boolean
  badPieces: number
  allowDecodeFallback?: boolean
}): string | null {
  if (
    input.mode !== 'direct'
    || (input.mediaError !== 3 && input.mediaError !== 4)
    || (input.mediaError === 3 && input.allowDecodeFallback === false)
    || input.badPieces !== 0
    || !input.deviceHls
    || input.reasons?.includes('ToolsMissing')
    || input.reasons?.includes('HlsNotSupported')
  ) {
    return null
  }

  const codec = input.audioCodec?.trim().toLowerCase()
  if (!codec || codec === 'aac' || !input.deviceAudio?.includes(codec))
    return null

  return codec
}

/**
 * Что делать с ошибкой медиа (`<video>` не сеть, разбор сегментов hls.js).
 * Поток раздачи отдаёт байты до проверки хэша, и плеер мог разобрать мусор:
 * данные у позиции ещё не проверены или раздача присылала битые куски —
 * повтор (кусок докачается и пройдёт проверку, битый — скачается заново).
 * Ошибка на проверенных данных целой раздачи — плеер не открывает сам файл.
 */
export function mediaFailureAction(stats: {
  badPieces: number
  /** Library source, or hash-verified bytes through EOF from an indexed anchor. */
  verifiedToEnd: boolean
}): { action: 'retry' | 'fail', cause: 'corrupt' | 'unsupported' } {
  const cause = stats.badPieces > 0 ? 'corrupt' : 'unsupported'
  return {
    action: stats.badPieces > 0 || !stats.verifiedToEnd ? 'retry' : 'fail',
    cause,
  }
}

/**
 * Ключ текста ошибки экрана. Про ffmpeg — только когда сервер не смог
 * перекодировать (`ToolsMissing`): прямой поток плеер должен был открыть сам,
 * и его ошибка — нечитаемый файл
 */
export function errorKeyOf(input: {
  error: string | undefined
  engineKind?: string
  storageKind?: string
  /** Причины решения сервера из `POST /playback` */
  reasons?: string[]
}) {
  const { error } = input

  if (error === 'guestTranscodeBusy')
    return 'guest.transcodeBusy'

  if (error === 'engine')
    return `player.errors.engine.${input.engineKind ?? 'starting'}`

  if (error === 'storage')
    return `player.errors.storage.${input.storageKind ?? 'no_space'}`

  if (error === 'unsupported' && !input.reasons?.includes('ToolsMissing'))
    return 'player.errors.unreadable'

  return `player.errors.${error ?? 'unknown'}`
}

/**
 * Конец файла раньше времени: так старые ТВ отвечают на обрыв прямого потока.
 * Длительность — текущая у видео, если он её знает: она могла уточниться
 * после `loadedmetadata`.
 */
export function endedEarly(
  currentTime: number,
  mediaDuration: number,
  knownDuration: number,
) {
  const total = Number.isFinite(mediaDuration) ? mediaDuration : knownDuration

  return Number.isFinite(total) && currentTime < total - 2
}

function pad(value: number) {
  return value < 10 ? `0${value}` : String(value)
}

/** «1:02:03» или «18:44» */
export function formatDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/**
 * Время на часах: «18:21». `Intl.DateTimeFormat` — только если ТВ знает локаль:
 * данные ICU на старых ТВ не проверены, иначе 24-часовой формат.
 */
// Пауза без нажатий дольше этого гасит OSD и затемняет кадр (у Netflix — около 10 с)
export const PAUSE_DIM_MS = 10_000

/** Затемнять можно только паузу зрителя: не перезапуск, не панель, не ошибку */
export function canDimPause(state: {
  phase: string
  paused: boolean
  restarting: boolean
  panelOpen: boolean
  error: boolean
}) {
  return (
    state.phase === 'playing'
    && state.paused
    && !state.restarting
    && !state.panelOpen
    && !state.error
  )
}

export function formatClock(date: Date, locale: string) {
  const tag = locale.replace('_', '-')

  if (
    typeof Intl !== 'undefined'
    && Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0
  ) {
    return new Intl.DateTimeFormat(tag, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Время окончания: остаток в media seconds переводим в wall-clock. */
export function endsAt(now: Date, remainingSeconds: number, playbackRate = 1) {
  const rate
    = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1
  return new Date(
    now.getTime() + (Math.max(0, remainingSeconds) / rate) * 1000,
  )
}

/** Мегабайты в секунду с одним знаком: «2,4»; без данных локали — точка */
export function formatSpeed(bytesPerSecond: number, locale: string) {
  return formatOneDecimal(bytesPerSecond / (1024 * 1024), locale)
}

export function isPeerCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** Десятичные Мбит/с для OSD, с тем же округлением, что у битрейта источника. */
export function formatMegabits(bytesPerSecond: number, locale: string) {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond < 0)
    return '—'
  if (bytesPerSecond > 0 && bytesPerSecond < 6250)
    return `<${formatBitrate(0.1, locale)}`
  return formatBitrate((bytesPerSecond * 8) / 1_000_000, locale)
}

/** Гигабайты с одним знаком: «2,1»; единицу добавляет строка i18n */
export function formatGigabytes(bytes: number, locale: string) {
  return formatOneDecimal(bytes / 1024 ** 3, locale)
}

// Chromium 68 не знает `style: 'unit'`, поэтому только число
function formatOneDecimal(value: number, locale: string) {
  const tag = locale.replace('_', '-')

  if (
    typeof Intl !== 'undefined'
    && Intl.NumberFormat.supportedLocalesOf([tag]).length > 0
  ) {
    return new Intl.NumberFormat(tag, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value)
  }

  return value.toFixed(1)
}

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

// Плашка «Следующая серия» — за столько секунд до конца серии
export const UP_NEXT_SECONDS = 30
export const UP_NEXT_SHOW_SECONDS = 60

/**
 * Показывать ли плашку «Следующая серия»: следующая есть, зритель её не
 * отменил, а до конца ≤ 60 с или видео кончилось. Перемотка назад прячет её
 * сама, без отмены.
 */
export function upNextVisible(input: {
  available: boolean
  dismissed: boolean
  ended: boolean
  remaining: number
  credits?: boolean
}) {
  if (!input.available || input.dismissed)
    return false

  return (
    input.ended || !!input.credits || input.remaining <= UP_NEXT_SHOW_SECONDS
  )
}

/** У карточки следующей серии приоритет над контекстной кнопкой пропуска. */
export function playerPrompt(showsUpNext: boolean, showsSkip: boolean) {
  if (showsUpNext)
    return 'upNext'

  return showsSkip ? 'skip' : null
}

/** Секунды отсчёта до следующей серии — остаток до конца, целыми вверх */
export function countdownOf(remaining: number) {
  return Number.isFinite(remaining) ? Math.max(0, Math.ceil(remaining)) : 0
}

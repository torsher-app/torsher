import type { ExternalListLastResult } from '../dto/externalLists.ts'
import type {
  HttpAddonErrorKind,
  HttpAddonSelections,
} from '../dto/httpAddons.ts'
import type { AddonManifest } from '../services/addons/manifest.ts'
import type { PendingViewingGroup } from '../services/transfer/formats.ts'
import type { HistoryImportCounts } from '../services/transfer/personalSpace.ts'
import type { ImportUndoJournal } from '../services/transfer/undoJournal.ts'
import type { StorageMoveRecovery } from '../services/storage/moveIntent.ts'
import type { VideoClass, VoiceType } from '@torsher/release-parser'
import type { SavedTrackPreferences } from '../services/media/trackPreferences.ts'
import type { AnalysisData } from '../services/segments/model.ts'
import type { TorznabCaps } from '../services/torznab/caps.ts'
import type { MediaInfo } from '../services/media/probe.ts'
import { randomUUID } from 'node:crypto'
import { isNotNull, isNull, sql } from 'drizzle-orm'
import {
  blob,
  check,
  customType,
  foreignKey,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  // Логин и имя в панели сразу: хранится как введено, сравнивается через
  // utils/username без учёта регистра
  username: text('username').notNull(),
  // Хеш пишется только через utils/password — схема ничего не хеширует сама
  passwordHash: text('password_hash').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  isBanned: integer('is_banned', { mode: 'boolean' }).notNull().default(false),
  isDeleted: integer('is_deleted', { mode: 'boolean' })
    .notNull()
    .default(false),
  // Входит в токены сессии: смена пароля или имени пользователя и сброс увеличивают её,
  // и все выданные раньше токены перестают приниматься
  sessionVersion: integer('session_version').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
})

export type User = typeof users.$inferSelect

// Ответы внешних источников метаданных как есть: маппинг в DTO меняется
// без сброса кэша. Протухшие записи отдают, когда источник недоступен, но не дольше
// предела хранения (services/tmdb/cache.ts): старше него запись удаляется
export const metaCache = sqliteTable(
  'meta_cache',
  {
    key: text('key').primaryKey(),
    json: text('json').notNull(),
    fetchedAt: integer('fetched_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [index('meta_cache_fetched_at_idx').on(table.fetchedAt)],
)

// IMDb ID тайтла TMDB: в списках TMDB его нет, а оценки ищутся по нему.
// `imdb_id` null — у TMDB его нет, повторно до срока не спрашиваем. Это данные
// TMDB: хранятся не дольше их предела
export const titleExternalIds = sqliteTable(
  'title_external_ids',
  {
    type: text('type', { enum: ['movie', 'tv'] }).notNull(),
    tmdbId: integer('tmdb_id').notNull(),
    imdbId: text('imdb_id'),
    fetchedAt: integer('fetched_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [
    primaryKey({ columns: [table.type, table.tmdbId] }),
    index('title_external_ids_fetched_at_idx').on(table.fetchedAt),
  ],
)

export const profileColors = [
  'violet',
  'green',
  'orange',
  'blue',
  'rose',
  'teal',
  'amber',
  'slate',
] as const
export const profileLanguages = ['ru_RU', 'en_US', 'zh_CN'] as const
// Сервисы, чьи оценки видны на постерах витрины; своя оценка видна всегда
export const posterRatingSources = ['tmdb', 'imdb'] as const

export type PosterRatingSource = (typeof posterRatingSources)[number]

// Набор сервисов в тексте через запятую: столбец остаётся текстовым, и смена
// формата не требует пересоздавать таблицу. Пустая строка — ни одного
const posterRatingSet = customType<{
  data: PosterRatingSource[]
  driverData: string
}>({
  dataType: () => 'text',
  // Без повторов и в порядке поставщиков, как бы ни прислал клиент
  toDriver: value =>
    posterRatingSources.filter(source => value.includes(source)).join(','),
  fromDriver: value =>
    posterRatingSources.filter(source => value.split(',').includes(source)),
})

export const subtitleSizes = ['s', 'm', 'l'] as const
export const subtitleBackgrounds = ['none', 'shadow', 'box'] as const
export const subtitlePositions = ['default', 'higher'] as const
export const subtitleColors = ['default', 'dimmed'] as const

/** Настройки плеера профиля; чего нет в записи — умолчания сервиса профилей */
export interface PlayerSettings {
  /** Следующая серия запускается сама после отсчёта */
  autoNext: boolean
  subtitleSize: (typeof subtitleSizes)[number]
  subtitleBackground: (typeof subtitleBackgrounds)[number]
  subtitlePosition: (typeof subtitlePositions)[number]
  subtitleColor: (typeof subtitleColors)[number]
}

// Профиль смотрящего: свой прогресс, язык витрины и ограничения. Профиль по
// умолчанию — первый по `position`, его получают сессия владельца и ТВ,
// на котором профиль ещё не выбран
export const profiles = sqliteTable('profiles', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  name: text('name').notNull(),
  color: text('color', { enum: profileColors }).notNull(),
  // null — язык устройства
  language: text('language', { enum: profileLanguages }),
  // Хеш PIN — тем же argon2id, что и пароль (utils/password)
  pinHash: text('pin_hash'),
  // Возраст, с которого тайтлы скрываются на витрине; null — без ограничений
  ageLimit: integer('age_limit'),
  // Значение по умолчанию ставит приложение: сменить DEFAULT в SQLite можно
  // только пересозданием таблицы, а её удаление в транзакции миграций каскадом
  // стёрло бы прогресс и списки профилей
  posterRatings: posterRatingSet('poster_rating')
    .notNull()
    .$defaultFn(() => ['tmdb']),
  player: text('player', { mode: 'json' }).$type<Partial<PlayerSettings>>(),
  position: integer('position').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export type Profile = typeof profiles.$inferSelect

export const subtitleOffsets = sqliteTable(
  'subtitle_offsets',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    sourceRevision: text('source_revision').notNull(),
    trackKey: text('track_key').notNull(),
    offsetMs: integer('offset_ms').notNull(),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.sourceRevision, table.trackKey],
    }),
    check(
      'subtitle_offsets_range',
      sql`${table.offsetMs} BETWEEN -30000 AND 30000`,
    ),
  ],
)

export const deviceTypes = ['tv', 'browser', 'other'] as const

export type DeviceType = (typeof deviceTypes)[number]

// Устройство, подключённое по коду. Токен — случайная строка в httpOnly cookie,
// в базе только её SHA-256; удаление строки отзывает токен
export const devices = sqliteTable('devices', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  name: text('name').notNull(),
  type: text('type', { enum: deviceTypes }).notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  purpose: text('purpose', { enum: ['viewer', 'jellyfin'] })
    .notNull()
    .default('viewer'),
  ownerSessionVersion: integer('owner_session_version'),
  // null — профиль на устройстве ещё не выбран
  profileId: text('profile_id').references(() => profiles.id, {
    onDelete: 'set null',
  }),
  lastIp: text('last_ip'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp_ms' }),
  // Последний запрос потока: по нему панель показывает «Смотрит сейчас»
  lastStreamAt: integer('last_stream_at', { mode: 'timestamp_ms' }),
})

export type Device = typeof devices.$inferSelect

// `pending` — код на экране, `approved` — владелец подтвердил, устройство ещё
// не забрало токен, `claimed` — токен выдан, секрет больше не действует
export const pairingStates = ['pending', 'approved', 'claimed'] as const

// Подключение устройства по коду. Секрет знает только устройство (в базе —
// SHA-256), код вводит владелец в панели
export const devicePairings = sqliteTable(
  'device_pairings',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    secretHash: text('secret_hash').notNull().unique(),
    code: text('code').notNull(),
    state: text('state', { enum: pairingStates }).notNull(),
    type: text('type', { enum: deviceTypes }).notNull(),
    // Имя, которое дал владелец при подтверждении
    name: text('name'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    approvedBy: text('approved_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [index('device_pairings_code_idx').on(table.code)],
)

export type DevicePairing = typeof devicePairings.$inferSelect

export const indexerManagerKinds = ['prowlarr', 'jackett'] as const

export type IndexerManagerKind = (typeof indexerManagerKinds)[number]

// Менеджер индексаторов, из которого импортированы Torznab-индексаторы.
// Ключ хранится только шифртекстом (services/secrets)
export const indexerManagers = sqliteTable(
  'indexer_managers',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    kind: text('kind', { enum: indexerManagerKinds }).notNull(),
    url: text('url').notNull(),
    browserUrl: text('browser_url'),
    importNewznab: integer('import_newznab', { mode: 'boolean' })
      .notNull()
      .default(false),
    newznabLanAddresses: text('newznab_lan_addresses', { mode: 'json' }).$type<
      string[]
    >(),
    apiKey: text('api_key').notNull(),
    syncedAt: integer('synced_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    uniqueIndex('indexer_managers_kind_url_idx').on(table.kind, table.url),
  ],
)

export type IndexerManager = typeof indexerManagers.$inferSelect

export const indexerCheckStatuses = [
  'ok',
  'auth',
  'timeout',
  'unreachable',
  'bad_response',
  'remote',
] as const

export type IndexerCheckStatus = (typeof indexerCheckStatuses)[number]
export const indexerPrivacyValues = [
  'public',
  'semi_private',
  'private',
] as const
export const seedCriteriaModes = ['or', 'and'] as const
export const startAnnounceStates = [
  'not_sent',
  'attempted',
  'accepted',
] as const

export interface SeedObligationRequirement {
  origin: 'source' | 'tracker'
  mode: 'or' | 'and'
  ratio: number | null
  minutes: number | null
  unknown?: boolean
}

export const indexerProtocols = ['torznab', 'newznab'] as const
export type IndexerProtocol = (typeof indexerProtocols)[number]

export interface NewznabOriginApproval {
  origin: string
  lanAddresses: string[]
}

export const indexers = sqliteTable(
  'indexers',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    name: text('name').notNull(),
    protocol: text('protocol', { enum: indexerProtocols })
      .notNull()
      .default('torznab'),
    lanAddresses: text('lan_addresses', { mode: 'json' }).$type<string[]>(),
    downloadOrigins: text('download_origins', { mode: 'json' }).$type<
      NewznabOriginApproval[]
    >(),
    // Адрес Torznab без завершающего `/api` (services/torznab)
    url: text('url').notNull(),
    // Шифртекст; null — индексатор без ключа
    apiKey: text('api_key'),
    // Шифртекст заголовка Cookie; только для origin этого Torznab
    sessionCookie: text('session_cookie'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    knownPrivacy: text('known_privacy', { enum: indexerPrivacyValues }),
    isPrivate: integer('is_private', { mode: 'boolean' })
      .notNull()
      .default(false),
    allowAutomation: integer('allow_automation', { mode: 'boolean' })
      .notNull()
      .default(true),
    minSeedRatio: real('min_seed_ratio'),
    minSeedTimeMinutes: integer('min_seed_time_minutes'),
    seedCriteriaMode: text('seed_criteria_mode', { enum: seedCriteriaModes }),
    policyCustomized: integer('policy_customized', { mode: 'boolean' })
      .notNull()
      .default(false),
    managerId: text('manager_id').references(() => indexerManagers.id, {
      onDelete: 'set null',
    }),
    externalId: text('external_id'),
    // Менеджер больше не отдаёт этот индексатор; молча не удаляем
    missing: integer('missing', { mode: 'boolean' }).notNull().default(false),
    // Разобранный ответ `t=caps` (TorznabCaps) как JSON
    caps: text('caps', { mode: 'json' }).$type<TorznabCaps>(),
    checkStatus: text('check_status', { enum: indexerCheckStatuses }),
    checkedAt: integer('checked_at', { mode: 'timestamp_ms' }),
    // Общая пауза поиска после ошибки. Срок, заданный самим источником,
    // хранится также отдельно, чтобы его учитывало ручное обновление.
    backoffUntil: integer('backoff_until', { mode: 'timestamp_ms' }),
    retryAfterUntil: integer('retry_after_until', { mode: 'timestamp_ms' }),
    failureCount: integer('failure_count').notNull().default(0),
    // Первая ошибка серии подряд: по ней «Требует внимания» видит индексатор,
    // который не отвечает фону часами
    backoffSince: integer('backoff_since', { mode: 'timestamp_ms' }),
    // Лента новых раздач: что сказал Prowlarr (`supportsRss`), null — не
    // знаем и пробуем. Позиция, до которой лента уже прочитана, время
    // последнего чтения и пустые или негодные ответы подряд
    supportsRss: integer('supports_rss', { mode: 'boolean' }),
    rssCursor: text('rss_cursor', { mode: 'json' }).$type<FeedCursor>(),
    rssCheckedAt: integer('rss_checked_at', { mode: 'timestamp_ms' }),
    rssFailures: integer('rss_failures').notNull().default(0),
    // Приоритет из Prowlarr: меньше — раньше
    priority: integer('priority'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    uniqueIndex('indexers_manager_external_idx').on(
      table.managerId,
      table.externalId,
    ),
  ],
)

export type Indexer = typeof indexers.$inferSelect

export const httpAddons = sqliteTable('http_addons', {
  id: text('id').primaryKey(),
  origin: text('origin').notNull(),
  encryptedUrl: text('encrypted_url').notNull(),
  manifest: text('manifest', { mode: 'json' }).$type<AddonManifest>().notNull(),
  selections: text('selections', { mode: 'json' })
    .$type<HttpAddonSelections>()
    .notNull(),
  lanAddresses: text('lan_addresses', { mode: 'json' })
    .$type<string[]>()
    .notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull(),
  revision: text('revision').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  checkedAt: integer('checked_at', { mode: 'timestamp_ms' }).notNull(),
  checkError: text('check_error').$type<HttpAddonErrorKind>(),
})

export type HttpAddon = typeof httpAddons.$inferSelect

/** Самая свежая позиция прочитанной ленты индексатора */
export interface FeedCursor {
  guid?: string
  detailsUrl?: string
  infoHash?: string
  /** ISO */
  publishedAt?: string
}

export const torrentSources = ['magnet', 'file'] as const
// `resolving` — ждём метаданные magnet от пиров, `failed` — не дождались
export const torrentStatuses = ['resolving', 'ready', 'failed'] as const
export const torrentErrors = ['timeout', 'rejected', 'failed'] as const
// Откуда раздача: `search` — «Источники» и «Скачать» в карточке, `manual` —
// magnet или `.torrent` в панели, `follow` — автоматика «Следить»
export const torrentOrigins = ['search', 'manual', 'follow'] as const
// `cache` — просмотренное, вытесняется по давности; `keep` — «Оставить»
export const torrentRetentions = ['cache', 'keep'] as const
// Кто поставил паузу: владелец или сервер, когда кончилось место
export const torrentPauseReasons = ['user', 'storage'] as const
// Правило раздачи после скачивания: всегда, до рейтинга, сколько-то времени, не раздавать
export const seedModes = ['always', 'ratio', 'time', 'never'] as const
export interface SeedRule {
  mode: (typeof seedModes)[number]
  // Рейтинг: отдано, делённое на размер выбранного
  ratio?: number
  minutes?: number
}
// Распознавание раздачи без тайтла (добавленной в панели) по имени:
// `matched` — узнали сами, `unsure` — похоже на `match_suggestion`, ждём
// подтверждения, `unmatched` — не узнали, `ignored` — владелец сказал «не
// фильм и не сериал», `user` — тайтл выбрал владелец
export const torrentMatchStatuses = [
  'matched',
  'unsure',
  'unmatched',
  'ignored',
  'user',
] as const

export interface TorrentFileEntry {
  path: string
  size: number
  // Файл-выравнивание между файлами раздачи: в списке не показывается,
  // но держит индексы и смещения файлов такими же, как в движке
  padding: boolean
}

/** Соответствие одной серии по подтверждённой владельцем схеме абсолютной нумерации. */
export interface AnimeEpisodeProof {
  titleId: string
  absolute: number
  season: number
  episode: number
  tmdbEpisodeId: number
  revision: string
}

/** Привязка строго к этому infohash, даже если исходное слежение удалено. */
export interface AnimeTorrentBinding extends AnimeEpisodeProof {
  followId: string
  listingTitle: string
  fileIndex: number | null
  /** Запрос мог изменить состояние движка без подтверждения в SQLite. */
  selectionPending?: true
}

export const torrents = sqliteTable('torrents', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  infoHash: text('info_hash').notNull().unique(),
  name: text('name').notNull(),
  source: text('source', { enum: torrentSources }).notNull(),
  // magnet хранится, чтобы дождаться метаданных и после перезапуска сервера
  magnet: text('magnet'),
  // Сам `.torrent`: по нему раздача заново добавляется в движок, если тот её забыл
  torrentFile: blob('torrent_file', { mode: 'buffer' }),
  sourceIndexerId: text('source_indexer_id'),
  sourceIndexerName: text('source_indexer_name'),
  primaryTrackerHost: text('primary_tracker_host'),
  trackerFingerprint: text('tracker_fingerprint'),
  isPrivate: integer('is_private', { mode: 'boolean' })
    .notNull()
    .default(false),
  fullDownload: integer('full_download', { mode: 'boolean' })
    .notNull()
    .default(false),
  seedObligations: text('seed_obligations', { mode: 'json' }).$type<
    SeedObligationRequirement[]
  >(),
  verifiedComplete: integer('verified_complete', { mode: 'boolean' })
    .notNull()
    .default(false),
  startAnnounceState: text('start_announce_state', {
    enum: startAnnounceStates,
  }),
  leftZeroAccepted: integer('left_zero_accepted', { mode: 'boolean' })
    .notNull()
    .default(false),
  seededSeconds: integer('seeded_seconds').notNull().default(0),
  trackerErrorCode: text('tracker_error_code'),
  files: text('files', { mode: 'json' }).$type<TorrentFileEntry[]>(),
  pieceLength: integer('piece_length'),
  status: text('status', { enum: torrentStatuses }).notNull(),
  error: text('error', { enum: torrentErrors }),
  // Раздача добавлена в движок (её начинали смотреть): удалить её можно,
  // только когда движок доступен, иначе он продолжит её качать
  inEngine: integer('in_engine', { mode: 'boolean' }).notNull().default(false),
  // Каталожный ID тайтла (`tmdb:tv:1396`), если раздачу выбрали из карточки
  titleId: text('title_id'),
  // Распознавание по имени; null — раздачу выбрали из карточки или ещё не
  // распознавали
  matchStatus: text('match_status', { enum: torrentMatchStatuses }),
  matchSuggestion: text('match_suggestion'),
  animeBinding: text('anime_binding', {
    mode: 'json',
  }).$type<AnimeTorrentBinding>(),
  retention: text('retention', { enum: torrentRetentions })
    .notNull()
    .default('cache'),
  origin: text('origin', { enum: torrentOrigins }).notNull().default('search'),
  // Файлы, которые качаются целиком; остальные — только то, что читает поток
  selectedFiles: text('selected_files', { mode: 'json' }).$type<number[]>(),
  // Файлы выбора, которые владелец поднял вперёд порядка закачки
  firstFiles: text('first_files', { mode: 'json' }).$type<number[]>(),
  // Файлы низкого приоритета — после среднего уровня
  lowFiles: text('low_files', { mode: 'json' }).$type<number[]>(),
  pauseReason: text('pause_reason', { enum: torrentPauseReasons }),
  // Своё правило раздачи закреплённой загрузки; null — как в настройках
  seedRule: text('seed_rule', { mode: 'json' }).$type<SeedRule>(),
  // Когда выбор докачался: отсюда считается «раздавать N часов»
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
  // Каталог файлов раздачи; null — каталог загрузок из окружения, за его
  // сменой в compose раздача идёт сама
  downloadDir: text('download_dir'),
  // Кадр видео из ffprobe при просмотре: точное разрешение раздачи в «Источниках»
  videoWidth: integer('video_width'),
  videoHeight: integer('video_height'),
  addedAt: integer('added_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  lastAccessAt: integer('last_access_at', { mode: 'timestamp_ms' }),
})

export type Torrent = typeof torrents.$inferSelect
export type TorrentOrigin = (typeof torrentOrigins)[number]

export const storageMoveKinds = ['downloads', 'library'] as const
// `running` продолжается после перезапуска сервера
export const storageMoveStatuses = [
  'running',
  'done',
  'failed',
  'cancelled',
] as const

// Перенос обрабатывает по одному элементу. Recovery хранит только текущий
// файловый переход, который должен пережить перезапуск сервера.
export const storageMoves = sqliteTable('storage_moves', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  kind: text('kind', { enum: storageMoveKinds }).notNull(),
  target: text('target').notNull(),
  status: text('status', { enum: storageMoveStatuses }).notNull(),
  bytesTotal: integer('bytes_total').notNull().default(0),
  bytesDone: integer('bytes_done').notNull().default(0),
  itemsTotal: integer('items_total').notNull().default(0),
  itemsDone: integer('items_done').notNull().default(0),
  error: text('error'),
  recovery: text('recovery', { mode: 'json' }).$type<StorageMoveRecovery>(),
  startedAt: integer('started_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  finishedAt: integer('finished_at', { mode: 'timestamp_ms' }),
})

export type StorageMove = typeof storageMoves.$inferSelect

// Политика хранения — одна строка (`id = 1`); нет строки — значения по
// умолчанию от размера тома
export const storagePolicy = sqliteTable('storage_policy', {
  id: integer('id').primaryKey(),
  cacheLimitBytes: integer('cache_limit_bytes').notNull(),
  minFreeBytes: integer('min_free_bytes').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// Последний принятый порядок событий клиента для каждого ресурса прогресса.
export const watchEvents = sqliteTable(
  'watch_events',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    clientId: text('client_id').notNull(),
    resource: text('resource').notNull(),
    sequence: integer('sequence').notNull(),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.clientId, table.resource] }),
  ],
)

// Позиция просмотра файла раздачи у профиля
export const watchStates = sqliteTable(
  'watch_states',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    torrentId: text('torrent_id')
      .notNull()
      .references(() => torrents.id, { onDelete: 'cascade' }),
    fileIndex: integer('file_index').notNull(),
    position: real('position').notNull(),
    duration: real('duration'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.torrentId, table.fileIndex],
    }),
  ],
)

export type WatchState = typeof watchStates.$inferSelect

// `official`, `original`, `alternative` и `translit` собираются из TMDB и живут
// не дольше его данных; `tracker` и `user` — названия из раздач и от пользователя
export const titleAliasKinds = [
  'official',
  'original',
  'alternative',
  'translit',
  'tracker',
  'user',
] as const

export type TitleAliasKind = (typeof titleAliasKinds)[number]

// Названия тайтла, по которым ищутся раздачи. `title_id` — каталожный ID
// (`tmdb:tv:1396`), пока у тайтлов нет своей таблицы
export const titleAliases = sqliteTable(
  'title_aliases',
  {
    titleId: text('title_id').notNull(),
    value: text('value').notNull(),
    // Ключ `titleKey`: одинаковый у написаний кириллицей и транслитом
    normalized: text('normalized').notNull(),
    lang: text('lang'),
    kind: text('kind', { enum: titleAliasKinds }).notNull(),
    syncedAt: integer('synced_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [
    primaryKey({ columns: [table.titleId, table.kind, table.value] }),
    index('title_aliases_normalized_idx').on(table.normalized),
    index('title_aliases_synced_at_idx').on(table.syncedAt),
  ],
)

export type TitleAlias = typeof titleAliases.$inferSelect

// Озвучка, закреплённая за сезоном (у фильма сезон 0): студия, а без неё — тип
export const titleVoices = sqliteTable(
  'title_voices',
  {
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    studio: text('studio'),
    type: text('type'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [primaryKey({ columns: [table.titleId, table.season] })],
)

/** Фактически просмотренный источник; выбор следующего источника его не меняет. */
export type PlayedSource
  = | { kind: 'unknown' }
    | ({
      quality: VideoClass | null
      /** Идентичность версии по сохранённым metadata, без чтения ФС. */
      contentKey?: string
      voice: { studio?: string, type?: VoiceType } | null
    } & (
      | { kind: 'torrent', torrentId: string, fileIndex: number }
      | {
        kind: 'library'
        mediaFileId: string
        torrentId: string | null
        fileIndex: number | null
      }
    ))

// Позиция просмотра тайтла и серии (у фильма сезон и серия — 0): не зависит
// от раздачи, поэтому смена раздачи или озвучки прогресс не сбрасывает.
// У каждого профиля свой прогресс
export const titleProgress = sqliteTable(
  'title_progress',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    position: real('position').notNull(),
    duration: real('duration'),
    // Запомненный выбор для продолжения; факт просмотра хранится в playedSource
    torrentId: text('torrent_id').references(() => torrents.id, {
      onDelete: 'set null',
    }),
    fileIndex: integer('file_index'),
    // Смотрели файл библиотеки: позиция из плеера, как и с раздачей. Без
    // внешнего ключа: `ADD COLUMN` в SQLite не пересоздаёт таблицу, а убранный
    // из библиотеки файл просто не найдётся
    mediaFileId: text('media_file_id'),
    lastSourceKind: text('last_source_kind', { enum: ['addonHttp'] }),
    playedSource: text('played_source', { mode: 'json' }).$type<PlayedSource>(),
    voiceStudio: text('voice_studio'),
    voiceType: text('voice_type'),
    voiceSelectionRevision: integer('voice_selection_revision')
      .notNull()
      .default(0),
    // Досмотр в плеере или отметка с карточки. Не выводится из позиции:
    // пересмотр досмотренной серии отметку не снимает
    watchedAt: integer('watched_at', { mode: 'timestamp_ms' }),
    lastPlayedAt: integer('last_played_at', { mode: 'timestamp_ms' }),
    mutationToken: text('mutation_token'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.titleId, table.season, table.episode],
    }),
    index('title_progress_unfrozen_media_idx')
      .on(table.mediaFileId)
      .where(isNull(table.playedSource)),
    index('title_progress_updated_at_idx').on(
      table.profileId,
      table.titleId,
      table.updatedAt,
    ),
  ],
)

export type TitleProgress = typeof titleProgress.$inferSelect

// Личное о тайтле у профиля: списки, своя оценка и «Брошено». Статус
// «смотрю / просмотрено / ждём» не хранится — его считают по `title_progress`.
// Строка без единого признака удаляется
export const profileTitles = sqliteTable(
  'profile_titles',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    watchlistAt: integer('watchlist_at', { mode: 'timestamp_ms' }),
    favoriteAt: integer('favorite_at', { mode: 'timestamp_ms' }),
    // 1–10
    rating: integer('rating'),
    ratedAt: integer('rated_at', { mode: 'timestamp_ms' }),
    // Действует, пока после него нет нового просмотра тайтла
    droppedAt: integer('dropped_at', { mode: 'timestamp_ms' }),
    // Время создания отметки тайтла, а не дата просмотра
    watchedMarkedAt: integer('watched_marked_at', { mode: 'timestamp_ms' }),
    mutationToken: text('mutation_token'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.titleId] }),
    index('profile_titles_watchlist_idx').on(
      table.profileId,
      table.watchlistAt,
    ),
    index('profile_titles_favorite_idx').on(table.profileId, table.favoriteAt),
    index('profile_titles_rated_idx').on(table.profileId, table.ratedAt),
  ],
)

export type ProfileTitle = typeof profileTitles.$inferSelect

/** A protected profile shares live watchlist matches with this specific recipient. */
export const sharedWatchlistPermissions = sqliteTable(
  'shared_watchlist_permissions',
  {
    sourceProfileId: text('source_profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    recipientProfileId: text('recipient_profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    revision: text('revision')
      .notNull()
      .$defaultFn(() => randomUUID()),
  },
  table => [
    primaryKey({ columns: [table.sourceProfileId, table.recipientProfileId] }),
    index('shared_watchlist_permissions_recipient_idx').on(
      table.recipientProfileId,
    ),
    check(
      'shared_watchlist_permissions_distinct_profiles',
      sql`${table.sourceProfileId} <> ${table.recipientProfileId}`,
    ),
  ],
)

export const externalLists = sqliteTable(
  'external_lists',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    sourceId: integer('source_id').notNull(),
    name: text('name').notNull(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    media: text('media', { enum: ['all', 'movie', 'tv'] }).notNull(),
    intervalHours: integer('interval_hours').$type<12 | 24 | 48>().notNull(),
    paused: integer('paused', { mode: 'boolean' }).notNull().default(false),
    revision: integer('revision').notNull().default(0),
    checkOffset: integer('check_offset').notNull().default(0),
    failures: integer('failures').notNull().default(0),
    lastAttemptAt: integer('last_attempt_at'),
    lastReadAt: integer('last_read_at'),
    nextRunAt: integer('next_run_at'),
    lastResult: text('last_result', {
      mode: 'json',
    }).$type<ExternalListLastResult>(),
  },
  table => [
    uniqueIndex('external_lists_source_profile_idx').on(
      table.sourceId,
      table.profileId,
    ),
    index('external_lists_due_idx').on(table.paused, table.nextRunAt),
    index('external_lists_profile_idx').on(table.profileId),
  ],
)

export const externalListDecisions = sqliteTable(
  'external_list_decisions',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    decision: text('decision', { enum: ['handled', 'excluded'] }).notNull(),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.titleId] }),
    index('external_list_decisions_profile_kind_idx').on(
      table.profileId,
      table.decision,
      table.titleId,
    ),
  ],
)

export const diaryOrigins = [
  'playback',
  'manual',
  'letterboxd',
  'trakt',
  'simkl',
] as const
export const diaryPrecisions = ['instant', 'day', 'unknown'] as const
export const rewatchCycleStates = ['active', 'paused', 'ended'] as const
export const continuationPreferences = ['normal', 'paused', 'hidden'] as const
export const mineSections = [
  'continue',
  'recommendations',
  'schedule',
  'overview',
  'diary',
  'watched',
  'watchlist',
  'favorites',
  'ratings',
  'dropped',
] as const

export type DiaryContext
  = { kind: 'normal' } | { kind: 'cycle', cycleId: string }

export const viewingAttemptStates = ['open', 'completed', 'abandoned'] as const

// Kept independently from diary entries so deleting an entry cannot replay completion.
export const viewingAttempts = sqliteTable(
  'viewing_attempts',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    // The empty key is normal playback. Cycles have a UUID.
    cycleKey: text('cycle_key').notNull(),
    generation: integer('generation').notNull(),
    state: text('state', { enum: viewingAttemptStates }).notNull(),
    priorLegacyCompletion: integer('prior_legacy_completion', {
      mode: 'boolean',
    })
      .notNull()
      .default(false),
    explicitRestart: integer('explicit_restart', { mode: 'boolean' })
      .notNull()
      .default(false),
  },
  table => [
    uniqueIndex('viewing_attempts_generation_idx').on(
      table.profileId,
      table.titleId,
      table.season,
      table.episode,
      table.cycleKey,
      table.generation,
    ),
  ],
)

export const viewingStartReceipts = sqliteTable(
  'viewing_start_receipts',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    requestId: text('request_id').notNull(),
    command: text('command').notNull(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => viewingAttempts.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.profileId, table.requestId] })],
)

export const viewingBindings = sqliteTable(
  'viewing_bindings',
  {
    sessionId: text('session_id').primaryKey(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => viewingAttempts.id, { onDelete: 'cascade' }),
    subject: text('subject').notNull(),
    clientId: text('client_id').notNull(),
    playerId: text('player_id').notNull(),
    sourceRevision: text('source_revision').notNull(),
    cycleLifecycleRevision: integer('cycle_lifecycle_revision'),
    line: integer('line').notNull().default(0),
    baseline: real('baseline'),
    advanced: integer('advanced', { mode: 'boolean' }).notNull().default(false),
  },
  table => [index('viewing_bindings_attempt_idx').on(table.attemptId)],
)

/** Stable source identity. A cursor survives until the source is available again. */
export type CycleSource
  = | { kind: 'library', folder: string, path: string }
    | { kind: 'torrent', infoHash: string, fileIndex: number }

export const diaryEntries = sqliteTable(
  'diary_entries',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    id: text('id')
      .notNull()
      .$defaultFn(() => randomUUID()),
    titleId: text('title_id').notNull(),
    // (0, 0) is a title-level fact. Season zero can also have real episodes.
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    precision: text('precision', { enum: diaryPrecisions }).notNull(),
    instant: integer('instant', { mode: 'timestamp_ms' }),
    day: text('day'),
    origin: text('origin', { enum: diaryOrigins }).notNull(),
    originKey: text('origin_key'),
    // Hash of the original matching key. Used to verify an unresolved replay.
    sourceMatchKey: text('source_match_key'),
    rewatch: integer('rewatch', { mode: 'boolean' }).notNull().default(false),
    note: text('note'),
    viewingContext: text('viewing_context'),
    context: text('context', { mode: 'json' }).$type<DiaryContext>(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.id] }),
    uniqueIndex('diary_entries_origin_idx')
      .on(table.profileId, table.origin, table.originKey)
      .where(isNotNull(table.originKey)),
    index('diary_entries_instant_idx').on(
      table.profileId,
      table.instant,
      table.id,
    ),
    index('diary_entries_day_idx').on(table.profileId, table.day, table.id),
    index('diary_entries_title_idx').on(
      table.profileId,
      table.titleId,
      table.season,
      table.episode,
    ),
    check(
      'diary_entries_date_check',
      sql`(${table.precision} = 'instant' AND ${table.instant} IS NOT NULL AND ${table.day} IS NULL)
        OR (${table.precision} = 'day' AND ${table.instant} IS NULL AND ${table.day} IS NOT NULL)
        OR (${table.precision} = 'unknown' AND ${table.instant} IS NULL AND ${table.day} IS NULL)`,
    ),
    check(
      'diary_entries_episode_check',
      sql`${table.season} >= 0 AND ${table.episode} >= 0 AND (${table.episode} > 0 OR ${table.season} = 0)`,
    ),
  ],
)

// A manual gesture can be retried after deletion without resurrecting history.
export const manualDiaryRequests = sqliteTable(
  'manual_diary_requests',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    requestId: text('request_id').notNull(),
    command: text('command').notNull(),
  },
  table => [primaryKey({ columns: [table.profileId, table.requestId] })],
)

// Removing a diary entry does not unmark an episode or a title.
export const diarySeen = sqliteTable(
  'diary_seen',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.titleId, table.season, table.episode],
    }),
    check(
      'diary_seen_episode_check',
      sql`${table.season} >= 0 AND ${table.episode} >= 0 AND (${table.episode} > 0 OR ${table.season} = 0)`,
    ),
  ],
)

export const rewatchCycles = sqliteTable(
  'rewatch_cycles',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    id: text('id')
      .notNull()
      .$defaultFn(() => randomUUID()),
    titleId: text('title_id').notNull(),
    createRequestId: text('create_request_id'),
    lifecycleRevision: integer('lifecycle_revision').notNull().default(0),
    startSeason: integer('start_season').notNull(),
    startEpisode: integer('start_episode').notNull(),
    targetSeason: integer('target_season').notNull(),
    targetEpisode: integer('target_episode').notNull(),
    state: text('state', { enum: rewatchCycleStates }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.id] }),
    uniqueIndex('rewatch_cycles_create_request_idx')
      .on(table.profileId, table.createRequestId)
      .where(isNotNull(table.createRequestId)),
    uniqueIndex('rewatch_cycles_unfinished_idx')
      .on(table.profileId, table.titleId)
      .where(sql`${table.state} IN ('active', 'paused')`),
    index('rewatch_cycles_title_idx').on(table.profileId, table.titleId),
    check(
      'rewatch_cycles_state_check',
      sql`${table.state} IN ('active', 'paused', 'ended')`,
    ),
    check(
      'rewatch_cycles_episode_check',
      sql`${table.startSeason} >= 0 AND ${table.startEpisode} > 0
        AND ${table.targetSeason} >= 0 AND ${table.targetEpisode} > 0`,
    ),
  ],
)

export const cycleProgress = sqliteTable(
  'cycle_progress',
  {
    profileId: text('profile_id').notNull(),
    cycleId: text('cycle_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    position: real('position').notNull(),
    duration: real('duration'),
    source: text('source', { mode: 'json' }).$type<CycleSource>(),
    voiceStudio: text('voice_studio'),
    voiceType: text('voice_type'),
    completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.cycleId, table.season, table.episode],
    }),
    foreignKey({
      columns: [table.profileId, table.cycleId],
      foreignColumns: [rewatchCycles.profileId, rewatchCycles.id],
    }).onDelete('cascade'),
    check(
      'cycle_progress_episode_check',
      sql`${table.season} >= 0 AND ${table.episode} > 0`,
    ),
    check(
      'cycle_progress_time_check',
      sql`${table.position} >= 0 AND ${table.duration} >= 0`,
    ),
  ],
)

// Real cycle playback affects file maintenance without changing the normal cursor.
export const cyclePlaybackFacts = sqliteTable(
  'cycle_playback_facts',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    watchedAt: integer('watched_at', { mode: 'timestamp_ms' }),
    lastPlayedAt: integer('last_played_at', { mode: 'timestamp_ms' }),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.titleId, table.season, table.episode],
    }),
    check(
      'cycle_playback_facts_episode_check',
      sql`${table.season} >= 0 AND ${table.episode} > 0`,
    ),
    check(
      'cycle_playback_facts_time_check',
      sql`${table.lastPlayedAt} IS NOT NULL OR ${table.watchedAt} IS NOT NULL`,
    ),
  ],
)

export const mineTitlePreferences = sqliteTable(
  'mine_title_preferences',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    note: text('note'),
    continuation: text('continuation', { enum: continuationPreferences })
      .notNull()
      .default('normal'),
    notInterested: integer('not_interested', { mode: 'boolean' })
      .notNull()
      .default(false),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    mutationToken: text('mutation_token'),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.titleId] }),
    check(
      'mine_title_preferences_continuation_check',
      sql`${table.continuation} IN ('normal', 'paused', 'hidden')`,
    ),
  ],
)

export const importConflictPolicies = ['keep', 'replace', 'newer'] as const

export interface ImportSummary {
  imported: number
  unchanged: number
  unmatched: number
  history?: HistoryImportCounts
}

// Строка `profile_titles` до импорта: null — строки не было
export interface ImportUndoEntry {
  titleId: string
  before: {
    watchlistAt: number | null
    favoriteAt: number | null
    rating: number | null
    ratedAt: number | null
    droppedAt: number | null
    watchedMarkedAt?: number | null
    updatedAt: number
  } | null
}

// Позиция `title_progress` до импорта экспорта Torsher: null — строки не
// было. `after` — время записанной позиции: позицию, которую после импорта
// обновили, отмена не трогает
export interface ImportProgressUndoEntry {
  table: 'progress'
  titleId: string
  season: number
  episode: number
  before: {
    position: number
    duration: number | null
    torrentId: string | null
    fileIndex: number | null
    voiceStudio: string | null
    voiceType: string | null
    mediaFileId?: string | null
    playedSource?: PlayedSource | null
    lastPlayedAt?: number | null
    // Нет у записей прошлых версий: отметку отмена тогда не трогает
    watchedAt?: number | null
    updatedAt: number
  } | null
  after: number
  afterVoice?: { studio: string | null, type: string | null }
  afterVoiceRevision?: number
}

// Применённый импорт оценок и «Позже» из файлов других сервисов. `undo`
// держит прежние строки для отмены и очищается по сроку
export const profileImports = sqliteTable(
  'profile_imports',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    // Через запятую: imdb, letterboxd, trakt, torsher
    sources: text('sources').notNull(),
    conflicts: text('conflicts', { enum: importConflictPolicies }).notNull(),
    summary: text('summary', { mode: 'json' }).notNull().$type<ImportSummary>(),
    undo: text('undo', { mode: 'json' }).$type<
      Array<ImportUndoEntry | ImportProgressUndoEntry> | ImportUndoJournal
    >(),
    appliedAt: integer('applied_at', { mode: 'timestamp_ms' }).notNull(),
    undoneAt: integer('undone_at', { mode: 'timestamp_ms' }),
  },
  table => [
    index('profile_imports_profile_idx').on(table.profileId, table.appliedAt),
  ],
)

export type ProfileImport = typeof profileImports.$inferSelect

export const importRowStatuses = ['unsure', 'notFound'] as const

// Строки импорта, которые не сопоставились сами: ждут владельца
export const profileImportRows = sqliteTable(
  'profile_import_rows',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    importId: text('import_id')
      .notNull()
      .references(() => profileImports.id, { onDelete: 'cascade' }),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    list: text('list', {
      enum: ['rating', 'watchlist', 'watched', 'history'],
    }).notNull(),
    status: text('status', { enum: importRowStatuses }).notNull(),
    title: text('title').notNull(),
    year: integer('year'),
    kind: text('kind', { enum: ['movie', 'series'] }),
    rating: integer('rating'),
    at: integer('at', { mode: 'timestamp_ms' }),
    // Все события одного несопоставленного тайтла. Храним до ручного
    // разрешения, отмены или того же срока очистки, что у остальных строк.
    viewings: text('viewings', { mode: 'json' }).$type<PendingViewingGroup>(),
    // Тайтл каталога, на который похоже
    suggestion: text('suggestion'),
    position: integer('position').notNull(),
  },
  table => [
    index('profile_import_rows_profile_idx').on(
      table.profileId,
      table.importId,
      table.position,
    ),
  ],
)

export type ProfileImportRow = typeof profileImportRows.$inferSelect

// Подборка — свой список тайтлов, общий на сервер. Видят её все профили,
// кроме скрытых в `collection_hidden_profiles`
export const collections = sqliteTable(
  'collections',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    name: text('name').notNull(),
    // Без учёта регистра: «Новогоднее» и «новогоднее» — одна подборка
    nameKey: text('name_key').notNull(),
    showOnHome: integer('show_on_home', { mode: 'boolean' })
      .notNull()
      .default(true),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [uniqueIndex('collections_name_key_idx').on(table.nameKey)],
)

export type Collection = typeof collections.$inferSelect

export const mineProfilePreferences = sqliteTable('mine_profile_preferences', {
  profileId: text('profile_id')
    .primaryKey()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  startSection: text('start_section', { enum: mineSections }).notNull(),
  startCollectionId: text('start_collection_id').references(
    () => collections.id,
    { onDelete: 'set null' },
  ),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  mutationToken: text('mutation_token'),
})

export const collectionTitles = sqliteTable(
  'collection_titles',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    addedAt: integer('added_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    addedByProfileId: text('added_by_profile_id').references(
      () => profiles.id,
      { onDelete: 'set null' },
    ),
  },
  table => [
    primaryKey({ columns: [table.collectionId, table.titleId] }),
    index('collection_titles_added_idx').on(table.collectionId, table.addedAt),
  ],
)

export const collectionHiddenProfiles = sqliteTable(
  'collection_hidden_profiles',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.collectionId, table.profileId] })],
)

// `socks5h` — имя хоста разрешает прокси; `http` — CONNECT по имени хоста
export const netRouteVias = ['direct', 'socks5h', 'http'] as const
// `system` — DNS ОС; остальное — встроенный DoH (`custom` — свой адрес)
export const netRouteDns = [
  'system',
  'quad9',
  'google',
  'cloudflare',
  'custom',
] as const

export type NetRouteVia = (typeof netRouteVias)[number]
export type NetRouteDns = (typeof netRouteDns)[number]

// Маршрут исходящих запросов сервера: `match` — точный хост, `*.домен`
// (поддомены) или `*` (по умолчанию, удалить нельзя). Сопоставляется только
// с хостом адреса, не с подстрокой URL (services/net)
export const netRoutes = sqliteTable('net_routes', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  match: text('match').notNull().unique(),
  via: text('via', { enum: netRouteVias }).notNull(),
  // `host:port` прокси; null у `direct`
  proxyAddress: text('proxy_address'),
  // Шифртекст (services/secrets)
  proxyUsername: text('proxy_username'),
  proxyPassword: text('proxy_password'),
  dns: text('dns', { enum: netRouteDns }).notNull().default('system'),
  dohUrl: text('doh_url'),
  position: integer('position').notNull().default(0),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export type NetRoute = typeof netRoutes.$inferSelect

// Настройки сервера ключ — значение (JSON). Секреты внутри — шифртекстом
export const serverSettings = sqliteTable('server_settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// `video` — фильмы и сериалы, сопоставляются с каталогом; `home` — домашнее
// видео без каталога
export const libraryKinds = ['video', 'home'] as const
// Подсказка папки «Фильмы и сериалы»: только сужает поиск в каталоге
export const libraryFolderHints = ['auto', 'movies', 'shows'] as const
// `empty` — папка читается, медиа в ней нет и не было: это норма.
// `offline` — пути нет, диск отвалился или папка опустела после скана с файлами
export const libraryFolderStatuses = [
  'ok',
  'empty',
  'offline',
  'denied',
  'scanning',
] as const

export const libraries = sqliteTable('libraries', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  kind: text('kind', { enum: libraryKinds }).notNull(),
  name: text('name').notNull(),
  // Своя раскладка: в неё пишет только Torsher, она одна и не удаляется
  managed: integer('managed', { mode: 'boolean' }).notNull().default(false),
  // glob по относительному пути
  exclude: text('exclude', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .$defaultFn(() => []),
  watch: integer('watch', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export type Library = typeof libraries.$inferSelect

export const guestAccounts = sqliteTable('guest_accounts', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  username: text('username').notNull(),
  usernameKey: text('username_key').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  profileId: text('profile_id')
    .notNull()
    .unique()
    .references(() => profiles.id, { onDelete: 'restrict' }),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  version: integer('version').notNull().default(0),
  canRequest: integer('can_request', { mode: 'boolean' })
    .notNull()
    .default(false),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
})

export type GuestAccount = typeof guestAccounts.$inferSelect

export const guestLibraries = sqliteTable(
  'guest_libraries',
  {
    accountId: text('account_id')
      .notNull()
      .references(() => guestAccounts.id, { onDelete: 'cascade' }),
    libraryId: text('library_id')
      .notNull()
      .references(() => libraries.id, { onDelete: 'cascade' }),
  },
  table => [
    primaryKey({ columns: [table.accountId, table.libraryId] }),
    index('guest_libraries_library_idx').on(table.libraryId),
  ],
)

export const guestInvitations = sqliteTable(
  'guest_invitations',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    kind: text('kind', { enum: ['invite', 'reset'] }).notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    accountId: text('account_id').references(() => guestAccounts.id, {
      onDelete: 'cascade',
    }),
    canRequest: integer('can_request', { mode: 'boolean' })
      .notNull()
      .default(false),
    ageLimit: integer('age_limit'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    usedAt: integer('used_at', { mode: 'timestamp_ms' }),
    revokedAt: integer('revoked_at', { mode: 'timestamp_ms' }),
  },
  table => [index('guest_invitations_account_idx').on(table.accountId)],
)

export const guestInviteLibraries = sqliteTable(
  'guest_invite_libraries',
  {
    invitationId: text('invitation_id')
      .notNull()
      .references(() => guestInvitations.id, { onDelete: 'cascade' }),
    libraryId: text('library_id')
      .notNull()
      .references(() => libraries.id, { onDelete: 'cascade' }),
  },
  table => [
    primaryKey({ columns: [table.invitationId, table.libraryId] }),
    index('guest_invite_libraries_library_idx').on(table.libraryId),
  ],
)

export const guestSessionKinds = ['browser', 'tv', 'jellyfin'] as const

export const guestSessions = sqliteTable(
  'guest_sessions',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    accountId: text('account_id')
      .notNull()
      .references(() => guestAccounts.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    kind: text('kind', { enum: guestSessionKinds }).notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [index('guest_sessions_account_idx').on(table.accountId)],
)

export const guestPairings = sqliteTable('guest_pairings', {
  secretHash: text('secret_hash').primaryKey(),
  code: text('code').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  accountId: text('account_id').references(() => guestAccounts.id, {
    onDelete: 'cascade',
  }),
  profileId: text('profile_id').references(() => profiles.id, {
    onDelete: 'cascade',
  }),
  browserSessionId: text('browser_session_id').references(
    () => guestSessions.id,
    { onDelete: 'cascade' },
  ),
  version: integer('version'),
})

export const libraryFolders = sqliteTable('library_folders', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  libraryId: text('library_id')
    .notNull()
    .references(() => libraries.id, { onDelete: 'cascade' }),
  // Путь, как его видит сервер (в образе — внутри контейнера)
  path: text('path').notNull(),
  // Папка своей раскладки из `LIBRARY_PATH`: её путь идёт за сменой
  // окружения. У папок, выбранных в панели, путь не меняется
  followsEnv: integer('follows_env', { mode: 'boolean' })
    .notNull()
    .default(false),
  hint: text('hint', { enum: libraryFolderHints }).notNull().default('auto'),
  status: text('status', { enum: libraryFolderStatuses })
    .notNull()
    .default('ok'),
  // `st_dev` корня при последнем удачном скане: сменился на родительский —
  // диск отмонтирован, а точка монтирования осталась
  device: integer('device'),
  // Медиафайлов на последнем скане: папка опустела после N > 0 — `offline`
  fileCount: integer('file_count').notNull().default(0),
  scannedAt: integer('scanned_at', { mode: 'timestamp_ms' }),
  error: text('error'),
})

export type LibraryFolder = typeof libraryFolders.$inferSelect

// От кого библиотека скрыта на витрине; по умолчанию её видят все профили
export const libraryHiddenProfiles = sqliteTable(
  'library_hidden_profiles',
  {
    libraryId: text('library_id')
      .notNull()
      .references(() => libraries.id, { onDelete: 'cascade' }),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.libraryId, table.profileId] })],
)

export const mediaFileStates = ['present', 'missing'] as const
// Как файл раздачи попал в свою раскладку; у подключённых папок — null
export const mediaLinkModes = ['hardlink', 'reflink', 'copy'] as const
export const mediaMatchStatuses = [
  'matched',
  'unsure',
  'unmatched',
  'ignored',
] as const
export const mediaMatchSources = [
  'torrent',
  'name_id',
  'nfo',
  'parser',
  'user',
] as const
export const mediaCapturedSources = ['tags', 'name', 'file', 'user'] as const

export type MediaLinkMode = (typeof mediaLinkModes)[number]

// Файл в папке библиотеки. Файлы раздач в кэше сюда не попадают: они
// недокачаны и живут в `torrents.files`
/** Файл раздачи: раздача и индекс файла в ней */
export interface MediaFileRef {
  torrentId: string
  fileIndex: number
}

export const mediaFiles = sqliteTable(
  'media_files',
  {
    // Стабилен: на него ссылаются прогресс домашнего видео и внешние клиенты
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    folderId: text('folder_id')
      .notNull()
      .references(() => libraryFolders.id, { onDelete: 'cascade' }),
    // От корня папки, NFC, через `/`
    relPath: text('rel_path').notNull(),
    size: integer('size').notNull(),
    mtime: integer('mtime', { mode: 'timestamp_ms' }).notNull(),
    // Узнаёт переименование и общий с раздачей хардлинк
    inode: integer('inode'),
    state: text('state', { enum: mediaFileStates })
      .notNull()
      .default('present'),
    missingSince: integer('missing_since', { mode: 'timestamp_ms' }),
    // Откуда файл: раздача и её файл. Раздачу удалили — файл остаётся
    torrentId: text('torrent_id').references(() => torrents.id, {
      onDelete: 'set null',
    }),
    fileIndex: integer('file_index'),
    // Раздачу подменили новой версией, а этот файл в ней перезалит: файл
    // библиотеки — прежняя версия, пока новую не скачают целиком
    stale: integer('stale', { mode: 'boolean' }).notNull().default(false),
    // Новая версия из другой раздачи (апгрейд «Следить»): когда скачана
    // целиком, встаёт на место этого файла, до тех пор в библиотеке — прежний
    replacementTorrentId: text('replacement_torrent_id').references(
      () => torrents.id,
      { onDelete: 'set null' },
    ),
    replacementFileIndex: integer('replacement_file_index'),
    // Файлы раздач, которые этот файл заменил: связыватель не кладёт их второй
    // версией, хотя они скачаны и раздача ещё закреплена
    replaced: text('replaced', { mode: 'json' }).$type<MediaFileRef[]>(),
    linkMode: text('link_mode', { enum: mediaLinkModes }),
    probe: text('probe', { mode: 'json' }).$type<MediaInfo>(),
    duration: real('duration'),
    probedAt: integer('probed_at', { mode: 'timestamp_ms' }),
    // Размер и время изменения на момент пробы: файл изменился — пробуем заново
    probeKey: text('probe_key'),
    // Каталожный ID (`tmdb:movie:27205`); у фильма сезон и серия — 0
    titleId: text('title_id'),
    season: integer('season'),
    episode: integer('episode'),
    // Последняя серия файла с несколькими сериями (`S01E01-E02`)
    episodeTo: integer('episode_to'),
    // Вторая версия того же фильма или серии: `2160p`, `Director's Cut`
    version: text('version'),
    matchStatus: text('match_status', { enum: mediaMatchStatuses }),
    // Кандидат при `unsure`: владелец подтверждает его в панели
    matchSuggestion: text('match_suggestion'),
    matchSource: text('match_source', { enum: mediaMatchSources }),
    // Папка-«релиз», внутри которой файлы сопоставлялись вместе
    matchGroup: text('match_group'),
    capturedAt: integer('captured_at', { mode: 'timestamp_ms' }),
    capturedAtSource: text('captured_at_source', {
      enum: mediaCapturedSources,
    }),
    // Альбом домашнего видео — относительный путь папки, '' — без альбома
    album: text('album'),
    thumb: text('thumb'),
    thumbKey: text('thumb_key'),
    thumbAttemptKey: text('thumb_attempt_key'),
    addedAt: integer('added_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    uniqueIndex('media_files_folder_path_idx').on(
      table.folderId,
      table.relPath,
    ),
    index('media_files_title_idx').on(
      table.titleId,
      table.season,
      table.episode,
    ),
    index('media_files_torrent_idx').on(table.torrentId, table.fileIndex),
    index('media_files_added_at_idx').on(table.addedAt),
    index('media_files_album_idx').on(table.album, table.capturedAt),
  ],
)

export type MediaFile = typeof mediaFiles.$inferSelect

export const libraryNotifyProviders = ['plex', 'jellyfin'] as const
export const libraryNotifyBranches = ['movies', 'shows'] as const
export const libraryNotifyErrors = [
  'invalid',
  'auth',
  'unavailable',
  'needs_confirmation',
  'address_changed',
  'blocked',
  'unsupported',
  'mapping',
  'stale',
  'expired',
  'overflow',
] as const

export type LibraryNotifyProvider = (typeof libraryNotifyProviders)[number]
export type LibraryNotifyBranch = (typeof libraryNotifyBranches)[number]
export type LibraryNotifyErrorKind = (typeof libraryNotifyErrors)[number]

export interface LibraryNotifyBinding {
  folderId: string
  localRoot: string
  localIdentity?: { device: string, inode: string }
  branchIdentity?: { device: string, inode: string, mountRoot?: string }
  branch: LibraryNotifyBranch
  libraryId: string
  libraryKey?: string
  location: string
  remoteRoot: string
}

export const libraryNotifyConnections = sqliteTable(
  'library_notify_connections',
  {
    provider: text('provider', { enum: libraryNotifyProviders }).primaryKey(),
    revision: text('revision').notNull(),
    clientId: text('client_id').notNull(),
    url: text('url').notNull(),
    encryptedToken: text('encrypted_token').notNull(),
    lanAddresses: text('lan_addresses', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    serverId: text('server_id').notNull(),
    serverName: text('server_name').notNull(),
    serverVersion: text('server_version').notNull(),
    bindings: text('bindings', { mode: 'json' })
      .$type<LibraryNotifyBinding[]>()
      .notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    blockedBindings: text('blocked_bindings', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    blocked: integer('blocked', { mode: 'boolean' }).notNull().default(false),
    errorKind: text('error_kind', { enum: libraryNotifyErrors }),
    failureCount: integer('failure_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    retryAt: integer('retry_at', { mode: 'timestamp_ms' }),
    acceptedAt: integer('accepted_at', { mode: 'timestamp_ms' }),
  },
)

export const libraryNotifyJobs = sqliteTable(
  'library_notify_jobs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    provider: text('provider', { enum: libraryNotifyProviders })
      .notNull()
      .references(() => libraryNotifyConnections.provider, {
        onDelete: 'cascade',
      }),
    revision: text('revision').notNull(),
    bindingKey: text('binding_key').notNull(),
    path: text('path').notNull(),
    generation: integer('generation').notNull().default(1),
    firstAt: integer('first_at', { mode: 'timestamp_ms' }).notNull(),
    touchedAt: integer('touched_at', { mode: 'timestamp_ms' }).notNull(),
    nextAt: integer('next_at', { mode: 'timestamp_ms' }).notNull(),
    attempts: integer('attempts').notNull().default(0),
  },
  table => [
    uniqueIndex('library_notify_jobs_target_uidx').on(
      table.provider,
      table.bindingKey,
      table.path,
    ),
    index('library_notify_jobs_due_idx').on(table.provider, table.nextAt),
  ],
)

export const usenetClients = sqliteTable('usenet_clients', {
  id: text('id').primaryKey(),
  generation: text('generation').notNull(),
  url: text('url').notNull(),
  encryptedApiKey: text('encrypted_api_key').notNull(),
  category: text('category').notNull(),
  remoteRoot: text('remote_root').notNull(),
  localRoot: text('local_root').notNull(),
  lanAddresses: text('lan_addresses', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  followEnabled: integer('follow_enabled', { mode: 'boolean' })
    .notNull()
    .default(false),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false),
})

export const usenetJobStates = [
  'pending',
  'submitting',
  'queued',
  'downloading',
  'postProcessing',
  'paused',
  'importing',
  'imported',
  'failed',
  'attention',
  'released',
] as const

export const usenetJobs = sqliteTable(
  'usenet_jobs',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    clientGeneration: text('client_generation').notNull(),
    sourceId: text('source_id').notNull(),
    sourceRevision: text('source_revision').notNull(),
    releaseKey: text('release_key').notNull(),
    releaseTitle: text('release_title').notNull(),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull().default(0),
    episode: integer('episode').notNull().default(0),
    origin: text('origin', { enum: ['manual', 'follow'] }).notNull(),
    profileId: text('profile_id'),
    followId: text('follow_id'),
    state: text('state', { enum: usenetJobStates }).notNull(),
    active: integer('active', { mode: 'boolean' }).notNull(),
    nzoId: text('nzo_id'),
    progress: real('progress'),
    problem: text('problem'),
    storage: text('storage'),
    receipt: text('receipt'),
    mediaFileId: text('media_file_id').references(() => mediaFiles.id, {
      onDelete: 'set null',
    }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    uniqueIndex('usenet_jobs_active_target_idx')
      .on(table.titleId, table.season, table.episode)
      .where(sql`${table.active} = 1`),
    uniqueIndex('usenet_jobs_nzo_idx')
      .on(table.clientGeneration, table.nzoId)
      .where(isNotNull(table.nzoId)),
    index('usenet_jobs_active_idx').on(table.active, table.state),
  ],
)

export type UsenetClient = typeof usenetClients.$inferSelect
export type UsenetJob = typeof usenetJobs.$inferSelect

/** Привязки SRT под каталогом данных. Имя файла определяется только id. */
export const downloadedSubtitles = sqliteTable(
  'downloaded_subtitles',
  {
    id: text('id').primaryKey(),
    sourceRevision: text('source_revision').notNull(),
    language: text('language'),
    title: text('title'),
    forced: integer('forced', { mode: 'boolean' }).notNull(),
    mediaFileId: text('media_file_id').references(() => mediaFiles.id, {
      onDelete: 'cascade',
    }),
    provider: text('provider', { enum: ['opensubtitles', 'subdl'] }),
    providerFile: text('provider_file'),
    managedName: text('managed_name'),
    hearingImpaired: integer('hearing_impaired', { mode: 'boolean' }),
    lastUsedAt: integer('last_used_at', { mode: 'timestamp_ms' }),
    ownerOnly: integer('owner_only', { mode: 'boolean' })
      .notNull()
      .default(false),
    bytes: integer('bytes').notNull(),
    sha256: text('sha256').notNull(),
  },
  table => [
    index('downloaded_subtitles_media_idx').on(table.mediaFileId),
    uniqueIndex('downloaded_subtitles_provider_idx').on(
      table.sourceRevision,
      table.provider,
      table.providerFile,
      table.ownerOnly,
    ),
    uniqueIndex('downloaded_subtitles_content_idx').on(
      table.sourceRevision,
      table.ownerOnly,
      table.sha256,
      table.language,
      table.forced,
    ),
  ],
)

export type DownloadedSubtitle = typeof downloadedSubtitles.$inferSelect

/** Новые файлы managed: задача создаётся при размещении видео, до probe. */
export const subtitleJobs = sqliteTable(
  'subtitle_jobs',
  {
    mediaFileId: text('media_file_id')
      .notNull()
      .references(() => mediaFiles.id, { onDelete: 'cascade' }),
    sourceRevision: text('source_revision').notNull(),
    language: text('language').notNull(),
    nextAt: integer('next_at', { mode: 'timestamp_ms' }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    state: text('state', { enum: ['queued', 'done', 'suppressed'] })
      .notNull()
      .default('queued'),
  },
  table => [
    primaryKey({
      columns: [table.mediaFileId, table.sourceRevision, table.language],
    }),
    index('subtitle_jobs_next_idx').on(table.state, table.nextAt),
  ],
)

// `paused` — остановил владелец, правила и подписки остаются; `stopped` —
// отписался последний профиль; `done` — фильм в библиотеке, ждать нечего
export const followStates = ['active', 'paused', 'stopped', 'done'] as const
// Лестница качества: `best` — 1080p → 720p → SD, `uhd` — 2160p → 1080p → 720p,
// `compact` — 720p → SD
export const followQualityPresets = ['best', 'uhd', 'compact'] as const
// `download` — новая серия качается в библиотеку; `notify` — раздача только
// запоминается за серией, о ней приходит уведомление, смотрят её стримом
export const followModes = ['download', 'notify'] as const
// Язык озвучки: оригинал или язык дорожки, который распознаёт парсер названий
// (ISO 639-1). Для `ru` действуют студии и типы перевода, для остальных —
// только тег языка в названии
export const followAudios = [
  'original',
  'ru',
  'en',
  'uk',
  'ja',
  'de',
  'fr',
  'es',
  'it',
  'ko',
  'zh',
] as const

export type FollowState = (typeof followStates)[number]
export type FollowQualityPreset = (typeof followQualityPresets)[number]
export type FollowMode = (typeof followModes)[number]
export type FollowAudio = (typeof followAudios)[number]

// «Следить» — одно на тайтл на весь сервер: диск и библиотека общие, и два
// профиля с разными правилами скачали бы сериал дважды. Профили подписываются
// в `follow_profiles`. Слежение охватывает серии с курсора `start_*` и дальше
export const follows = sqliteTable(
  'follows',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    // Каталожный ID (`tmdb:tv:1396`)
    titleId: text('title_id').notNull().unique(),
    kind: text('kind', { enum: ['movie', 'series'] }).notNull(),
    state: text('state', { enum: followStates }).notNull(),
    // У фильма 0/0
    startSeason: integer('start_season').notNull(),
    startEpisode: integer('start_episode').notNull(),
    // Студия из правил: действует, если за сезоном не закреплена своя
    voiceMode: text('voice_mode', { enum: ['auto', 'prefer', 'only', 'any'] }),
    voiceStudio: text('voice_studio'),
    voiceStrict: integer('voice_strict', { mode: 'boolean' })
      .notNull()
      .default(false),
    requireRussian: integer('require_russian', { mode: 'boolean' }).notNull(),
    // Окно ожидания своей озвучки и верхней ступени от первого появления серии
    waitHours: integer('wait_hours').notNull(),
    qualityPreset: text('quality_preset', { enum: followQualityPresets })
      .notNull()
      .default('best'),
    mode: text('mode', { enum: followModes }).notNull().default('download'),
    // Язык озвучки; null — как у сервера на момент прохода
    audio: text('audio', { enum: followAudios }),
    createdByProfileId: text('created_by_profile_id').references(
      () => profiles.id,
      { onDelete: 'set null' },
    ),
    // Целевой поиск по лестнице интервалов
    nextSearchAt: integer('next_search_at', { mode: 'timestamp_ms' }),
    lastSearchAt: integer('last_search_at', { mode: 'timestamp_ms' }),
    searchStep: integer('search_step').notNull().default(0),
    // Последнее принудительное обновление расписания из TMDB
    scheduleRefreshedAt: integer('schedule_refreshed_at', {
      mode: 'timestamp_ms',
    }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [index('follows_state_idx').on(table.state)],
)

export type Follow = typeof follows.$inferSelect

export const followProfiles = sqliteTable(
  'follow_profiles',
  {
    followId: text('follow_id')
      .notNull()
      .references(() => follows.id, { onDelete: 'cascade' }),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    primaryKey({ columns: [table.followId, table.profileId] }),
    index('follow_profiles_profile_idx').on(table.profileId),
  ],
)

/**
 * Незаконченная подмена раздачи темы новой версией: этап виден по строке,
 * поэтому перезапуск сервера продолжает с него. `prepare` — старая раздача
 * ещё есть (ссылки, сверка, место, `forget`), `relinked` — база перешла на
 * новую, её осталось добавить в движок, `added` — осталась уборка старой папки.
 */
export interface TopicRefresh {
  rulesFingerprint?: string
  followId: string
  torrentId: string
  title: string
  episodes: { season: number, episode: number }[]
  candidate: FollowPendingCandidate
  stage: 'prepare' | 'committing' | 'relinked' | 'added'
  /** Старую раздачу забыли в движке: запасному пути вернуть её обратно */
  createdLinks?: string[]
  pathIdentities?: { path: string, dev: number, ino: number }[]
  forgotten?: boolean
  /** Выбор файлов новой раздачи: перенесённые и новые нужные */
  selection?: number[]
  /** Каталог старой раздачи (`download_dir`): новая ложится туда же */
  downloadDir?: string | null
  /** Файлы новой раздачи, которые качаются заново: не совпали с диском */
  redownload?: number[]
  /** Подтверждённые существующие версии, которые надо убрать до новой загрузки */
  unlink?: number[]
  /** Собственные пути metainfo: соседний .part может быть настоящим файлом */
  protectedPaths?: string[]
  /** Что убрать из старой папки и докуда чистить пустые каталоги */
  cleanup?: { root: string, paths: string[] }
  /** ISO: сбой сверки или движка — повтор не раньше */
  retryAt?: string
}

// Обновляемая тема трекера: одна тема, новый infohash с каждой серией. Ключ —
// индексатор и адрес страницы раздачи; `torrent_id` — текущая её раздача
export const trackedTopics = sqliteTable(
  'tracked_topics',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    titleId: text('title_id').notNull(),
    indexerId: text('indexer_id')
      .notNull()
      .references(() => indexers.id, { onDelete: 'cascade' }),
    detailsUrl: text('details_url').notNull(),
    torrentId: text('torrent_id').references(() => torrents.id, {
      onDelete: 'set null',
    }),
    infoHash: text('info_hash').notNull(),
    releaseTitle: text('release_title').notNull(),
    season: integer('season'),
    // Конец диапазона серий; пусто — пак на весь сезон
    episodesTo: integer('episodes_to'),
    // «из 12»
    episodesTotal: integer('episodes_total'),
    refresh: text('refresh', { mode: 'json' }).$type<TopicRefresh>(),
    lastSeenAt: integer('last_seen_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  table => [
    uniqueIndex('tracked_topics_key_idx').on(table.indexerId, table.detailsUrl),
    index('tracked_topics_title_idx').on(table.titleId),
  ],
)

export type TrackedTopic = typeof trackedTopics.$inferSelect

// Знание о сезоне, которое не вычислить из TMDB и библиотеки
export const followSeasons = sqliteTable(
  'follow_seasons',
  {
    followId: text('follow_id')
      .notNull()
      .references(() => follows.id, { onDelete: 'cascade' }),
    season: integer('season').notNull(),
    // Тема, которой качаем сезон: её продолжение решатель ставит выше
    topicId: text('topic_id').references(() => trackedTopics.id, {
      onDelete: 'set null',
    }),
    // Лучший класс разрешения среди увиденных раздач: «шоу без верхней ступени»
    bestQualitySeen: text('best_quality_seen'),
    // «из 12» по названиям раздач — подсказка размера сезона
    expectedTotal: integer('expected_total'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [primaryKey({ columns: [table.followId, table.season] })],
)

/**
 * Отложенный кандидат серии: всё, чтобы захватить его без нового поиска.
 * Ссылка на `.torrent` и magnet — шифртекстом: в них бывают ключ индексатора
 * и passkey трекера.
 */
export interface FollowPendingCandidate {
  animeEpisode?: AnimeEpisodeProof
  rulesFingerprint?: string
  id: string
  title: string
  infoHash?: string
  magnetSecret?: string
  /** Открытый magnet записей прежних версий */
  magnet?: string
  link?: { secret: string, indexerId: string, indexerOrigin: string }
  indexerId?: string
  sourceIndexerId?: string
  sourceIsPrivate?: boolean
  minimumRatio?: number
  minimumSeedTimeMinutes?: number
  seedType?: 'ratio' | 'seedtime' | 'both' | 'either'
  detailsUrl?: string
  size?: number
  seeders: number
  quality?: string
  studio?: string
  voiceType?: string
  /** Язык ранжирования, включая original; у старых записей отсутствует */
  language?: string
}

/** Кандидат в снимке последнего прогона серии: что нашли и почему отклонили */
export interface FollowDecision {
  id: string
  title: string
  infoHash?: string
  indexers: string[]
  size?: number
  seeders: number
  quality?: string
  studio?: string
  voiceType?: string
  verdict: 'grab' | 'pending' | 'rejected'
  /** Индексаторы и страницы раздачи: по ним узнают раздачу без infohash */
  sources?: { id: string, detailsUrl?: string }[]
  rejections: {
    code: string
    type: 'permanent' | 'temporary'
    params?: Record<string, string | number>
  }[]
}

/** Отказы до решателя, которые не запускают окно ожидания серии. */
export const followAnimeRejections = sqliteTable('follow_anime_rejections', {
  followId: text('follow_id')
    .primaryKey()
    .references(() => follows.id, { onDelete: 'cascade' }),
  decisions: text('decisions', { mode: 'json' })
    .$type<Record<string, FollowDecision[]>>()
    .notNull(),
})

/**
 * Прежняя закачка серии, которую заменяет апгрейд: к ней серия вернётся, если
 * новая версия не скачается. `downloadedAt` — миллисекунды.
 */
export interface FollowUpgradeFrom {
  torrentId: string
  fileIndex: number
  downloadedAt: number
  title: string
}

// `no_space` — захват ждёт места на диске
export const followEpisodeNotes = ['no_space'] as const

// Серия, которая «пришла»: остальное состояние серии вычисляется
export const followEpisodes = sqliteTable(
  'follow_episodes',
  {
    followId: text('follow_id')
      .notNull()
      .references(() => follows.id, { onDelete: 'cascade' }),
    // У фильма 0/0
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    // Первый кандидат, прошедший постоянные проверки: старт окна ожидания
    firstSeenAt: integer('first_seen_at', { mode: 'timestamp_ms' }).notNull(),
    waitUntil: integer('wait_until', { mode: 'timestamp_ms' }),
    // Лучший отложенный кандидат
    pending: text('pending', { mode: 'json' }).$type<FollowPendingCandidate>(),
    // Снимок последнего прогона: кандидаты и вердикты
    decisions: text('decisions', { mode: 'json' }).$type<FollowDecision[]>(),
    torrentId: text('torrent_id').references(() => torrents.id, {
      onDelete: 'set null',
    }),
    fileIndex: integer('file_index'),
    grabbedAt: integer('grabbed_at', { mode: 'timestamp_ms' }),
    // Название захваченной раздачи у индексатора: по нему апгрейд сравнивает
    // озвучку и качество, в имени раздачи (`info.name`) их часто нет
    grabbedTitle: text('grabbed_title'),
    // Файл серии лёг в библиотеку
    downloadedAt: integer('downloaded_at', { mode: 'timestamp_ms' }),
    // Режим `notify`: раздача, которую решатель выбрал для серии вместо
    // захвата; её стримит «Смотреть»
    picked: text('picked', { mode: 'json' }).$type<FollowPendingCandidate>(),
    pickedAt: integer('picked_at', { mode: 'timestamp_ms' }),
    // Об этом сообщили «в библиотеке» или «готова»: серии одной раздачи
    // сообщаются вместе
    notifiedAt: integer('notified_at', { mode: 'timestamp_ms' }),
    // Не используется: выбранным вручную считается файл не из захвата автоматики
    manual: integer('manual', { mode: 'boolean' }).notNull().default(false),
    // Идёт апгрейд: прежняя закачка, которую заменяет новая раздача
    upgradeFrom: text('upgrade_from', {
      mode: 'json',
    }).$type<FollowUpgradeFrom>(),
    stateNote: text('state_note', { enum: followEpisodeNotes }),
  },
  table => [
    primaryKey({ columns: [table.followId, table.season, table.episode] }),
  ],
)

export type FollowEpisode = typeof followEpisodes.$inferSelect

// `found` — первое появление серии, `pending` — кандидат отложен до конца
// окна, `grabbed` — закачка начата, `downloaded` — файл в библиотеке,
// `failed` — закачка зависла, `blocklisted` — раздача в чёрном списке,
// `missing` — серия вышла давно, раздач нет, `search` — целевой поиск,
// `gap` — лента индексатора пропустила период (без тайтла), `unsure` — позиция
// ленты похожа на тайтл, но матч не уверен, `topic_updated` — раздача
// обновляемой темы подменена новой версией, `upgraded` — файл серии заменён
// версией ближе к cutoff
export const followHistoryKinds = [
  'found',
  'pending',
  'grabbed',
  'picked',
  'downloaded',
  'upgraded',
  'failed',
  'blocklisted',
  'missing',
  'search',
  'gap',
  'unsure',
  'topic_updated',
] as const

export type FollowHistoryKind = (typeof followHistoryKinds)[number]

// Что делала автоматика: тексты собираются по `kind` и `params` на клиенте
export const followHistory = sqliteTable(
  'follow_history',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    followId: text('follow_id').references(() => follows.id, {
      onDelete: 'set null',
    }),
    // Пусто у событий индексатора (`gap`)
    titleId: text('title_id'),
    at: integer('at', { mode: 'timestamp_ms' }).notNull(),
    kind: text('kind', { enum: followHistoryKinds }).notNull(),
    season: integer('season'),
    episodes: text('episodes', { mode: 'json' }).$type<number[]>(),
    releaseTitle: text('release_title'),
    indexerId: text('indexer_id'),
    torrentId: text('torrent_id'),
    params: text('params', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull(),
  },
  table => [
    index('follow_history_title_idx').on(table.titleId, table.at),
    index('follow_history_at_idx').on(table.at),
    // Уборка ищет последнее «не нашли» серии
    index('follow_history_follow_kind_idx').on(
      table.followId,
      table.kind,
      table.at,
    ),
  ],
)

export type FollowHistoryRow = typeof followHistory.$inferSelect

// `stalled` — без пиров и прогресса, `user` — «Не брать эту раздачу»,
// `failed_check` — в файлах раздачи нет серий из названия
export const blocklistReasons = ['stalled', 'user', 'failed_check'] as const

export type BlocklistReason = (typeof blocklistReasons)[number]

/**
 * Показ раздачи у индексатора. Размер отличает перезалив в той же теме с тем
 * же названием, индексатор — показ без страницы
 */
export interface BlocklistListing {
  indexerId?: string
  page?: string
  title: string
  size?: number
}

// Раздачи, которые автоматика не берёт; `expires_at` пуст — навсегда
export const releaseBlocklist = sqliteTable(
  'release_blocklist',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    titleId: text('title_id').notNull(),
    // Пусто — раздачу без infohash запретили до скачивания: только `listings`
    infoHash: text('info_hash'),
    detailsUrl: text('details_url'),
    releaseTitle: text('release_title').notNull(),
    reason: text('reason', { enum: blocklistReasons }).notNull(),
    // Серии (`season:episode`), которых нет в файлах раздачи; пусто — вся раздача
    episodes: text('episodes', { mode: 'json' }).$type<string[]>(),
    // Как индексаторы показали раздачу без infohash: такую узнают по показу
    // целиком. У записей без них — только infohash: у обновлённой темы адрес
    // тот же, а раздача новая
    listings: text('listings', { mode: 'json' }).$type<BlocklistListing[]>(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }),
  },
  table => [index('release_blocklist_hash_idx').on(table.infoHash)],
)

// Серии, которых ещё нет в TMDB, по явному диапазону в уверенно сопоставленной
// раздаче («на трекере»). Строка не нужна, когда TMDB узнал серию
export const trackerEpisodes = sqliteTable(
  'tracker_episodes',
  {
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    firstSeenAt: integer('first_seen_at', { mode: 'timestamp_ms' }).notNull(),
    releaseTitle: text('release_title').notNull(),
  },
  table => [
    primaryKey({ columns: [table.titleId, table.season, table.episode] }),
  ],
)

// Версии, с которыми стартовал сервер: смена версии — запись и сообщение
// «Сервер обновлён» в центре уведомлений
export const serverVersions = sqliteTable('server_versions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  version: text('version').notNull(),
  commit: text('commit'),
  startedAt: integer('started_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export const notificationSeverities = ['error', 'warning', 'info'] as const

// Центр уведомлений панели. У проблемы (`kind = problem`) открытая строка —
// без `resolved_at`: по ней монитор помнит её после перезапуска
export const notifications = sqliteTable(
  'notifications',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    kind: text('kind').notNull(),
    // Вид проблемы из «Требует внимания» (`attentionKinds`)
    problem: text('problem'),
    severity: text('severity', { enum: notificationSeverities }).notNull(),
    section: text('section'),
    params: text('params', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    readAt: integer('read_at', { mode: 'timestamp_ms' }),
    resolvedAt: integer('resolved_at', { mode: 'timestamp_ms' }),
    // Внешнее «решено» отправлено или решено не отправлять: без отметки
    // недавно решённая проблема после перезапуска снова ждёт окна тишины
    resolutionSentAt: integer('resolution_sent_at', { mode: 'timestamp_ms' }),
  },
  table => [
    index('notifications_created_at_idx').on(table.createdAt),
    index('notifications_problem_idx').on(table.problem, table.resolvedAt),
  ],
)

export const notificationChannelKinds = [
  'telegram',
  'webhook',
  'ntfy',
  'gotify',
  'apprise',
  'email',
] as const

// Внешний канал уведомлений. Секретные поля `config` — шифртекстом
// (services/secrets), какие именно — знает провайдер канала
export const notificationChannels = sqliteTable('notification_channels', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  kind: text('kind', { enum: notificationChannelKinds }).notNull(),
  name: text('name').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  // Язык сообщений: язык панели живёт в браузере, а сообщение уходит без него
  language: text('language', { enum: profileLanguages }).notNull(),
  // Адрес панели для ссылок в сообщениях: сервер свой внешний адрес не знает
  panelUrl: text('panel_url'),
  config: text('config', { mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull(),
  // Группы событий (`notificationGroups`)
  events: text('events', { mode: 'json' }).$type<string[]>().notNull(),
  includeWarnings: integer('include_warnings', { mode: 'boolean' })
    .notNull()
    .default(false),
  notifyResolved: integer('notify_resolved', { mode: 'boolean' })
    .notNull()
    .default(false),
  lastSentAt: integer('last_sent_at', { mode: 'timestamp_ms' }),
  lastError: text('last_error', { mode: 'json' }).$type<{
    kind: string
    at: string
  }>(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export type NotificationChannel = typeof notificationChannels.$inferSelect

/** Disposable, versioned media analysis. Never contains decoded audio or video. */
export const mediaAnalysis = sqliteTable('media_analysis', {
  fileId: text('file_id')
    .primaryKey()
    .references(() => mediaFiles.id, { onDelete: 'cascade' }),
  revision: text('revision').notNull(),
  version: integer('version').notNull(),
  identity: text('identity').notNull(),
  data: text('data', { mode: 'json' }).$type<AnalysisData>().notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
})

// Независимое доказательство владения переживает удаление раздачи, media и follow.
export const maintenanceRules = sqliteTable('maintenance_rules', {
  inherits: integer('inherits', { mode: 'boolean' }).notNull().default(false),
  titleId: text('title_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  revision: integer('revision').notNull().default(1),
  days: integer('days').notNull(),
  keepLast: integer('keep_last'),
  profileIds: text('profile_ids', { mode: 'json' }).$type<string[]>().notNull(),
  rosterFingerprint: text('roster_fingerprint').notNull(),
})

export const maintenanceGroups = sqliteTable(
  'maintenance_groups',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    titleId: text('title_id').notNull(),
    initialInfoHash: text('initial_info_hash').notNull(),
    torrentFiles: text('torrent_files', { mode: 'json' })
      .$type<TorrentFileEntry[]>()
      .notNull(),
    pieceCount: integer('piece_count'),
    sourceRoot: text('source_root').notNull(),
    sourceRootDevice: text('source_root_device'),
    sourceRootInode: integer('source_root_inode'),
    sourceEvictedAt: integer('source_evicted_at', { mode: 'timestamp_ms' }),
    torrentId: text('torrent_id').references(() => torrents.id, {
      onDelete: 'set null',
    }),
    origin: text('origin', { enum: ['follow', 'manual'] }).notNull(),
    revision: integer('revision').notNull().default(1),
    identityUncertain: integer('identity_uncertain', { mode: 'boolean' })
      .notNull()
      .default(false),
    manualProtection: integer('manual_protection', { mode: 'boolean' })
      .notNull()
      .default(false),
    selectedFiles: text('selected_files', { mode: 'json' })
      .$type<number[]>()
      .notNull(),
    seedRule: text('seed_rule', { mode: 'json' }).$type<SeedRule>(),
    completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
    uploaded: integer('uploaded'),
    denominator: integer('denominator'),
    privateObligationMet: integer('private_obligation_met', {
      mode: 'boolean',
    }),
    lastActivityAt: integer('last_activity_at', { mode: 'timestamp_ms' }),
    eligibleSince: integer('eligible_since', { mode: 'timestamp_ms' }),
    eligibilityFingerprint: text('eligibility_fingerprint'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    index('maintenance_groups_hash_idx').on(table.initialInfoHash),
    index('maintenance_groups_torrent_idx').on(table.torrentId),
    index('maintenance_groups_title_idx').on(table.titleId),
  ],
)

export interface MaintenanceEpisode {
  season: number
  episode: number
}

export const maintenanceFiles = sqliteTable(
  'maintenance_files',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    groupId: text('group_id')
      .notNull()
      .references(() => maintenanceGroups.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['source', 'library', 'sidecar'] }).notNull(),
    root: text('root').notNull(),
    rootDevice: text('root_device'),
    rootInode: integer('root_inode'),
    path: text('path').notNull(),
    device: text('device').notNull(),
    inode: integer('inode').notNull(),
    size: integer('size').notNull(),
    mtime: integer('mtime').notNull(),
    mediaFileId: text('media_file_id'),
    fileIndex: integer('file_index').notNull(),
    episodes: text('episodes', { mode: 'json' })
      .$type<MaintenanceEpisode[]>()
      .notNull(),
    linkMode: text('link_mode', { enum: mediaLinkModes }),
  },
  table => [
    index('maintenance_files_media_idx').on(table.mediaFileId),
    uniqueIndex('maintenance_files_group_path_idx').on(
      table.groupId,
      table.path,
    ),
  ],
)

export const maintenanceSuppressions = sqliteTable(
  'maintenance_suppressions',
  {
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    status: text('status', { enum: ['pending', 'cleaned'] }).notNull(),
    operationId: text('operation_id').notNull(),
  },
  table => [
    primaryKey({ columns: [table.titleId, table.season, table.episode] }),
  ],
)

export interface MaintenanceManifestPath {
  root: string
  path: string
  rootDevice: string
  rootInode: number
  device: string
  inode: number
  size: number
  mtime: number
  fileId: string
  mediaFileId: string | null
  kind: 'source' | 'library' | 'sidecar'
  /** Доказанно отсутствовавший source до начала orphan-операции */
  baselineAbsent?: true
}
export interface MaintenanceManifest {
  infoHash: string
  pieceCount: number
  paths: MaintenanceManifestPath[]
  sourceRoot?: string
  libraryOnly?: true
}
export interface MaintenanceVolumeObservation {
  volume: string
  root: string
  rootInode: number
  beforeFree: number | null
  afterFree: number | null
}
export const maintenanceOperations = sqliteTable('maintenance_operations', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  groupId: text('group_id').notNull(),
  titleId: text('title_id').notNull(),
  groupRevision: integer('group_revision').notNull(),
  ruleRevision: integer('rule_revision').notNull(),
  fingerprint: text('fingerprint').notNull(),
  manifest: text('manifest', { mode: 'json' })
    .$type<MaintenanceManifest>()
    .notNull(),
  episodes: text('episodes', { mode: 'json' })
    .$type<MaintenanceEpisode[]>()
    .notNull(),
  state: text('state', {
    enum: [
      'pending',
      'detached',
      'deleting',
      'partial',
      'cleaned',
      'blocked',
      'cancelled',
    ],
  }).notNull(),
  volumes: text('volumes', { mode: 'json' })
    .$type<MaintenanceVolumeObservation[]>()
    .notNull()
    .$defaultFn(() => []),
  engineStage: text('engine_stage').notNull().default('unknown'),
  results: text('results', { mode: 'json' })
    .$type<Record<string, 'staged' | 'removed'>>()
    .notNull()
    .$defaultFn(() => ({})),
  error: text('error'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// Explicit viewer choices, independent of episode history and following rules.
export const playbackPreferences = sqliteTable(
  'playback_preferences',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    audio: text('audio', { mode: 'json' }).$type<
      SavedTrackPreferences['audio']
    >(),
    subtitles: text('subtitles', { mode: 'json' }).$type<
      SavedTrackPreferences['subtitles']
    >(),
  },
  table => [primaryKey({ columns: [table.profileId, table.titleId] })],
)

export interface SimklCursor {
  all: string | null
  movies: string | null
  shows: string | null
}

export const simklConnections = sqliteTable('simkl_connections', {
  profileId: text('profile_id')
    .primaryKey()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  generation: text('generation').notNull(),
  accountFingerprint: text('account_fingerprint').notNull().unique(),
  account: text('account').notNull(),
  clientId: text('client_id').notNull(),
  grant: text('grant').notNull(),
  expiresAt: integer('expires_at').notNull(),
  scope: text('scope', { enum: ['read', 'write'] }).notNull(),
  pull: integer('pull', { mode: 'boolean' }).notNull().default(false),
  push: integer('push', { mode: 'boolean' }).notNull().default(false),
  reauthorize: integer('reauthorize', { mode: 'boolean' })
    .notNull()
    .default(false),
  cursor: text('cursor', { mode: 'json' }).$type<SimklCursor>(),
  lastSyncAt: integer('last_sync_at'),
  lastPullAt: integer('last_pull_at'),
  blockedUntil: integer('blocked_until').notNull().default(0),
  syncError: integer('sync_error', { mode: 'boolean' })
    .notNull()
    .default(false),
  skipped: integer('skipped').notNull().default(0),
  overflow: integer('overflow').notNull().default(0),
})

export type SimklConnection = typeof simklConnections.$inferSelect

export const simklOutbox = sqliteTable(
  'simkl_outbox',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => simklConnections.profileId, { onDelete: 'cascade' }),
    attemptId: text('attempt_id').notNull(),
    generation: text('generation').notNull(),
    diaryId: text('diary_id').notNull(),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    episode: integer('episode').notNull(),
    watchedAt: integer('watched_at').notNull(),
    simklId: integer('simkl_id'),
    state: text('state', {
      enum: ['queued', 'sending', 'uncertain', 'attention'],
    })
      .notNull()
      .default('queued'),
    // A dispatch might have reached Simkl, including after a process restart.
    dispatched: integer('dispatched', { mode: 'boolean' })
      .notNull()
      .default(false),
    retries: integer('retries').notNull().default(0),
    nextTryAt: integer('next_try_at').notNull(),
  },
  table => [
    primaryKey({ columns: [table.profileId, table.attemptId] }),
    index('simkl_outbox_schedule_idx').on(table.state, table.nextTryAt),
    index('simkl_outbox_media_idx').on(
      table.profileId,
      table.simklId,
      table.season,
      table.episode,
    ),
  ],
)

export type SimklOutbound = typeof simklOutbox.$inferSelect

export const simklReceipts = sqliteTable(
  'simkl_receipts',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    accountFingerprint: text('account_fingerprint').notNull(),
    remoteKey: text('remote_key').notNull(),
    diaryId: text('diary_id').notNull(),
    titleId: text('title_id').notNull(),
    watchedAt: integer('watched_at'),
    kind: text('kind', { enum: ['pull', 'push', 'dispatch'] }).notNull(),
  },
  table => [
    primaryKey({
      columns: [table.profileId, table.accountFingerprint, table.remoteKey],
    }),
  ],
)

export const guestMediaRequests = sqliteTable(
  'guest_media_requests',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    accountId: text('account_id')
      .notNull()
      .references(() => guestAccounts.id, { onDelete: 'cascade' }),
    titleId: text('title_id').notNull(),
    title: text('title').notNull(),
    season: integer('season').notNull(),
    episodes: text('episodes', { mode: 'json' }).$type<number[]>().notNull(),
    state: text('state', {
      enum: ['pending', 'approved', 'declined', 'cancelled', 'fulfilled'],
    }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    decidedAt: integer('decided_at', { mode: 'timestamp_ms' }),
    fulfilledAt: integer('fulfilled_at', { mode: 'timestamp_ms' }),
  },
  table => [
    index('guest_media_requests_quota_idx').on(
      table.accountId,
      table.createdAt,
    ),
    index('guest_media_requests_target_idx').on(table.titleId, table.season),
    uniqueIndex('guest_media_requests_open_idx')
      .on(table.accountId, table.titleId, table.season)
      .where(sql`state IN ('pending', 'approved')`),
  ],
)

export const guestRequestRuns = sqliteTable(
  'guest_request_runs',
  {
    id: text('id').primaryKey(),
    managed: integer('managed', { mode: 'boolean' }).notNull(),
    titleId: text('title_id').notNull(),
    season: integer('season').notNull(),
    requestId: text('request_id')
      .notNull()
      .references(() => guestMediaRequests.id, { onDelete: 'cascade' }),
    torrentId: text('torrent_id').notNull(),
    infoHash: text('info_hash').notNull(),
    files: text('files', { mode: 'json' }).$type<number[]>().notNull(),
    maxBytes: integer('max_bytes').notNull(),
    folderId: text('folder_id').notNull(),
    folderPath: text('folder_path').notNull(),
    state: text('state', {
      enum: ['starting', 'running', 'blocked', 'review', 'manual', 'finished'],
    }).notNull(),
  },
  table => [
    uniqueIndex('guest_request_runs_open_idx')
      .on(table.titleId, table.season)
      .where(sql`state <> 'finished'`),
    index('guest_request_runs_torrent_idx').on(table.torrentId),
  ],
)

export const torrentUpdateStatuses = [
  'resolving',
  'ready',
  'unchanged',
  'blocked',
  'waiting',
  'preparing',
  'committing',
  'relinked',
  'activated',
  'done',
  'cancelled',
] as const
export const torrentUpdateReasons = [
  'metadata_unavailable',
  'different_release',
  'existing_version_conflict',
  'unmapped_dependencies',
  'shared_paths',
  'snapshot_changed',
  'busy',
  'maintenance_held',
  'engine_unavailable',
  'no_space',
  'hardlinks_unavailable',
  'retry_required',
] as const
export interface TorrentUpdateManifest {
  old: {
    id: string
    infoHash: string
    name: string
    files: TorrentFileEntry[]
    downloadDir: string | null
    inEngine: boolean
  }
  next: {
    id: string
    infoHash: string
    name: string
    files: TorrentFileEntry[]
  }
  retention: Torrent['retention']
  selectedFiles: number[]
  firstFiles: number[]
  lowFiles: number[]
  pauseReason: Torrent['pauseReason']
  seedRule: Torrent['seedRule']
  targetMap: [number, number][]
  byteMap: [number, number][]
  cleanup: { root: string, paths: string[] }
  redownload: number[]
  fingerprint: string
  pathIdentities?: { path: string, dev: number, ino: number }[]
  createdLinks?: string[]
  linksCreated?: boolean
  oldForgotten?: boolean
}
// Deliberately no FK to torrents: the journal survives deletion of the old row.
export const torrentUpdates = sqliteTable(
  'torrent_updates',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    oldTorrentId: text('old_torrent_id').notNull(),
    nextTorrentId: text('next_torrent_id').notNull(),
    oldInfoHash: text('old_info_hash').notNull(),
    nextInfoHash: text('next_info_hash').notNull(),
    titleId: text('title_id'),
    status: text('status', { enum: torrentUpdateStatuses }).notNull(),
    reason: text('reason', { enum: torrentUpdateReasons }),
    snapshot: text('snapshot'),
    manifest: text('manifest', { mode: 'json' }).$type<TorrentUpdateManifest>(),
    summary: text('summary', { mode: 'json' }).$type<{
      added: string[]
      removed: string[]
      changed: string[]
      carried: number
      downloadBytes: number
    }>(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    index('torrent_updates_old_idx').on(table.oldTorrentId),
    index('torrent_updates_next_idx').on(table.nextTorrentId),
  ],
)
export type TorrentUpdate = typeof torrentUpdates.$inferSelect

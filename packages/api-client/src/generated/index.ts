/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export enum ExternalListsErrorCode {
  KeyRequired = "keyRequired",
  KeyRejected = "keyRejected",
  SourceUnavailable = "sourceUnavailable",
  SourceAmbiguous = "sourceAmbiguous",
  SourceTooLarge = "sourceTooLarge",
  ListLimit = "listLimit",
  Duplicate = "duplicate",
  RetryLater = "retryLater",
  PreviewExpired = "previewExpired",
  InvalidSource = "invalidSource",
  ProviderError = "providerError",
  NotFound = "notFound",
}

export enum MaintenanceReason {
  Disabled = "disabled",
  Legacy = "legacy",
  ManualProtection = "manual_protection",
  Favorite = "favorite",
  FollowInactive = "follow_inactive",
  ProfilesChanged = "profiles_changed",
  ProfileMissing = "profile_missing",
  NotWatched = "not_watched",
  RetentionPeriod = "retention_period",
  LatestEpisodes = "latest_episodes",
  UnknownIdentity = "unknown_identity",
  AmbiguousVersions = "ambiguous_versions",
  ExternalLibrary = "external_library",
  FileUnavailable = "file_unavailable",
  IdentityChanged = "identity_changed",
  SeedingUnknown = "seeding_unknown",
  SeedingAlways = "seeding_always",
  SeedingIncomplete = "seeding_incomplete",
  GroupIncomplete = "group_incomplete",
  ActiveOperation = "active_operation",
  ClockInvalid = "clock_invalid",
  GracePeriod = "grace_period",
  ActivePlayback = "active_playback",
}

export enum ExternalListsErrorCodeInput {
  KeyRequired = "keyRequired",
  KeyRejected = "keyRejected",
  SourceUnavailable = "sourceUnavailable",
  SourceAmbiguous = "sourceAmbiguous",
  SourceTooLarge = "sourceTooLarge",
  ListLimit = "listLimit",
  Duplicate = "duplicate",
  RetryLater = "retryLater",
  PreviewExpired = "previewExpired",
  InvalidSource = "invalidSource",
  ProviderError = "providerError",
  NotFound = "notFound",
}

export enum MaintenanceReasonInput {
  Disabled = "disabled",
  Legacy = "legacy",
  ManualProtection = "manual_protection",
  Favorite = "favorite",
  FollowInactive = "follow_inactive",
  ProfilesChanged = "profiles_changed",
  ProfileMissing = "profile_missing",
  NotWatched = "not_watched",
  RetentionPeriod = "retention_period",
  LatestEpisodes = "latest_episodes",
  UnknownIdentity = "unknown_identity",
  AmbiguousVersions = "ambiguous_versions",
  ExternalLibrary = "external_library",
  FileUnavailable = "file_unavailable",
  IdentityChanged = "identity_changed",
  SeedingUnknown = "seeding_unknown",
  SeedingAlways = "seeding_always",
  SeedingIncomplete = "seeding_incomplete",
  GroupIncomplete = "group_incomplete",
  ActiveOperation = "active_operation",
  ClockInvalid = "clock_invalid",
  GracePeriod = "grace_period",
  ActivePlayback = "active_playback",
}

export interface CandidateDiagnosticsInput {
  /**
   * @min 0
   * @max 1000000
   */
  rank: number;
  decisiveKey?:
    | "no_comparison"
    | "confidence"
    | "audioPriority"
    | "typePriority"
    | "score"
    | "seeders"
    | "id";
  /**
   * @min -1000000000
   * @max 1000000000
   */
  score: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  audioPriority?: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  typePriority?: number;
}

export interface DiagnosticMediaSnapshotInput {
  state: "available" | "unsupported" | "unknown";
  source: "html_video" | "native";
  /**
   * @min 0
   * @max 31536000
   */
  position?: number;
  /**
   * @min 0
   * @max 31536000
   */
  duration?: number;
  paused?: boolean;
  ended?: boolean;
  seeking?: boolean;
  /**
   * @min 0
   * @max 4
   */
  readyState?: number;
  /**
   * @min 0
   * @max 3
   */
  networkState?: number;
  /** @maxItems 4 */
  buffered?: {
    /**
     * @min 0
     * @max 31536000
     */
    start: number;
    /**
     * @min 0
     * @max 31536000
     */
    end: number;
  }[];
  /**
   * @min 0
   * @max 16384
   */
  width?: number;
  /**
   * @min 0
   * @max 16384
   */
  height?: number;
  /**
   * @min 0
   * @max 1000000
   */
  droppedFrames?: number;
  /**
   * @min 0
   * @max 1000000
   */
  totalFrames?: number;
  /**
   * @min -1
   * @max 1000
   */
  audioTrack?: number;
  /**
   * @min -1
   * @max 1000
   */
  subtitleTrack?: number;
  audioCodec?:
    | "aac"
    | "ac3"
    | "eac3"
    | "dts"
    | "truehd"
    | "mp3"
    | "flac"
    | "opus"
    | "vorbis"
    | "pcm"
    | "unknown";
  audioLanguage?:
    | "en"
    | "ru"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "pt"
    | "ja"
    | "ko"
    | "zh"
    | "uk"
    | "und"
    | "unknown";
  mode?: "direct" | "hls" | "unknown";
  video?: "copy" | "encode";
  audio?: "copy" | "aac";
  /** @maxItems 10 */
  reasons?: (
    | "ContainerNotSupported"
    | "VideoCodecNotSupported"
    | "VideoBitDepthNotSupported"
    | "AudioCodecNotSupported"
    | "AudioTrackSwitchNotSupported"
    | "SubtitleCodecNotSupported"
    | "HlsNotSupported"
    | "ToolsMissing"
    | "ProbeFailed"
    | "DurationUnknown"
  )[];
  hls?:
    | "unsupported"
    | "idle"
    | "loading"
    | "playing"
    | "recovering"
    | "error"
    | "unknown";
  native?:
    | "unsupported"
    | "idle"
    | "loading"
    | "playing"
    | "paused"
    | "buffering"
    | "ended"
    | "error"
    | "unknown";
}

export interface DiagnosticPlaybackNetworkInput {
  /** @pattern ^[\w-]{8,80}$ */
  torrentId?: string;
  /**
   * @min 0
   * @max 1000000
   */
  fileIndex?: number;
  stats: {
    state: "fresh" | "stale" | "error" | "unavailable" | "not_applicable";
    /**
     * @min 0
     * @max 31536000000
     */
    ageMs?: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    offsetBytes?: number;
    /**
     * @min 0
     * @max 1000000000000
     */
    downloadBytesPerSecond?: number;
    /**
     * @min 0
     * @max 1000000
     */
    peersConnected?: number;
    /**
     * @min 0
     * @max 1000000
     */
    seedersConnected?: number;
    /**
     * @min 0
     * @max 1000000
     */
    peersFound?: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    bufferedAheadBytes?: number;
    /**
     * @min 0
     * @max 31536000
     */
    estimatedBufferedAheadSeconds?: number;
  };
  clientBuffer: {
    state: "available" | "unknown" | "unsupported";
    /**
     * @min 0
     * @max 31536000
     */
    aheadSeconds?: number;
  };
}

export type DiagnosticEventInput =
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.environment";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      clientKind: "browser" | "webos" | "android";
      /** @pattern ^[\w.-]{1,40}$ */
      shellVersion?: string;
      browserFamily: "chromium" | "firefox" | "safari" | "unknown";
      /** @pattern ^\d{1,4}(?:\.\d{1,4}){0,3}$ */
      browserVersion?: string;
      osFamily:
        "webos" | "android" | "windows" | "macos" | "linux" | "ios" | "unknown";
      /** @pattern ^\d{1,4}(?:\.\d{1,4}){0,3}$ */
      osVersion?: string;
      deviceModel: "unsupported";
      assetManifest: "available" | "unavailable";
      autoNext?: boolean;
      /**
       * @min 0
       * @max 16384
       */
      maxHeight?: number;
      /**
       * @min 0
       * @max 1000000000
       */
      maxBitrate?: number;
      playerMode?: "browser" | "native" | "auto";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.error";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      source: "runtime" | "promise" | "media" | "hls" | "native";
      code:
        | "unknown"
        | "type_error"
        | "range_error"
        | "reference_error"
        | "syntax_error"
        | "uri_error"
        | "eval_error"
        | "abort_error"
        | "network_error"
        | "not_allowed"
        | "not_supported"
        | "media_aborted"
        | "media_network"
        | "media_decode"
        | "media_source"
        | "hls_network"
        | "hls_media"
        | "hls_mux"
        | "hls_other"
        | "native_playback";
      /** @maxItems 4 */
      locations: {
        /** @pattern ^[a-f0-9]{64}$ */
        assetId: string;
        /**
         * @min 1
         * @max 10000000
         */
        line: number;
        /**
         * @min 0
         * @max 10000000
         */
        column: number;
      }[];
      /**
       * @min 0
       * @max 1000000
       */
      droppedLocations: number;
      media?: DiagnosticMediaSnapshotInput;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.error_summary";
      /**
       * @min 0
       * @max 1000000
       */
      suppressed: number;
      reason: "rate_limit" | "deduplicated" | "mixed";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.snapshot";
      trigger: "transition" | "buffering" | "heartbeat" | "error";
      media: DiagnosticMediaSnapshotInput;
      network?: DiagnosticPlaybackNetworkInput;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.started";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      clientKind: "browser" | "webos" | "android";
      /** @pattern ^[\w.-]{1,40}$ */
      shellVersion?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "navigation.completed";
      route:
        | "home"
        | "title"
        | "resolve"
        | "player"
        | "sources"
        | "files"
        | "library"
        | "profile"
        | "other";
      previousRoute?:
        | "home"
        | "title"
        | "resolve"
        | "player"
        | "sources"
        | "files"
        | "library"
        | "profile"
        | "other";
      method: "push" | "replace" | "back";
      trigger: "remote" | "pointer" | "automatic" | "back";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "selection.activated";
      slot: "continue" | "title" | "episode" | "source" | "libraryVersion";
      trigger: "remote" | "pointer" | "automatic";
      /** @pattern ^[a-f0-9]{16,64}$ */
      candidateId?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.presented" | "continue.selected";
      /**
       * @min 0
       * @max 31536000
       */
      position: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration: number | null;
      next: boolean;
      followNewEpisode: boolean;
      /**
       * @min 0
       * @max 1000000
       */
      snapshotAgeMs: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.refresh";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      retained: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.route";
      branch:
        | "direct_file"
        | "library_lookup"
        | "library_single"
        | "library_picker"
        | "downloaded_file"
        | "previous_file"
        | "resolve"
        | "sources";
      outcome?:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "upnext.received";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      available: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "upnext.visibility" | "upnext.selected" | "upnext.dismissed";
      available: boolean;
      displayed: boolean;
      gate:
        | "no_target"
        | "no_sources_or_library"
        | "before_threshold"
        | "duration_unknown"
        | "panel"
        | "restarting"
        | "error"
        | "not_playing"
        | "credits"
        | "remaining"
        | "dismissed"
        | "ended";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration?: number;
      /**
       * @min 0
       * @max 31536000
       */
      remaining?: number;
      /**
       * @min 0
       * @max 31536000
       */
      thresholdSeconds?: number;
      /**
       * @min 0
       * @max 31536000
       */
      countdownSeconds?: number;
      summary?: boolean;
      everDisplayed?: boolean;
      autoNext?: boolean;
      trigger?:
        "remote" | "pointer" | "countdown" | "ended" | "OSD_next" | "exit";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "player.back";
      outcome:
        | "wake_osd"
        | "settings_step"
        | "close_panel"
        | "hide_osd"
        | "dismiss_skip"
        | "dismiss_upnext"
        | "exit";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      remaining?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "library.choice";
      outcome: "auto_single" | "selected" | "cancelled" | "deactivated";
      /**
       * @min 0
       * @max 1000000
       */
      versions: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "source.resolve" | "source.attempt" | "source.selected";
      branch:
        "requested" | "known_torrent" | "follow_pick" | "ranked_candidate";
      outcome:
        | "ready"
        | "resolving"
        | "file_found"
        | "episode_absent"
        | "metadata_timeout"
        | "open_rejected"
        | "search_failed"
        | "cancelled"
        | "stale";
      /** @pattern ^[\w-]{8,80}$ */
      presetId?: string;
      /** @pattern ^[a-f0-9]{16,64}$ */
      candidateId?: string;
      /**
       * @min 0
       * @max 3
       */
      attemptIndex?: number;
      /** @maxItems 3 */
      candidates?: {
        /** @pattern ^[a-f0-9]{16,64}$ */
        candidateId: string;
        diagnostics?: CandidateDiagnosticsInput;
        confidence: "high" | "medium" | "low";
        /**
         * @min 0
         * @max 1000000
         */
        seeders: number;
        quality:
          | "2160p"
          | "1440p"
          | "1080p"
          | "1080i"
          | "720p"
          | "576p"
          | "480p"
          | "360p"
          | null;
        resolution: {
          value: "2160p" | "1080p" | "720p" | "SD";
          basis: "probe" | "file" | "title" | "source" | "codec";
          sure: boolean;
        } | null;
        coversEpisode: boolean;
      }[];
      /**
       * @min 0
       * @max 1000000
       */
      found?: number;
      /**
       * @min 0
       * @max 1000000
       */
      eligible?: number;
      rankingApplied?: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event:
        | "playback.requested"
        | "playback.ready"
        | "playback.playing"
        | "playback.retry"
        | "playback.error"
        | "playback.closed";
      mode?: "direct" | "remux" | "transcode";
      outcome?:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 1000000
       */
      width?: number;
      /**
       * @min 0
       * @max 1000000
       */
      height?: number;
      /** @pattern ^[\w-]{8,80}$ */
      previousSession?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "progress.requested" | "progress.result";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 31536000
       */
      position: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration: number | null;
      reason: "exit" | "next" | "source_switch" | "pause" | "checkpoint";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "operation.cancelled" | "operation.stale";
      reason:
        | "superseded"
        | "back"
        | "profile_changed"
        | "deactivated"
        | "user_interaction"
        | "unmounted"
        | "timeout";
      applied?: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "poll.summary";
      kind: "files" | "probe";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      observationsComplete: boolean;
      incompleteReason?: "ttl" | "capacity" | "not_instrumented";
      /**
       * @min 0
       * @max 1000000
       */
      requests: number;
      /**
       * @min 0
       * @max 1000000
       */
      attempts: number;
      /**
       * @min 0
       * @max 1000000
       */
      errors: number;
      /**
       * @min 0
       * @max 1000000
       */
      durationMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      firstRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      lastRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      errorRequestId?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "request.result";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 1000000
       */
      attempt: number;
      /**
       * @min 100
       * @max 599
       */
      statusCode?: number;
      /**
       * @min 0
       * @max 1000000
       */
      durationMs: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continuation.consent";
      outcome:
        | "detected"
        | "accepted"
        | "sources"
        | "exit"
        | "stale"
        | "unknown"
        | "same_file"
        | "manual"
        | "not_lower"
        | "cancelled"
        | "quality_checked"
        | "opened";
      /**
       * @min 0
       * @max 1000000
       */
      baselineHeight?: number;
      /**
       * @min 0
       * @max 1000000
       */
      candidateHeight?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.buffering";
      state: "started" | "ended" | "summary";
      /**
       * @min 0
       * @max 1000000
       */
      durationMs?: number;
      /**
       * @min 0
       * @max 1000000
       */
      count?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.seek";
      /**
       * @min 0
       * @max 31536000
       */
      from: number;
      /**
       * @min 0
       * @max 31536000
       */
      to: number;
      trigger: "remote" | "pointer" | "automatic";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "player.summary";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration?: number;
      upnextAvailable: boolean;
      upnextDisplayed: boolean;
      /**
       * @min 0
       * @max 1000000
       */
      bufferingMs: number;
      /**
       * @min 0
       * @max 1000000
       */
      bufferingCount: number;
      reason: "exit" | "next" | "source_switch" | "unmounted" | "error";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "diagnostics.loss";
      reason:
        | "overflow"
        | "expiry"
        | "auth"
        | "storage"
        | "rate_limit"
        | "invalid_event";
      /**
       * @min 0
       * @max 1000000
       */
      count: number;
      /**
       * @min 0
       * @max 1000000
       */
      fromSeq?: number;
      /**
       * @min 0
       * @max 1000000
       */
      toSeq?: number;
    };

export interface DiagnosticBatchInput {
  schemaVersion: 1;
  /** @pattern ^[\w-]{8,80}$ */
  deviceId: string | null;
  /** @pattern ^[\w-]{8,80}$ */
  profileId: string;
  /**
   * @maxItems 16
   * @minItems 1
   */
  events: DiagnosticEventInput[];
}

export interface DiagnosticStatusInput {
  enabled: boolean;
  collecting: boolean;
  supportFacts?: 1;
  playbackNetwork?: 1;
  schemaVersion: 1;
  serverVersion: string;
  serverInstance: string;
  serverTime: string;
  deviceId: string | null;
  profileId: string;
  fileSinkState: "enabled" | "disabled";
  retentionState: "ok" | "degraded";
}

export interface DiagnosticAckInput {
  accepted: string[];
  duplicate: string[];
  rejected: {
    eventId: string;
    code:
      "disabled" | "level_filtered" | "invalid_event" | "journal_unavailable";
  }[];
  serverInstance: string;
  fileSinkState: "enabled" | "disabled";
}

export interface DiagnosticSettingsInput {
  enabled: boolean;
}

export interface EngineNetworkBindingInput {
  bindInterface: string;
  status:
    | "unbound"
    | "bound"
    | "missing"
    | "down"
    | "changed"
    | "permission_denied"
    | "unsupported";
  /**
   * @format ipv4
   * @pattern ^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$
   */
  boundIpv4: string | null;
  /**
   * @format ipv6
   * @pattern ^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$
   */
  boundIpv6: string | null;
  recoverable: boolean;
  interfaces: {
    name: string;
    up: boolean;
    loopback: boolean;
    ipv4: string[];
    ipv6: string[];
  }[];
}

export type SpeedtestStartInput = object;

export interface SpeedtestPhaseInput {
  /** @min 0 */
  bytesPerSecond: number | null;
  /** @min 0 */
  durationMs: number;
  /** @min 0 */
  payloadBytes: number;
  /** @min 0 */
  confirmedBytes: number;
  /** @min 0 */
  reservedBytes: number;
  shortened: boolean;
}

export interface SpeedtestSampleInput {
  /** @min 0 */
  seconds: number;
  /** @min 0 */
  bytesPerSecond: number;
  phase: "download" | "upload";
}

export interface LocalSpeedtestInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  startedAt: string;
  /** @min 0 */
  deadlineMs: number;
  /** @min 0 */
  durationMs: number;
  /** @min 0 */
  maxBytes: number;
  /** @min 0 */
  maxRequestBytes: number;
  /** @min 0 */
  maxRequests: number;
}

export interface InternetSpeedtestInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  startedAt: string;
  finishedAt: string | null;
  state: "running" | "complete" | "cancelled" | "error";
  phase: "latency" | "download" | "upload" | "finished";
  reason:
    | "complete"
    | "byte_limit"
    | "traffic_limit"
    | "request_limit"
    | "cancelled"
    | "deadline"
    | "lease_expired"
    | "route_changed"
    | "revoked"
    | "shutdown"
    | "provider_http_error"
    | "provider_protocol_error"
    | "provider_unavailable"
    | null;
  provider: "Cloudflare";
  /**
   * @min 100
   * @max 599
   */
  providerHttpStatus?: number;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  providerRetryAt?: string;
  route: "direct" | "http_proxy" | "socks5_proxy" | "env_proxy";
  dns: "system" | "doh" | "proxy";
  /** @min 0 */
  latencyMs: number | null;
  download: SpeedtestPhaseInput;
  upload: SpeedtestPhaseInput;
  /** @maxItems 102 */
  samples: SpeedtestSampleInput[];
}

export interface TitleRatingInput {
  provider: string;
  label: string;
  value: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  votes?: number;
}

export interface PosterRatingInput {
  source: "tmdb" | "imdb";
  value: number;
}

export interface CardInput {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRatingInput[];
  posterRatings?: PosterRatingInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
}

export interface TitleSeasonInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  name: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  airedEpisodeCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
}

export interface TitleReleaseInput {
  type: "premiere" | "theatrical" | "digital";
  date: string;
  country?: string;
}

export interface TitleNextEpisodeInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  airDate?: string;
}

export interface FollowWaitInput {
  until: string;
  studio?: string;
  voiceType?: string;
  language?: string;
  quality?: string;
  candidate?: {
    quality?: string;
    studio?: string;
    voiceType?: string;
    language?: string;
  };
}

export interface FollowCursorInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
}

export interface TitleFollowBriefInput {
  id: string;
  state: "active" | "paused" | "stopped" | "done";
  subscribed: boolean;
  start: FollowCursorInput;
  mode: "download" | "notify";
}

export interface TitleDetailsInput {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings: TitleRatingInput[];
  posterRatings?: PosterRatingInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  overview: string;
  genres: string[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  runtime?: number;
  backdrop?: string;
  logo?: string;
  ongoing?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  endYear?: number;
  certification?: string;
  countries: string[];
  studios: string[];
  creators: string[];
  seasons?: TitleSeasonInput[];
  tagline?: string;
  status?:
    | "rumored"
    | "planned"
    | "inProduction"
    | "postProduction"
    | "released"
    | "returning"
    | "ended"
    | "canceled"
    | "pilot";
  originalLanguage?: string;
  releases?: TitleReleaseInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  budget?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revenue?: number;
  firstAirDate?: string;
  lastAirDate?: string;
  nextEpisode?: TitleNextEpisodeInput;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeRuntime?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeCount?: number;
  follow?: TitleFollowBriefInput | null;
  hasSources?: boolean;
  hasAddonStreams?: boolean;
  hasUsenetSources?: boolean;
  hasUsenetFollow?: boolean;
}

export interface EpisodeInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  title: string;
  overview: string;
  airDate?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  runtime?: number;
  still?: string;
  follow?:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready";
  tracker?: boolean;
  followWait?: FollowWaitInput;
}

export interface SeasonDetailsInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  name: string;
  episodes: EpisodeInput[];
}

export interface PersonInput {
  id: string;
  name: string;
  role?: string;
  photo?: string;
}

export interface CrewMemberInput {
  id: string;
  name: string;
  photo?: string;
  jobs: ("director" | "creator" | "writer" | "camera" | "music" | "producer")[];
}

export interface CatalogTagInput {
  id: string;
  name: string;
}

export interface FranchisePartInput {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRatingInput[];
  posterRatings?: PosterRatingInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  current: boolean;
  watched: boolean;
}

export interface TitleExtrasInput {
  cast: PersonInput[];
  crew: CrewMemberInput[];
  similar: CardInput[];
  franchise: FranchisePartInput[];
  aka: string[];
  directors: string[];
  tags: {
    genres: CatalogTagInput[];
    studios: CatalogTagInput[];
    keywords: CatalogTagInput[];
  };
}

export interface CatalogSearchResponseInput {
  items: CardInput[];
  people: PersonInput[];
}

export interface CatalogTrendingResponseInput {
  items: CardInput[];
}

export interface CatalogDiscoverResponseInput {
  items: CardInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  page: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  totalPages: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  totalIsApproximate?: boolean;
}

export interface CatalogGenresResponseInput {
  items: CatalogTagInput[];
}

export interface BackdropInput {
  id: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  backdrop: string;
}

export interface CatalogBackdropsResponseInput {
  items: BackdropInput[];
}

export interface PersonCreditInput {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRatingInput[];
  posterRatings?: PosterRatingInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  detail?: string;
  watched: boolean;
}

export interface PersonDetailsInput {
  id: string;
  name: string;
  photo?: string;
  knownFor?:
    | "acting"
    | "directing"
    | "creator"
    | "writing"
    | "production"
    | "camera"
    | "music"
    | "editing";
  birthday?: string;
  deathday?: string;
  placeOfBirth?: string;
  biography: string;
  credits: {
    role:
      | "acting"
      | "directing"
      | "creator"
      | "writing"
      | "production"
      | "camera"
      | "music"
      | "editing";
    items: PersonCreditInput[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    total: number;
  }[];
}

export interface SourceErrorResponseInput {
  message: string;
  kind:
    | "auth"
    | "timeout"
    | "unreachable"
    | "bad_response"
    | "remote"
    | "unsupported"
    | "loopback"
    | "mdns";
}

export interface IndexerInput {
  id: string;
  name: string;
  protocol?: "torznab" | "newznab";
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  url: string;
  hasApiKey: boolean;
  hasCookie?: boolean;
  enabled: boolean;
  isPrivate: boolean;
  allowAutomation: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes: number | null;
  seedCriteriaMode: "or" | "and" | null;
  knownPrivacy: "public" | "semi_private" | "private" | null;
  managerId: string | null;
  managerKind: "prowlarr" | "jackett" | null;
  missing: boolean;
  categories: {
    id: number;
    name: string;
  }[];
  searchModes: {
    search: boolean;
    tvSearch: boolean;
    movieSearch: boolean;
  } | null;
  checkStatus:
    | "ok"
    | "auth"
    | "timeout"
    | "unreachable"
    | "bad_response"
    | "remote"
    | null;
  checkedAt: string | null;
  feed: {
    supported: boolean | null;
    checkedAt: string | null;
    probeAt: string | null;
  };
}

export interface IndexerListInput {
  items: IndexerInput[];
}

export interface CreateIndexerInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  protocol?: "torznab" | "newznab";
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  isPrivate?: boolean;
  allowAutomation?: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio?: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes?: number | null;
  seedCriteriaMode?: "or" | "and" | null;
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  /** @maxLength 8192 */
  sessionCookie?: string | null;
}

export interface UpdateIndexerInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name?: string;
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  isPrivate?: boolean;
  allowAutomation?: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio?: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes?: number | null;
  seedCriteriaMode?: "or" | "and" | null;
  enabled?: boolean;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  /** @maxLength 8192 */
  sessionCookie?: string | null;
  feed?: boolean;
}

export interface IndexerManagerInput {
  id: string;
  kind: "prowlarr" | "jackett";
  url: string;
  browserUrl: string | null;
  syncedAt: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  indexerCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missingCount: number;
  importNewznab?: boolean;
}

export interface IndexerManagerListInput {
  items: IndexerManagerInput[];
}

export interface CreateIndexerManagerInput {
  kind: "prowlarr" | "jackett";
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @format uri
   * @maxLength 2000
   */
  browserUrl?: string | null;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey: string;
  importNewznab?: boolean;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface UpdateIndexerManagerInput {
  /**
   * @format uri
   * @maxLength 2000
   */
  browserUrl: string | null;
}

export interface IndexerManagerSyncResultInput {
  manager: IndexerManagerInput;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  added: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  updated: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
}

export interface VideoResolutionInput {
  value: "2160p" | "1080p" | "720p" | "SD";
  basis: "probe" | "file" | "title" | "source" | "codec";
  sure: boolean;
}

export interface VoiceRefInput {
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
}

export interface AudioTrackInput {
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  studio?: string;
  language?: string;
}

export interface SourceCandidateInput {
  id: string;
  diagnostics?: CandidateDiagnosticsInput;
  title: string;
  indexers: string[];
  size: number | null;
  episodeSize: number | null;
  seeders: number;
  peers: number | null;
  quality:
    | "2160p"
    | "1440p"
    | "1080p"
    | "1080i"
    | "720p"
    | "576p"
    | "480p"
    | "360p"
    | null;
  resolution: VideoResolutionInput | null;
  source: string | null;
  codec: string | null;
  hdr: string[];
  audio: AudioTrackInput[];
  channels: "2.0" | "5.1" | "7.1" | null;
  subs: string[];
  voice: AudioTrackInput | null;
  voiceKeys: string[];
  audioFit: "own" | "original" | "foreign" | null;
  seasons: number[];
  episodes: {
    from: number;
    to: number;
    total?: number;
  } | null;
  isPack: boolean;
  confidence: "high" | "medium" | "low";
  pickReason:
    | "pinnedVoice"
    | "profile"
    | "bestQuality"
    | "smaller"
    | "moreSeeders"
    | "originalAudio"
    | null;
  publishedAt: string | null;
  lastWatched: boolean;
  torrentId?: string | null;
}

export interface VoiceOptionInput {
  key: string;
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  maxQuality?: "2160p" | "1080p" | "720p" | "SD";
  seeders: number;
  count: number;
  pinned: boolean;
}

export interface TitleSourcesInput {
  rankingDecisionId?: string;
  season: number | null;
  episode: number | null;
  updatedAt: string;
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  profile: {
    audioLanguages?: (
      | "original"
      | "ru"
      | "en"
      | "uk"
      | "ja"
      | "de"
      | "fr"
      | "es"
      | "it"
      | "ko"
      | "zh"
    )[];
    qualities: ("2160p" | "1080p" | "720p" | "SD")[];
    voiceTypes: ("D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original")[];
  };
  presets?: {
    defaultId: string;
    effectiveId: string;
    items: {
      id: string;
      name: string;
    }[];
  };
  pinnedVoice: VoiceRefInput | null;
  seasonCandidate: string | null;
  top: string[];
  candidates: SourceCandidateInput[];
  voices: VoiceOptionInput[];
  query: {
    current: string | null;
    suggestions: string[];
  };
  indexers: {
    total: number;
    failed: {
      name: string;
      kind:
        | "auth"
        | "timeout"
        | "unreachable"
        | "bad_response"
        | "remote"
        | "unsupported"
        | "skipped";
    }[];
  };
}

export interface PinTitleVoiceInput {
  /**
   * @min 0
   * @max 999
   */
  season: number;
  voice: VoiceRefInput | null;
}

export interface WatchTitleInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  presetId?: string;
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId?: string;
}

export interface TitleWatchInput {
  status: "ready" | "resolving";
  torrentId: string;
  fileIndex: number | null;
  candidateId: string;
}

export interface WatchErrorResponseInput {
  message: string;
  kind:
    | "no_sources"
    | "not_playable"
    | "candidate_gone"
    | "torrent_download_failed";
}

export interface OpenTitleInput {
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId: string;
  /**
   * @minLength 1
   * @maxLength 200
   */
  query?: string;
}

export interface TitleOpenInput {
  status: "ready" | "resolving";
  torrentId: string;
}

export interface FileDownloadInput {
  state: "downloading" | "downloaded" | "library";
  progress: number;
}

export interface TitleFileInput {
  fileIndex: number;
  name: string;
  size: number;
  season: number | null;
  episode: number | null;
  episodeTo?: number | null;
  position: number;
  duration: number | null;
  watched: boolean;
  download: FileDownloadInput | null;
}

export interface DownloadTitleInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  presetId?: string;
  /**
   * @min 1
   * @max 999
   */
  season?: number;
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @maxItems 10000
   * @minItems 1
   */
  files?: number[];
}

export interface TitleDownloadStartInput {
  status: "started" | "resolving";
  torrentId: string;
  candidateId: string;
  files: number;
  bytes: number;
}

export interface LibraryFileInput {
  id: string;
  name?: string;
  season: number | null;
  episode: number | null;
  episodeTo: number | null;
  quality: string | null;
  size: number;
  duration: number | null;
}

export interface EpisodeFileInput {
  torrentId: string;
  fileIndex: number;
}

export interface TitleLibraryInput {
  files: LibraryFileInput[];
  downloadedFile?: EpisodeFileInput;
}

export interface TitleDownloadInput {
  state: "downloading" | "downloaded" | "library" | null;
  progress: number;
  canKeep: boolean;
  release: {
    quality: string | null;
    voice: VoiceRefInput | null;
  } | null;
  peers: {
    connected: number;
    found: number;
  };
  speed: number;
  stalled: boolean;
  downloads: {
    torrentId: string;
    phase: "downloading" | "placing" | "unmatched";
    seasons: number[];
    progress: number;
    release: {
      quality: string | null;
      voice: VoiceRefInput | null;
    } | null;
    peers: {
      connected: number;
      found: number;
    };
    speed: number;
    stalled: boolean;
  }[];
}

export interface TitleFilesInput {
  status: "ready" | "resolving";
  name: string;
  files: TitleFileInput[];
}

export interface MarkWatchedInput {
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
  watched: boolean;
}

export interface EpisodeProgressInput {
  season: number;
  episode: number;
  position: number;
  duration: number | null;
  watched: boolean;
}

export interface SeasonReleaseInput {
  season: number;
  torrentId: string;
  quality: "2160p" | "1080p" | "720p" | "SD" | null;
  voice: VoiceRefInput | null;
  episodes: number[];
}

export interface ContinuationInput {
  decisionId?: string;
  target: {
    season: number;
    episode: number;
  };
  preferredTorrent: EpisodeFileInput | null;
  baseline: {
    file:
      | {
          kind: "torrent";
          torrentId: string;
          fileIndex: number;
        }
      | {
          kind: "library";
          mediaFileId: string;
        };
    video: {
      width: number;
      height: number;
      basis: "probe";
    } | null;
  } | null;
}

export interface ResumeTargetInput {
  decisionId?: string;
  season: number | null;
  episode: number | null;
  position: number;
  duration: number | null;
  next: boolean;
  addonHttp?: true;
  file: EpisodeFileInput | null;
  mediaFileId?: string | null;
  continuation?: ContinuationInput;
}

export interface TitleProgressInput {
  resume: ResumeTargetInput | null;
  continuation?: ContinuationInput;
  last: {
    season: number | null;
    episode: number | null;
    position: number;
    duration: number | null;
    watched: boolean;
    updatedAt: string;
    source?: {
      torrentId: string | null;
      quality: "2160p" | "1080p" | "720p" | "SD" | null;
      voice: VoiceRefInput | null;
    } | null;
  } | null;
  seasonReleases: SeasonReleaseInput[];
  episodes: EpisodeProgressInput[];
  seenEpisodes?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  }[];
}

export interface UpNextInput {
  next: {
    season: number;
    episode: number;
    title: string;
    still?: string;
    file: EpisodeFileInput | null;
  } | null;
}

export interface PlaybackTitleInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
}

export interface TitleTorrentsInput {
  items: {
    torrentId: string;
    name: string;
    status: "ready" | "resolving";
    retention: "cache" | "keep";
    needsReload: boolean;
    quality: string | null;
    voice: VoiceRefInput | null;
    size: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    fileCount: number;
    seasons: number[];
    downloading: boolean;
    downloadProgress: number | null;
    files: TitleFileInput[];
    targetFileIndex: number | null;
  }[];
}

export interface EpisodeCardInput {
  titleId: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  episodeTitle?: string;
  image?: string;
  airDate?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  newCount: number;
}

export interface CatalogRowInput {
  id:
    | "trending"
    | "trendingMovies"
    | "trendingSeries"
    | "popularMovies"
    | "popularSeries"
    | "russianSeries"
    | "nowPlaying"
    | "onTheAir"
    | "topRatedMovies"
    | "topRatedSeries"
    | "themeSpace"
    | "themeZombies"
    | "themeVampires"
    | "themeDetectives"
    | "themeSpies"
    | "themeDisasters"
    | "themeWar"
    | "themeWesterns"
    | "newEpisodes"
    | "watchlist"
    | "collection"
    | "library"
    | "libraryRecent"
    | "libraryMovies"
    | "librarySeries"
    | "libraryUnmatched"
    | "libraryDownloading"
    | "libraryHomeVideo"
    | "libraryUntitled";
  kind: "top10" | "posters" | "episodes";
  title: string;
  ref?: string;
  name?: string;
  items: CardInput[];
  episodes?: EpisodeCardInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total?: number;
}

export interface ReleaseCardInput {
  torrentId: string;
  name: string;
  matchStatus: "unsure" | "unmatched";
  suggestion: CardInput | null;
  image?: string;
  query: string;
  seasons: number[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  videos: number;
  size: number;
}

export interface ReleasesRowInput {
  id: "libraryUnmatched";
  kind: "releases";
  title: string;
  items: ReleaseCardInput[];
}

export interface FileCardInput {
  id: string;
  name: string;
  album: string | null;
  capturedAt: string | null;
  duration: number | null;
  share: number;
  thumb?: string;
}

export interface FilesRowInput {
  id: "libraryHomeVideo" | "libraryUntitled";
  kind: "files";
  title: string;
  items: FileCardInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface HomeAlbumInput {
  libraryId: string;
  album: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
  from: string | null;
  to: string | null;
  coverId: string;
  thumb?: string;
}

export interface HomeVideoSectionInput {
  albums: HomeAlbumInput[];
}

export interface HomeVideoListInput {
  items: FileCardInput[];
}

export interface ContinueCardInput {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRatingInput[];
  posterRatings?: PosterRatingInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  decisionId?: string;
  image?: string;
  season: number | null;
  episode: number | null;
  episodeTitle?: string;
  position: number;
  duration: number | null;
  next: boolean;
  addonHttp?: true;
  file: EpisodeFileInput | null;
  mediaFileId?: string | null;
  followNewEpisode?: boolean;
  continuation?: ContinuationInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId?: string;
  cycleVoiceStudio?: string | null;
  cycleVoiceType?: string | null;
  followUpdate?: {
    season: number;
    episode: number;
  };
}

export interface ContinueRowInput {
  id: "continue";
  kind: "continue";
  title: string;
  items: ContinueCardInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total?: number;
}

export type HomeRowInput =
  ContinueRowInput | ReleasesRowInput | FilesRowInput | CatalogRowInput;

export interface HomeResponseInput {
  rows: HomeRowInput[];
  hasSources: boolean;
  hasAddonStreams?: boolean;
  hasAddonCatalogs?: boolean;
  catalogError?: "notConfigured" | "unavailable";
}

export interface HttpAddonSelectionsInput {
  stream: boolean;
  subtitles: boolean;
  /** @maxItems 100 */
  catalogs: string[];
}

export interface HttpAddonErrorInput {
  kind:
    | "invalid_url"
    | "blocked_address"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_route"
    | "timeout"
    | "unavailable"
    | "bad_response"
    | "unsupported_manifest"
    | "rate_limited"
    | "busy"
    | "not_found"
    | "conflict";
  message: string;
}

export interface HttpAddonCapabilitiesInput {
  name: string;
  stream: boolean;
  subtitles: boolean;
  catalogs: {
    /** @pattern ^[0-9a-f]{64}$ */
    key: string;
    type: "movie" | "series";
    name: string;
  }[];
}

export interface HttpAddonInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  origin: string;
  enabled: boolean;
  selections: HttpAddonSelectionsInput;
  capabilities: HttpAddonCapabilitiesInput;
  lanAddresses: string[];
  checkedAt: string;
  checkError:
    | "invalid_url"
    | "blocked_address"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_route"
    | "timeout"
    | "unavailable"
    | "bad_response"
    | "unsupported_manifest"
    | "rate_limited"
    | "busy"
    | "not_found"
    | "conflict"
    | null;
}

export interface HttpAddonListInput {
  items: HttpAddonInput[];
}

export interface InspectHttpAddonInput {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
}

export interface HttpAddonPreviewInput {
  origin: string;
  addresses: string[];
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface TestHttpAddonInput {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface CreateHttpAddonInput {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
  selections?: HttpAddonSelectionsInput;
}

export interface UpdateHttpAddonInput {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
  enabled?: boolean;
  selections?: HttpAddonSelectionsInput;
}

export interface RecheckHttpAddonInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface AddonSourceInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  kind: "torrent" | "http";
  addonName: string;
  name: string;
  quality:
    | "2160p"
    | "1440p"
    | "1080p"
    | "1080i"
    | "720p"
    | "576p"
    | "480p"
    | "360p"
    | null;
}

export interface AddonSourcesInput {
  items: AddonSourceInput[];
  failed: boolean;
}

export interface PlayHttpAddonSourceInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  candidateId: string;
}

export type AddonSourcePlaybackInput =
  | {
      kind: "http";
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      launchId: string;
    }
  | {
      kind: "torrent";
      status: "resolving" | "files";
      torrentId: string;
    }
  | {
      kind: "torrent";
      status: "ready";
      torrentId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      fileIndex: number;
    };

export interface AddonCatalogRowInput {
  id: string;
  kind: "addon";
  name: string;
  type: "movie" | "series";
  items: CardInput[];
}

export interface AddonCatalogRowsInput {
  rows: AddonCatalogRowInput[];
  failed: boolean;
}

export interface MessageResponseInput {
  message: string;
}

export interface ConflictResponseInput {
  message: string;
  kind?: string;
}

export interface TooManyAttemptsResponseInput {
  message: "too_many_attempts";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  retryAfter: number;
}

export interface SeedRuleInput {
  mode: "always" | "ratio" | "time" | "never";
  /**
   * @min 0.1
   * @max 100
   */
  ratio?: number;
  /**
   * @min 1
   * @max 5256000
   */
  minutes?: number;
}

export interface TorrentSettingValuesInput {
  /**
   * @min 0
   * @max 10000000000
   */
  downloadLimit: number;
  /**
   * @min 0
   * @max 10000000000
   */
  uploadLimit: number;
  /**
   * @min 0
   * @max 100
   */
  activeDownloads: number;
  seedRule: SeedRuleInput;
  seedCache: boolean;
  /**
   * @min 1
   * @max 1000
   */
  connsPerTorrent: number;
  /**
   * @min 0
   * @max 10000
   */
  connsTotal: number;
  /**
   * @min 1024
   * @max 65535
   */
  peerPort: number;
  upnp: boolean;
  dht: boolean;
  pex: boolean;
  encryption: "prefer" | "require";
  bindInterface: string;
}

export interface UpdateTorrentSettingsInput {
  /**
   * @min 0
   * @max 10000000000
   */
  downloadLimit?: number;
  /**
   * @min 0
   * @max 10000000000
   */
  uploadLimit?: number;
  /**
   * @min 0
   * @max 100
   */
  activeDownloads?: number;
  seedRule?: SeedRuleInput;
  seedCache?: boolean;
  /**
   * @min 1
   * @max 1000
   */
  connsPerTorrent?: number;
  /**
   * @min 0
   * @max 10000
   */
  connsTotal?: number;
  /**
   * @min 1024
   * @max 65535
   */
  peerPort?: number;
  upnp?: boolean;
  dht?: boolean;
  pex?: boolean;
  encryption?: "prefer" | "require";
  /**
   * @maxLength 15
   * @pattern ^(?!\.{1,2}$)[\w.@-]*$
   */
  bindInterface?: string;
}

export interface TorrentSettingsInput {
  values: TorrentSettingValuesInput;
  defaults: TorrentSettingValuesInput;
  custom: (
    | "downloadLimit"
    | "uploadLimit"
    | "activeDownloads"
    | "seedRule"
    | "seedCache"
    | "connsPerTorrent"
    | "connsTotal"
    | "peerPort"
    | "upnp"
    | "dht"
    | "pex"
    | "encryption"
    | "bindInterface"
  )[];
  peerPortEnv: number | null;
  bindInterfaceEnv: string | null;
  networkBinding: EngineNetworkBindingInput | null;
  pendingRestart: (
    "peerPort" | "upnp" | "dht" | "pex" | "encryption" | "bindInterface"
  )[];
  restartBlocked: "not_running" | "moving" | null;
  activeStreams: number;
}

export interface RestartBlockedResponseInput {
  message: string;
  reason: "not_running" | "moving";
}

export interface EngineUnavailableResponseInput {
  message: string;
  kind: "not_installed" | "starting" | "stopped";
}

export interface TorrentDeletePreviewInput {
  /** @min 0 */
  reclaimableBytes: number;
  requiresObligationConfirmation: boolean;
}

export interface TorrentFileInput {
  index: number;
  path: string;
  size: number;
  isVideo: boolean;
  downloaded: number;
  selected: boolean;
  priority: "high" | "medium" | "low";
  downloadingFirst: boolean;
  inLibrary: boolean;
}

export interface TorrentInput {
  id: string;
  infoHash: string;
  name: string;
  source: "magnet" | "file";
  status: "resolving" | "ready" | "failed";
  error: "timeout" | "rejected" | "failed" | null;
  files: TorrentFileInput[];
  totalSize: number;
  addedAt: string;
  lastAccessAt: string | null;
  titleId: string | null;
  matchStatus: "matched" | "unsure" | "unmatched" | "ignored" | "user" | null;
  matchSuggestion: string | null;
  retention: "cache" | "keep";
  isPrivate: boolean;
  fullDownload: boolean;
  primaryTrackerHost: string | null;
  seedObligation: {
    met: boolean;
    unknown: boolean;
    requirements: {
      origin: "source" | "tracker";
      mode: "or" | "and";
      ratio: number | null;
      minutes: number | null;
      unknown?: boolean;
    }[];
    ratio: number | null;
    seededSeconds: number;
    verifiedComplete: boolean;
    leftZeroAccepted: boolean;
    startAnnounceState: "not_sent" | "attempted" | "accepted" | null;
    trackerErrorCode: string | null;
  } | null;
  inLibrary: boolean;
  pauseReason: "user" | "storage" | null;
  state:
    | "idle"
    | "partial"
    | "queued"
    | "downloading"
    | "stalled"
    | "seeding"
    | "complete"
    | "paused";
  streaming: boolean;
  progress: {
    downloaded: number;
    wanted: number;
  };
  sizeOnDisk: number;
  downloadSpeed: number;
  uploadSpeed: number;
  peers: {
    connected: number;
    found: number;
    seeders: number;
  };
  seeding: {
    rule: SeedRuleInput | null;
    effective: SeedRuleInput | null;
    uploaded: number;
    ratio: number | null;
    stopped: "ratio" | "time" | "never" | "cache" | null;
  };
}

export interface TorrentListInput {
  items: TorrentInput[];
  engine: "ready" | "not_installed" | "starting" | "stopped";
  totals: {
    downloadSpeed: number;
    uploadSpeed: number;
  };
  cache: {
    used: number;
    limit: number;
  };
}

export interface DownloadTorrentInput {
  /**
   * @maxItems 10000
   * @minItems 1
   */
  files: number[];
  /** @maxItems 10000 */
  priorities?: {
    /**
     * @min 0
     * @max 99999
     */
    index: number;
    priority: "high" | "medium" | "low";
  }[];
}

export interface UpdateTorrentPriorityInput {
  priority: "high" | "medium" | "low";
  /** @maxItems 10000 */
  files: number[];
}

export interface UpdateTorrentTitleInput {
  /** @pattern ^tmdb:(?:movie|tv):\d{1,10}$ */
  titleId: string | null;
}

export interface UpdateTorrentSeedingInput {
  rule: SeedRuleInput | null;
}

export interface UpdateRetentionInput {
  retention: "cache" | "keep";
}

export interface CreateTorrentInput {
  /**
   * @maxLength 20000
   * @pattern ^magnet:\?
   */
  magnet?: string;
  /**
   * @format base64
   * @maxLength 11184812
   * @pattern ^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$
   */
  torrentFile?: string;
}

export interface TorrentStatsInput {
  activity: "idle" | "downloading";
  peers: {
    connected: number;
    found: number;
    seeders: number;
    seedersKnown?: boolean;
  };
  downloadSpeed: number;
  downloadSpeedMeasured?: boolean;
  uploadSpeed: number;
  file: {
    size: number;
    downloaded: number;
    bufferedAhead: number;
    playbackCache?: {
      sampledAtSeconds: number;
      anchorOffset: number;
      contiguousEndOffset: number;
      bufferedUntilSeconds: number | null;
      verifiedToEnd: boolean;
    } | null;
  };
  badPieces: number;
}

export interface ConfirmTorrentUpdateInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  snapshot: string;
}

export interface TorrentUpdateInput {
  id: string;
  oldTorrentId: string;
  nextTorrentId: string | null;
  status:
    | "resolving"
    | "ready"
    | "unchanged"
    | "blocked"
    | "waiting"
    | "preparing"
    | "committing"
    | "relinked"
    | "activated"
    | "done"
    | "cancelled";
  snapshot: string | null;
  reason:
    | "metadata_unavailable"
    | "different_release"
    | "existing_version_conflict"
    | "unmapped_dependencies"
    | "shared_paths"
    | "snapshot_changed"
    | "busy"
    | "maintenance_held"
    | "engine_unavailable"
    | "no_space"
    | "hardlinks_unavailable"
    | "retry_required"
    | null;
  summary: {
    added: string[];
    removed: string[];
    changed: string[];
    carried: number;
    downloadBytes: number;
  } | null;
  torrentId: string | null;
}

export interface MaintenanceRuleOptionsInput {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
}

export interface MaintenanceRuleInput {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
  titleId: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revision: number;
  rosterChanged: boolean;
}

export interface MaintenanceConfigInput {
  rule: MaintenanceRuleInput;
  inherited: boolean;
  profiles: {
    id: string;
    name: string;
  }[];
  executorAvailable: boolean;
}

export interface MaintenanceSaveInput {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  expectedRevision: number;
}

export interface MaintenanceGroupInput {
  id: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revision: number;
  titleId: string;
  protected: boolean;
  candidate: boolean;
  reasons: MaintenanceReasonInput[];
  eligibleAt: string | null;
  eligibleSince: string | null;
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
  files: {
    name: string;
    kind: "source" | "library" | "sidecar";
    size: number;
    volume: string | null;
  }[];
  logicalBytes: number;
}

export interface MaintenancePreviewInput {
  evaluatedAt: string;
  executorAvailable: boolean;
  estimate: true;
  groups: MaintenanceGroupInput[];
  volumes: {
    volume: string | null;
    logicalBytes: number;
  }[];
}

export interface MaintenanceDefaultPreviewInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  titleCount: number;
  items: {
    titleId: string;
    preview: MaintenancePreviewInput;
  }[];
}

export interface MaintenanceProtectionInput {
  protected: boolean;
  /**
   * @min 0
   * @max 9007199254740991
   */
  expectedRevision: number;
}

export interface MaintenanceUnsuppressInput {
  /**
   * @maxItems 1000
   * @minItems 1
   */
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
}

export interface MaintenanceOperationInput {
  id: string;
  groupId: string;
  titleId: string;
  titleName: string | null;
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
  state:
    | "pending"
    | "detached"
    | "deleting"
    | "partial"
    | "cleaned"
    | "blocked"
    | "cancelled";
  engineStage: string;
  error: string | null;
  action: "none" | "retry" | "inspect_files";
  createdAt: string;
  updatedAt: string;
  volumes: {
    volume: string;
    beforeFree: number | null;
    afterFree: number | null;
    observedFreeChange: number | null;
  }[];
  files: {
    name: string;
    path: string;
    kind: "source" | "library" | "sidecar";
    result: "pending" | "staged" | "removed";
  }[];
}

export interface MaintenanceExternalFenceInput {
  id: string;
  state: string;
  action: "inspect_files" | "cancel_preserve_files" | "review_history";
  files: {
    name: string;
    path: string;
    result: "pending" | "staged" | "removed";
  }[];
}

export interface MaintenanceExecutionInput {
  enabled: boolean;
}

export interface MaintenanceStatusInput {
  executorAvailable: boolean;
  executorEnabled: boolean;
  restoreHold: boolean;
  lostCleanupHistory: boolean;
  nextRunAt: string | null;
  operations: MaintenanceOperationInput[];
  externalFences: MaintenanceExternalFenceInput[];
  defaultRule: MaintenanceRuleInput;
  rules: {
    titleId: string;
    enabled: boolean;
    /**
     * @min 1
     * @max 36500
     */
    days: number;
    /**
     * @min 1
     * @max 10000
     */
    keepLast: number | null;
    rosterChanged: boolean;
  }[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rulesEnabled: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  groups: number;
  suppressions: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    titleId: string;
    status: "pending" | "cleaned";
  }[];
}

export interface AboutResponseInput {
  version: string;
  commit?: string;
  devStand?: {
    name: string;
    branch?: string;
    snapshot?: string;
    builtAt?: string;
    dirty: boolean;
  };
  license: string;
  /** @format uri */
  sourceUrl: string;
  imdbAttribution: boolean;
}

export interface SignupInput {
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  /** @minLength 8 */
  password: string;
}

export interface SetupResponseInput {
  needsSetup: boolean;
}

export interface SigninInput {
  username: string;
  password: string;
}

export interface BackupItemInput {
  name: string;
  reason:
    | "scheduled"
    | "manual"
    | "pre-update"
    | "pre-restore"
    | "pre-import"
    | "uploaded";
  createdAt: string;
  version: string;
  size: number;
  encrypted: boolean;
  dirKind: "main" | "fallback";
}

export interface RestoreWarningInput {
  kind: string;
  params?: Record<string, string | number>;
}

export interface RestoreStatusInput {
  state: "checking" | "pending" | "done" | "failed";
  backup?: string;
  at?: string;
  reason?: string;
  params?: Record<string, string | number>;
  warnings: RestoreWarningInput[];
}

export interface BackupStatusInput {
  settings: {
    enabled: boolean;
    time: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    keepDaily: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    keepWeekly: number;
    mode: "key" | "password";
    passwordSetAt?: string;
  };
  dir: {
    path: string;
    source: "default" | "panel";
    available: boolean;
    free?: number;
    total?: number;
    sameVolumeAsDatabase: boolean;
  };
  state: {
    running?: {
      reason:
        | "scheduled"
        | "manual"
        | "pre-update"
        | "pre-restore"
        | "pre-import"
        | "uploaded";
      startedAt: string;
    };
    lastSuccessAt?: string;
    lastAttempt?: {
      at: string;
      error?: {
        kind: string;
        params: Record<string, string | number>;
      };
    };
    manual?: {
      at: string;
      error?: {
        kind: string;
        params: Record<string, string | number>;
      };
    };
    nextAt?: string;
    timezone: string;
  };
  restore?: RestoreStatusInput;
  items: BackupItemInput[];
}

export interface UpdateBackupSettingsInput {
  enabled: boolean;
  /** @pattern ^(?:[01]\d|2[0-3]):[0-5]\d$ */
  time: string;
  /**
   * @min 1
   * @max 30
   */
  keepDaily: number;
  /**
   * @min 0
   * @max 12
   */
  keepWeekly: number;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  dir?: string | null;
}

export type UpdateBackupEncryptionInput =
  | {
      mode: "key";
    }
  | {
      mode: "password";
      /**
       * @minLength 8
       * @maxLength 1024
       */
      password: string;
    };

export interface BackupDirCheckBodyInput {
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
}

export interface BackupDirCheckInput {
  path: string;
  problem:
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "overlaps_storage"
    | null;
  free: number;
  total: number;
  sameVolumeAsDatabase: boolean;
}

export interface RestoreBackupBodyInput {
  /** @maxLength 1024 */
  password?: string;
}

export interface RestoreResponseInput {
  restore: RestoreStatusInput;
}

export interface RestoreStateResponseInput {
  restore?: RestoreStatusInput;
}

export interface BackupErrorResponseInput {
  message: string;
  kind:
    | "no_space"
    | "io"
    | "integrity"
    | "dir_unavailable"
    | "busy"
    | "not_found"
    | "not_torsher"
    | "corrupt"
    | "wrong_password"
    | "newer_version"
    | "key_unavailable"
    | "too_large"
    | "account_created"
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "overlaps_storage";
  params?: Record<string, string | number>;
  field?: string;
}

export interface ConfigureUsenetInput {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  category: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  enabled: boolean;
  followEnabled: boolean;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface UsenetConfigInput {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  category: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  enabled: boolean;
  followEnabled: boolean;
  /** @maxItems 32 */
  lanAddresses: string[];
  hasApiKey: boolean;
  verified: boolean;
  restoreBlocked?: boolean;
}

export interface UsenetConfigViewInput {
  config: UsenetConfigInput | null;
}

export interface PreviewUsenetAddressInput {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
}

export interface UsenetAddressInput {
  origin: string;
  /** @maxItems 32 */
  lanAddresses: string[];
}

export interface UsenetCheckInput {
  connection:
    | "ok"
    | "invalid"
    | "auth"
    | "unavailable"
    | "category"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_version";
  pathReadable: boolean;
  /** @maxItems 32 */
  lanAddresses: string[];
}

export interface UsenetJobInput {
  id: string;
  titleId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  episode: number;
  releaseTitle: string;
  origin: "manual" | "follow";
  state:
    | "pending"
    | "submitting"
    | "queued"
    | "downloading"
    | "postProcessing"
    | "paused"
    | "importing"
    | "imported"
    | "failed"
    | "attention"
    | "released";
  problem: string | null;
  /**
   * @min 0
   * @max 1
   */
  progress: number | null;
  mediaFileId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsenetJobListInput {
  items: UsenetJobInput[];
}

export interface TitleUsenetRequestInput {
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 0
   * @max 9999
   */
  episode?: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  candidateId: string;
}

export interface TitleUsenetSourcesInput {
  items: {
    id: string;
    title: string;
    source: string;
    quality: string | null;
    size: number | null;
  }[];
  failed: boolean;
}

export interface CollectionInput {
  id: string;
  name: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
  showOnHome: boolean;
  hiddenFrom: string[];
}

export interface CollectionListInput {
  items: CollectionInput[];
}

export interface CreateCollectionInput {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
  showOnHome?: boolean;
  /** @maxItems 100 */
  hiddenFrom?: string[];
}

export interface UpdateCollectionInput {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name?: string;
  showOnHome?: boolean;
  /** @maxItems 100 */
  hiddenFrom?: string[];
}

export interface CollectionTitlesInput {
  items: CardInput[];
}

export interface CollectionErrorResponseInput {
  message: string;
  kind: "duplicate";
}

export interface StartPairingInput {
  type?: "tv" | "browser" | "other";
}

export interface PairingInput {
  secret: string;
  code: string;
  expiresAt: string;
}

export interface PairingStatusInput {
  status: "pending" | "approved" | "expired";
  expiresAt: string;
  device: {
    id: string;
    name: string;
  } | null;
}

export interface ConfirmPairingInput {
  /**
   * @minLength 1
   * @maxLength 20
   */
  code: string;
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
}

export interface ConfirmedPairingInput {
  name: string;
  type: "tv" | "browser" | "other";
}

export interface PairingErrorResponseInput {
  message: string;
  kind: "invalid" | "expired";
}

export interface DeviceInput {
  id: string;
  name: string;
  type: "tv" | "browser" | "other";
  profile: {
    id: string;
    name: string;
    color:
      | "violet"
      | "green"
      | "orange"
      | "blue"
      | "rose"
      | "teal"
      | "amber"
      | "slate";
  } | null;
  address: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  watching: boolean;
}

export interface DeviceListInput {
  items: DeviceInput[];
}

export interface UpdateDeviceInput {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
}

export interface ExternalListsErrorResponseInput {
  message: ExternalListsErrorCodeInput;
}

export interface ExternalListCountsInput {
  /**
   * @min 0
   * @max 9007199254740991
   */
  found: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  added: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  existing: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  handled: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  excluded: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  restricted: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  watched: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  unmatched: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  pending: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  deferred: number;
}

export interface ExternalListLastResultInput {
  status: "complete" | "partial" | "error";
  counts: ExternalListCountsInput | null;
  error: ExternalListsErrorCodeInput | null;
}

export interface ExternalListInput {
  /**
   * @minLength 1
   * @maxLength 128
   */
  id: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  sourceId: number;
  name: string;
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  media: "all" | "movie" | "tv";
  intervalHours: 12 | 24 | 48;
  paused: boolean;
  running: boolean;
  /**
   * @min 0
   * @max 9007199254740991
   */
  lastAttemptAt: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  lastReadAt: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  nextRunAt: number | null;
  lastResult: ExternalListLastResultInput | null;
}

export interface ExternalListSettingsInput {
  hasKey: boolean;
  keyRejected: boolean;
  lists: ExternalListInput[];
}

export interface UpdateExternalListKeyInput {
  /**
   * @minLength 1
   * @maxLength 256
   * @pattern ^[\x21-\x7E]+$
   */
  apiKey: string | null;
}

export interface ExternalListPreviewInputInput {
  /**
   * @minLength 1
   * @maxLength 512
   */
  source: string;
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  media: "all" | "movie" | "tv";
  intervalHours: 12 | 24 | 48;
  /**
   * @minLength 1
   * @maxLength 128
   */
  listId?: string;
}

export interface ExternalListPreviewTokenInput {
  /**
   * @minLength 1
   * @maxLength 128
   */
  token: string;
}

export interface ExternalListPreviewJobInput {
  /**
   * @minLength 1
   * @maxLength 128
   */
  token: string;
  status: "pending" | "ready" | "error";
  preview?: {
    name: string;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    sourceId: number;
    /**
     * @minLength 1
     * @maxLength 128
     */
    profileId: string;
    counts: ExternalListCountsInput;
    items: {
      /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
      titleId: string;
      title: string;
    }[];
  };
  error?: ExternalListsErrorCodeInput;
}

export interface UpdateExternalListInput {
  paused: boolean;
}

export interface ExternalListExclusionInput {
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
  titleId: string;
}

export interface ExternalListExclusionsInput {
  items: {
    /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
    titleId: string;
    title: string | null;
  }[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  nextOffset: number | null;
}

export type FollowVoicePolicyInput =
  | {
      mode: "auto";
    }
  | {
      mode: "any";
    }
  | {
      mode: "prefer";
      /**
       * @minLength 1
       * @maxLength 100
       */
      studio: string;
    }
  | {
      mode: "only";
      /**
       * @minLength 1
       * @maxLength 100
       */
      studio: string;
    };

export interface FollowVoiceResolutionInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  source: "explicit" | "season_pin" | "inherited_pin" | "profile" | "none";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  sourceSeason: number | null;
  active: boolean;
}

export interface FollowVoicesResponseInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  updatedAt: string | null;
  stale: boolean;
  cache: "miss" | "hit";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  indexerCount: number;
  failed: {
    id: string;
    name: string;
    kind:
      | "auth"
      | "timeout"
      | "unreachable"
      | "bad_response"
      | "remote"
      | "unsupported"
      | "skipped";
  }[];
  items: {
    studio: string;
    types: ("D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original")[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    count: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    seeders: number;
    maxQuality?: "2160p" | "1080p" | "720p" | "SD";
    found: boolean;
    saved: boolean;
    inherited: boolean;
  }[];
}

export interface FollowTitleInput {
  voicePolicy?: FollowVoicePolicyInput;
  /**
   * @minLength 1
   * @maxLength 100
   */
  voiceStudio?: string | null;
  voiceStrict?: boolean;
  requireRussian?: boolean;
  /**
   * @min 0
   * @max 168
   */
  waitHours?: number;
  qualityPreset?: "best" | "uhd" | "compact";
  mode?: "download" | "notify";
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
}

export interface OpenFollowPickInput {
  /**
   * @min 0
   * @max 999
   */
  season: number;
  /**
   * @min 0
   * @max 9999
   */
  episode: number;
  intent?: "follow-ready";
}

export interface FollowEpisodeOrderInput {
  savedOrderId: "custom" | string | null;
  releaseGroup: string | null;
  /** @pattern ^[a-f\d]{64}$ */
  revision: string | null;
  confirmation: {
    releaseTitle: string;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    absolute: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  orders:
    | {
        /** @pattern ^[a-f\d]{24}$ */
        id: string;
        name: string;
      }[]
    | null;
}

export interface FollowEpisodeOrderCatalogInput {
  seasons: {
    /**
     * @min 1
     * @max 999
     */
    number: number;
    name: string;
  }[];
  episodes: {
    /**
     * @min 1
     * @max 9999
     */
    number: number;
    name: string;
    airDate: string | null;
  }[];
}

export interface PreviewFollowEpisodeOrderInput {
  groupId: "custom" | string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  releaseTitle: string;
  /**
   * @min 1
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
}

export interface UpdateFollowEpisodeOrderInput {
  groupId: "custom" | string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  releaseTitle: string;
  /**
   * @min 1
   * @max 999
   */
  season: number;
  /**
   * @min 1
   * @max 9999
   */
  episode: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  tmdbEpisodeId: number;
  /** @pattern ^[a-f\d]{64}$ */
  revision: string | null;
}

export interface FollowEpisodeOrderReleasesInput {
  status: "ready" | "no_indexers" | "unavailable";
  items: {
    title: string;
    indexer: string;
    publishedAt: string | null;
    detailsUrl: string | null;
  }[];
}

export interface FollowEpisodeOrderSavedInput {
  groupId: "custom" | string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  absolute: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  episode: number;
}

export interface FollowEpisodeOrderExampleInput {
  groupId: "custom" | string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  absolute: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  episode: number;
  releaseGroup: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  tmdbEpisodeId: number;
  name: string;
  airDate: string | null;
}

export interface UpdateFollowInput {
  voicePolicy?: FollowVoicePolicyInput;
  /**
   * @minLength 1
   * @maxLength 100
   */
  voiceStudio?: string | null;
  voiceStrict?: boolean;
  requireRussian?: boolean;
  /**
   * @min 0
   * @max 168
   */
  waitHours?: number;
  qualityPreset?: "best" | "uhd" | "compact";
  mode?: "download" | "notify";
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  state?: "active" | "paused";
}

export interface FollowFirstEpisodesInput {
  searching?: FollowCursorInput;
  missing?: FollowCursorInput;
  downloading?: FollowCursorInput;
  noSpace?: FollowCursorInput;
}

export interface TitleFollowInput {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursorInput;
  voicePolicy?:
    | FollowVoicePolicyInput
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisodeInput | null;
  voiceResolution?: FollowVoiceResolutionInput;
  subscribed: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  profileCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  voice: {
    studio?: string;
    type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
    pinned: boolean;
  } | null;
  quality: {
    value: string;
    lowered: boolean;
  };
  waiting: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  counts: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    downloading: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    noSpace: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    missing: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    searching: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    ready: number;
  };
  first: FollowFirstEpisodesInput;
  ready: FollowCursorInput | null;
}

export interface TitleFollowResponseInput {
  follow: TitleFollowInput | null;
  canEdit: boolean;
}

export interface FollowProfileInput {
  id: string;
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
}

export interface FollowEpisodeInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  airDate?: string;
  state:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready";
  waitUntil?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  candidates: number;
}

export interface FollowEpisodeCountsInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  upcoming: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  searching: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waiting: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  downloading: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  noSpace: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  inLibrary: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ready: number;
}

export interface FollowSummaryInput {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursorInput;
  voicePolicy?:
    | FollowVoicePolicyInput
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisodeInput | null;
  voiceResolution?: FollowVoiceResolutionInput;
  titleId: string;
  title: string | null;
  poster?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  profiles: FollowProfileInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  wanted: number;
  counts: FollowEpisodeCountsInput;
  first: FollowFirstEpisodesInput;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  waitUntil?: string;
  waiting?: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface FollowListResponseInput {
  items: FollowSummaryInput[];
}

export interface FollowDetailsInput {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursorInput;
  voicePolicy?:
    | FollowVoicePolicyInput
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisodeInput | null;
  voiceResolution?: FollowVoiceResolutionInput;
  titleId: string;
  title: string | null;
  poster?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  profiles: FollowProfileInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  wanted: number;
  counts: FollowEpisodeCountsInput;
  first: FollowFirstEpisodesInput;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  waitUntil?: string;
  waiting?: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  };
  createdAt: string;
  updatedAt: string;
  episodes: FollowEpisodeInput[];
  lastSearchAt: string | null;
  nextSearchAt: string | null;
  searchRequested: boolean;
  episodeOrder?: {
    mode: "tmdb" | "custom";
    releaseGroup: string;
  } | null;
}

export interface FollowCandidateInput {
  id: string;
  title: string;
  infoHash?: string;
  indexers: string[];
  size?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  seeders: number;
  quality?: string;
  studio?: string;
  voiceType?: string;
  verdict: "grab" | "pending" | "rejected";
  rejections: {
    code: string;
    type: "permanent" | "temporary";
    params?: Record<string, string | number>;
  }[];
  blocked: boolean;
}

export interface FollowCandidatesResponseInput {
  firstSeenAt: string | null;
  items: FollowCandidateInput[];
}

export interface FollowActivityItemInput {
  id: string;
  at: string;
  kind:
    | "found"
    | "pending"
    | "grabbed"
    | "picked"
    | "downloaded"
    | "upgraded"
    | "failed"
    | "blocklisted"
    | "missing"
    | "search"
    | "gap"
    | "unsure"
    | "topic_updated";
  followId: string | null;
  titleId: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number | null;
  episodes: number[];
  releaseTitle: string | null;
  indexer: string | null;
  torrentId: string | null;
  params: Record<string, any>;
}

export interface FollowActivityResponseInput {
  items: FollowActivityItemInput[];
  hasMore: boolean;
}

export interface FollowQueueItemInput {
  kind: "pending" | "downloading" | "no_space";
  followId: string;
  titleId: string;
  followState: "active" | "paused" | "stopped" | "done";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  episodes: number[];
  releaseTitle: string;
  until?: string;
  waitFor?: {
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
  };
  size?: number;
  torrentId?: string;
  progress?: number | null;
  resolving?: boolean;
}

export interface FollowQueueResponseInput {
  items: FollowQueueItemInput[];
}

export interface BlocklistItemInput {
  id: string;
  titleId: string;
  infoHash: string | null;
  releaseTitle: string;
  reason: "stalled" | "user" | "failed_check";
  episodes:
    | {
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        season: number;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episode: number;
      }[]
    | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface BlocklistResponseInput {
  items: BlocklistItemInput[];
}

export interface BlockReleaseInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  followId: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  candidateId: string;
}

export interface FollowSettingsInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rssIntervalMin: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  searchesPerHour: number;
  defaults: {
    /**
     * @min 0
     * @max 168
     */
    waitHours: number;
    /**
     * @min 0
     * @max 168
     */
    movieWaitHours: number;
    qualityPreset: "best" | "uhd" | "compact";
    requireRussian: "auto" | "always" | "never";
    mode: "download" | "notify";
  };
  audio: {
    value:
      | "original"
      | "ru"
      | "en"
      | "uk"
      | "ja"
      | "de"
      | "fr"
      | "es"
      | "it"
      | "ko"
      | "zh";
    source: "auto" | "user";
  } | null;
}

export interface UpdateFollowSettingsInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rssIntervalMin?: number;
  /**
   * @min 1
   * @max 60
   */
  searchesPerHour?: number;
  defaults?: {
    /**
     * @min 0
     * @max 168
     */
    waitHours?: number;
    /**
     * @min 0
     * @max 168
     */
    movieWaitHours?: number;
    qualityPreset?: "best" | "uhd" | "compact";
    requireRussian?: "auto" | "always" | "never";
    mode?: "download" | "notify";
  };
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
}

export interface ScheduleItemInput {
  titleId: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  episodeTitle?: string;
  airDate: string;
  image?: string;
  followed: boolean;
  state:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready"
    | null;
  studio?: string;
  mediaFileId?: string;
}

export interface ScheduleResponseInput {
  upcoming: ScheduleItemInput[];
  recent: ScheduleItemInput[];
}

export interface GuestRequestInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  titleId: string;
  title: string;
  season: number | null;
  episodes: number[];
  availableEpisodes: number[];
  state: "pending" | "approved" | "declined" | "cancelled" | "fulfilled";
  available: boolean;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  createdAt: string;
  account?: string;
  hasExistingDownload?: boolean;
  problem?: "space" | "review" | "manual";
}

export interface PlayerSettingsInput {
  autoNext: boolean;
  subtitleSize: "s" | "m" | "l";
  subtitleBackground: "none" | "shadow" | "box";
  subtitlePosition?: "default" | "higher";
  subtitleColor?: "default" | "dimmed";
}

export interface UpdatePlayerSettingsInput {
  autoNext?: boolean;
  subtitleSize?: "s" | "m" | "l";
  subtitleBackground?: "none" | "shadow" | "box";
  subtitlePosition?: "default" | "higher";
  subtitleColor?: "default" | "dimmed";
}

export interface ProfileInput {
  id: string;
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language: "ru_RU" | "en_US" | "zh_CN" | null;
  hasPin: boolean;
  ageLimit: 6 | 12 | 16 | 18 | null;
  posterRatings: ("tmdb" | "imdb")[];
  player: PlayerSettingsInput;
}

export interface ProfileListInput {
  items: ProfileInput[];
  currentId: string;
  selected: boolean;
}

export interface CreateProfileInput {
  /**
   * @minLength 1
   * @maxLength 40
   */
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language?: "ru_RU" | "en_US" | "zh_CN" | null;
  ageLimit?: 6 | 12 | 16 | 18 | null;
  /** @maxItems 10 */
  posterRatings?: ("tmdb" | "imdb")[];
  /** @pattern ^\d{4}$ */
  pin?: string;
}

export interface UpdateProfileInput {
  /**
   * @minLength 1
   * @maxLength 40
   */
  name?: string;
  color?:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language?: "ru_RU" | "en_US" | "zh_CN" | null;
  ageLimit?: 6 | 12 | 16 | 18 | null;
  /** @maxItems 10 */
  posterRatings?: ("tmdb" | "imdb")[];
}

export interface SetProfilePinInput {
  /** @pattern ^\d{4}$ */
  pin: string;
}

export interface SelectProfileInput {
  /** @pattern ^\d{4}$ */
  pin?: string;
}

export interface ProfileMoveConflictInput {
  kind: "personalMoveConflict";
  reason: "originTitle" | "originEpisode" | "cycleIdentity";
}

export interface PinErrorResponseInput {
  message: string;
  kind: "wrong_pin" | "locked";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  attemptsLeft: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  retryAfter: number | null;
}

export interface GuestPolicyInput {
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestAccountInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  username: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  active: boolean;
  createdAt: string;
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestInvitationInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestListInput {
  accounts: GuestAccountInput[];
  invitations: GuestInvitationInput[];
}

export interface GuestResetLinkInput {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  expiresAt: string;
}

export interface GuestInvitationLinkInput {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  expiresAt: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
}

export interface GuestInvitationAcceptInput {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password: string;
}

export interface GuestResetAcceptInput {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password: string;
}

export interface GuestCredentialsInput {
  /** @maxLength 256 */
  username: string;
  /** @maxLength 1024 */
  password: string;
}

export interface GuestMeInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  username: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  profile: ProfileInput;
  canRequest: boolean;
  kind: "browser" | "tv" | "jellyfin";
}

export interface GuestDeviceInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  kind: "browser" | "tv" | "jellyfin";
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface GuestDevicesInput {
  devices: GuestDeviceInput[];
}

export interface GuestPairingStartInput {
  code: string;
  /** @pattern ^[\w-]{43}$ */
  secret: string;
  expiresAt: string;
}

export interface GuestPairingConfirmInput {
  /**
   * @minLength 1
   * @maxLength 32
   */
  code: string;
}

export interface GuestPairingSecretInput {
  /** @pattern ^[\w-]{43}$ */
  secret: string;
}

export interface GuestPairingClaimInput {
  status: "pending" | "paired";
}

export interface TitleCollectionRefInput {
  id: string;
  name: string;
  contains: boolean;
}

export interface TitleMineInput {
  watchlist: boolean;
  favorite: boolean;
  /**
   * @min 1
   * @max 10
   */
  rating: number | null;
  status: "watching" | "waiting" | "watched" | "dropped" | null;
  collections: TitleCollectionRefInput[];
}

export interface UpdateTitleMineInput {
  watchlist?: boolean;
  favorite?: boolean;
  /**
   * @min 1
   * @max 10
   */
  rating?: number | null;
  dropped?: boolean;
}

export interface MineSectionInput {
  id:
    | "continue"
    | "watchlist"
    | "favorites"
    | "ratings"
    | "collection"
    | "watched"
    | "dropped";
  collectionId?: string;
  name?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
}

export interface MineResponseInput {
  sections: MineSectionInput[];
}

export interface MineItemsInput {
  items: CardInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface HistoryEntryInput {
  title: CardInput;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number | null;
  position: number;
  duration: number | null;
  watched: boolean;
  watchedAt: string;
}

export interface ProfileHistoryInput {
  items: HistoryEntryInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface WatchTogetherBindingInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  memberId: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  instanceId: string;
}

export interface WatchTogetherSourceInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId: string;
  title: PlaybackTitleInput;
  /**
   * @min 0
   * @exclusiveMin true
   */
  durationSec: number;
}

export interface WatchTogetherSnapshotInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  stateVersion: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  controlVersion: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  preparationGeneration: number;
  phase: "paused" | "preparing" | "playing" | "closed";
  /** @min 0 */
  anchorPositionSec: number;
  /** @min 0 */
  anchorServerTimeMs: number;
  /**
   * @min 0
   * @exclusiveMin true
   */
  durationSec: number;
  members: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    memberId: string;
    name?: string;
    role: "host" | "participant";
    status: "preparing" | "ready" | "buffering" | "catchingUp" | "disconnected";
  }[];
}

export interface WatchTogetherStateInput {
  binding: WatchTogetherBindingInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  source: WatchTogetherSourceInput;
  snapshot: WatchTogetherSnapshotInput;
  pending: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    requestId: string;
    name: string;
  }[];
}

export interface WatchTogetherInvitationInput {
  /** @pattern ^\d{6}$ */
  code: string;
  /** @pattern ^[\w-]{22}$ */
  token: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  expiresInSec: number;
}

export interface WatchTogetherCreateInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  sessionId: string;
  /**
   * @min 0
   * @max 1000000
   */
  positionSec: number;
}

export interface WatchTogetherCreatedInput {
  binding: WatchTogetherBindingInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  source: WatchTogetherSourceInput;
  snapshot: WatchTogetherSnapshotInput;
  pending: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    requestId: string;
    name: string;
  }[];
  invitation: WatchTogetherInvitationInput;
}

export type WatchTogetherJoinInput =
  | {
      /** @pattern ^\d{6}$ */
      code: string;
      /** @pattern ^[0-9a-f]{32}$ */
      clientId: string;
    }
  | {
      /** @pattern ^[\w-]{22}$ */
      token: string;
      /** @pattern ^[0-9a-f]{32}$ */
      clientId: string;
    };

export interface WatchTogetherRequestInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
}

export interface WatchTogetherJoinPollInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
  /** @pattern ^[0-9a-f]{32}$ */
  clientId: string;
}

export type WatchTogetherJoinStateInput =
  | {
      status: "pending";
    }
  | {
      status: "admitted";
      state: WatchTogetherStateInput;
    };

export interface WatchTogetherActionInput {
  binding: WatchTogetherBindingInput;
}

export interface WatchTogetherAdmissionInput {
  binding: WatchTogetherBindingInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
  admit: boolean;
}

export interface WatchTogetherPresenceInput {
  binding: WatchTogetherBindingInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  pulseId?: string;
}

export interface WatchTogetherClockInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /** @min 0 */
  t1: number;
  /** @min 0 */
  t2: number;
}

export type WatchTogetherCommandInput =
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "play";
    }
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "pause";
    }
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "seek";
      /**
       * @min 0
       * @max 1000000
       */
      positionSec: number;
    };

export type WatchTogetherCommandResultInput =
  | {
      kind: "accepted";
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
    }
  | {
      kind: "conflict";
      snapshot: WatchTogetherSnapshotInput;
    };

export type WatchTogetherReportInput =
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "buffering";
    }
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "catchingUp";
    }
  | {
      binding: WatchTogetherBindingInput;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "ready";
      /**
       * @min 0
       * @max 1000000
       */
      actualPositionSec: number;
      hasUsableBuffer: boolean;
      canPlay: boolean;
      /**
       * @min 0
       * @max 60000
       */
      rttMs: number;
    };

export interface WatchTogetherReportResultInput {
  accepted: boolean;
}

export interface WatchTogetherKickInput {
  binding: WatchTogetherBindingInput;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  targetMemberId: string;
}

export interface SubtitleProviderStatusInput {
  kind: "ready" | "auth" | "unavailable" | "quota";
  /**
   * @min 0
   * @max 9007199254740991
   */
  remainingDownloads?: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  remainingSearches?: number;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  resetAt?: string;
}

export interface SubtitleSettingsInput {
  languages: (
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw"
  )[];
  openSubtitles: {
    configured: boolean;
    deviceSearch: boolean;
    autoDownload: boolean;
    languages: (
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw"
    )[];
    connection?: SubtitleProviderStatusInput;
  };
  subdl: {
    configured: boolean;
    connection?: SubtitleProviderStatusInput;
  };
}

export interface UpdateSubtitleSettingsInput {
  openSubtitles?: {
    /**
     * @minLength 1
     * @maxLength 1024
     */
    apiKey?: string;
    /**
     * @minLength 1
     * @maxLength 1024
     */
    username?: string;
    /**
     * @minLength 1
     * @maxLength 1024
     */
    password?: string;
    deviceSearch?: boolean;
    autoDownload?: boolean;
    /** @maxItems 12 */
    languages?: (
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw"
    )[];
    disconnect?: boolean;
  };
  subdl?: {
    /**
     * @minLength 1
     * @maxLength 1024
     */
    apiKey?: string;
    disconnect?: boolean;
  };
}

export interface SubtitleSearchContextInput {
  providers: ("opensubtitles" | "subdl" | "addon")[];
  languages: (
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw"
  )[];
  defaultLanguage:
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw";
  canRemove: boolean;
}

export interface SubtitleSearchInputInput {
  language:
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw";
}

export interface SubtitleApplyInputInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  resultId: string;
}

export interface SubtitleSearchResponseInput {
  items: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    provider: "opensubtitles" | "subdl" | "addon";
    language:
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw";
    addonName?: string;
    release: string;
    match: "hash" | "release" | "title";
    forced?: boolean;
    hearingImpaired?: boolean;
  }[];
  issues: {
    provider: "opensubtitles" | "subdl" | "addon";
    kind: "unavailable" | "quota" | "auth";
  }[];
}

export type ViewingStartInput =
  | {
      /**
       * @minLength 1
       * @maxLength 100
       */
      requestId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      playerId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      clientId: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId?: string;
      intent: "join";
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      expectedGeneration?: number;
    }
  | {
      /**
       * @minLength 1
       * @maxLength 100
       */
      requestId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      playerId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      clientId: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId?: string;
      intent: "restart";
      /**
       * @min 0
       * @max 9007199254740991
       */
      expectedGeneration: number;
    };

export interface ViewingAttemptInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  attemptId: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  generation: number;
  state: "open" | "completed" | "abandoned";
  current?: boolean;
}

export interface ViewingCheckpointInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  playerId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  line: number;
  kind: "playback" | "seek" | "pause" | "stop" | "source_switch";
}

export interface ViewingAttemptResponseInput {
  attempt: ViewingAttemptInput | null;
  source?:
    | {
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        fileIndex: number;
      }
    | {
        /**
         * @minLength 1
         * @maxLength 100
         */
        mediaFileId: string;
      };
  voiceStudio?: string;
}

export interface DeviceProfileInput {
  /** @maxItems 10 */
  containers: ("mp4" | "webm" | "mkv" | "avi" | "ts" | "other")[];
  /** @maxItems 20 */
  video: string[];
  /** @maxItems 20 */
  audio: string[];
  audioTracks: boolean;
  embeddedSubtitles: boolean;
  hls: boolean;
}

export interface SubtitleOffsetInput {
  /**
   * @min -30000
   * @max 30000
   */
  offsetMs: number;
}

export interface CreatePlaybackInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @min 0
   * @max 99999
   */
  fileIndex?: number;
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  addonLaunchId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  addonSessionId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   * @pattern ^[\w-]+$
   */
  addonOperationId?: string;
  addonSubtitles?: true;
  title?: PlaybackTitleInput;
  device?: DeviceProfileInput;
  language?: "ru_RU" | "en_US" | "zh_CN";
  /**
   * @min 0
   * @max 9999
   */
  audioStream?: number;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle?: string | null;
  /**
   * @min 0
   * @max 1000000
   */
  startPosition?: number;
  /**
   * @minLength 1
   * @maxLength 200
   */
  voiceStudio?: string;
  viewing?: ViewingStartInput;
  room?: WatchTogetherBindingInput;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
}

export interface PlaybackStartConflictInput {
  message: string;
  kind?: "viewingAttemptConflict";
}

export interface UpdatePlaybackPreferencesInput {
  /**
   * @min 0
   * @max 9999
   */
  audioStream?: number;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle?: string | null;
}

export interface MediaAudioTrackInput {
  index: number;
  language: string | null;
  title: string | null;
  codec: string;
  channels: number | null;
  bitrate: number | null;
  default: boolean;
  studio: string | null;
  voiceType: string | null;
}

export interface MediaSubtitleTrackInput {
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  id: string;
  language: string | null;
  title: string | null;
  codec: string;
  external: boolean;
  forced: boolean;
  default: boolean;
  burnIn: boolean;
  /**
   * @min -30000
   * @max 30000
   */
  offsetMs?: number;
  downloaded?: boolean;
}

export interface MediaInfoInput {
  container: "mp4" | "webm" | "mkv" | "avi" | "ts" | "other";
  video: {
    codec: string;
    width: number | null;
    height: number | null;
    hdr: boolean;
  } | null;
  audio: MediaAudioTrackInput[];
  subtitles: MediaSubtitleTrackInput[];
}

export interface PlaybackInput {
  sessionId: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  observationGeneration?: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  roomMediaGeneration?: number;
  viewing?: ViewingAttemptInput;
  skipSegments?: {
    id: string;
    kind: "intro" | "credits";
    /** @min 0 */
    start: number;
    /**
     * @min 0
     * @exclusiveMin true
     */
    end: number;
    source: "audio" | "visual";
  }[];
  status: "probing" | "ready";
  mode: "direct" | "hls" | null;
  streamUrl: string | null;
  hlsTimestampOffset?: number;
  externalUrl: string | null;
  title: string;
  fileName: string;
  size: number;
  duration: number | null;
  startPosition: number | null;
  media: MediaInfoInput | null;
  audioStream: number | null;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle: string | null;
  subtitleSearch?: SubtitleSearchContextInput;
  preferenceMismatch?: ("audio" | "subtitles")[];
  audioSwitch: "platform" | "restart";
  reasons: string[];
  transcode: {
    audio: "copy" | "aac";
    video: {
      encoder: "software" | "vaapi" | "nvenc";
      width: number;
      height: number;
      toneMapping: "gpu" | "software" | null;
    } | null;
  } | null;
}

export interface PlaybackObservationInputInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  generation: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  playerId: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  sequence: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  previousSessionId?: string;
  state: "playing" | "paused" | "stopped" | "completed";
  reason?: "user_exit" | "replaced" | "error";
}

export interface PlaybackObservationResponseInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  sessionId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  renewGeneration?: string;
}

export interface PlaybackErrorInput {
  error: "unsupported" | "corrupt" | "unknown";
  /**
   * @min 1
   * @max 4
   */
  mediaError?: number;
  /** @maxLength 300 */
  detail?: string;
  /**
   * @min 0
   * @max 1000000
   */
  position?: number;
}

export interface SubtitleCuesInput {
  cues: {
    start: number;
    end: number;
    text: string;
  }[];
  done: boolean;
}

export interface InsufficientStorageResponseInput {
  message: string;
  kind: "no_space" | "cache_limit";
  needed: number;
  available: number;
  free: number;
  minFree: number;
  cacheLimit: number;
}

export interface UpdateWatchStateInput {
  event?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    clientId: string;
    /**
     * @min 1
     * @max 9007199254740991
     */
    sequence: number;
  };
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  sessionId?: string;
  /**
   * @min 0
   * @max 9999
   */
  appliedAudioStream?: number | null;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @min 0
   * @max 99999
   */
  fileIndex?: number;
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId?: string;
  addonHttp?: true;
  /**
   * @min 0
   * @max 1000000
   */
  position: number;
  /**
   * @min 0
   * @max 1000000
   */
  duration?: number;
  title?: PlaybackTitleInput;
  viewing?: ViewingCheckpointInput;
}

export interface WatchStateInput {
  torrentId: string | null;
  fileIndex: number | null;
  mediaFileId: string | null;
  position: number;
  duration: number | null;
  updatedAt: string;
  accepted?: boolean;
  rejection?: "stale" | "viewingConflict";
}

export interface MinePersonalErrorInput {
  kind:
    | "profileChanged"
    | "notFound"
    | "conflict"
    | "invalidDate"
    | "invalidEpisode"
    | "catalogUnavailable";
}

export interface MineBootstrapInput {
  version: 1;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  language: "ru_RU" | "en_US" | "zh_CN" | null;
  timeZone: string;
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  today: string;
  start:
    | {
        kind: "section";
        section:
          | "continue"
          | "recommendations"
          | "schedule"
          | "overview"
          | "diary"
          | "watched"
          | "watchlist"
          | "favorites"
          | "ratings"
          | "dropped";
      }
    | {
        kind: "collection";
        /**
         * @minLength 1
         * @maxLength 100
         */
        collectionId: string;
      };
  collections: {
    id: string;
    name: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number | null;
  }[];
  counts: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    continue: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    schedule: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watched: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watchlist: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    favorites: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ratings: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    dropped: number | null;
  };
}

export interface MineSectionCountsInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  counts: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    continue: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watched: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watchlist: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    favorites: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ratings: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    dropped: number;
  };
  collections: {
    id: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineStartResponseInput {
  start:
    | {
        kind: "section";
        section:
          | "continue"
          | "recommendations"
          | "schedule"
          | "overview"
          | "diary"
          | "watched"
          | "watchlist"
          | "favorites"
          | "ratings"
          | "dropped";
      }
    | {
        kind: "collection";
        /**
         * @minLength 1
         * @maxLength 100
         */
        collectionId: string;
      };
}

export interface MineEntryMetadataInput {
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year: number | null;
  poster: string | null;
  episodeTitle: string | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  runtimeMinutes: number | null;
  genres: string[];
  countries: string[];
}

export interface MineDiaryEntryInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  episode: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  kind: "movie" | "episode" | "series";
  date:
    | {
        precision: "instant";
        /**
         * @format date-time
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
         */
        instant: string;
      }
    | {
        precision: "day";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day: string;
      }
    | {
        precision: "unknown";
      };
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  calendarDay: string | null;
  origin: "playback" | "manual" | "letterboxd" | "trakt" | "simkl";
  /** @pattern ^https:\/\/simkl\.com\/(?:movies|tv)\/[1-9]\d*$ */
  sourceUrl?: string;
  rewatch: boolean;
  /** @maxLength 10000 */
  note: string | null;
  /** @maxLength 1000 */
  viewingContext: string | null;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId: string | null;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  createdAt: string;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  updatedAt: string;
  metadata: MineEntryMetadataInput | null;
}

export interface MineDiaryCreatedInput {
  entry: MineDiaryEntryInput | null;
}

export interface MineDiaryPageInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  entries: MineDiaryEntryInput[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  distinctTitles: number;
  olderCursor: string | null;
  newerCursor: string | null;
  months: {
    /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
    month: string | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineDiaryMonthsInput {
  months: {
    /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
    month: string | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineOverviewInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  timeZone: string;
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  today: string;
  period: string;
  totals: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    movies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episodes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    series: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    rewatch: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    days: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    distinctMovies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    distinctEpisodes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeMinutes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeKnown: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeUnknown: number;
  };
  days: {
    /**
     * @format date
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
     */
    day: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
  recent: MineDiaryEntryInput[];
  interests: {
    source: "diary" | "ratingsAndFavorites";
    genres: {
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      value: number;
      label: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      count: number;
    }[];
    countries: {
      value: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      count: number;
    }[];
    /**
     * @min 0
     * @max 9007199254740991
     */
    titlesWithMetadata: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    titles: number;
  };
  previousMarks: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    movies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    series: number;
    examples: {
      /**
       * @minLength 1
       * @maxLength 100
       */
      titleId: string;
      metadata: MineEntryMetadataInput | null;
    }[];
  };
}

export interface MineCycleInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  state: "active" | "paused" | "ended";
  start: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  };
  target: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  };
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  updatedAt: string;
  resume: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    /** @min 0 */
    position: number;
    /** @min 0 */
    duration: number | null;
    source:
      | {
          kind: "torrent";
          torrentId: string;
          /**
           * @min 0
           * @max 9007199254740991
           */
          fileIndex: number;
        }
      | {
          kind: "library";
          mediaFileId: string;
        }
      | null;
    voiceStudio: string | null;
    voiceType: string | null;
    next: boolean;
  } | null;
}

export interface MineTitlePersonalInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  /** @maxLength 10000 */
  note: string | null;
  continuation: "normal" | "paused" | "hidden";
  notInterested: boolean;
  status: "watching" | "waiting" | "watched" | "dropped" | null;
  seen: {
    title: boolean;
    episode: boolean | null;
  };
  cycle: MineCycleInput | null;
}

export interface MinePersonalContinueInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    titleId: string;
    kind: "movie" | "series";
    metadata: MineEntryMetadataInput | null;
    continuation: "normal" | "paused" | "hidden";
    cycle: MineCycleInput | null;
    normalResume: {
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
      /** @min 0 */
      position: number;
      /** @min 0 */
      duration: number | null;
      source:
        | {
            kind: "torrent";
            torrentId: string;
            /**
             * @min 0
             * @max 9007199254740991
             */
            fileIndex: number;
          }
        | {
            kind: "library";
            mediaFileId: string;
          }
        | null;
      voiceStudio: string | null;
      voiceType: string | null;
      next: boolean;
    } | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ownRating: number | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
}

export interface MinePersonalWatchedInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    titleId: string;
    kind: "movie" | "series";
    metadata: MineEntryMetadataInput | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ownRating: number | null;
  }[];
}

export interface LibraryFolderInput {
  id: string;
  path: string;
  hint: "auto" | "movies" | "shows";
  status: "ok" | "empty" | "offline" | "denied" | "scanning";
  watcher: "on" | "network" | "failed" | "off" | null;
  error: string | null;
  scannedAt: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  files: number;
  size: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  pending: number;
}

export interface LibraryInput {
  id: string;
  kind: "video" | "home";
  name: string;
  managed: boolean;
  /** @maxItems 50 */
  exclude: string[];
  watch: boolean;
  hiddenProfiles: string[];
  folders: LibraryFolderInput[];
}

export interface LibraryListInput {
  items: LibraryInput[];
}

export interface CreateLibraryInput {
  kind: "video" | "home";
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
  hint?: "auto" | "movies" | "shows";
}

export interface UpdateLibraryInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name?: string;
  /** @maxItems 50 */
  exclude?: string[];
  watch?: boolean;
  /** @maxItems 50 */
  hiddenProfiles?: string[];
}

export interface AddLibraryFolderInput {
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
  hint?: "auto" | "movies" | "shows";
}

export interface FolderPathErrorResponseInput {
  message: string;
  kind:
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "duplicate";
}

export interface FolderBrowseInput {
  path: string;
  parent: string | null;
  entries: {
    name: string;
    path: string;
  }[];
}

export interface UnmatchedGroupInput {
  folderId: string;
  libraryName: string;
  group: string;
  name: string;
  status: "unsure" | "unmatched";
  suggestion: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  files: number;
  size: number;
}

export interface UnmatchedGroupListInput {
  items: UnmatchedGroupInput[];
}

export interface LibraryFileItemInput {
  id: string;
  folderId: string;
  relPath: string;
  size: number;
  duration: number | null;
  state: "present" | "missing";
  titleId: string | null;
  matchStatus: "matched" | "unsure" | "unmatched" | "ignored" | null;
  capturedAt: string | null;
  capturedAtSource: "tags" | "name" | "file" | "user" | null;
}

export interface LibraryFileListInput {
  items: LibraryFileItemInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface UpdateLibraryFileInput {
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  capturedAt: string | null;
}

export interface SetGroupTitleInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  folderId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  group: string;
  /** @pattern ^tmdb:(?:movie|tv):\d{1,10}$ */
  titleId: string | null;
  /** @maxItems 5000 */
  episodes?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    id: string;
    /**
     * @min 0
     * @max 999
     */
    season: number;
    /**
     * @min 1
     * @max 9999
     */
    episode: number | null;
    /**
     * @min 1
     * @max 9999
     */
    episodeTo?: number | null;
  }[];
}

export interface GroupPreviewInput {
  items: {
    id: string;
    relPath: string;
    video: boolean;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episodeTo: number | null;
  }[];
}

export interface LibraryNotifyBindingInput {
  /**
   * @minLength 1
   * @maxLength 256
   */
  folderId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  branch: "movies" | "shows";
  /**
   * @minLength 1
   * @maxLength 256
   */
  libraryId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  location: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
}

export interface LibraryNotifyServerInput {
  /**
   * @minLength 1
   * @maxLength 256
   */
  id: string;
  name: string;
  version: string;
}

export interface LibraryNotifyConnectionInput {
  provider: "plex" | "jellyfin";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  enabled: boolean;
  hasToken: boolean;
  server: LibraryNotifyServerInput;
  /** @maxItems 32 */
  lanAddresses: string[];
  bindings: LibraryNotifyBindingInput[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  pendingCount: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skippedCount: number;
  acceptedAt: string | null;
  retryAt: string | null;
  errorKind:
    | "invalid"
    | "auth"
    | "unavailable"
    | "needs_confirmation"
    | "address_changed"
    | "blocked"
    | "unsupported"
    | "mapping"
    | "stale"
    | "expired"
    | "overflow"
    | null;
}

export interface LibraryNotifyViewInput {
  roots: {
    /**
     * @minLength 1
     * @maxLength 256
     */
    id: string;
    /**
     * @minLength 1
     * @maxLength 4096
     */
    path: string;
  }[];
  connections: LibraryNotifyConnectionInput[];
}

export interface PreviewLibraryNotifyAddressInput {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
}

export interface LibraryNotifyAddressInput {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  /** @maxItems 32 */
  addresses: string[];
  private: boolean;
}

export interface CheckLibraryNotifyInput {
  provider: "plex" | "jellyfin";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 512
   */
  token?: string;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface LibraryNotifyCheckInput {
  server: LibraryNotifyServerInput;
  libraries: {
    /**
     * @minLength 1
     * @maxLength 256
     */
    id: string;
    name: string;
    branches: ("movies" | "shows")[];
    locations: string[];
  }[];
  /** @maxItems 32 */
  lanAddresses: string[];
}

export type LibraryNotifyUpdateInput =
  | {
      /**
       * @minLength 1
       * @maxLength 2000
       */
      url: string;
      /**
       * @minLength 1
       * @maxLength 512
       */
      token?: string;
      /** @maxItems 32 */
      lanAddresses?: string[];
      enabled: true;
      /**
       * @minLength 1
       * @maxLength 256
       */
      expectedServerId: string;
      /**
       * @maxItems 64
       * @minItems 1
       */
      bindings: LibraryNotifyBindingInput[];
    }
  | {
      enabled: false;
    };

export interface LibraryNotifyErrorInput {
  kind:
    | "invalid"
    | "auth"
    | "unavailable"
    | "needs_confirmation"
    | "address_changed"
    | "blocked"
    | "unsupported"
    | "mapping"
    | "stale"
    | "expired"
    | "overflow";
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface LogEntryInput {
  id: number;
  seq: number;
  time: string;
  level: "debug" | "info" | "warn" | "error";
  source:
    | "server"
    | "engine"
    | "playback"
    | "storage"
    | "sources"
    | "catalog"
    | "network"
    | "notifications"
    | "auth"
    | "backups"
    | "client";
  message: string;
  details?: string;
  context?: Record<string, string | number | boolean>;
  repeat?: number;
}

export interface LogsResponseInput {
  entries: LogEntryInput[];
  reportCapability?: {
    version: 1;
  };
  level: "debug" | "info" | "warn" | "error";
  levelLocked: boolean;
  hasMore: boolean;
  instance: string;
  window?: {
    oldest: string | null;
    newest: string | null;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    capacity: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    retained: number;
    evicted: boolean;
  };
}

export interface LogLevelBodyInput {
  level: "info" | "debug";
}

export interface LogLevelResponseInput {
  level: "debug" | "info" | "warn" | "error";
}

export interface MineRecommendationItemInput {
  card: CardInput;
  backdrop: string | null;
  genres: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    id: number;
    name: string;
  }[];
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  runtimeMinutes: number | null;
  episode: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  reason:
    | {
        kind: "ratedSeed";
        titleId: string;
        title: string;
        /**
         * @min 6
         * @max 10
         */
        rating: number;
      }
    | {
        kind: "favoriteSeed";
        titleId: string;
        title: string;
      }
    | {
        kind: "watchedSeed";
        titleId: string;
        title: string;
      }
    | {
        kind: "watchlistSince";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day: string;
      }
    | {
        kind: "selectedGenre";
        genre: {
          /**
           * @min 0
           * @exclusiveMin true
           * @max 9007199254740991
           */
          id: number;
          name: string;
        };
      }
    | null;
}

export interface MineRecommendationsInput {
  profileId: string;
  /** @maxItems 12 */
  items: MineRecommendationItemInput[];
  genres: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    id: number;
    name: string;
  }[];
  hasPersonalSignals: boolean;
  refresh:
    | {
        state: "idle";
      }
    | {
        state: "pending";
      }
    | {
        state: "backoff";
        /**
         * @min 0
         * @max 9007199254740991
         */
        retryAfterMs: number;
      }
    | {
        state: "unavailable";
        /**
         * @min 0
         * @max 9007199254740991
         */
        retryAfterMs: number;
        cause: "config" | "network";
      };
}

export interface MineRecommendationExclusionsInput {
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: CardInput[];
}

export interface SharedWatchlistGrantInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  expectedProfileId: string;
  /** @pattern ^\d{4}$ */
  pin: string;
}

export interface SharedWatchlistProfilesInput {
  profiles: {
    id: string;
    name: string;
    hasPin: boolean;
  }[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  count?: number;
  policyVersion?: string;
}

export interface SharedWatchlistAccessInput {
  allowed: boolean;
  policyVersion?: string;
}

export interface SharedWatchlistInput {
  allowed: boolean;
  policyVersion?: string;
  canGrant: boolean;
  canRevoke: boolean;
  needsPartnerPermission: boolean;
  items: {
    id: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    year?: number;
    poster?: string;
  }[];
}

export interface NetRouteErrorResponseInput {
  message: string;
  field: "match" | "proxy" | "dohUrl";
  kind: "invalid" | "duplicate" | "default_route";
}

export interface NetRouteInput {
  id: string;
  match: string;
  isDefault: boolean;
  via: "direct" | "socks5h" | "http";
  proxy: string | null;
  envProxy: boolean;
  hasUsername: boolean;
  hasPassword: boolean;
  dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
  dohUrl: string | null;
  updatedAt: string;
}

export interface NetRouteListInput {
  items: NetRouteInput[];
}

export interface CreateNetRouteInput {
  /**
   * @minLength 1
   * @maxLength 253
   */
  match: string;
  via: "direct" | "socks5h" | "http";
  /**
   * @minLength 1
   * @maxLength 300
   */
  proxy?: string;
  /** @maxLength 300 */
  username?: string;
  /** @maxLength 300 */
  password?: string;
  /** @default "system" */
  dns?: "system" | "quad9" | "google" | "cloudflare" | "custom";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  dohUrl?: string;
}

export interface UpdateNetRouteInput {
  /**
   * @minLength 1
   * @maxLength 253
   */
  match?: string;
  via?: "direct" | "socks5h" | "http";
  /**
   * @minLength 1
   * @maxLength 300
   */
  proxy?: string;
  /** @maxLength 300 */
  username?: string | null;
  /** @maxLength 300 */
  password?: string | null;
  dns?: "system" | "quad9" | "google" | "cloudflare" | "custom";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  dohUrl?: string | null;
}

export interface NetRouteOrderInput {
  /** @maxItems 500 */
  ids: string[];
}

export interface DnsProviderListInput {
  items: {
    id: "system" | "quad9" | "google" | "cloudflare" | "custom";
    name: string;
    url: string;
  }[];
}

export interface NetHostInput {
  id: string;
  host: string;
  hostname: string;
  kind: "tmdb" | "tmdb_images" | "manager" | "indexer";
  label: string;
  route: {
    id: string;
    match: string;
    via: "direct" | "socks5h" | "http";
    dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
    envProxy: boolean;
  };
  checking: boolean;
  status: "ok" | "dns" | "doh" | "timeout" | "refused" | "tls" | "http" | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  httpStatus: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  latencyMs: number | null;
  dnsSpoofed: boolean;
  checkedAt: string | null;
}

export interface NetCheckStateInput {
  running: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  done: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  finishedAt: string | null;
  hosts: NetHostInput[];
}

export interface StartNetCheckInput {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  host?: string;
}

export interface ImdbDatasetStatusInput {
  enabled: boolean;
  state: "off" | "empty" | "updating" | "ready" | "error";
  updatedAt?: string;
  checkedAt?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count?: number;
  error?: {
    kind: "unavailable" | "invalid";
    at: string;
  };
}

export interface MetadataSettingsInput {
  tmdb: {
    source: "custom" | "env" | "app" | "none";
    defaultKey: "env" | "app" | null;
  };
  imdb: ImdbDatasetStatusInput;
}

export interface UpdateImdbSettingsInput {
  enabled: boolean;
}

export interface UpdateMetadataSettingsInput {
  /**
   * @minLength 16
   * @maxLength 1000
   */
  tmdbKey: string | null;
}

export interface CheckMetadataKeyInput {
  /**
   * @minLength 16
   * @maxLength 1000
   */
  tmdbKey?: string;
}

export interface MetadataKeyCheckInput {
  ok: boolean;
  kind: "rejected" | "unavailable" | "missing" | null;
}

export interface GpuEncoderInput {
  encoder: "vaapi" | "nvenc";
  device: string | null;
  name: string | null;
  vendor: "intel" | "amd" | "nvidia" | null;
  lowPower: boolean;
  decode: string[];
}

export interface GpuFailureInput {
  encoder: "vaapi" | "nvenc";
  device: string | null;
  error: string;
}

export interface PlaybackSettingsInput {
  accel: "auto" | "software";
  encoder: "software" | "vaapi" | "nvenc" | null;
  gpus: GpuEncoderInput[];
  failed: GpuFailureInput[];
  software: boolean;
  softwareFps: number | null;
  softwareMaxHeight: number;
  gpuToneMapping: boolean;
  softwareToneMapping: boolean;
  toneMappingFps: number | null;
  toneMappingMaxHeight: number;
  checkedAt: string;
}

export interface UpdatePlaybackSettingsInput {
  accel: "auto" | "software";
}

export interface ReleaseInfoInput {
  version: string;
  publishedAt?: string;
  url: string;
  notes: string[];
  prerelease: boolean;
}

export interface UpdateStatusResponseInput {
  current: {
    version: string;
    commit?: string;
  };
  docsUrl: string;
  enabled: boolean;
  channel: "stable" | "beta";
  state:
    | "off"
    | "dev"
    | "unsupported"
    | "unknown"
    | "checking"
    | "current"
    | "available"
    | "error";
  latest?: ReleaseInfoInput;
  checkedAt?: string;
  error?: {
    kind: "unavailable" | "rate_limited" | "invalid" | "not_found";
    at: string;
  };
}

export interface UpdateSettingsBodyInput {
  enabled: boolean;
  channel: "stable" | "beta";
}

export interface DismissUpdateBodyInput {
  /**
   * @minLength 1
   * @maxLength 64
   */
  version: string;
}

export interface OverviewUpdateInput {
  version: string;
  publishedAt?: string;
  url: string;
  notes: string[];
  channel: "stable" | "beta";
  docsUrl: string;
}

export interface AttentionItemInput {
  kind:
    | "maintenance_failed"
    | "maintenance_restore_hold"
    | "engine_down"
    | "engine_bind_unavailable"
    | "engine_crashed"
    | "storage_low"
    | "storage_paused"
    | "library_copies"
    | "library_offline"
    | "library_unmatched"
    | "library_watcher"
    | "indexer_error"
    | "indexer_missing"
    | "dns_spoofing"
    | "host_unreachable"
    | "tmdb_key_invalid"
    | "media_accel_failed"
    | "backup_failed"
    | "backup_dir_unavailable"
    | "follow_no_space"
    | "follow_feed_limited";
  severity: "error" | "warning";
  section:
    | "downloads"
    | "library"
    | "storage"
    | "backups"
    | "sources"
    | "network"
    | "metadata"
    | "playback"
    | "logs"
    | "follow";
  params: {
    count?: number;
    name?: string;
    reason?: string;
    free?: number;
    minFree?: number;
    need?: number;
  };
}

export interface OverviewResponseInput {
  startedAt: string;
  version: string;
  attention: AttentionItemInput[];
  update?: OverviewUpdateInput;
  load: {
    cpuCores: number | null;
    cpuCapacity: number | null;
    memoryBytes: number | null;
    memoryCacheBytes: number | null;
    memoryLimit: number | null;
    receiveBps: number | null;
    sendBps: number | null;
    history: {
      time: number;
      cpuPeak?: number | null;
      cpuCores: number | null;
      memoryBytes: number | null;
      receiveBps: number | null;
      sendBps: number | null;
    }[];
    historyRange: "1m" | "15m" | "1h" | "24h" | "7d" | "14d";
    historyStepMs: number;
    historyEnd: number;
    playbackActive: boolean;
    analysis: {
      stage: "credits" | "fingerprint" | "matching" | "waiting" | "paused";
      checked: number;
      total: number;
    } | null;
    thumbnails: {
      checked: number;
      total: number;
    } | null;
  };
  downloads: {
    total: number;
    active: number;
    downloadSpeed: number;
    uploadSpeed: number;
  };
  storage: {
    usedByCache: number;
    cacheLimit: number | null;
    free: number | null;
    total: number | null;
    minFree: number | null;
  };
  sources: {
    ok: number;
    total: number;
  };
  devices: {
    total: number;
    watching: number;
  };
  playback: PlaybackSettingsInput | null;
  backups: {
    enabled: boolean;
    lastSuccessAt?: string;
    failing: boolean;
  };
}

export interface NotificationParamsInput {
  count?: number;
  name?: string;
  reason?: string;
  free?: number;
  minFree?: number;
  need?: number;
  version?: string;
  from?: string;
  type?: string;
  titleId?: string;
  names?: {
    ru_RU?: string;
    en_US?: string;
    zh_CN?: string;
  };
  episodes?: string;
  season?: number;
  studio?: string;
  voiceType?: string;
  quality?: string;
  wait?: {
    studio?: string;
    voiceType?: string;
    quality?: string;
  };
  until?: string;
  own?: string;
  episodesTo?: number;
  episodesTotal?: number;
  days?: number;
}

export interface NotificationItemInput {
  id: string;
  kind:
    | "problem"
    | "update_available"
    | "server_updated"
    | "download_completed"
    | "maintenance_completed"
    | "device_paired"
    | "guest_request_created"
    | "channel_failing"
    | "follow_downloaded"
    | "follow_ready"
    | "follow_waiting"
    | "follow_other_voice"
    | "follow_upgraded"
    | "follow_topic_updated"
    | "follow_missing";
  problem?:
    | "maintenance_failed"
    | "maintenance_restore_hold"
    | "engine_down"
    | "engine_bind_unavailable"
    | "engine_crashed"
    | "storage_low"
    | "storage_paused"
    | "library_copies"
    | "library_offline"
    | "library_unmatched"
    | "library_watcher"
    | "indexer_error"
    | "indexer_missing"
    | "dns_spoofing"
    | "host_unreachable"
    | "tmdb_key_invalid"
    | "media_accel_failed"
    | "backup_failed"
    | "backup_dir_unavailable"
    | "follow_no_space"
    | "follow_feed_limited";
  severity: "error" | "warning" | "info";
  section?:
    | "downloads"
    | "library"
    | "storage"
    | "backups"
    | "sources"
    | "network"
    | "metadata"
    | "playback"
    | "logs"
    | "follow"
    | "about"
    | "people"
    | "notifications";
  params: NotificationParamsInput;
  createdAt: string;
  readAt?: string;
  resolvedAt?: string;
}

export interface NotificationListInput {
  items: NotificationItemInput[];
  nextCursor?: string;
  unread: number;
}

export interface NotificationUnreadCountInput {
  count: number;
}

export type MarkNotificationsReadBodyInput =
  | {
      /**
       * @maxItems 100
       * @minItems 1
       */
      ids: string[];
    }
  | {
      all: true;
    };

export interface PlaybackWebhookAddressBodyInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url?: string;
}

export interface PlaybackWebhookPreviewInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  confirmation: string;
  addresses: string[];
}

export type NotificationChannelConfigInput = Record<
  string,
  string | number | boolean | null
>;

export interface NotificationChannelBodyInput {
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  /**
   * @minLength 1
   * @maxLength 80
   */
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  /** @format uri */
  panelUrl?: string | null;
  config: NotificationChannelConfigInput;
  playback?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    deviceId: string;
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    confirmation?: string;
  };
  /** @maxItems 5 */
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
}

export interface NotificationChannelInput {
  id: string;
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  panelUrl?: string;
  config: NotificationChannelConfigInput;
  secrets: string[];
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
  lastSentAt?: string;
  lastError?: {
    kind: string;
    at: string;
  };
  createdAt: string;
}

export interface NotificationChannelListInput {
  kinds: ("telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email")[];
  items: NotificationChannelInput[];
  playbackDevices?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    name: string;
  }[];
}

export interface NotificationChannelEnabledBodyInput {
  enabled: boolean;
}

export interface NotificationChannelConfigErrorInput {
  message: string;
  fields: string[];
}

export interface NotificationChannelTestBodyInput {
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  /**
   * @minLength 1
   * @maxLength 80
   */
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  /** @format uri */
  panelUrl?: string | null;
  config: NotificationChannelConfigInput;
  playback?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    deviceId: string;
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    confirmation?: string;
  };
  /** @maxItems 5 */
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
  id?: string;
}

export interface NotificationChannelTestResultInput {
  ok: boolean;
  kind?:
    | "unauthorized"
    | "not_found"
    | "rate_limited"
    | "unavailable"
    | "invalid_response"
    | "invalid_config"
    | "address_changed";
  status?: number;
}

export interface TelegramChatsBodyInput {
  /** @maxLength 200 */
  token?: string;
  id?: string;
}

export interface TelegramChatsInput {
  ok: boolean;
  kind?:
    | "unauthorized"
    | "not_found"
    | "rate_limited"
    | "unavailable"
    | "invalid_response"
    | "invalid_config"
    | "address_changed";
  chats: {
    id: string;
    title: string;
    type: string;
  }[];
}

export interface CreateProfileImportInput {
  /**
   * @maxItems 20
   * @minItems 1
   */
  files: {
    /**
     * @minLength 1
     * @maxLength 255
     */
    name: string;
    /** @minLength 1 */
    data: string;
  }[];
}

export interface ImportFormatErrorResponseInput {
  message: string;
  kind:
    | "unsupported"
    | "broken"
    | "tooLarge"
    | "tooMany"
    | "empty"
    | "serverExport"
    | "newerVersion";
  file?: string;
}

export interface ImportPreviewInput {
  sources: ("imdb" | "letterboxd" | "trakt" | "torsher")[];
  ratings: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    conflicts: number;
  };
  watchlist: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  watched?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  notFound: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
  conflictSamples: {
    titleId: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    current: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    incoming: number;
  }[];
  conflictsDated: boolean;
  progress?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    updated: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  favorites?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  dropped?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
}

export interface ImportJobInput {
  id: string;
  state: "matching" | "ready" | "failed";
  progress: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    done: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    total: number;
  };
  error?: "catalog";
  preview?: ImportPreviewInput;
}

export interface ImportSummaryInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  imported: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unchanged: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped?: number;
}

export interface ImportOverviewInput {
  job: ImportJobInput | null;
  last: {
    id: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    appliedAt: string;
    summary: ImportSummaryInput;
    canUndo: boolean;
  } | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
}

export interface ApplyProfileImportInput {
  conflicts: "keep" | "replace" | "newer";
}

export interface AppliedImportInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  imported: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unchanged: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped?: number;
  id: string;
}

export interface UndoneImportInput {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  restored: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  kept: number;
}

export interface UnmatchedImportRowInput {
  id: string;
  list: "rating" | "watchlist" | "watched" | "history";
  status: "unsure" | "notFound";
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year: number | null;
  kind: "movie" | "series" | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rating: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  historyCount?: number;
  suggestion: CardInput | null;
}

export interface UnmatchedImportRowsInput {
  items: UnmatchedImportRowInput[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface MatchImportRowInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
}

export interface HistoryMatchConflictInput {
  kind: "historyMatchConflict";
  reason: "titleKind" | "sourceIdentity";
}

export interface JellyfinImportErrorInput {
  kind:
    | "address"
    | "addressChanged"
    | "httpsRequired"
    | "auth"
    | "unsupported"
    | "response"
    | "limit"
    | "busy"
    | "expired"
    | "catalog"
    | "profileChanged";
}

export interface JellyfinConnectionBodyInput {
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url: string;
}

export interface JellyfinConnectionInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  address: string;
  addresses: string[];
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  expiresAt: string;
}

export interface JellyfinPreviewBodyInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  /**
   * @minLength 1
   * @maxLength 256
   */
  username: string;
  /** @maxLength 1024 */
  password: string;
}

export interface JellyfinPreviewStartedInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
}

export interface JellyfinPreviewInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  state: "reading" | "ready" | "failed";
  source?: {
    server: string;
    user: string;
  };
  movies?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    added: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    existing: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    skipped: number;
  };
  episodes?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    added: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    existing: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    skipped: number;
  };
  skipped?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    invalid: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    unmatched: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    restricted: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    duplicate: number;
  };
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  lastActivityAt?: string;
  logoutWarning?: boolean;
  error?:
    | "address"
    | "addressChanged"
    | "httpsRequired"
    | "auth"
    | "unsupported"
    | "response"
    | "limit"
    | "busy"
    | "expired"
    | "catalog"
    | "profileChanged";
}

export interface SourcePresetInput {
  id: string;
  /**
   * @minLength 1
   * @maxLength 64
   */
  name: string;
  /**
   * @maxItems 4
   * @minItems 4
   */
  qualities: ("1080p" | "2160p" | "720p" | "SD")[];
  voiceTypes: ("D" | "MVO" | "DVO" | "AVO" | "VO" | "L")[];
  /**
   * @maxItems 11
   * @minItems 1
   */
  audioLanguages: (
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
  )[];
}

export interface SourceSettingsInput {
  defaultPresetId: string;
  presets: SourcePresetInput[];
}

export interface UpdateSourceSettingsInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  defaultPresetId: string;
}

export interface CreateSourcePresetInput {
  /**
   * @minLength 1
   * @maxLength 64
   */
  name: string;
}

export interface UpdateSourcePresetInput {
  /**
   * @maxItems 11
   * @minItems 1
   */
  audioLanguages?: (
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
  )[];
  /**
   * @minLength 1
   * @maxLength 64
   */
  name?: string;
  makeDefault?: boolean;
  /**
   * @maxItems 4
   * @minItems 4
   */
  qualities?: ("1080p" | "2160p" | "720p" | "SD")[];
  voiceTypes?: ("D" | "MVO" | "DVO" | "AVO" | "VO" | "L")[];
}

export interface ThumbnailSettingsInput {
  automatic: boolean;
  running: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  completed: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  generated: number;
}

export interface UpdateThumbnailSettingsInput {
  automatic: boolean;
}

export interface SimklDeviceInputInput {
  scope: "read" | "write";
}

export interface SimklDirectionsInputInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  expectedGeneration: string;
  pull: boolean;
  push: boolean;
}

export interface SimklSyncInputInput {
  mode: "auto" | "manual" | "full";
}

export interface SimklStatusInput {
  available: boolean;
  connection: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    generation: string;
    account: string;
    scope: "read" | "write";
    pull: boolean;
    push: boolean;
    reauthorize: boolean;
  } | null;
  challenge: {
    scope: "read" | "write";
    userCode: string;
    verificationUri: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    expiresAt: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    nextPollAt: string;
  } | null;
  syncing: boolean;
  syncError: boolean;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  lastSyncAt: string | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  pending: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  issues: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped: number;
  revokeWarning: boolean;
}

export interface SimklErrorInput {
  kind:
    | "unavailable"
    | "profile"
    | "busy"
    | "identity"
    | "scope"
    | "expired"
    | "denied"
    | "provider";
}

export interface WizardStateInput {
  active: boolean;
  step: "storage" | "network" | "sources" | "done";
  skipped: ("storage" | "network" | "sources" | "done")[];
  completedAt: string | null;
}

export interface UpdateWizardInput {
  step: "storage" | "network" | "sources" | "done";
  /** @maxItems 4 */
  skipped: ("storage" | "network" | "sources" | "done")[];
  completed: boolean;
}

export interface StorageDirCheckInput {
  path: string;
  exists: boolean;
  writable: boolean;
}

export interface StorageCheckInput {
  data: StorageDirCheckInput;
  downloads: StorageDirCheckInput;
  library: StorageDirCheckInput;
  linkMode: "hardlink" | "reflink" | "copy" | null;
  space: {
    total: number;
    free: number;
    status: "ok" | "low" | "critical";
  };
}

export interface DiscoveredManagerInput {
  kind: "prowlarr" | "jackett";
  url: string;
}

export interface DiscoverManagersResultInput {
  items: DiscoveredManagerInput[];
}

export interface StorageQueueItemInput {
  torrentId: string;
  name: string;
  sizeOnDisk: number;
  lastAccessAt: string | null;
}

export interface StorageFolderInput {
  path: string;
  source: "env" | "panel";
  envPath: string;
  total: number;
  free: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  items: number;
  bytes: number;
  leftovers: {
    path: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    items: number;
    bytes: number;
  }[];
}

export interface StorageMoveStateInput {
  id: string;
  kind: "downloads" | "library";
  target: string;
  status: "running" | "done" | "failed" | "cancelled";
  bytesTotal: number;
  bytesDone: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  itemsTotal: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  itemsDone: number;
  currentName: string | null;
  waiting: boolean;
  error: "no_space" | "denied" | "engine" | "exists" | "failed" | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface StoragePathCheckBodyInput {
  kind: "downloads" | "library";
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
}

export interface StoragePathCheckInput {
  path: string;
  problem:
    | "not_absolute"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "overlaps_other"
    | "library_folder"
    | null;
  exists: boolean;
  writable: boolean;
  total: number;
  free: number;
  sameVolume: boolean;
  linkMode: "hardlink" | "reflink" | "copy" | null;
  moveBytes: number;
  moveTotalBytes: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  moveItems: number;
  moveAvailable?: boolean;
}

export interface UpdateStoragePathInput {
  kind: "downloads" | "library";
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string | null;
  mode: "new_only" | "move";
}

export interface StartStorageMoveInput {
  kind: "downloads" | "library";
}

export interface StoragePathErrorResponseInput {
  message: string;
  kind:
    | "not_absolute"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "overlaps_other"
    | "library_folder"
    | "busy"
    | "no_space";
}

export interface StorageOverviewInput {
  path: string;
  total: number;
  free: number;
  cacheUsed: number;
  obligatedUsed: number;
  keptUsed: number;
  library: {
    path: string;
    used: number;
    shared: number;
    own: number;
    linkMode: "hardlink" | "reflink" | "copy" | null;
  };
  other: number;
  policy: {
    cacheLimit: number;
    minFree: number;
    custom: boolean;
  };
  queue: StorageQueueItemInput[];
  folders: {
    downloads: StorageFolderInput;
    library: StorageFolderInput;
  };
  move: StorageMoveStateInput | null;
}

export interface UpdateStoragePolicyInput {
  /**
   * @min 1073741824
   * @max 1125899906842624
   */
  cacheLimit: number;
  /**
   * @min 1073741824
   * @max 1125899906842624
   */
  minFree: number;
}

export interface TitleCleanupTitlesInput {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    name: string;
    libraryBytes: number;
    downloadBytes: number | null;
  }[];
}

export interface TitleCleanupPreviewInput {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    name: string;
    files: {
      path: string;
      size: number;
      kind: "library" | "download";
    }[];
    downloads: {
      id: string;
      name: string;
    }[];
    /** @pattern ^[a-f0-9]{64}$ */
    fingerprint: string | null;
    reason: "busy" | "private" | "conflict" | "unavailable" | "missing" | null;
  }[];
  reclaimableBytes: number | null;
}

export interface TitleCleanupResultInput {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    status: "deleted" | "stale" | "blocked" | "partial";
    operationIds: string[];
  }[];
}

export interface CreateExportInput {
  scope: "server" | "profile";
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
  include?: {
    collections?: boolean;
    libraries?: boolean;
    settings?: boolean;
  };
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password?: string;
}

export interface ExportFileInput {
  format: "torsher-export";
  version: 2 | 3;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  exportedAt: string;
  torsher: {
    /** @maxLength 100 */
    version: string;
    /** @maxLength 100 */
    commit: string | null;
  };
  scope: "server" | "profile";
  encryption?: {
    kdf: "scrypt";
    /**
     * @minLength 1
     * @maxLength 200
     */
    salt: string;
    /**
     * @format starts_with
     * @maxLength 10000
     * @pattern ^p1:.*
     */
    check: string;
  };
  /** @minItems 1 */
  profiles: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    key: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    color:
      | "violet"
      | "green"
      | "orange"
      | "blue"
      | "rose"
      | "teal"
      | "amber"
      | "slate";
    language: "ru_RU" | "en_US" | "zh_CN" | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    ageLimit: number | null;
    posterRatings: ("tmdb" | "imdb")[];
    player: {
      autoNext?: boolean;
      subtitleSize?: "s" | "m" | "l";
      subtitleBackground?: "none" | "shadow" | "box";
      subtitlePosition?: "default" | "higher";
      subtitleColor?: "default" | "dimmed";
    } | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    position: number;
  }[];
  progress: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    profile: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    title?: string;
    file?: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      folder: string;
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
    };
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    /** @min 0 */
    position: number;
    /** @min 0 */
    duration: number | null;
    /** @maxLength 200 */
    voiceStudio: string | null;
    /** @maxLength 50 */
    voiceType: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchedAt?: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
  mine: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    profile: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchlistAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    favoriteAt: string | null;
    /**
     * @min 1
     * @max 10
     */
    rating: number | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    ratedAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    droppedAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchedMarkedAt?: string | null;
  }[];
  collections?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    showOnHome: boolean;
    hiddenFrom: string[];
    titles: {
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      addedAt: string;
      /**
       * @minLength 1
       * @maxLength 20
       */
      addedBy: string | null;
    }[];
  }[];
  voices?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /** @maxLength 200 */
    studio: string | null;
    /** @maxLength 50 */
    type: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
  aliases?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @minLength 1
     * @maxLength 500
     */
    value: string;
    /** @maxLength 20 */
    lang: string | null;
  }[];
  libraries?: {
    kind: "video" | "home";
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    exclude: string[];
    watch: boolean;
    hiddenFrom: string[];
    folders: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
      hint: "auto" | "movies" | "shows";
    }[];
    files: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      folder: string;
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
      match?: {
        status: "matched" | "unsure" | "unmatched" | "ignored";
        /**
         * @minLength 1
         * @maxLength 100
         */
        title: string | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        season: number | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episode: number | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episodeTo: number | null;
        /** @maxLength 200 */
        version: string | null;
      };
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      capturedAt?: string;
    }[];
  }[];
  settings?: {
    routes?: {
      /**
       * @minLength 1
       * @maxLength 255
       */
      match: string;
      via: "direct" | "socks5h" | "http";
      /** @maxLength 300 */
      proxyAddress: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      proxyUsername: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      proxyPassword: string | null;
      dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
      /** @maxLength 2048 */
      dohUrl: string | null;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      position: number;
    }[];
    managers?: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      key: string;
      kind: "prowlarr" | "jackett";
      /**
       * @minLength 1
       * @maxLength 2048
       */
      url: string;
      /**
       * @format uri
       * @maxLength 2000
       */
      browserUrl?: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      apiKey: string | null;
    }[];
    indexers?: {
      /**
       * @minLength 1
       * @maxLength 200
       */
      name: string;
      /**
       * @minLength 1
       * @maxLength 2048
       */
      url: string;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      apiKey: string | null;
      /**
       * @format starts_with
       * @maxLength 12000
       * @pattern ^p1:.*
       */
      sessionCookie?: string | null;
      enabled: boolean;
      knownPrivacy?: "public" | "semi_private" | "private" | null;
      isPrivate?: boolean;
      allowAutomation?: boolean;
      /**
       * @min 0
       * @exclusiveMin true
       */
      minSeedRatio?: number | null;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      minSeedTimeMinutes?: number | null;
      seedCriteriaMode?: "or" | "and" | null;
      policyCustomized?: boolean;
      /** @maxLength 20 */
      manager: string | null;
      /** @maxLength 200 */
      externalId: string | null;
    }[];
    channels?: {
      /**
       * @minLength 1
       * @maxLength 50
       */
      kind: string;
      /**
       * @minLength 1
       * @maxLength 200
       */
      name: string;
      enabled: boolean;
      language: "ru_RU" | "en_US" | "zh_CN";
      /** @maxLength 2048 */
      panelUrl: string | null;
      config: Record<string, any>;
      events: string[];
      includeWarnings: boolean;
      notifyResolved: boolean;
    }[];
    /**
     * @format starts_with
     * @maxLength 10000
     * @pattern ^p1:.*
     */
    tmdbKey?: string | null;
  };
  personalSpace: {
    /** @maxLength 100 */
    timeZone: string;
    diary: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      id: string;
      precision: "instant" | "day" | "unknown";
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      instant: string | null;
      /**
       * @format date
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
       */
      day: string | null;
      origin: "playback" | "manual" | "letterboxd" | "trakt" | "simkl";
      /**
       * @minLength 1
       * @maxLength 500
       */
      originKey: string | null;
      /** @pattern ^[0-9a-f]{64}$ */
      sourceMatchKey?: string;
      rewatch: boolean;
      /** @maxLength 10000 */
      note: string | null;
      /** @maxLength 1000 */
      viewingContext: string | null;
      context:
        | {
            kind: "normal";
          }
        | {
            kind: "cycle";
            /**
             * @format uuid
             * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
             */
            cycleId: string;
          }
        | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      createdAt: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    seen: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
    }[];
    cycles: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      id: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      state: "active" | "paused" | "ended";
      /**
       * @min 0
       * @max 9007199254740991
       */
      startSeason: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      startEpisode: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      targetSeason: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      targetEpisode: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      createdAt: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    cycleProgress: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      episode: number;
      /** @min 0 */
      position: number;
      /** @min 0 */
      duration: number | null;
      source:
        | {
            /**
             * @minLength 1
             * @maxLength 4096
             */
            folder: string;
            /**
             * @minLength 1
             * @maxLength 4096
             */
            path: string;
            kind: "library";
          }
        | {
            kind: "torrent";
            /** @pattern ^[0-9a-f]{40}(?:[0-9a-f]{24})?$ */
            infoHash: string;
            /**
             * @min 0
             * @max 9007199254740991
             */
            fileIndex: number;
          }
        | null;
      /** @maxLength 200 */
      voiceStudio: string | null;
      /** @maxLength 50 */
      voiceType: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      completedAt?: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    cyclePlayback: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      episode: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      watchedAt: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      lastPlayedAt: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    titlePreferences: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /** @maxLength 10000 */
      note: string | null;
      continuation: "normal" | "paused" | "hidden";
      notInterested: boolean;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    profilePreferences: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      startSection:
        | "continue"
        | "recommendations"
        | "schedule"
        | "overview"
        | "diary"
        | "watched"
        | "watchlist"
        | "favorites"
        | "ratings"
        | "dropped";
      /**
       * @minLength 1
       * @maxLength 100
       */
      startCollectionName?: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
  };
}

export interface TransferErrorResponseInput {
  message: string;
  kind: "notExport" | "newerVersion" | "broken" | "tooLarge";
}

export interface PreviewServerImportInput {
  /** @minLength 1 */
  data: string;
  /**
   * @minLength 1
   * @maxLength 1024
   */
  password?: string;
}

export interface ProfileMergeCountsInput {
  progress: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    updated: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  ratings: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    conflicts: number;
  };
  watchlist: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  watched?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  favorites: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  dropped: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
  conflictSamples: {
    titleId: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    current: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    incoming: number;
  }[];
  conflictsDated: boolean;
}

export interface ServerImportPreviewInput {
  token: string;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  exportedAt: string;
  version: string;
  profiles: {
    key: string;
    name: string;
    target:
      | {
          kind: "existing";
          id: string;
        }
      | {
          kind: "new";
        }
      | {
          kind: "skip";
        };
    counts: ProfileMergeCountsInput;
  }[];
  collections?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    merged: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  voices: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  aliases: number;
  libraries?: {
    folders: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    missingFolders: string[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    decisions: number;
  };
  settings?: {
    routes: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    managers: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    indexers: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    channels: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    tmdbKey: boolean;
  };
  secrets: "none" | "locked" | "wrong" | "ok";
}

export interface ApplyServerImportInput {
  /**
   * @minLength 1
   * @maxLength 100
   */
  token: string;
  mapping: Record<string, string>;
  conflicts: "keep" | "replace" | "newer";
}

export interface ServerImportResultInput {
  backup: string | null;
  profiles: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    created: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    merged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  collections: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  settings: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  folders: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  decisions: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
}

export interface ArrConnectionInput {
  kind: "sonarr" | "radarr";
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url: string;
}

export interface ArrConnectionResultInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  origin: string;
  addresses: string[];
}

export interface ArrPreviewInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  approveLan: boolean;
  /**
   * @minLength 1
   * @maxLength 512
   * @pattern ^[\x21-\x7E]+$
   */
  apiKey: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  language: "ru-RU" | "en-US" | "zh-CN";
}

export interface ArrPreviewStartedInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
}

export interface ArrPreviewRowInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  sourceTitle?: string;
  sourceStatus?: "upcoming" | "continuing" | "ended" | "deleted";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  title?: string;
  selectable: boolean;
  selected: boolean;
  reasons: (
    | "existing"
    | "duplicate"
    | "unmonitored"
    | "no_monitored_seasons"
    | "deleted"
    | "partial_monitoring"
    | "ended"
    | "has_file"
    | "unknown_file"
    | "invalid"
    | "unmatched"
    | "conflict"
    | "tmdb_unavailable"
    | "unknown_cursor"
  )[];
}

export interface ArrPreviewStatusInput {
  state: "preparing" | "ready";
  /**
   * @min 0
   * @max 9007199254740991
   */
  checked: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  rows: ArrPreviewRowInput[];
}

export interface ArrApplyInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  previewId: string;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  rowIds: string[];
}

export interface ArrApplyResultInput {
  /**
   * @min 0
   * @max 9007199254740991
   */
  created: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  failed: number;
  rows: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    outcome: "created" | "skipped" | "failed";
    reason: "created" | "existing" | "failed";
  }[];
}

export interface ArrErrorResponseInput {
  message: string;
  kind:
    | "address"
    | "address_changed"
    | "auth"
    | "unsupported"
    | "bad_response"
    | "limit"
    | "expired"
    | "profile"
    | "busy"
    | "request";
}

export interface MeResponseInput {
  id: string;
  username: string;
  createdAt: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  /** @minLength 8 */
  newPassword: string;
}

export interface ChangeUsernameInput {
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  currentPassword: string;
}

export interface WrongPasswordResponseInput {
  message: string;
  field: "currentPassword";
}

export interface TorrentUpdateListInput {
  items: TorrentUpdateInput[];
}

export interface CandidateDiagnostics {
  /**
   * @min 0
   * @max 1000000
   */
  rank: number;
  decisiveKey?:
    | "no_comparison"
    | "confidence"
    | "audioPriority"
    | "typePriority"
    | "score"
    | "seeders"
    | "id";
  /**
   * @min -1000000000
   * @max 1000000000
   */
  score: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  audioPriority?: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  typePriority?: number;
}

export interface DiagnosticMediaSnapshot {
  state: "available" | "unsupported" | "unknown";
  source: "html_video" | "native";
  /**
   * @min 0
   * @max 31536000
   */
  position?: number;
  /**
   * @min 0
   * @max 31536000
   */
  duration?: number;
  paused?: boolean;
  ended?: boolean;
  seeking?: boolean;
  /**
   * @min 0
   * @max 4
   */
  readyState?: number;
  /**
   * @min 0
   * @max 3
   */
  networkState?: number;
  /** @maxItems 4 */
  buffered?: {
    /**
     * @min 0
     * @max 31536000
     */
    start: number;
    /**
     * @min 0
     * @max 31536000
     */
    end: number;
  }[];
  /**
   * @min 0
   * @max 16384
   */
  width?: number;
  /**
   * @min 0
   * @max 16384
   */
  height?: number;
  /**
   * @min 0
   * @max 1000000
   */
  droppedFrames?: number;
  /**
   * @min 0
   * @max 1000000
   */
  totalFrames?: number;
  /**
   * @min -1
   * @max 1000
   */
  audioTrack?: number;
  /**
   * @min -1
   * @max 1000
   */
  subtitleTrack?: number;
  audioCodec?:
    | "aac"
    | "ac3"
    | "eac3"
    | "dts"
    | "truehd"
    | "mp3"
    | "flac"
    | "opus"
    | "vorbis"
    | "pcm"
    | "unknown";
  audioLanguage?:
    | "en"
    | "ru"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "pt"
    | "ja"
    | "ko"
    | "zh"
    | "uk"
    | "und"
    | "unknown";
  mode?: "direct" | "hls" | "unknown";
  video?: "copy" | "encode";
  audio?: "copy" | "aac";
  /** @maxItems 10 */
  reasons?: (
    | "ContainerNotSupported"
    | "VideoCodecNotSupported"
    | "VideoBitDepthNotSupported"
    | "AudioCodecNotSupported"
    | "AudioTrackSwitchNotSupported"
    | "SubtitleCodecNotSupported"
    | "HlsNotSupported"
    | "ToolsMissing"
    | "ProbeFailed"
    | "DurationUnknown"
  )[];
  hls?:
    | "unsupported"
    | "idle"
    | "loading"
    | "playing"
    | "recovering"
    | "error"
    | "unknown";
  native?:
    | "unsupported"
    | "idle"
    | "loading"
    | "playing"
    | "paused"
    | "buffering"
    | "ended"
    | "error"
    | "unknown";
}

export interface DiagnosticPlaybackNetwork {
  /** @pattern ^[\w-]{8,80}$ */
  torrentId?: string;
  /**
   * @min 0
   * @max 1000000
   */
  fileIndex?: number;
  stats: {
    state: "fresh" | "stale" | "error" | "unavailable" | "not_applicable";
    /**
     * @min 0
     * @max 31536000000
     */
    ageMs?: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    offsetBytes?: number;
    /**
     * @min 0
     * @max 1000000000000
     */
    downloadBytesPerSecond?: number;
    /**
     * @min 0
     * @max 1000000
     */
    peersConnected?: number;
    /**
     * @min 0
     * @max 1000000
     */
    seedersConnected?: number;
    /**
     * @min 0
     * @max 1000000
     */
    peersFound?: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    bufferedAheadBytes?: number;
    /**
     * @min 0
     * @max 31536000
     */
    estimatedBufferedAheadSeconds?: number;
  };
  clientBuffer: {
    state: "available" | "unknown" | "unsupported";
    /**
     * @min 0
     * @max 31536000
     */
    aheadSeconds?: number;
  };
}

export type DiagnosticEvent =
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.environment";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      clientKind: "browser" | "webos" | "android";
      /** @pattern ^[\w.-]{1,40}$ */
      shellVersion?: string;
      browserFamily: "chromium" | "firefox" | "safari" | "unknown";
      /** @pattern ^\d{1,4}(?:\.\d{1,4}){0,3}$ */
      browserVersion?: string;
      osFamily:
        "webos" | "android" | "windows" | "macos" | "linux" | "ios" | "unknown";
      /** @pattern ^\d{1,4}(?:\.\d{1,4}){0,3}$ */
      osVersion?: string;
      deviceModel: "unsupported";
      assetManifest: "available" | "unavailable";
      autoNext?: boolean;
      /**
       * @min 0
       * @max 16384
       */
      maxHeight?: number;
      /**
       * @min 0
       * @max 1000000000
       */
      maxBitrate?: number;
      playerMode?: "browser" | "native" | "auto";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.error";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      source: "runtime" | "promise" | "media" | "hls" | "native";
      code:
        | "unknown"
        | "type_error"
        | "range_error"
        | "reference_error"
        | "syntax_error"
        | "uri_error"
        | "eval_error"
        | "abort_error"
        | "network_error"
        | "not_allowed"
        | "not_supported"
        | "media_aborted"
        | "media_network"
        | "media_decode"
        | "media_source"
        | "hls_network"
        | "hls_media"
        | "hls_mux"
        | "hls_other"
        | "native_playback";
      /** @maxItems 4 */
      locations: {
        /** @pattern ^[a-f0-9]{64}$ */
        assetId: string;
        /**
         * @min 1
         * @max 10000000
         */
        line: number;
        /**
         * @min 0
         * @max 10000000
         */
        column: number;
      }[];
      /**
       * @min 0
       * @max 1000000
       */
      droppedLocations: number;
      media?: DiagnosticMediaSnapshot;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.error_summary";
      /**
       * @min 0
       * @max 1000000
       */
      suppressed: number;
      reason: "rate_limit" | "deduplicated" | "mixed";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.snapshot";
      trigger: "transition" | "buffering" | "heartbeat" | "error";
      media: DiagnosticMediaSnapshot;
      network?: DiagnosticPlaybackNetwork;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "client.started";
      /** @pattern ^[\w.-]{1,80}$ */
      tvBuildId: string;
      clientKind: "browser" | "webos" | "android";
      /** @pattern ^[\w.-]{1,40}$ */
      shellVersion?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "navigation.completed";
      route:
        | "home"
        | "title"
        | "resolve"
        | "player"
        | "sources"
        | "files"
        | "library"
        | "profile"
        | "other";
      previousRoute?:
        | "home"
        | "title"
        | "resolve"
        | "player"
        | "sources"
        | "files"
        | "library"
        | "profile"
        | "other";
      method: "push" | "replace" | "back";
      trigger: "remote" | "pointer" | "automatic" | "back";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "selection.activated";
      slot: "continue" | "title" | "episode" | "source" | "libraryVersion";
      trigger: "remote" | "pointer" | "automatic";
      /** @pattern ^[a-f0-9]{16,64}$ */
      candidateId?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.presented" | "continue.selected";
      /**
       * @min 0
       * @max 31536000
       */
      position: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration: number | null;
      next: boolean;
      followNewEpisode: boolean;
      /**
       * @min 0
       * @max 1000000
       */
      snapshotAgeMs: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.refresh";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      retained: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continue.route";
      branch:
        | "direct_file"
        | "library_lookup"
        | "library_single"
        | "library_picker"
        | "downloaded_file"
        | "previous_file"
        | "resolve"
        | "sources";
      outcome?:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "upnext.received";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      available: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "upnext.visibility" | "upnext.selected" | "upnext.dismissed";
      available: boolean;
      displayed: boolean;
      gate:
        | "no_target"
        | "no_sources_or_library"
        | "before_threshold"
        | "duration_unknown"
        | "panel"
        | "restarting"
        | "error"
        | "not_playing"
        | "credits"
        | "remaining"
        | "dismissed"
        | "ended";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration?: number;
      /**
       * @min 0
       * @max 31536000
       */
      remaining?: number;
      /**
       * @min 0
       * @max 31536000
       */
      thresholdSeconds?: number;
      /**
       * @min 0
       * @max 31536000
       */
      countdownSeconds?: number;
      summary?: boolean;
      everDisplayed?: boolean;
      autoNext?: boolean;
      trigger?:
        "remote" | "pointer" | "countdown" | "ended" | "OSD_next" | "exit";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "player.back";
      outcome:
        | "wake_osd"
        | "settings_step"
        | "close_panel"
        | "hide_osd"
        | "dismiss_skip"
        | "dismiss_upnext"
        | "exit";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      remaining?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "library.choice";
      outcome: "auto_single" | "selected" | "cancelled" | "deactivated";
      /**
       * @min 0
       * @max 1000000
       */
      versions: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "source.resolve" | "source.attempt" | "source.selected";
      branch:
        "requested" | "known_torrent" | "follow_pick" | "ranked_candidate";
      outcome:
        | "ready"
        | "resolving"
        | "file_found"
        | "episode_absent"
        | "metadata_timeout"
        | "open_rejected"
        | "search_failed"
        | "cancelled"
        | "stale";
      /** @pattern ^[\w-]{8,80}$ */
      presetId?: string;
      /** @pattern ^[a-f0-9]{16,64}$ */
      candidateId?: string;
      /**
       * @min 0
       * @max 3
       */
      attemptIndex?: number;
      /** @maxItems 3 */
      candidates?: {
        /** @pattern ^[a-f0-9]{16,64}$ */
        candidateId: string;
        diagnostics?: CandidateDiagnostics;
        confidence: "high" | "medium" | "low";
        /**
         * @min 0
         * @max 1000000
         */
        seeders: number;
        quality:
          | "2160p"
          | "1440p"
          | "1080p"
          | "1080i"
          | "720p"
          | "576p"
          | "480p"
          | "360p"
          | null;
        resolution: {
          value: "2160p" | "1080p" | "720p" | "SD";
          basis: "probe" | "file" | "title" | "source" | "codec";
          sure: boolean;
        } | null;
        coversEpisode: boolean;
      }[];
      /**
       * @min 0
       * @max 1000000
       */
      found?: number;
      /**
       * @min 0
       * @max 1000000
       */
      eligible?: number;
      rankingApplied?: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event:
        | "playback.requested"
        | "playback.ready"
        | "playback.playing"
        | "playback.retry"
        | "playback.error"
        | "playback.closed";
      mode?: "direct" | "remux" | "transcode";
      outcome?:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 1000000
       */
      width?: number;
      /**
       * @min 0
       * @max 1000000
       */
      height?: number;
      /** @pattern ^[\w-]{8,80}$ */
      previousSession?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "progress.requested" | "progress.result";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 31536000
       */
      position: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration: number | null;
      reason: "exit" | "next" | "source_switch" | "pause" | "checkpoint";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "operation.cancelled" | "operation.stale";
      reason:
        | "superseded"
        | "back"
        | "profile_changed"
        | "deactivated"
        | "user_interaction"
        | "unmounted"
        | "timeout";
      applied?: boolean;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "poll.summary";
      kind: "files" | "probe";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      observationsComplete: boolean;
      incompleteReason?: "ttl" | "capacity" | "not_instrumented";
      /**
       * @min 0
       * @max 1000000
       */
      requests: number;
      /**
       * @min 0
       * @max 1000000
       */
      attempts: number;
      /**
       * @min 0
       * @max 1000000
       */
      errors: number;
      /**
       * @min 0
       * @max 1000000
       */
      durationMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      firstRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      lastRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      errorRequestId?: string;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "request.result";
      outcome:
        | "accepted"
        | "failed"
        | "stale"
        | "cancelled"
        | "unknown"
        | "http_error"
        | "network_error"
        | "timeout";
      /**
       * @min 0
       * @max 1000000
       */
      attempt: number;
      /**
       * @min 100
       * @max 599
       */
      statusCode?: number;
      /**
       * @min 0
       * @max 1000000
       */
      durationMs: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "continuation.consent";
      outcome:
        | "detected"
        | "accepted"
        | "sources"
        | "exit"
        | "stale"
        | "unknown"
        | "same_file"
        | "manual"
        | "not_lower"
        | "cancelled"
        | "quality_checked"
        | "opened";
      /**
       * @min 0
       * @max 1000000
       */
      baselineHeight?: number;
      /**
       * @min 0
       * @max 1000000
       */
      candidateHeight?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.buffering";
      state: "started" | "ended" | "summary";
      /**
       * @min 0
       * @max 1000000
       */
      durationMs?: number;
      /**
       * @min 0
       * @max 1000000
       */
      count?: number;
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "playback.seek";
      /**
       * @min 0
       * @max 31536000
       */
      from: number;
      /**
       * @min 0
       * @max 31536000
       */
      to: number;
      trigger: "remote" | "pointer" | "automatic";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "player.summary";
      /**
       * @min 0
       * @max 31536000
       */
      position?: number;
      /**
       * @min 0
       * @max 31536000
       */
      duration?: number;
      upnextAvailable: boolean;
      upnextDisplayed: boolean;
      /**
       * @min 0
       * @max 1000000
       */
      bufferingMs: number;
      /**
       * @min 0
       * @max 1000000
       */
      bufferingCount: number;
      reason: "exit" | "next" | "source_switch" | "unmounted" | "error";
    }
  | {
      /** @pattern ^[\w-]{8,80}:\d{1,12}$ */
      eventId: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientSessionId: string;
      /**
       * @min 1
       * @max 999999999999
       */
      clientSeq: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      clientTime: string;
      /**
       * @min 0
       * @max 31536000000
       */
      elapsedMs: number;
      /** @pattern ^[\w-]{8,80}$ */
      actionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      parentActionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      clientRequestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      pollId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      requestId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      decisionId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      rankingDecisionId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      generation?: number;
      /** @pattern ^tmdb:(?:tv|movie):[1-9]\d{0,12}$ */
      titleId?: string;
      /**
       * @min 0
       * @max 9999
       */
      season?: number;
      /**
       * @min 0
       * @max 9999
       */
      episode?: number;
      /** @pattern ^[\w-]{8,80}$ */
      torrentId?: string;
      /**
       * @min 0
       * @max 1000000
       */
      fileIndex?: number;
      /** @pattern ^[\w-]{8,80}$ */
      mediaFileId?: string;
      /** @pattern ^[\w-]{8,80}$ */
      session?: string;
      event: "diagnostics.loss";
      reason:
        | "overflow"
        | "expiry"
        | "auth"
        | "storage"
        | "rate_limit"
        | "invalid_event";
      /**
       * @min 0
       * @max 1000000
       */
      count: number;
      /**
       * @min 0
       * @max 1000000
       */
      fromSeq?: number;
      /**
       * @min 0
       * @max 1000000
       */
      toSeq?: number;
    };

export interface DiagnosticBatch {
  schemaVersion: 1;
  /** @pattern ^[\w-]{8,80}$ */
  deviceId: string | null;
  /** @pattern ^[\w-]{8,80}$ */
  profileId: string;
  /**
   * @maxItems 16
   * @minItems 1
   */
  events: DiagnosticEvent[];
}

export interface DiagnosticStatus {
  enabled: boolean;
  collecting: boolean;
  supportFacts?: 1;
  playbackNetwork?: 1;
  schemaVersion: 1;
  serverVersion: string;
  serverInstance: string;
  serverTime: string;
  deviceId: string | null;
  profileId: string;
  fileSinkState: "enabled" | "disabled";
  retentionState: "ok" | "degraded";
}

export interface DiagnosticAck {
  accepted: string[];
  duplicate: string[];
  rejected: {
    eventId: string;
    code:
      "disabled" | "level_filtered" | "invalid_event" | "journal_unavailable";
  }[];
  serverInstance: string;
  fileSinkState: "enabled" | "disabled";
}

export interface DiagnosticSettings {
  enabled: boolean;
}

export interface EngineNetworkBinding {
  bindInterface: string;
  status:
    | "unbound"
    | "bound"
    | "missing"
    | "down"
    | "changed"
    | "permission_denied"
    | "unsupported";
  /**
   * @format ipv4
   * @pattern ^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$
   */
  boundIpv4: string | null;
  /**
   * @format ipv6
   * @pattern ^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$
   */
  boundIpv6: string | null;
  recoverable: boolean;
  interfaces: {
    name: string;
    up: boolean;
    loopback: boolean;
    ipv4: string[];
    ipv6: string[];
  }[];
}

export type SpeedtestStart = object;

export interface SpeedtestPhase {
  /** @min 0 */
  bytesPerSecond: number | null;
  /** @min 0 */
  durationMs: number;
  /** @min 0 */
  payloadBytes: number;
  /** @min 0 */
  confirmedBytes: number;
  /** @min 0 */
  reservedBytes: number;
  shortened: boolean;
}

export interface SpeedtestSample {
  /** @min 0 */
  seconds: number;
  /** @min 0 */
  bytesPerSecond: number;
  phase: "download" | "upload";
}

export interface LocalSpeedtest {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  startedAt: string;
  /** @min 0 */
  deadlineMs: number;
  /** @min 0 */
  durationMs: number;
  /** @min 0 */
  maxBytes: number;
  /** @min 0 */
  maxRequestBytes: number;
  /** @min 0 */
  maxRequests: number;
}

export interface InternetSpeedtest {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  startedAt: string;
  finishedAt: string | null;
  state: "running" | "complete" | "cancelled" | "error";
  phase: "latency" | "download" | "upload" | "finished";
  reason:
    | "complete"
    | "byte_limit"
    | "traffic_limit"
    | "request_limit"
    | "cancelled"
    | "deadline"
    | "lease_expired"
    | "route_changed"
    | "revoked"
    | "shutdown"
    | "provider_http_error"
    | "provider_protocol_error"
    | "provider_unavailable"
    | null;
  provider: "Cloudflare";
  /**
   * @min 100
   * @max 599
   */
  providerHttpStatus?: number;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  providerRetryAt?: string;
  route: "direct" | "http_proxy" | "socks5_proxy" | "env_proxy";
  dns: "system" | "doh" | "proxy";
  /** @min 0 */
  latencyMs: number | null;
  download: SpeedtestPhase;
  upload: SpeedtestPhase;
  /** @maxItems 102 */
  samples: SpeedtestSample[];
}

export interface TitleRating {
  provider: string;
  label: string;
  value: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  votes?: number;
}

export interface PosterRating {
  source: "tmdb" | "imdb";
  value: number;
}

export interface Card {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRating[];
  posterRatings?: PosterRating[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
}

export interface TitleSeason {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  name: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  airedEpisodeCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
}

export interface TitleRelease {
  type: "premiere" | "theatrical" | "digital";
  date: string;
  country?: string;
}

export interface TitleNextEpisode {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  airDate?: string;
}

export interface FollowWait {
  until: string;
  studio?: string;
  voiceType?: string;
  language?: string;
  quality?: string;
  candidate?: {
    quality?: string;
    studio?: string;
    voiceType?: string;
    language?: string;
  };
}

export interface FollowCursor {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
}

export interface TitleFollowBrief {
  id: string;
  state: "active" | "paused" | "stopped" | "done";
  subscribed: boolean;
  start: FollowCursor;
  mode: "download" | "notify";
}

export interface TitleDetails {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings: TitleRating[];
  posterRatings?: PosterRating[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  overview: string;
  genres: string[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  runtime?: number;
  backdrop?: string;
  logo?: string;
  ongoing?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  endYear?: number;
  certification?: string;
  countries: string[];
  studios: string[];
  creators: string[];
  seasons?: TitleSeason[];
  tagline?: string;
  status?:
    | "rumored"
    | "planned"
    | "inProduction"
    | "postProduction"
    | "released"
    | "returning"
    | "ended"
    | "canceled"
    | "pilot";
  originalLanguage?: string;
  releases?: TitleRelease[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  budget?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revenue?: number;
  firstAirDate?: string;
  lastAirDate?: string;
  nextEpisode?: TitleNextEpisode;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeRuntime?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episodeCount?: number;
  follow?: TitleFollowBrief | null;
  hasSources?: boolean;
  hasAddonStreams?: boolean;
  hasUsenetSources?: boolean;
  hasUsenetFollow?: boolean;
}

export interface Episode {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  title: string;
  overview: string;
  airDate?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  runtime?: number;
  still?: string;
  follow?:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready";
  tracker?: boolean;
  followWait?: FollowWait;
}

export interface SeasonDetails {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  number: number;
  name: string;
  episodes: Episode[];
}

export interface Person {
  id: string;
  name: string;
  role?: string;
  photo?: string;
}

export interface CrewMember {
  id: string;
  name: string;
  photo?: string;
  jobs: ("director" | "creator" | "writer" | "camera" | "music" | "producer")[];
}

export interface CatalogTag {
  id: string;
  name: string;
}

export interface FranchisePart {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRating[];
  posterRatings?: PosterRating[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  current: boolean;
  watched: boolean;
}

export interface TitleExtras {
  cast: Person[];
  crew: CrewMember[];
  similar: Card[];
  franchise: FranchisePart[];
  aka: string[];
  directors: string[];
  tags: {
    genres: CatalogTag[];
    studios: CatalogTag[];
    keywords: CatalogTag[];
  };
}

export interface CatalogSearchResponse {
  items: Card[];
  people: Person[];
}

export interface CatalogTrendingResponse {
  items: Card[];
}

export interface CatalogDiscoverResponse {
  items: Card[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  page: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  totalPages: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  totalIsApproximate?: boolean;
}

export interface CatalogGenresResponse {
  items: CatalogTag[];
}

export interface Backdrop {
  id: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  backdrop: string;
}

export interface CatalogBackdropsResponse {
  items: Backdrop[];
}

export interface PersonCredit {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRating[];
  posterRatings?: PosterRating[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  detail?: string;
  watched: boolean;
}

export interface PersonDetails {
  id: string;
  name: string;
  photo?: string;
  knownFor?:
    | "acting"
    | "directing"
    | "creator"
    | "writing"
    | "production"
    | "camera"
    | "music"
    | "editing";
  birthday?: string;
  deathday?: string;
  placeOfBirth?: string;
  biography: string;
  credits: {
    role:
      | "acting"
      | "directing"
      | "creator"
      | "writing"
      | "production"
      | "camera"
      | "music"
      | "editing";
    items: PersonCredit[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    total: number;
  }[];
}

export interface SourceErrorResponse {
  message: string;
  kind:
    | "auth"
    | "timeout"
    | "unreachable"
    | "bad_response"
    | "remote"
    | "unsupported"
    | "loopback"
    | "mdns";
}

export interface Indexer {
  id: string;
  name: string;
  protocol?: "torznab" | "newznab";
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  url: string;
  hasApiKey: boolean;
  hasCookie?: boolean;
  enabled: boolean;
  isPrivate: boolean;
  allowAutomation: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes: number | null;
  seedCriteriaMode: "or" | "and" | null;
  knownPrivacy: "public" | "semi_private" | "private" | null;
  managerId: string | null;
  managerKind: "prowlarr" | "jackett" | null;
  missing: boolean;
  categories: {
    id: number;
    name: string;
  }[];
  searchModes: {
    search: boolean;
    tvSearch: boolean;
    movieSearch: boolean;
  } | null;
  checkStatus:
    | "ok"
    | "auth"
    | "timeout"
    | "unreachable"
    | "bad_response"
    | "remote"
    | null;
  checkedAt: string | null;
  feed: {
    supported: boolean | null;
    checkedAt: string | null;
    probeAt: string | null;
  };
}

export interface IndexerList {
  items: Indexer[];
}

export interface CreateIndexer {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  protocol?: "torznab" | "newznab";
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  isPrivate?: boolean;
  allowAutomation?: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio?: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes?: number | null;
  seedCriteriaMode?: "or" | "and" | null;
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  sessionCookie?: any | null;
}

export interface UpdateIndexer {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name?: string;
  /** @maxItems 32 */
  lanAddresses?: string[];
  /** @maxItems 8 */
  downloadOrigins?: {
    /**
     * @format uri
     * @maxLength 2000
     */
    origin: string;
    /** @maxItems 32 */
    lanAddresses: string[];
  }[];
  isPrivate?: boolean;
  allowAutomation?: boolean;
  /**
   * @min 0
   * @exclusiveMin true
   */
  minSeedRatio?: number | null;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  minSeedTimeMinutes?: number | null;
  seedCriteriaMode?: "or" | "and" | null;
  enabled?: boolean;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  sessionCookie?: any | null;
  feed?: boolean;
}

export interface IndexerManager {
  id: string;
  kind: "prowlarr" | "jackett";
  url: string;
  browserUrl: string | null;
  syncedAt: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  indexerCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missingCount: number;
  importNewznab?: boolean;
}

export interface IndexerManagerList {
  items: IndexerManager[];
}

export interface CreateIndexerManager {
  kind: "prowlarr" | "jackett";
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @format uri
   * @maxLength 2000
   */
  browserUrl?: string | null;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey: string;
  importNewznab?: boolean;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface UpdateIndexerManager {
  /**
   * @format uri
   * @maxLength 2000
   */
  browserUrl: string | null;
}

export interface IndexerManagerSyncResult {
  manager: IndexerManager;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  added: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  updated: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
}

export interface VideoResolution {
  value: "2160p" | "1080p" | "720p" | "SD";
  basis: "probe" | "file" | "title" | "source" | "codec";
  sure: boolean;
}

export interface VoiceRef {
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
}

export interface AudioTrack {
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  studio?: string;
  language?: string;
}

export interface SourceCandidate {
  id: string;
  diagnostics?: CandidateDiagnostics;
  title: string;
  indexers: string[];
  size: number | null;
  episodeSize: number | null;
  seeders: number;
  peers: number | null;
  quality:
    | "2160p"
    | "1440p"
    | "1080p"
    | "1080i"
    | "720p"
    | "576p"
    | "480p"
    | "360p"
    | null;
  resolution: VideoResolution | null;
  source: string | null;
  codec: string | null;
  hdr: string[];
  audio: AudioTrack[];
  channels: "2.0" | "5.1" | "7.1" | null;
  subs: string[];
  voice: AudioTrack | null;
  voiceKeys: string[];
  audioFit: "own" | "original" | "foreign" | null;
  seasons: number[];
  episodes: {
    from: number;
    to: number;
    total?: number;
  } | null;
  isPack: boolean;
  confidence: "high" | "medium" | "low";
  pickReason:
    | "pinnedVoice"
    | "profile"
    | "bestQuality"
    | "smaller"
    | "moreSeeders"
    | "originalAudio"
    | null;
  publishedAt: string | null;
  lastWatched: boolean;
  torrentId?: string | null;
}

export interface VoiceOption {
  key: string;
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  maxQuality?: "2160p" | "1080p" | "720p" | "SD";
  seeders: number;
  count: number;
  pinned: boolean;
}

export interface TitleSources {
  rankingDecisionId?: string;
  season: number | null;
  episode: number | null;
  updatedAt: string;
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  profile: {
    audioLanguages?: (
      | "original"
      | "ru"
      | "en"
      | "uk"
      | "ja"
      | "de"
      | "fr"
      | "es"
      | "it"
      | "ko"
      | "zh"
    )[];
    qualities: ("2160p" | "1080p" | "720p" | "SD")[];
    voiceTypes: ("D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original")[];
  };
  presets?: {
    defaultId: string;
    effectiveId: string;
    items: {
      id: string;
      name: string;
    }[];
  };
  pinnedVoice: VoiceRef | null;
  seasonCandidate: string | null;
  top: string[];
  candidates: SourceCandidate[];
  voices: VoiceOption[];
  query: {
    current: string | null;
    suggestions: string[];
  };
  indexers: {
    total: number;
    failed: {
      name: string;
      kind:
        | "auth"
        | "timeout"
        | "unreachable"
        | "bad_response"
        | "remote"
        | "unsupported"
        | "skipped";
    }[];
  };
}

export interface PinTitleVoice {
  /**
   * @min 0
   * @max 999
   */
  season: number;
  voice: VoiceRef | null;
}

export interface WatchTitle {
  /**
   * @minLength 1
   * @maxLength 100
   */
  presetId?: string;
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId?: string;
}

export interface TitleWatch {
  status: "ready" | "resolving";
  torrentId: string;
  fileIndex: number | null;
  candidateId: string;
}

export interface WatchErrorResponse {
  message: string;
  kind:
    | "no_sources"
    | "not_playable"
    | "candidate_gone"
    | "torrent_download_failed";
}

export interface OpenTitle {
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId: string;
  /**
   * @minLength 1
   * @maxLength 200
   */
  query?: string;
}

export interface TitleOpen {
  status: "ready" | "resolving";
  torrentId: string;
}

export interface FileDownload {
  state: "downloading" | "downloaded" | "library";
  progress: number;
}

export interface TitleFile {
  fileIndex: number;
  name: string;
  size: number;
  season: number | null;
  episode: number | null;
  episodeTo?: number | null;
  position: number;
  duration: number | null;
  watched: boolean;
  download: FileDownload | null;
}

export interface DownloadTitle {
  /**
   * @minLength 1
   * @maxLength 100
   */
  presetId?: string;
  /**
   * @min 1
   * @max 999
   */
  season?: number;
  /**
   * @minLength 1
   * @maxLength 64
   */
  candidateId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @maxItems 10000
   * @minItems 1
   */
  files?: number[];
}

export interface TitleDownloadStart {
  status: "started" | "resolving";
  torrentId: string;
  candidateId: string;
  files: number;
  bytes: number;
}

export interface LibraryFile {
  id: string;
  name?: string;
  season: number | null;
  episode: number | null;
  episodeTo: number | null;
  quality: string | null;
  size: number;
  duration: number | null;
}

export interface EpisodeFile {
  torrentId: string;
  fileIndex: number;
}

export interface TitleLibrary {
  files: LibraryFile[];
  downloadedFile?: EpisodeFile;
}

export interface TitleDownload {
  state: "downloading" | "downloaded" | "library" | null;
  progress: number;
  canKeep: boolean;
  release: {
    quality: string | null;
    voice: VoiceRef | null;
  } | null;
  peers: {
    connected: number;
    found: number;
  };
  speed: number;
  stalled: boolean;
  downloads: {
    torrentId: string;
    phase: "downloading" | "placing" | "unmatched";
    seasons: number[];
    progress: number;
    release: {
      quality: string | null;
      voice: VoiceRef | null;
    } | null;
    peers: {
      connected: number;
      found: number;
    };
    speed: number;
    stalled: boolean;
  }[];
}

export interface TitleFiles {
  status: "ready" | "resolving";
  name: string;
  files: TitleFile[];
}

export interface MarkWatched {
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
  watched: boolean;
}

export interface EpisodeProgress {
  season: number;
  episode: number;
  position: number;
  duration: number | null;
  watched: boolean;
}

export interface SeasonRelease {
  season: number;
  torrentId: string;
  quality: "2160p" | "1080p" | "720p" | "SD" | null;
  voice: VoiceRef | null;
  episodes: number[];
}

export interface Continuation {
  decisionId?: string;
  target: {
    season: number;
    episode: number;
  };
  preferredTorrent: EpisodeFile | null;
  baseline: {
    file:
      | {
          kind: "torrent";
          torrentId: string;
          fileIndex: number;
        }
      | {
          kind: "library";
          mediaFileId: string;
        };
    video: {
      width: number;
      height: number;
      basis: "probe";
    } | null;
  } | null;
}

export interface ResumeTarget {
  decisionId?: string;
  season: number | null;
  episode: number | null;
  position: number;
  duration: number | null;
  next: boolean;
  addonHttp?: true;
  file: EpisodeFile | null;
  mediaFileId?: string | null;
  continuation?: Continuation;
}

export interface TitleProgress {
  resume: ResumeTarget | null;
  continuation?: Continuation;
  last: {
    season: number | null;
    episode: number | null;
    position: number;
    duration: number | null;
    watched: boolean;
    updatedAt: string;
    source?: {
      torrentId: string | null;
      quality: "2160p" | "1080p" | "720p" | "SD" | null;
      voice: VoiceRef | null;
    } | null;
  } | null;
  seasonReleases: SeasonRelease[];
  episodes: EpisodeProgress[];
  seenEpisodes?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  }[];
}

export interface UpNext {
  next: {
    season: number;
    episode: number;
    title: string;
    still?: string;
    file: EpisodeFile | null;
  } | null;
}

export interface PlaybackTitle {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
}

export interface TitleTorrents {
  items: {
    torrentId: string;
    name: string;
    status: "ready" | "resolving";
    retention: "cache" | "keep";
    needsReload: boolean;
    quality: string | null;
    voice: VoiceRef | null;
    size: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    fileCount: number;
    seasons: number[];
    downloading: boolean;
    downloadProgress: number | null;
    files: TitleFile[];
    targetFileIndex: number | null;
  }[];
}

export interface EpisodeCard {
  titleId: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  episodeTitle?: string;
  image?: string;
  airDate?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  newCount: number;
}

export interface CatalogRow {
  id:
    | "trending"
    | "trendingMovies"
    | "trendingSeries"
    | "popularMovies"
    | "popularSeries"
    | "russianSeries"
    | "nowPlaying"
    | "onTheAir"
    | "topRatedMovies"
    | "topRatedSeries"
    | "themeSpace"
    | "themeZombies"
    | "themeVampires"
    | "themeDetectives"
    | "themeSpies"
    | "themeDisasters"
    | "themeWar"
    | "themeWesterns"
    | "newEpisodes"
    | "watchlist"
    | "collection"
    | "library"
    | "libraryRecent"
    | "libraryMovies"
    | "librarySeries"
    | "libraryUnmatched"
    | "libraryDownloading"
    | "libraryHomeVideo"
    | "libraryUntitled";
  kind: "top10" | "posters" | "episodes";
  title: string;
  ref?: string;
  name?: string;
  items: Card[];
  episodes?: EpisodeCard[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total?: number;
}

export interface ReleaseCard {
  torrentId: string;
  name: string;
  matchStatus: "unsure" | "unmatched";
  suggestion: Card | null;
  image?: string;
  query: string;
  seasons: number[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  videos: number;
  size: number;
}

export interface ReleasesRow {
  id: "libraryUnmatched";
  kind: "releases";
  title: string;
  items: ReleaseCard[];
}

export interface FileCard {
  id: string;
  name: string;
  album: string | null;
  capturedAt: string | null;
  duration: number | null;
  share: number;
  thumb?: string;
}

export interface FilesRow {
  id: "libraryHomeVideo" | "libraryUntitled";
  kind: "files";
  title: string;
  items: FileCard[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface HomeAlbum {
  libraryId: string;
  album: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
  from: string | null;
  to: string | null;
  coverId: string;
  thumb?: string;
}

export interface HomeVideoSection {
  albums: HomeAlbum[];
}

export interface HomeVideoList {
  items: FileCard[];
}

export interface ContinueCard {
  id: string;
  kind: "movie" | "series";
  title: string;
  originalTitle: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  poster?: string;
  ratings?: TitleRating[];
  posterRatings?: PosterRating[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ownRating?: number;
  availability?: "downloading" | "downloaded" | "library";
  downloadProgress?: number;
  followed?: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  followNew?: number;
  decisionId?: string;
  image?: string;
  season: number | null;
  episode: number | null;
  episodeTitle?: string;
  position: number;
  duration: number | null;
  next: boolean;
  addonHttp?: true;
  file: EpisodeFile | null;
  mediaFileId?: string | null;
  followNewEpisode?: boolean;
  continuation?: Continuation;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId?: string;
  cycleVoiceStudio?: string | null;
  cycleVoiceType?: string | null;
  followUpdate?: {
    season: number;
    episode: number;
  };
}

export interface ContinueRow {
  id: "continue";
  kind: "continue";
  title: string;
  items: ContinueCard[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total?: number;
}

export type HomeRow = ContinueRow | ReleasesRow | FilesRow | CatalogRow;

export interface HomeResponse {
  rows: HomeRow[];
  hasSources: boolean;
  hasAddonStreams?: boolean;
  hasAddonCatalogs?: boolean;
  catalogError?: "notConfigured" | "unavailable";
}

export interface HttpAddonSelections {
  stream: boolean;
  subtitles: boolean;
  /** @maxItems 100 */
  catalogs: string[];
}

export interface HttpAddonError {
  kind:
    | "invalid_url"
    | "blocked_address"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_route"
    | "timeout"
    | "unavailable"
    | "bad_response"
    | "unsupported_manifest"
    | "rate_limited"
    | "busy"
    | "not_found"
    | "conflict";
  message: string;
}

export interface HttpAddonCapabilities {
  name: string;
  stream: boolean;
  subtitles: boolean;
  catalogs: {
    /** @pattern ^[0-9a-f]{64}$ */
    key: string;
    type: "movie" | "series";
    name: string;
  }[];
}

export interface HttpAddon {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  origin: string;
  enabled: boolean;
  selections: HttpAddonSelections;
  capabilities: HttpAddonCapabilities;
  lanAddresses: string[];
  checkedAt: string;
  checkError:
    | "invalid_url"
    | "blocked_address"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_route"
    | "timeout"
    | "unavailable"
    | "bad_response"
    | "unsupported_manifest"
    | "rate_limited"
    | "busy"
    | "not_found"
    | "conflict"
    | null;
}

export interface HttpAddonList {
  items: HttpAddon[];
}

export interface InspectHttpAddon {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
}

export interface HttpAddonPreview {
  origin: string;
  addresses: string[];
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface TestHttpAddon {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface CreateHttpAddon {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
  selections?: HttpAddonSelections;
}

export interface UpdateHttpAddon {
  /**
   * @minLength 1
   * @maxLength 8192
   */
  url?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
  enabled?: boolean;
  selections?: HttpAddonSelections;
}

export interface RecheckHttpAddon {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  approvalId?: string;
}

export interface AddonSource {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  kind: "torrent" | "http";
  addonName: string;
  name: string;
  quality:
    | "2160p"
    | "1440p"
    | "1080p"
    | "1080i"
    | "720p"
    | "576p"
    | "480p"
    | "360p"
    | null;
}

export interface AddonSources {
  items: AddonSource[];
  failed: boolean;
}

export interface PlayHttpAddonSource {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  candidateId: string;
}

export type AddonSourcePlayback =
  | {
      kind: "http";
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      launchId: string;
    }
  | {
      kind: "torrent";
      status: "resolving" | "files";
      torrentId: string;
    }
  | {
      kind: "torrent";
      status: "ready";
      torrentId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      fileIndex: number;
    };

export interface AddonCatalogRow {
  id: string;
  kind: "addon";
  name: string;
  type: "movie" | "series";
  items: Card[];
}

export interface AddonCatalogRows {
  rows: AddonCatalogRow[];
  failed: boolean;
}

export interface MessageResponse {
  message: string;
}

export interface ConflictResponse {
  message: string;
  kind?: string;
}

export interface TooManyAttemptsResponse {
  message: "too_many_attempts";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  retryAfter: number;
}

export interface SeedRule {
  mode: "always" | "ratio" | "time" | "never";
  /**
   * @min 0.1
   * @max 100
   */
  ratio?: number;
  /**
   * @min 1
   * @max 5256000
   */
  minutes?: number;
}

export interface TorrentSettingValues {
  /**
   * @min 0
   * @max 10000000000
   */
  downloadLimit: number;
  /**
   * @min 0
   * @max 10000000000
   */
  uploadLimit: number;
  /**
   * @min 0
   * @max 100
   */
  activeDownloads: number;
  seedRule: SeedRule;
  seedCache: boolean;
  /**
   * @min 1
   * @max 1000
   */
  connsPerTorrent: number;
  /**
   * @min 0
   * @max 10000
   */
  connsTotal: number;
  /**
   * @min 1024
   * @max 65535
   */
  peerPort: number;
  upnp: boolean;
  dht: boolean;
  pex: boolean;
  encryption: "prefer" | "require";
  bindInterface: string;
}

export interface UpdateTorrentSettings {
  /**
   * @min 0
   * @max 10000000000
   */
  downloadLimit?: number;
  /**
   * @min 0
   * @max 10000000000
   */
  uploadLimit?: number;
  /**
   * @min 0
   * @max 100
   */
  activeDownloads?: number;
  seedRule?: SeedRule;
  seedCache?: boolean;
  /**
   * @min 1
   * @max 1000
   */
  connsPerTorrent?: number;
  /**
   * @min 0
   * @max 10000
   */
  connsTotal?: number;
  /**
   * @min 1024
   * @max 65535
   */
  peerPort?: number;
  upnp?: boolean;
  dht?: boolean;
  pex?: boolean;
  encryption?: "prefer" | "require";
  /**
   * @maxLength 15
   * @pattern ^(?!\.{1,2}$)[\w.@-]*$
   */
  bindInterface?: string;
}

export interface TorrentSettings {
  values: TorrentSettingValues;
  defaults: TorrentSettingValues;
  custom: (
    | "downloadLimit"
    | "uploadLimit"
    | "activeDownloads"
    | "seedRule"
    | "seedCache"
    | "connsPerTorrent"
    | "connsTotal"
    | "peerPort"
    | "upnp"
    | "dht"
    | "pex"
    | "encryption"
    | "bindInterface"
  )[];
  peerPortEnv: number | null;
  bindInterfaceEnv: string | null;
  networkBinding: EngineNetworkBinding | null;
  pendingRestart: (
    "peerPort" | "upnp" | "dht" | "pex" | "encryption" | "bindInterface"
  )[];
  restartBlocked: "not_running" | "moving" | null;
  activeStreams: number;
}

export interface RestartBlockedResponse {
  message: string;
  reason: "not_running" | "moving";
}

export interface EngineUnavailableResponse {
  message: string;
  kind: "not_installed" | "starting" | "stopped";
}

export interface TorrentDeletePreview {
  /** @min 0 */
  reclaimableBytes: number;
  requiresObligationConfirmation: boolean;
}

export interface TorrentFile {
  index: number;
  path: string;
  size: number;
  isVideo: boolean;
  downloaded: number;
  selected: boolean;
  priority: "high" | "medium" | "low";
  downloadingFirst: boolean;
  inLibrary: boolean;
}

export interface Torrent {
  id: string;
  infoHash: string;
  name: string;
  source: "magnet" | "file";
  status: "resolving" | "ready" | "failed";
  error: "timeout" | "rejected" | "failed" | null;
  files: TorrentFile[];
  totalSize: number;
  addedAt: string;
  lastAccessAt: string | null;
  titleId: string | null;
  matchStatus: "matched" | "unsure" | "unmatched" | "ignored" | "user" | null;
  matchSuggestion: string | null;
  retention: "cache" | "keep";
  isPrivate: boolean;
  fullDownload: boolean;
  primaryTrackerHost: string | null;
  seedObligation: {
    met: boolean;
    unknown: boolean;
    requirements: {
      origin: "source" | "tracker";
      mode: "or" | "and";
      ratio: number | null;
      minutes: number | null;
      unknown?: boolean;
    }[];
    ratio: number | null;
    seededSeconds: number;
    verifiedComplete: boolean;
    leftZeroAccepted: boolean;
    startAnnounceState: "not_sent" | "attempted" | "accepted" | null;
    trackerErrorCode: string | null;
  } | null;
  inLibrary: boolean;
  pauseReason: "user" | "storage" | null;
  state:
    | "idle"
    | "partial"
    | "queued"
    | "downloading"
    | "stalled"
    | "seeding"
    | "complete"
    | "paused";
  streaming: boolean;
  progress: {
    downloaded: number;
    wanted: number;
  };
  sizeOnDisk: number;
  downloadSpeed: number;
  uploadSpeed: number;
  peers: {
    connected: number;
    found: number;
    seeders: number;
  };
  seeding: {
    rule: SeedRule | null;
    effective: SeedRule | null;
    uploaded: number;
    ratio: number | null;
    stopped: "ratio" | "time" | "never" | "cache" | null;
  };
}

export interface TorrentList {
  items: Torrent[];
  engine: "ready" | "not_installed" | "starting" | "stopped";
  totals: {
    downloadSpeed: number;
    uploadSpeed: number;
  };
  cache: {
    used: number;
    limit: number;
  };
}

export interface DownloadTorrent {
  /**
   * @maxItems 10000
   * @minItems 1
   */
  files: number[];
  /** @maxItems 10000 */
  priorities?: {
    /**
     * @min 0
     * @max 99999
     */
    index: number;
    priority: "high" | "medium" | "low";
  }[];
}

export interface UpdateTorrentPriority {
  priority: "high" | "medium" | "low";
  /** @maxItems 10000 */
  files: number[];
}

export interface UpdateTorrentTitle {
  /** @pattern ^tmdb:(?:movie|tv):\d{1,10}$ */
  titleId: string | null;
}

export interface UpdateTorrentSeeding {
  rule: SeedRule | null;
}

export interface UpdateRetention {
  retention: "cache" | "keep";
}

export interface CreateTorrent {
  /**
   * @maxLength 20000
   * @pattern ^magnet:\?
   */
  magnet?: string;
  /**
   * @format base64
   * @maxLength 11184812
   * @pattern ^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$
   */
  torrentFile?: string;
}

export interface TorrentStats {
  activity: "idle" | "downloading";
  peers: {
    connected: number;
    found: number;
    seeders: number;
    seedersKnown?: boolean;
  };
  downloadSpeed: number;
  downloadSpeedMeasured?: boolean;
  uploadSpeed: number;
  file: {
    size: number;
    downloaded: number;
    bufferedAhead: number;
    playbackCache?: {
      sampledAtSeconds: number;
      anchorOffset: number;
      contiguousEndOffset: number;
      bufferedUntilSeconds: number | null;
      verifiedToEnd: boolean;
    } | null;
  };
  badPieces: number;
}

export interface ConfirmTorrentUpdate {
  /**
   * @minLength 1
   * @maxLength 100
   */
  snapshot: string;
}

export interface TorrentUpdate {
  id: string;
  oldTorrentId: string;
  nextTorrentId: string | null;
  status:
    | "resolving"
    | "ready"
    | "unchanged"
    | "blocked"
    | "waiting"
    | "preparing"
    | "committing"
    | "relinked"
    | "activated"
    | "done"
    | "cancelled";
  snapshot: string | null;
  reason:
    | "metadata_unavailable"
    | "different_release"
    | "existing_version_conflict"
    | "unmapped_dependencies"
    | "shared_paths"
    | "snapshot_changed"
    | "busy"
    | "maintenance_held"
    | "engine_unavailable"
    | "no_space"
    | "hardlinks_unavailable"
    | "retry_required"
    | null;
  summary: {
    added: string[];
    removed: string[];
    changed: string[];
    carried: number;
    downloadBytes: number;
  } | null;
  torrentId: string | null;
}

export interface MaintenanceRuleOptions {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
}

export interface MaintenanceRule {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
  titleId: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revision: number;
  rosterChanged: boolean;
}

export interface MaintenanceConfig {
  rule: MaintenanceRule;
  inherited: boolean;
  profiles: {
    id: string;
    name: string;
  }[];
  executorAvailable: boolean;
}

export interface MaintenanceSave {
  enabled: boolean;
  /**
   * @min 1
   * @max 36500
   */
  days: number;
  /**
   * @min 1
   * @max 10000
   */
  keepLast: number | null;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  profileIds: string[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  expectedRevision: number;
}

export interface MaintenanceGroup {
  id: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  revision: number;
  titleId: string;
  protected: boolean;
  candidate: boolean;
  reasons: MaintenanceReason[];
  eligibleAt: string | null;
  eligibleSince: string | null;
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
  files: {
    name: string;
    kind: "source" | "library" | "sidecar";
    size: number;
    volume: string | null;
  }[];
  logicalBytes: number;
}

export interface MaintenancePreview {
  evaluatedAt: string;
  executorAvailable: boolean;
  estimate: true;
  groups: MaintenanceGroup[];
  volumes: {
    volume: string | null;
    logicalBytes: number;
  }[];
}

export interface MaintenanceDefaultPreview {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  titleCount: number;
  items: {
    titleId: string;
    preview: MaintenancePreview;
  }[];
}

export interface MaintenanceProtection {
  protected: boolean;
  /**
   * @min 0
   * @max 9007199254740991
   */
  expectedRevision: number;
}

export interface MaintenanceUnsuppress {
  /**
   * @maxItems 1000
   * @minItems 1
   */
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
}

export interface MaintenanceOperation {
  id: string;
  groupId: string;
  titleId: string;
  titleName: string | null;
  episodes: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  }[];
  state:
    | "pending"
    | "detached"
    | "deleting"
    | "partial"
    | "cleaned"
    | "blocked"
    | "cancelled";
  engineStage: string;
  error: string | null;
  action: "none" | "retry" | "inspect_files";
  createdAt: string;
  updatedAt: string;
  volumes: {
    volume: string;
    beforeFree: number | null;
    afterFree: number | null;
    observedFreeChange: number | null;
  }[];
  files: {
    name: string;
    path: string;
    kind: "source" | "library" | "sidecar";
    result: "pending" | "staged" | "removed";
  }[];
}

export interface MaintenanceExternalFence {
  id: string;
  state: string;
  action: "inspect_files" | "cancel_preserve_files" | "review_history";
  files: {
    name: string;
    path: string;
    result: "pending" | "staged" | "removed";
  }[];
}

export interface MaintenanceExecution {
  enabled: boolean;
}

export interface MaintenanceStatus {
  executorAvailable: boolean;
  executorEnabled: boolean;
  restoreHold: boolean;
  lostCleanupHistory: boolean;
  nextRunAt: string | null;
  operations: MaintenanceOperation[];
  externalFences: MaintenanceExternalFence[];
  defaultRule: MaintenanceRule;
  rules: {
    titleId: string;
    enabled: boolean;
    /**
     * @min 1
     * @max 36500
     */
    days: number;
    /**
     * @min 1
     * @max 10000
     */
    keepLast: number | null;
    rosterChanged: boolean;
  }[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rulesEnabled: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  groups: number;
  suppressions: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    titleId: string;
    status: "pending" | "cleaned";
  }[];
}

export interface AboutResponse {
  version: string;
  commit?: string;
  devStand?: {
    name: string;
    branch?: string;
    snapshot?: string;
    builtAt?: string;
    dirty: boolean;
  };
  license: string;
  /** @format uri */
  sourceUrl: string;
  imdbAttribution: boolean;
}

export interface Signup {
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  /** @minLength 8 */
  password: string;
}

export interface SetupResponse {
  needsSetup: boolean;
}

export interface Signin {
  username: string;
  password: string;
}

export interface BackupItem {
  name: string;
  reason:
    | "scheduled"
    | "manual"
    | "pre-update"
    | "pre-restore"
    | "pre-import"
    | "uploaded";
  createdAt: string;
  version: string;
  size: number;
  encrypted: boolean;
  dirKind: "main" | "fallback";
}

export interface RestoreWarning {
  kind: string;
  params?: Record<string, string | number>;
}

export interface RestoreStatus {
  state: "checking" | "pending" | "done" | "failed";
  backup?: string;
  at?: string;
  reason?: string;
  params?: Record<string, string | number>;
  warnings: RestoreWarning[];
}

export interface BackupStatus {
  settings: {
    enabled: boolean;
    time: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    keepDaily: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    keepWeekly: number;
    mode: "key" | "password";
    passwordSetAt?: string;
  };
  dir: {
    path: string;
    source: "default" | "panel";
    available: boolean;
    free?: number;
    total?: number;
    sameVolumeAsDatabase: boolean;
  };
  state: {
    running?: {
      reason:
        | "scheduled"
        | "manual"
        | "pre-update"
        | "pre-restore"
        | "pre-import"
        | "uploaded";
      startedAt: string;
    };
    lastSuccessAt?: string;
    lastAttempt?: {
      at: string;
      error?: {
        kind: string;
        params: Record<string, string | number>;
      };
    };
    manual?: {
      at: string;
      error?: {
        kind: string;
        params: Record<string, string | number>;
      };
    };
    nextAt?: string;
    timezone: string;
  };
  restore?: RestoreStatus;
  items: BackupItem[];
}

export interface UpdateBackupSettings {
  enabled: boolean;
  /** @pattern ^(?:[01]\d|2[0-3]):[0-5]\d$ */
  time: string;
  /**
   * @min 1
   * @max 30
   */
  keepDaily: number;
  /**
   * @min 0
   * @max 12
   */
  keepWeekly: number;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  dir?: string | null;
}

export type UpdateBackupEncryption =
  | {
      mode: "key";
    }
  | {
      mode: "password";
      /**
       * @minLength 8
       * @maxLength 1024
       */
      password: string;
    };

export interface BackupDirCheckBody {
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
}

export interface BackupDirCheck {
  path: string;
  problem:
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "overlaps_storage"
    | null;
  free: number;
  total: number;
  sameVolumeAsDatabase: boolean;
}

export interface RestoreBackupBody {
  /** @maxLength 1024 */
  password?: string;
}

export interface RestoreResponse {
  restore: RestoreStatus;
}

export interface RestoreStateResponse {
  restore?: RestoreStatus;
}

export interface BackupErrorResponse {
  message: string;
  kind:
    | "no_space"
    | "io"
    | "integrity"
    | "dir_unavailable"
    | "busy"
    | "not_found"
    | "not_torsher"
    | "corrupt"
    | "wrong_password"
    | "newer_version"
    | "key_unavailable"
    | "too_large"
    | "account_created"
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "overlaps_storage";
  params?: Record<string, string | number>;
  field?: string;
}

export interface ConfigureUsenet {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  apiKey?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  category: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  enabled: boolean;
  followEnabled: boolean;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface UsenetConfig {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  category: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  enabled: boolean;
  followEnabled: boolean;
  /** @maxItems 32 */
  lanAddresses: string[];
  hasApiKey: boolean;
  verified: boolean;
  restoreBlocked?: boolean;
}

export interface UsenetConfigView {
  config: UsenetConfig | null;
}

export interface PreviewUsenetAddress {
  /**
   * @format uri
   * @maxLength 2000
   */
  url: string;
}

export interface UsenetAddress {
  origin: string;
  /** @maxItems 32 */
  lanAddresses: string[];
}

export interface UsenetCheck {
  connection:
    | "ok"
    | "invalid"
    | "auth"
    | "unavailable"
    | "category"
    | "needs_confirmation"
    | "address_changed"
    | "unsupported_version";
  pathReadable: boolean;
  /** @maxItems 32 */
  lanAddresses: string[];
}

export interface UsenetJob {
  id: string;
  titleId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  episode: number;
  releaseTitle: string;
  origin: "manual" | "follow";
  state:
    | "pending"
    | "submitting"
    | "queued"
    | "downloading"
    | "postProcessing"
    | "paused"
    | "importing"
    | "imported"
    | "failed"
    | "attention"
    | "released";
  problem: string | null;
  /**
   * @min 0
   * @max 1
   */
  progress: number | null;
  mediaFileId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsenetJobList {
  items: UsenetJob[];
}

export interface TitleUsenetRequest {
  /**
   * @min 0
   * @max 999
   */
  season?: number;
  /**
   * @min 0
   * @max 9999
   */
  episode?: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  candidateId: string;
}

export interface TitleUsenetSources {
  items: {
    id: string;
    title: string;
    source: string;
    quality: string | null;
    size: number | null;
  }[];
  failed: boolean;
}

export interface Collection {
  id: string;
  name: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
  showOnHome: boolean;
  hiddenFrom: string[];
}

export interface CollectionList {
  items: Collection[];
}

export interface CreateCollection {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
  showOnHome?: boolean;
  /** @maxItems 100 */
  hiddenFrom?: string[];
}

export interface UpdateCollection {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name?: string;
  showOnHome?: boolean;
  /** @maxItems 100 */
  hiddenFrom?: string[];
}

export interface CollectionTitles {
  items: Card[];
}

export interface CollectionErrorResponse {
  message: string;
  kind: "duplicate";
}

export interface StartPairing {
  type?: "tv" | "browser" | "other";
}

export interface Pairing {
  secret: string;
  code: string;
  expiresAt: string;
}

export interface PairingStatus {
  status: "pending" | "approved" | "expired";
  expiresAt: string;
  device: {
    id: string;
    name: string;
  } | null;
}

export interface ConfirmPairing {
  /**
   * @minLength 1
   * @maxLength 20
   */
  code: string;
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
}

export interface ConfirmedPairing {
  name: string;
  type: "tv" | "browser" | "other";
}

export interface PairingErrorResponse {
  message: string;
  kind: "invalid" | "expired";
}

export interface Device {
  id: string;
  name: string;
  type: "tv" | "browser" | "other";
  profile: {
    id: string;
    name: string;
    color:
      | "violet"
      | "green"
      | "orange"
      | "blue"
      | "rose"
      | "teal"
      | "amber"
      | "slate";
  } | null;
  address: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  watching: boolean;
}

export interface DeviceList {
  items: Device[];
}

export interface UpdateDevice {
  /**
   * @minLength 1
   * @maxLength 60
   */
  name: string;
}

export interface ExternalListsErrorResponse {
  message: ExternalListsErrorCode;
}

export interface ExternalListCounts {
  /**
   * @min 0
   * @max 9007199254740991
   */
  found: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  added: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  existing: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  handled: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  excluded: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  restricted: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  watched: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  unmatched: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  pending: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  deferred: number;
}

export interface ExternalListLastResult {
  status: "complete" | "partial" | "error";
  counts: ExternalListCounts | null;
  error: ExternalListsErrorCode | null;
}

export interface ExternalList {
  /**
   * @minLength 1
   * @maxLength 128
   */
  id: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  sourceId: number;
  name: string;
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  media: "all" | "movie" | "tv";
  intervalHours: 12 | 24 | 48;
  paused: boolean;
  running: boolean;
  /**
   * @min 0
   * @max 9007199254740991
   */
  lastAttemptAt: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  lastReadAt: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  nextRunAt: number | null;
  lastResult: ExternalListLastResult | null;
}

export interface ExternalListSettings {
  hasKey: boolean;
  keyRejected: boolean;
  lists: ExternalList[];
}

export interface UpdateExternalListKey {
  /**
   * @minLength 1
   * @maxLength 256
   * @pattern ^[\x21-\x7E]+$
   */
  apiKey: string | null;
}

export interface ExternalListPreviewInput {
  /**
   * @minLength 1
   * @maxLength 512
   */
  source: string;
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  media: "all" | "movie" | "tv";
  intervalHours: 12 | 24 | 48;
  /**
   * @minLength 1
   * @maxLength 128
   */
  listId?: string;
}

export interface ExternalListPreviewToken {
  /**
   * @minLength 1
   * @maxLength 128
   */
  token: string;
}

export interface ExternalListPreviewJob {
  /**
   * @minLength 1
   * @maxLength 128
   */
  token: string;
  status: "pending" | "ready" | "error";
  preview?: {
    name: string;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    sourceId: number;
    /**
     * @minLength 1
     * @maxLength 128
     */
    profileId: string;
    counts: ExternalListCounts;
    items: {
      /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
      titleId: string;
      title: string;
    }[];
  };
  error?: ExternalListsErrorCode;
}

export interface UpdateExternalList {
  paused: boolean;
}

export interface ExternalListExclusion {
  /**
   * @minLength 1
   * @maxLength 128
   */
  profileId: string;
  /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
  titleId: string;
}

export interface ExternalListExclusions {
  items: {
    /** @pattern ^tmdb:(?:movie|tv):[1-9]\d*$ */
    titleId: string;
    title: string | null;
  }[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  nextOffset: number | null;
}

export type FollowVoicePolicy =
  | {
      mode: "auto";
    }
  | {
      mode: "any";
    }
  | {
      mode: "prefer";
      /**
       * @minLength 1
       * @maxLength 100
       */
      studio: string;
    }
  | {
      mode: "only";
      /**
       * @minLength 1
       * @maxLength 100
       */
      studio: string;
    };

export interface FollowVoiceResolution {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  studio?: string;
  type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
  source: "explicit" | "season_pin" | "inherited_pin" | "profile" | "none";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  sourceSeason: number | null;
  active: boolean;
}

export interface FollowVoicesResponse {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  updatedAt: string | null;
  stale: boolean;
  cache: "miss" | "hit";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  indexerCount: number;
  failed: {
    id: string;
    name: string;
    kind:
      | "auth"
      | "timeout"
      | "unreachable"
      | "bad_response"
      | "remote"
      | "unsupported"
      | "skipped";
  }[];
  items: {
    studio: string;
    types: ("D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original")[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    count: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    seeders: number;
    maxQuality?: "2160p" | "1080p" | "720p" | "SD";
    found: boolean;
    saved: boolean;
    inherited: boolean;
  }[];
}

export interface FollowTitle {
  voicePolicy?: FollowVoicePolicy;
  /**
   * @minLength 1
   * @maxLength 100
   */
  voiceStudio?: string | null;
  voiceStrict?: boolean;
  requireRussian?: boolean;
  /**
   * @min 0
   * @max 168
   */
  waitHours?: number;
  qualityPreset?: "best" | "uhd" | "compact";
  mode?: "download" | "notify";
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
}

export interface OpenFollowPick {
  /**
   * @min 0
   * @max 999
   */
  season: number;
  /**
   * @min 0
   * @max 9999
   */
  episode: number;
  intent?: "follow-ready";
}

export interface FollowEpisodeOrder {
  savedOrderId: "custom" | string | null;
  releaseGroup: string | null;
  /** @pattern ^[a-f\d]{64}$ */
  revision: string | null;
  confirmation: {
    releaseTitle: string;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    absolute: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  orders:
    | {
        /** @pattern ^[a-f\d]{24}$ */
        id: string;
        name: string;
      }[]
    | null;
}

export interface FollowEpisodeOrderCatalog {
  seasons: {
    /**
     * @min 1
     * @max 999
     */
    number: number;
    name: string;
  }[];
  episodes: {
    /**
     * @min 1
     * @max 9999
     */
    number: number;
    name: string;
    airDate: string | null;
  }[];
}

export interface PreviewFollowEpisodeOrder {
  groupId: "custom" | string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  releaseTitle: string;
  /**
   * @min 1
   * @max 999
   */
  season?: number;
  /**
   * @min 1
   * @max 9999
   */
  episode?: number;
}

export interface UpdateFollowEpisodeOrder {
  groupId: "custom" | string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  releaseTitle: string;
  /**
   * @min 1
   * @max 999
   */
  season: number;
  /**
   * @min 1
   * @max 9999
   */
  episode: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  tmdbEpisodeId: number;
  /** @pattern ^[a-f\d]{64}$ */
  revision: string | null;
}

export interface FollowEpisodeOrderReleases {
  status: "ready" | "no_indexers" | "unavailable";
  items: {
    title: string;
    indexer: string;
    publishedAt: string | null;
    detailsUrl: string | null;
  }[];
}

export interface FollowEpisodeOrderSaved {
  groupId: "custom" | string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  absolute: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  episode: number;
}

export interface FollowEpisodeOrderExample {
  groupId: "custom" | string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  absolute: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  episode: number;
  releaseGroup: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  tmdbEpisodeId: number;
  name: string;
  airDate: string | null;
}

export interface UpdateFollow {
  voicePolicy?: FollowVoicePolicy;
  /**
   * @minLength 1
   * @maxLength 100
   */
  voiceStudio?: string | null;
  voiceStrict?: boolean;
  requireRussian?: boolean;
  /**
   * @min 0
   * @max 168
   */
  waitHours?: number;
  qualityPreset?: "best" | "uhd" | "compact";
  mode?: "download" | "notify";
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  state?: "active" | "paused";
}

export interface FollowFirstEpisodes {
  searching?: FollowCursor;
  missing?: FollowCursor;
  downloading?: FollowCursor;
  noSpace?: FollowCursor;
}

export interface TitleFollow {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursor;
  voicePolicy?:
    | FollowVoicePolicy
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisode | null;
  voiceResolution?: FollowVoiceResolution;
  subscribed: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  profileCount: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  voice: {
    studio?: string;
    type?: "D" | "MVO" | "DVO" | "VO" | "AVO" | "L" | "Original";
    pinned: boolean;
  } | null;
  quality: {
    value: string;
    lowered: boolean;
  };
  waiting: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  counts: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    downloading: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    noSpace: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    missing: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    searching: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    ready: number;
  };
  first: FollowFirstEpisodes;
  ready: FollowCursor | null;
}

export interface TitleFollowResponse {
  follow: TitleFollow | null;
  canEdit: boolean;
}

export interface FollowProfile {
  id: string;
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
}

export interface FollowEpisode {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  airDate?: string;
  state:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready";
  waitUntil?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  candidates: number;
}

export interface FollowEpisodeCounts {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  upcoming: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  searching: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waiting: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  downloading: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  noSpace: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  inLibrary: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  ready: number;
}

export interface FollowSummary {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursor;
  voicePolicy?:
    | FollowVoicePolicy
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisode | null;
  voiceResolution?: FollowVoiceResolution;
  titleId: string;
  title: string | null;
  poster?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  profiles: FollowProfile[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  wanted: number;
  counts: FollowEpisodeCounts;
  first: FollowFirstEpisodes;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  waitUntil?: string;
  waiting?: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface FollowListResponse {
  items: FollowSummary[];
}

export interface FollowDetails {
  id: string;
  kind: "movie" | "series";
  state: "active" | "paused" | "stopped" | "done";
  start: FollowCursor;
  voicePolicy?:
    | FollowVoicePolicy
    | {
        mode: "legacy";
        studio: string | null;
        strict: boolean;
      };
  voiceStudio: string | null;
  voiceStrict: boolean;
  requireRussian: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  waitHours: number;
  qualityPreset: "best" | "uhd" | "compact";
  mode: "download" | "notify";
  audio:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
    | null;
  audioEffective:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  audioServer:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
  next: TitleNextEpisode | null;
  voiceResolution?: FollowVoiceResolution;
  titleId: string;
  title: string | null;
  poster?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  profiles: FollowProfile[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  wanted: number;
  counts: FollowEpisodeCounts;
  first: FollowFirstEpisodes;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  waitUntil?: string;
  waiting?: {
    until: string;
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
    candidate?: {
      quality?: string;
      studio?: string;
      voiceType?: string;
      language?: string;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number;
  };
  createdAt: string;
  updatedAt: string;
  episodes: FollowEpisode[];
  lastSearchAt: string | null;
  nextSearchAt: string | null;
  searchRequested: boolean;
  episodeOrder?: {
    mode: "tmdb" | "custom";
    releaseGroup: string;
  } | null;
}

export interface FollowCandidate {
  id: string;
  title: string;
  infoHash?: string;
  indexers: string[];
  size?: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  seeders: number;
  quality?: string;
  studio?: string;
  voiceType?: string;
  verdict: "grab" | "pending" | "rejected";
  rejections: {
    code: string;
    type: "permanent" | "temporary";
    params?: Record<string, string | number>;
  }[];
  blocked: boolean;
}

export interface FollowCandidatesResponse {
  firstSeenAt: string | null;
  items: FollowCandidate[];
}

export interface FollowActivityItem {
  id: string;
  at: string;
  kind:
    | "found"
    | "pending"
    | "grabbed"
    | "picked"
    | "downloaded"
    | "upgraded"
    | "failed"
    | "blocklisted"
    | "missing"
    | "search"
    | "gap"
    | "unsure"
    | "topic_updated";
  followId: string | null;
  titleId: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number | null;
  episodes: number[];
  releaseTitle: string | null;
  indexer: string | null;
  torrentId: string | null;
  params: Record<string, any>;
}

export interface FollowActivityResponse {
  items: FollowActivityItem[];
  hasMore: boolean;
}

export interface FollowQueueItem {
  kind: "pending" | "downloading" | "no_space";
  followId: string;
  titleId: string;
  followState: "active" | "paused" | "stopped" | "done";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  episodes: number[];
  releaseTitle: string;
  until?: string;
  waitFor?: {
    studio?: string;
    voiceType?: string;
    language?: string;
    quality?: string;
  };
  size?: number;
  torrentId?: string;
  progress?: number | null;
  resolving?: boolean;
}

export interface FollowQueueResponse {
  items: FollowQueueItem[];
}

export interface BlocklistItem {
  id: string;
  titleId: string;
  infoHash: string | null;
  releaseTitle: string;
  reason: "stalled" | "user" | "failed_check";
  episodes:
    | {
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        season: number;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episode: number;
      }[]
    | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface BlocklistResponse {
  items: BlocklistItem[];
}

export interface BlockRelease {
  /**
   * @minLength 1
   * @maxLength 100
   */
  followId: string;
  /**
   * @minLength 1
   * @maxLength 500
   */
  candidateId: string;
}

export interface FollowSettings {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rssIntervalMin: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  searchesPerHour: number;
  defaults: {
    /**
     * @min 0
     * @max 168
     */
    waitHours: number;
    /**
     * @min 0
     * @max 168
     */
    movieWaitHours: number;
    qualityPreset: "best" | "uhd" | "compact";
    requireRussian: "auto" | "always" | "never";
    mode: "download" | "notify";
  };
  audio: {
    value:
      | "original"
      | "ru"
      | "en"
      | "uk"
      | "ja"
      | "de"
      | "fr"
      | "es"
      | "it"
      | "ko"
      | "zh";
    source: "auto" | "user";
  } | null;
}

export interface UpdateFollowSettings {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rssIntervalMin?: number;
  /**
   * @min 1
   * @max 60
   */
  searchesPerHour?: number;
  defaults?: {
    /**
     * @min 0
     * @max 168
     */
    waitHours?: number;
    /**
     * @min 0
     * @max 168
     */
    movieWaitHours?: number;
    qualityPreset?: "best" | "uhd" | "compact";
    requireRussian?: "auto" | "always" | "never";
    mode?: "download" | "notify";
  };
  audio?:
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh";
}

export interface ScheduleItem {
  titleId: string;
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number;
  episodeTitle?: string;
  airDate: string;
  image?: string;
  followed: boolean;
  state:
    | "upcoming"
    | "searching"
    | "waiting"
    | "no_space"
    | "missing"
    | "downloading"
    | "in_library"
    | "ready"
    | null;
  studio?: string;
  mediaFileId?: string;
}

export interface ScheduleResponse {
  upcoming: ScheduleItem[];
  recent: ScheduleItem[];
}

export interface GuestRequest {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  titleId: string;
  title: string;
  season: number | null;
  episodes: number[];
  availableEpisodes: number[];
  state: "pending" | "approved" | "declined" | "cancelled" | "fulfilled";
  available: boolean;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  createdAt: string;
  account?: string;
  hasExistingDownload?: boolean;
  problem?: "space" | "review" | "manual";
}

export interface PlayerSettings {
  autoNext: boolean;
  subtitleSize: "s" | "m" | "l";
  subtitleBackground: "none" | "shadow" | "box";
  subtitlePosition?: "default" | "higher";
  subtitleColor?: "default" | "dimmed";
}

export interface UpdatePlayerSettings {
  autoNext?: boolean;
  subtitleSize?: "s" | "m" | "l";
  subtitleBackground?: "none" | "shadow" | "box";
  subtitlePosition?: "default" | "higher";
  subtitleColor?: "default" | "dimmed";
}

export interface Profile {
  id: string;
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language: "ru_RU" | "en_US" | "zh_CN" | null;
  hasPin: boolean;
  ageLimit: 6 | 12 | 16 | 18 | null;
  posterRatings: ("tmdb" | "imdb")[];
  player: PlayerSettings;
}

export interface ProfileList {
  items: Profile[];
  currentId: string;
  selected: boolean;
}

export interface CreateProfile {
  /**
   * @minLength 1
   * @maxLength 40
   */
  name: string;
  color:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language?: "ru_RU" | "en_US" | "zh_CN" | null;
  ageLimit?: 6 | 12 | 16 | 18 | null;
  /** @maxItems 10 */
  posterRatings?: ("tmdb" | "imdb")[];
  /** @pattern ^\d{4}$ */
  pin?: string;
}

export interface UpdateProfile {
  /**
   * @minLength 1
   * @maxLength 40
   */
  name?: string;
  color?:
    | "violet"
    | "green"
    | "orange"
    | "blue"
    | "rose"
    | "teal"
    | "amber"
    | "slate";
  language?: "ru_RU" | "en_US" | "zh_CN" | null;
  ageLimit?: 6 | 12 | 16 | 18 | null;
  /** @maxItems 10 */
  posterRatings?: ("tmdb" | "imdb")[];
}

export interface SetProfilePin {
  /** @pattern ^\d{4}$ */
  pin: string;
}

export interface SelectProfile {
  /** @pattern ^\d{4}$ */
  pin?: string;
}

export interface ProfileMoveConflict {
  kind: "personalMoveConflict";
  reason: "originTitle" | "originEpisode" | "cycleIdentity";
}

export interface PinErrorResponse {
  message: string;
  kind: "wrong_pin" | "locked";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  attemptsLeft: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  retryAfter: number | null;
}

export interface GuestPolicy {
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestAccount {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  username: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  active: boolean;
  createdAt: string;
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestInvitation {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
  ageLimit: 6 | 12 | 16 | 18 | null;
  /** @maxItems 100 */
  libraryIds: string[];
  canRequest: boolean;
}

export interface GuestList {
  accounts: GuestAccount[];
  invitations: GuestInvitation[];
}

export interface GuestResetLink {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  expiresAt: string;
}

export interface GuestInvitationLink {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  expiresAt: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
}

export interface GuestInvitationAccept {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password: string;
}

export interface GuestResetAccept {
  /** @pattern ^[\w-]{43}$ */
  token: string;
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password: string;
}

export interface GuestCredentials {
  /** @maxLength 256 */
  username: string;
  /** @maxLength 1024 */
  password: string;
}

export interface GuestMe {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  username: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  profile: Profile;
  canRequest: boolean;
  kind: "browser" | "tv" | "jellyfin";
}

export interface GuestDevice {
  /**
   * @minLength 1
   * @maxLength 100
   */
  id: string;
  kind: "browser" | "tv" | "jellyfin";
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface GuestDevices {
  devices: GuestDevice[];
}

export interface GuestPairingStart {
  code: string;
  /** @pattern ^[\w-]{43}$ */
  secret: string;
  expiresAt: string;
}

export interface GuestPairingConfirm {
  /**
   * @minLength 1
   * @maxLength 32
   */
  code: string;
}

export interface GuestPairingSecret {
  /** @pattern ^[\w-]{43}$ */
  secret: string;
}

export interface GuestPairingClaim {
  status: "pending" | "paired";
}

export interface TitleCollectionRef {
  id: string;
  name: string;
  contains: boolean;
}

export interface TitleMine {
  watchlist: boolean;
  favorite: boolean;
  /**
   * @min 1
   * @max 10
   */
  rating: number | null;
  status: "watching" | "waiting" | "watched" | "dropped" | null;
  collections: TitleCollectionRef[];
}

export interface UpdateTitleMine {
  watchlist?: boolean;
  favorite?: boolean;
  /**
   * @min 1
   * @max 10
   */
  rating?: number | null;
  dropped?: boolean;
}

export interface MineSection {
  id:
    | "continue"
    | "watchlist"
    | "favorites"
    | "ratings"
    | "collection"
    | "watched"
    | "dropped";
  collectionId?: string;
  name?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count: number;
}

export interface MineResponse {
  sections: MineSection[];
}

export interface MineItems {
  items: Card[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface HistoryEntry {
  title: Card;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  season: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  episode: number | null;
  position: number;
  duration: number | null;
  watched: boolean;
  watchedAt: string;
}

export interface ProfileHistory {
  items: HistoryEntry[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface WatchTogetherBinding {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  memberId: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  instanceId: string;
}

export interface WatchTogetherSource {
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId: string;
  title: PlaybackTitle;
  /**
   * @min 0
   * @exclusiveMin true
   */
  durationSec: number;
}

export interface WatchTogetherSnapshot {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  stateVersion: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  controlVersion: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  preparationGeneration: number;
  phase: "paused" | "preparing" | "playing" | "closed";
  /** @min 0 */
  anchorPositionSec: number;
  /** @min 0 */
  anchorServerTimeMs: number;
  /**
   * @min 0
   * @exclusiveMin true
   */
  durationSec: number;
  members: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    memberId: string;
    name?: string;
    role: "host" | "participant";
    status: "preparing" | "ready" | "buffering" | "catchingUp" | "disconnected";
  }[];
}

export interface WatchTogetherState {
  binding: WatchTogetherBinding;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  source: WatchTogetherSource;
  snapshot: WatchTogetherSnapshot;
  pending: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    requestId: string;
    name: string;
  }[];
}

export interface WatchTogetherInvitation {
  /** @pattern ^\d{6}$ */
  code: string;
  /** @pattern ^[\w-]{22}$ */
  token: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  expiresInSec: number;
}

export interface WatchTogetherCreate {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  sessionId: string;
  /**
   * @min 0
   * @max 1000000
   */
  positionSec: number;
}

export interface WatchTogetherCreated {
  binding: WatchTogetherBinding;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  source: WatchTogetherSource;
  snapshot: WatchTogetherSnapshot;
  pending: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    requestId: string;
    name: string;
  }[];
  invitation: WatchTogetherInvitation;
}

export type WatchTogetherJoin =
  | {
      /** @pattern ^\d{6}$ */
      code: string;
      /** @pattern ^[0-9a-f]{32}$ */
      clientId: string;
    }
  | {
      /** @pattern ^[\w-]{22}$ */
      token: string;
      /** @pattern ^[0-9a-f]{32}$ */
      clientId: string;
    };

export interface WatchTogetherRequest {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
}

export interface WatchTogetherJoinPoll {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
  /** @pattern ^[0-9a-f]{32}$ */
  clientId: string;
}

export type WatchTogetherJoinState =
  | {
      status: "pending";
    }
  | {
      status: "admitted";
      state: WatchTogetherState;
    };

export interface WatchTogetherAction {
  binding: WatchTogetherBinding;
}

export interface WatchTogetherAdmission {
  binding: WatchTogetherBinding;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  requestId: string;
  admit: boolean;
}

export interface WatchTogetherPresence {
  binding: WatchTogetherBinding;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  pulseId?: string;
}

export interface WatchTogetherClock {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  roomEpoch: string;
  /** @min 0 */
  t1: number;
  /** @min 0 */
  t2: number;
}

export type WatchTogetherCommand =
  | {
      binding: WatchTogetherBinding;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "play";
    }
  | {
      binding: WatchTogetherBinding;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "pause";
    }
  | {
      binding: WatchTogetherBinding;
      /**
       * @minLength 1
       * @maxLength 128
       */
      commandId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
      action: "seek";
      /**
       * @min 0
       * @max 1000000
       */
      positionSec: number;
    };

export type WatchTogetherCommandResult =
  | {
      kind: "accepted";
      /**
       * @min 0
       * @max 9007199254740991
       */
      controlVersion: number;
    }
  | {
      kind: "conflict";
      snapshot: WatchTogetherSnapshot;
    };

export type WatchTogetherReport =
  | {
      binding: WatchTogetherBinding;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "buffering";
    }
  | {
      binding: WatchTogetherBinding;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "catchingUp";
    }
  | {
      binding: WatchTogetherBinding;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      connectionId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      mediaGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      preparationGeneration: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      sequence: number;
      status: "ready";
      /**
       * @min 0
       * @max 1000000
       */
      actualPositionSec: number;
      hasUsableBuffer: boolean;
      canPlay: boolean;
      /**
       * @min 0
       * @max 60000
       */
      rttMs: number;
    };

export interface WatchTogetherReportResult {
  accepted: boolean;
}

export interface WatchTogetherKick {
  binding: WatchTogetherBinding;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  targetMemberId: string;
}

export interface SubtitleProviderStatus {
  kind: "ready" | "auth" | "unavailable" | "quota";
  /**
   * @min 0
   * @max 9007199254740991
   */
  remainingDownloads?: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  remainingSearches?: number;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  resetAt?: string;
}

export interface SubtitleSettings {
  languages: (
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw"
  )[];
  openSubtitles: {
    configured: boolean;
    deviceSearch: boolean;
    autoDownload: boolean;
    languages: (
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw"
    )[];
    connection?: SubtitleProviderStatus;
  };
  subdl: {
    configured: boolean;
    connection?: SubtitleProviderStatus;
  };
}

export interface UpdateSubtitleSettings {
  openSubtitles?: {
    /**
     * @minLength 1
     * @maxLength 1024
     */
    apiKey?: string;
    /**
     * @minLength 1
     * @maxLength 1024
     */
    username?: string;
    /**
     * @minLength 1
     * @maxLength 1024
     */
    password?: string;
    deviceSearch?: boolean;
    autoDownload?: boolean;
    /** @maxItems 12 */
    languages?: (
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw"
    )[];
    disconnect?: boolean;
  };
  subdl?: {
    /**
     * @minLength 1
     * @maxLength 1024
     */
    apiKey?: string;
    disconnect?: boolean;
  };
}

export interface SubtitleSearchContext {
  providers: ("opensubtitles" | "subdl" | "addon")[];
  languages: (
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw"
  )[];
  defaultLanguage:
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw";
  canRemove: boolean;
}

export interface SubtitleSearchInput {
  language:
    | "ar"
    | "bg"
    | "ca"
    | "cs"
    | "da"
    | "de"
    | "el"
    | "en"
    | "es"
    | "et"
    | "fa"
    | "fi"
    | "fr"
    | "he"
    | "hi"
    | "hr"
    | "hu"
    | "id"
    | "is"
    | "it"
    | "ja"
    | "ko"
    | "lt"
    | "lv"
    | "ms"
    | "nl"
    | "no"
    | "pl"
    | "pt-br"
    | "pt-pt"
    | "ro"
    | "ru"
    | "sk"
    | "sl"
    | "sr"
    | "sv"
    | "th"
    | "tr"
    | "uk"
    | "vi"
    | "zh-cn"
    | "zh-tw";
}

export interface SubtitleApplyInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  resultId: string;
}

export interface SubtitleSearchResponse {
  items: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    provider: "opensubtitles" | "subdl" | "addon";
    language:
      | "ar"
      | "bg"
      | "ca"
      | "cs"
      | "da"
      | "de"
      | "el"
      | "en"
      | "es"
      | "et"
      | "fa"
      | "fi"
      | "fr"
      | "he"
      | "hi"
      | "hr"
      | "hu"
      | "id"
      | "is"
      | "it"
      | "ja"
      | "ko"
      | "lt"
      | "lv"
      | "ms"
      | "nl"
      | "no"
      | "pl"
      | "pt-br"
      | "pt-pt"
      | "ro"
      | "ru"
      | "sk"
      | "sl"
      | "sr"
      | "sv"
      | "th"
      | "tr"
      | "uk"
      | "vi"
      | "zh-cn"
      | "zh-tw";
    addonName?: string;
    release: string;
    match: "hash" | "release" | "title";
    forced?: boolean;
    hearingImpaired?: boolean;
  }[];
  issues: {
    provider: "opensubtitles" | "subdl" | "addon";
    kind: "unavailable" | "quota" | "auth";
  }[];
}

export type ViewingStart =
  | {
      /**
       * @minLength 1
       * @maxLength 100
       */
      requestId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      playerId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      clientId: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId?: string;
      intent: "join";
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      expectedGeneration?: number;
    }
  | {
      /**
       * @minLength 1
       * @maxLength 100
       */
      requestId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      playerId: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      clientId: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId?: string;
      intent: "restart";
      /**
       * @min 0
       * @max 9007199254740991
       */
      expectedGeneration: number;
    };

export interface ViewingAttempt {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  attemptId: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  generation: number;
  state: "open" | "completed" | "abandoned";
  current?: boolean;
}

export interface ViewingCheckpoint {
  /**
   * @minLength 1
   * @maxLength 100
   */
  playerId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  line: number;
  kind: "playback" | "seek" | "pause" | "stop" | "source_switch";
}

export interface ViewingAttemptResponse {
  attempt: ViewingAttempt | null;
  source?:
    | {
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        fileIndex: number;
      }
    | {
        /**
         * @minLength 1
         * @maxLength 100
         */
        mediaFileId: string;
      };
  voiceStudio?: string;
}

export interface DeviceProfile {
  /** @maxItems 10 */
  containers: ("mp4" | "webm" | "mkv" | "avi" | "ts" | "other")[];
  /** @maxItems 20 */
  video: string[];
  /** @maxItems 20 */
  audio: string[];
  audioTracks: boolean;
  embeddedSubtitles: boolean;
  hls: boolean;
}

export interface SubtitleOffset {
  /**
   * @min -30000
   * @max 30000
   */
  offsetMs: number;
}

export interface CreatePlayback {
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @min 0
   * @max 99999
   */
  fileIndex?: number;
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  addonLaunchId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  addonSessionId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   * @pattern ^[\w-]+$
   */
  addonOperationId?: string;
  addonSubtitles?: true;
  title?: PlaybackTitle;
  device?: DeviceProfile;
  language?: "ru_RU" | "en_US" | "zh_CN";
  /**
   * @min 0
   * @max 9999
   */
  audioStream?: number;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle?: string | null;
  /**
   * @min 0
   * @max 1000000
   */
  startPosition?: number;
  /**
   * @minLength 1
   * @maxLength 200
   */
  voiceStudio?: string;
  viewing?: ViewingStart;
  room?: WatchTogetherBinding;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
}

export interface PlaybackStartConflict {
  message: string;
  kind?: "viewingAttemptConflict";
}

export interface UpdatePlaybackPreferences {
  /**
   * @min 0
   * @max 9999
   */
  audioStream?: number;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle?: string | null;
}

export interface MediaAudioTrack {
  index: number;
  language: string | null;
  title: string | null;
  codec: string;
  channels: number | null;
  bitrate: number | null;
  default: boolean;
  studio: string | null;
  voiceType: string | null;
}

export interface MediaSubtitleTrack {
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  id: string;
  language: string | null;
  title: string | null;
  codec: string;
  external: boolean;
  forced: boolean;
  default: boolean;
  burnIn: boolean;
  /**
   * @min -30000
   * @max 30000
   */
  offsetMs?: number;
  downloaded?: boolean;
}

export interface MediaInfo {
  container: "mp4" | "webm" | "mkv" | "avi" | "ts" | "other";
  video: {
    codec: string;
    width: number | null;
    height: number | null;
    hdr: boolean;
  } | null;
  audio: MediaAudioTrack[];
  subtitles: MediaSubtitleTrack[];
}

export interface Playback {
  sessionId: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  observationGeneration?: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  roomMediaGeneration?: number;
  viewing?: ViewingAttempt;
  skipSegments?: {
    id: string;
    kind: "intro" | "credits";
    /** @min 0 */
    start: number;
    /**
     * @min 0
     * @exclusiveMin true
     */
    end: number;
    source: "audio" | "visual";
  }[];
  status: "probing" | "ready";
  mode: "direct" | "hls" | null;
  streamUrl: string | null;
  hlsTimestampOffset?: number;
  externalUrl: string | null;
  title: string;
  fileName: string;
  size: number;
  duration: number | null;
  startPosition: number | null;
  media: MediaInfo | null;
  audioStream: number | null;
  /** @pattern ^(?:[sf]\d{1,5}|[am][0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$ */
  subtitle: string | null;
  subtitleSearch?: SubtitleSearchContext;
  preferenceMismatch?: ("audio" | "subtitles")[];
  audioSwitch: "platform" | "restart";
  reasons: string[];
  transcode: {
    audio: "copy" | "aac";
    video: {
      encoder: "software" | "vaapi" | "nvenc";
      width: number;
      height: number;
      toneMapping: "gpu" | "software" | null;
    } | null;
  } | null;
}

export interface PlaybackObservationInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  generation: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  playerId: string;
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  sequence: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  previousSessionId?: string;
  state: "playing" | "paused" | "stopped" | "completed";
  reason?: "user_exit" | "replaced" | "error";
}

export interface PlaybackObservationResponse {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  sessionId?: string;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  renewGeneration?: string;
}

export interface PlaybackError {
  error: "unsupported" | "corrupt" | "unknown";
  /**
   * @min 1
   * @max 4
   */
  mediaError?: number;
  /** @maxLength 300 */
  detail?: string;
  /**
   * @min 0
   * @max 1000000
   */
  position?: number;
}

export interface SubtitleCues {
  cues: {
    start: number;
    end: number;
    text: string;
  }[];
  done: boolean;
}

export interface InsufficientStorageResponse {
  message: string;
  kind: "no_space" | "cache_limit";
  needed: number;
  available: number;
  free: number;
  minFree: number;
  cacheLimit: number;
}

export interface UpdateWatchState {
  event?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    clientId: string;
    /**
     * @min 1
     * @max 9007199254740991
     */
    sequence: number;
  };
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  sessionId?: string;
  /**
   * @min 0
   * @max 9999
   */
  appliedAudioStream?: number | null;
  /**
   * @minLength 1
   * @maxLength 100
   */
  torrentId?: string;
  /**
   * @min 0
   * @max 99999
   */
  fileIndex?: number;
  /**
   * @minLength 1
   * @maxLength 100
   */
  mediaFileId?: string;
  addonHttp?: true;
  /**
   * @min 0
   * @max 1000000
   */
  position: number;
  /**
   * @min 0
   * @max 1000000
   */
  duration?: number;
  title?: PlaybackTitle;
  viewing?: ViewingCheckpoint;
}

export interface WatchState {
  torrentId: string | null;
  fileIndex: number | null;
  mediaFileId: string | null;
  position: number;
  duration: number | null;
  updatedAt: string;
  accepted?: boolean;
  rejection?: "stale" | "viewingConflict";
}

export interface MinePersonalError {
  kind:
    | "profileChanged"
    | "notFound"
    | "conflict"
    | "invalidDate"
    | "invalidEpisode"
    | "catalogUnavailable";
}

export interface MineBootstrap {
  version: 1;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  language: "ru_RU" | "en_US" | "zh_CN" | null;
  timeZone: string;
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  today: string;
  start:
    | {
        kind: "section";
        section:
          | "continue"
          | "recommendations"
          | "schedule"
          | "overview"
          | "diary"
          | "watched"
          | "watchlist"
          | "favorites"
          | "ratings"
          | "dropped";
      }
    | {
        kind: "collection";
        /**
         * @minLength 1
         * @maxLength 100
         */
        collectionId: string;
      };
  collections: {
    id: string;
    name: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number | null;
  }[];
  counts: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    continue: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    schedule: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watched: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watchlist: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    favorites: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ratings: number | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    dropped: number | null;
  };
}

export interface MineSectionCounts {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  counts: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    continue: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watched: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    watchlist: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    favorites: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ratings: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    dropped: number;
  };
  collections: {
    id: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineStartResponse {
  start:
    | {
        kind: "section";
        section:
          | "continue"
          | "recommendations"
          | "schedule"
          | "overview"
          | "diary"
          | "watched"
          | "watchlist"
          | "favorites"
          | "ratings"
          | "dropped";
      }
    | {
        kind: "collection";
        /**
         * @minLength 1
         * @maxLength 100
         */
        collectionId: string;
      };
}

export interface MineEntryMetadata {
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year: number | null;
  poster: string | null;
  episodeTitle: string | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  runtimeMinutes: number | null;
  genres: string[];
  countries: string[];
}

export interface MineDiaryEntry {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  season: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  episode: number;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  kind: "movie" | "episode" | "series";
  date:
    | {
        precision: "instant";
        /**
         * @format date-time
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
         */
        instant: string;
      }
    | {
        precision: "day";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day: string;
      }
    | {
        precision: "unknown";
      };
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  calendarDay: string | null;
  origin: "playback" | "manual" | "letterboxd" | "trakt" | "simkl";
  /** @pattern ^https:\/\/simkl\.com\/(?:movies|tv)\/[1-9]\d*$ */
  sourceUrl?: string;
  rewatch: boolean;
  /** @maxLength 10000 */
  note: string | null;
  /** @maxLength 1000 */
  viewingContext: string | null;
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  cycleId: string | null;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  createdAt: string;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  updatedAt: string;
  metadata: MineEntryMetadata | null;
}

export interface MineDiaryCreated {
  entry: MineDiaryEntry | null;
}

export interface MineDiaryPage {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  entries: MineDiaryEntry[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  distinctTitles: number;
  olderCursor: string | null;
  newerCursor: string | null;
  months: {
    /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
    month: string | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineDiaryMonths {
  months: {
    /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
    month: string | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
}

export interface MineOverview {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  timeZone: string;
  /**
   * @format date
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
   */
  today: string;
  period: string;
  totals: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    movies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episodes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    series: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    rewatch: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    days: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    distinctMovies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    distinctEpisodes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeMinutes: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeKnown: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    runtimeUnknown: number;
  };
  days: {
    /**
     * @format date
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
     */
    day: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    count: number;
  }[];
  recent: MineDiaryEntry[];
  interests: {
    source: "diary" | "ratingsAndFavorites";
    genres: {
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      value: number;
      label: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      count: number;
    }[];
    countries: {
      value: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      count: number;
    }[];
    /**
     * @min 0
     * @max 9007199254740991
     */
    titlesWithMetadata: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    titles: number;
  };
  previousMarks: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    movies: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    series: number;
    examples: {
      /**
       * @minLength 1
       * @maxLength 100
       */
      titleId: string;
      metadata: MineEntryMetadata | null;
    }[];
  };
}

export interface MineCycle {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  state: "active" | "paused" | "ended";
  start: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  };
  target: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
  };
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  updatedAt: string;
  resume: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    /** @min 0 */
    position: number;
    /** @min 0 */
    duration: number | null;
    source:
      | {
          kind: "torrent";
          torrentId: string;
          /**
           * @min 0
           * @max 9007199254740991
           */
          fileIndex: number;
        }
      | {
          kind: "library";
          mediaFileId: string;
        }
      | null;
    voiceStudio: string | null;
    voiceType: string | null;
    next: boolean;
  } | null;
}

export interface MineTitlePersonal {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
  /** @maxLength 10000 */
  note: string | null;
  continuation: "normal" | "paused" | "hidden";
  notInterested: boolean;
  status: "watching" | "waiting" | "watched" | "dropped" | null;
  seen: {
    title: boolean;
    episode: boolean | null;
  };
  cycle: MineCycle | null;
}

export interface MinePersonalContinue {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    titleId: string;
    kind: "movie" | "series";
    metadata: MineEntryMetadata | null;
    continuation: "normal" | "paused" | "hidden";
    cycle: MineCycle | null;
    normalResume: {
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
      /** @min 0 */
      position: number;
      /** @min 0 */
      duration: number | null;
      source:
        | {
            kind: "torrent";
            torrentId: string;
            /**
             * @min 0
             * @max 9007199254740991
             */
            fileIndex: number;
          }
        | {
            kind: "library";
            mediaFileId: string;
          }
        | null;
      voiceStudio: string | null;
      voiceType: string | null;
      next: boolean;
    } | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ownRating: number | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
}

export interface MinePersonalWatched {
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    titleId: string;
    kind: "movie" | "series";
    metadata: MineEntryMetadata | null;
    /**
     * @min 0
     * @max 9007199254740991
     */
    ownRating: number | null;
  }[];
}

export interface LibraryFolder {
  id: string;
  path: string;
  hint: "auto" | "movies" | "shows";
  status: "ok" | "empty" | "offline" | "denied" | "scanning";
  watcher: "on" | "network" | "failed" | "off" | null;
  error: string | null;
  scannedAt: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  files: number;
  size: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  missing: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  pending: number;
}

export interface Library {
  id: string;
  kind: "video" | "home";
  name: string;
  managed: boolean;
  /** @maxItems 50 */
  exclude: string[];
  watch: boolean;
  hiddenProfiles: string[];
  folders: LibraryFolder[];
}

export interface LibraryList {
  items: Library[];
}

export interface CreateLibrary {
  kind: "video" | "home";
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
  hint?: "auto" | "movies" | "shows";
}

export interface UpdateLibrary {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name?: string;
  /** @maxItems 50 */
  exclude?: string[];
  watch?: boolean;
  /** @maxItems 50 */
  hiddenProfiles?: string[];
}

export interface AddLibraryFolder {
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
  hint?: "auto" | "movies" | "shows";
}

export interface FolderPathErrorResponse {
  message: string;
  kind:
    | "not_absolute"
    | "missing"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "duplicate";
}

export interface FolderBrowse {
  path: string;
  parent: string | null;
  entries: {
    name: string;
    path: string;
  }[];
}

export interface UnmatchedGroup {
  folderId: string;
  libraryName: string;
  group: string;
  name: string;
  status: "unsure" | "unmatched";
  suggestion: string | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  files: number;
  size: number;
}

export interface UnmatchedGroupList {
  items: UnmatchedGroup[];
}

export interface LibraryFileItem {
  id: string;
  folderId: string;
  relPath: string;
  size: number;
  duration: number | null;
  state: "present" | "missing";
  titleId: string | null;
  matchStatus: "matched" | "unsure" | "unmatched" | "ignored" | null;
  capturedAt: string | null;
  capturedAtSource: "tags" | "name" | "file" | "user" | null;
}

export interface LibraryFileList {
  items: LibraryFileItem[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface UpdateLibraryFile {
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  capturedAt: string | null;
}

export interface SetGroupTitle {
  /**
   * @minLength 1
   * @maxLength 100
   */
  folderId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  group: string;
  /** @pattern ^tmdb:(?:movie|tv):\d{1,10}$ */
  titleId: string | null;
  /** @maxItems 5000 */
  episodes?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    id: string;
    /**
     * @min 0
     * @max 999
     */
    season: number;
    /**
     * @min 1
     * @max 9999
     */
    episode: number | null;
    /**
     * @min 1
     * @max 9999
     */
    episodeTo?: number | null;
  }[];
}

export interface GroupPreview {
  items: {
    id: string;
    relPath: string;
    video: boolean;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    season: number | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episode: number | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    episodeTo: number | null;
  }[];
}

export interface LibraryNotifyBinding {
  /**
   * @minLength 1
   * @maxLength 256
   */
  folderId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  localRoot: string;
  branch: "movies" | "shows";
  /**
   * @minLength 1
   * @maxLength 256
   */
  libraryId: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  location: string;
  /**
   * @minLength 1
   * @maxLength 4096
   */
  remoteRoot: string;
}

export interface LibraryNotifyServer {
  /**
   * @minLength 1
   * @maxLength 256
   */
  id: string;
  name: string;
  version: string;
}

export interface LibraryNotifyConnection {
  provider: "plex" | "jellyfin";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  enabled: boolean;
  hasToken: boolean;
  server: LibraryNotifyServer;
  /** @maxItems 32 */
  lanAddresses: string[];
  bindings: LibraryNotifyBinding[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  pendingCount: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skippedCount: number;
  acceptedAt: string | null;
  retryAt: string | null;
  errorKind:
    | "invalid"
    | "auth"
    | "unavailable"
    | "needs_confirmation"
    | "address_changed"
    | "blocked"
    | "unsupported"
    | "mapping"
    | "stale"
    | "expired"
    | "overflow"
    | null;
}

export interface LibraryNotifyView {
  roots: {
    /**
     * @minLength 1
     * @maxLength 256
     */
    id: string;
    /**
     * @minLength 1
     * @maxLength 4096
     */
    path: string;
  }[];
  connections: LibraryNotifyConnection[];
}

export interface PreviewLibraryNotifyAddress {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
}

export interface LibraryNotifyAddress {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  /** @maxItems 32 */
  addresses: string[];
  private: boolean;
}

export interface CheckLibraryNotify {
  provider: "plex" | "jellyfin";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  url: string;
  /**
   * @minLength 1
   * @maxLength 512
   */
  token?: string;
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface LibraryNotifyCheck {
  server: LibraryNotifyServer;
  libraries: {
    /**
     * @minLength 1
     * @maxLength 256
     */
    id: string;
    name: string;
    branches: ("movies" | "shows")[];
    locations: string[];
  }[];
  /** @maxItems 32 */
  lanAddresses: string[];
}

export type LibraryNotifyUpdate =
  | {
      /**
       * @minLength 1
       * @maxLength 2000
       */
      url: string;
      /**
       * @minLength 1
       * @maxLength 512
       */
      token?: string;
      /** @maxItems 32 */
      lanAddresses?: string[];
      enabled: true;
      /**
       * @minLength 1
       * @maxLength 256
       */
      expectedServerId: string;
      /**
       * @maxItems 64
       * @minItems 1
       */
      bindings: LibraryNotifyBinding[];
    }
  | {
      enabled: false;
    };

export interface LibraryNotifyError {
  kind:
    | "invalid"
    | "auth"
    | "unavailable"
    | "needs_confirmation"
    | "address_changed"
    | "blocked"
    | "unsupported"
    | "mapping"
    | "stale"
    | "expired"
    | "overflow";
  /** @maxItems 32 */
  lanAddresses?: string[];
}

export interface LogEntry {
  id: number;
  seq: number;
  time: string;
  level: "debug" | "info" | "warn" | "error";
  source:
    | "server"
    | "engine"
    | "playback"
    | "storage"
    | "sources"
    | "catalog"
    | "network"
    | "notifications"
    | "auth"
    | "backups"
    | "client";
  message: string;
  details?: string;
  context?: Record<string, string | number | boolean>;
  repeat?: number;
}

export interface LogsResponse {
  entries: LogEntry[];
  reportCapability?: {
    version: 1;
  };
  level: "debug" | "info" | "warn" | "error";
  levelLocked: boolean;
  hasMore: boolean;
  instance: string;
  window?: {
    oldest: string | null;
    newest: string | null;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    capacity: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    retained: number;
    evicted: boolean;
  };
}

export interface LogLevelBody {
  level: "info" | "debug";
}

export interface LogLevelResponse {
  level: "debug" | "info" | "warn" | "error";
}

export interface MineRecommendationItem {
  card: Card;
  backdrop: string | null;
  genres: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    id: number;
    name: string;
  }[];
  /**
   * @min 0
   * @exclusiveMin true
   * @max 9007199254740991
   */
  runtimeMinutes: number | null;
  episode: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    episode: number;
  } | null;
  reason:
    | {
        kind: "ratedSeed";
        titleId: string;
        title: string;
        /**
         * @min 6
         * @max 10
         */
        rating: number;
      }
    | {
        kind: "favoriteSeed";
        titleId: string;
        title: string;
      }
    | {
        kind: "watchedSeed";
        titleId: string;
        title: string;
      }
    | {
        kind: "watchlistSince";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day: string;
      }
    | {
        kind: "selectedGenre";
        genre: {
          /**
           * @min 0
           * @exclusiveMin true
           * @max 9007199254740991
           */
          id: number;
          name: string;
        };
      }
    | null;
}

export interface MineRecommendations {
  profileId: string;
  /** @maxItems 12 */
  items: MineRecommendationItem[];
  genres: {
    /**
     * @min 0
     * @exclusiveMin true
     * @max 9007199254740991
     */
    id: number;
    name: string;
  }[];
  hasPersonalSignals: boolean;
  refresh:
    | {
        state: "idle";
      }
    | {
        state: "pending";
      }
    | {
        state: "backoff";
        /**
         * @min 0
         * @max 9007199254740991
         */
        retryAfterMs: number;
      }
    | {
        state: "unavailable";
        /**
         * @min 0
         * @max 9007199254740991
         */
        retryAfterMs: number;
        cause: "config" | "network";
      };
}

export interface MineRecommendationExclusions {
  profileId: string;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  items: Card[];
}

export interface SharedWatchlistGrant {
  /**
   * @minLength 1
   * @maxLength 100
   */
  expectedProfileId: string;
  /** @pattern ^\d{4}$ */
  pin: string;
}

export interface SharedWatchlistProfiles {
  profiles: {
    id: string;
    name: string;
    hasPin: boolean;
  }[];
  /**
   * @min 0
   * @max 9007199254740991
   */
  count?: number;
  policyVersion?: string;
}

export interface SharedWatchlistAccess {
  allowed: boolean;
  policyVersion?: string;
}

export interface SharedWatchlist {
  allowed: boolean;
  policyVersion?: string;
  canGrant: boolean;
  canRevoke: boolean;
  needsPartnerPermission: boolean;
  items: {
    id: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    year?: number;
    poster?: string;
  }[];
}

export interface NetRouteErrorResponse {
  message: string;
  field: "match" | "proxy" | "dohUrl";
  kind: "invalid" | "duplicate" | "default_route";
}

export interface NetRoute {
  id: string;
  match: string;
  isDefault: boolean;
  via: "direct" | "socks5h" | "http";
  proxy: string | null;
  envProxy: boolean;
  hasUsername: boolean;
  hasPassword: boolean;
  dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
  dohUrl: string | null;
  updatedAt: string;
}

export interface NetRouteList {
  items: NetRoute[];
}

export interface CreateNetRoute {
  /**
   * @minLength 1
   * @maxLength 253
   */
  match: string;
  via: "direct" | "socks5h" | "http";
  /**
   * @minLength 1
   * @maxLength 300
   */
  proxy?: string;
  /** @maxLength 300 */
  username?: string;
  /** @maxLength 300 */
  password?: string;
  /** @default "system" */
  dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  dohUrl?: string;
}

export interface UpdateNetRoute {
  /**
   * @minLength 1
   * @maxLength 253
   */
  match?: string;
  via?: "direct" | "socks5h" | "http";
  /**
   * @minLength 1
   * @maxLength 300
   */
  proxy?: string;
  /** @maxLength 300 */
  username?: string | null;
  /** @maxLength 300 */
  password?: string | null;
  dns?: "system" | "quad9" | "google" | "cloudflare" | "custom";
  /**
   * @minLength 1
   * @maxLength 2000
   */
  dohUrl?: string | null;
}

export interface NetRouteOrder {
  /** @maxItems 500 */
  ids: string[];
}

export interface DnsProviderList {
  items: {
    id: "system" | "quad9" | "google" | "cloudflare" | "custom";
    name: string;
    url: string;
  }[];
}

export interface NetHost {
  id: string;
  host: string;
  hostname: string;
  kind: "tmdb" | "tmdb_images" | "manager" | "indexer";
  label: string;
  route: {
    id: string;
    match: string;
    via: "direct" | "socks5h" | "http";
    dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
    envProxy: boolean;
  };
  checking: boolean;
  status: "ok" | "dns" | "doh" | "timeout" | "refused" | "tls" | "http" | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  httpStatus: number | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  latencyMs: number | null;
  dnsSpoofed: boolean;
  checkedAt: string | null;
}

export interface NetCheckState {
  running: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  done: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  finishedAt: string | null;
  hosts: NetHost[];
}

export interface StartNetCheck {
  /**
   * @minLength 1
   * @maxLength 2000
   */
  host?: string;
}

export interface ImdbDatasetStatus {
  enabled: boolean;
  state: "off" | "empty" | "updating" | "ready" | "error";
  updatedAt?: string;
  checkedAt?: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  count?: number;
  error?: {
    kind: "unavailable" | "invalid";
    at: string;
  };
}

export interface MetadataSettings {
  tmdb: {
    source: "custom" | "env" | "app" | "none";
    defaultKey: "env" | "app" | null;
  };
  imdb: ImdbDatasetStatus;
}

export interface UpdateImdbSettings {
  enabled: boolean;
}

export interface UpdateMetadataSettings {
  /**
   * @minLength 16
   * @maxLength 1000
   */
  tmdbKey: string | null;
}

export interface CheckMetadataKey {
  /**
   * @minLength 16
   * @maxLength 1000
   */
  tmdbKey?: string;
}

export interface MetadataKeyCheck {
  ok: boolean;
  kind: "rejected" | "unavailable" | "missing" | null;
}

export interface GpuEncoder {
  encoder: "vaapi" | "nvenc";
  device: string | null;
  name: string | null;
  vendor: "intel" | "amd" | "nvidia" | null;
  lowPower: boolean;
  decode: string[];
}

export interface GpuFailure {
  encoder: "vaapi" | "nvenc";
  device: string | null;
  error: string;
}

export interface PlaybackSettings {
  accel: "auto" | "software";
  encoder: "software" | "vaapi" | "nvenc" | null;
  gpus: GpuEncoder[];
  failed: GpuFailure[];
  software: boolean;
  softwareFps: number | null;
  softwareMaxHeight: number;
  gpuToneMapping: boolean;
  softwareToneMapping: boolean;
  toneMappingFps: number | null;
  toneMappingMaxHeight: number;
  checkedAt: string;
}

export interface UpdatePlaybackSettings {
  accel: "auto" | "software";
}

export interface ReleaseInfo {
  version: string;
  publishedAt?: string;
  url: string;
  notes: string[];
  prerelease: boolean;
}

export interface UpdateStatusResponse {
  current: {
    version: string;
    commit?: string;
  };
  docsUrl: string;
  enabled: boolean;
  channel: "stable" | "beta";
  state:
    | "off"
    | "dev"
    | "unsupported"
    | "unknown"
    | "checking"
    | "current"
    | "available"
    | "error";
  latest?: ReleaseInfo;
  checkedAt?: string;
  error?: {
    kind: "unavailable" | "rate_limited" | "invalid" | "not_found";
    at: string;
  };
}

export interface UpdateSettingsBody {
  enabled: boolean;
  channel: "stable" | "beta";
}

export interface DismissUpdateBody {
  /**
   * @minLength 1
   * @maxLength 64
   */
  version: string;
}

export interface OverviewUpdate {
  version: string;
  publishedAt?: string;
  url: string;
  notes: string[];
  channel: "stable" | "beta";
  docsUrl: string;
}

export interface AttentionItem {
  kind:
    | "maintenance_failed"
    | "maintenance_restore_hold"
    | "engine_down"
    | "engine_bind_unavailable"
    | "engine_crashed"
    | "storage_low"
    | "storage_paused"
    | "library_copies"
    | "library_offline"
    | "library_unmatched"
    | "library_watcher"
    | "indexer_error"
    | "indexer_missing"
    | "dns_spoofing"
    | "host_unreachable"
    | "tmdb_key_invalid"
    | "media_accel_failed"
    | "backup_failed"
    | "backup_dir_unavailable"
    | "follow_no_space"
    | "follow_feed_limited";
  severity: "error" | "warning";
  section:
    | "downloads"
    | "library"
    | "storage"
    | "backups"
    | "sources"
    | "network"
    | "metadata"
    | "playback"
    | "logs"
    | "follow";
  params: {
    count?: number;
    name?: string;
    reason?: string;
    free?: number;
    minFree?: number;
    need?: number;
  };
}

export interface OverviewResponse {
  startedAt: string;
  version: string;
  attention: AttentionItem[];
  update?: OverviewUpdate;
  load: {
    cpuCores: number | null;
    cpuCapacity: number | null;
    memoryBytes: number | null;
    memoryCacheBytes: number | null;
    memoryLimit: number | null;
    receiveBps: number | null;
    sendBps: number | null;
    history: {
      time: number;
      cpuPeak?: number | null;
      cpuCores: number | null;
      memoryBytes: number | null;
      receiveBps: number | null;
      sendBps: number | null;
    }[];
    historyRange: "1m" | "15m" | "1h" | "24h" | "7d" | "14d";
    historyStepMs: number;
    historyEnd: number;
    playbackActive: boolean;
    analysis: {
      stage: "credits" | "fingerprint" | "matching" | "waiting" | "paused";
      checked: number;
      total: number;
    } | null;
    thumbnails: {
      checked: number;
      total: number;
    } | null;
  };
  downloads: {
    total: number;
    active: number;
    downloadSpeed: number;
    uploadSpeed: number;
  };
  storage: {
    usedByCache: number;
    cacheLimit: number | null;
    free: number | null;
    total: number | null;
    minFree: number | null;
  };
  sources: {
    ok: number;
    total: number;
  };
  devices: {
    total: number;
    watching: number;
  };
  playback: PlaybackSettings | null;
  backups: {
    enabled: boolean;
    lastSuccessAt?: string;
    failing: boolean;
  };
}

export interface NotificationParams {
  count?: number;
  name?: string;
  reason?: string;
  free?: number;
  minFree?: number;
  need?: number;
  version?: string;
  from?: string;
  type?: string;
  titleId?: string;
  names?: {
    ru_RU?: string;
    en_US?: string;
    zh_CN?: string;
  };
  episodes?: string;
  season?: number;
  studio?: string;
  voiceType?: string;
  quality?: string;
  wait?: {
    studio?: string;
    voiceType?: string;
    quality?: string;
  };
  until?: string;
  own?: string;
  episodesTo?: number;
  episodesTotal?: number;
  days?: number;
}

export interface NotificationItem {
  id: string;
  kind:
    | "problem"
    | "update_available"
    | "server_updated"
    | "download_completed"
    | "maintenance_completed"
    | "device_paired"
    | "guest_request_created"
    | "channel_failing"
    | "follow_downloaded"
    | "follow_ready"
    | "follow_waiting"
    | "follow_other_voice"
    | "follow_upgraded"
    | "follow_topic_updated"
    | "follow_missing";
  problem?:
    | "maintenance_failed"
    | "maintenance_restore_hold"
    | "engine_down"
    | "engine_bind_unavailable"
    | "engine_crashed"
    | "storage_low"
    | "storage_paused"
    | "library_copies"
    | "library_offline"
    | "library_unmatched"
    | "library_watcher"
    | "indexer_error"
    | "indexer_missing"
    | "dns_spoofing"
    | "host_unreachable"
    | "tmdb_key_invalid"
    | "media_accel_failed"
    | "backup_failed"
    | "backup_dir_unavailable"
    | "follow_no_space"
    | "follow_feed_limited";
  severity: "error" | "warning" | "info";
  section?:
    | "downloads"
    | "library"
    | "storage"
    | "backups"
    | "sources"
    | "network"
    | "metadata"
    | "playback"
    | "logs"
    | "follow"
    | "about"
    | "people"
    | "notifications";
  params: NotificationParams;
  createdAt: string;
  readAt?: string;
  resolvedAt?: string;
}

export interface NotificationList {
  items: NotificationItem[];
  nextCursor?: string;
  unread: number;
}

export interface NotificationUnreadCount {
  count: number;
}

export type MarkNotificationsReadBody =
  | {
      /**
       * @maxItems 100
       * @minItems 1
       */
      ids: string[];
    }
  | {
      all: true;
    };

export interface PlaybackWebhookAddressBody {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id?: string;
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url?: string;
}

export interface PlaybackWebhookPreview {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  confirmation: string;
  addresses: string[];
}

export type NotificationChannelConfig = Record<
  string,
  string | number | boolean | null
>;

export interface NotificationChannelBody {
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  /**
   * @minLength 1
   * @maxLength 80
   */
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  /** @format uri */
  panelUrl?: string | null;
  config: NotificationChannelConfig;
  playback?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    deviceId: string;
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    confirmation?: string;
  };
  /** @maxItems 5 */
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
}

export interface NotificationChannel {
  id: string;
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  panelUrl?: string;
  config: NotificationChannelConfig;
  secrets: string[];
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
  lastSentAt?: string;
  lastError?: {
    kind: string;
    at: string;
  };
  createdAt: string;
}

export interface NotificationChannelList {
  kinds: ("telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email")[];
  items: NotificationChannel[];
  playbackDevices?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    name: string;
  }[];
}

export interface NotificationChannelEnabledBody {
  enabled: boolean;
}

export interface NotificationChannelConfigError {
  message: string;
  fields: string[];
}

export interface NotificationChannelTestBody {
  kind: "telegram" | "webhook" | "ntfy" | "gotify" | "apprise" | "email";
  /**
   * @minLength 1
   * @maxLength 80
   */
  name: string;
  enabled: boolean;
  language: "ru_RU" | "en_US" | "zh_CN";
  /** @format uri */
  panelUrl?: string | null;
  config: NotificationChannelConfig;
  playback?: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    deviceId: string;
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    confirmation?: string;
  };
  /** @maxItems 5 */
  events: ("problems" | "updates" | "downloads" | "devices" | "follow")[];
  includeWarnings: boolean;
  notifyResolved: boolean;
  id?: string;
}

export interface NotificationChannelTestResult {
  ok: boolean;
  kind?:
    | "unauthorized"
    | "not_found"
    | "rate_limited"
    | "unavailable"
    | "invalid_response"
    | "invalid_config"
    | "address_changed";
  status?: number;
}

export interface TelegramChatsBody {
  /** @maxLength 200 */
  token?: string;
  id?: string;
}

export interface TelegramChats {
  ok: boolean;
  kind?:
    | "unauthorized"
    | "not_found"
    | "rate_limited"
    | "unavailable"
    | "invalid_response"
    | "invalid_config"
    | "address_changed";
  chats: {
    id: string;
    title: string;
    type: string;
  }[];
}

export interface CreateProfileImport {
  /**
   * @maxItems 20
   * @minItems 1
   */
  files: {
    /**
     * @minLength 1
     * @maxLength 255
     */
    name: string;
    /** @minLength 1 */
    data: string;
  }[];
}

export interface ImportFormatErrorResponse {
  message: string;
  kind:
    | "unsupported"
    | "broken"
    | "tooLarge"
    | "tooMany"
    | "empty"
    | "serverExport"
    | "newerVersion";
  file?: string;
}

export interface ImportPreview {
  sources: ("imdb" | "letterboxd" | "trakt" | "torsher")[];
  ratings: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    conflicts: number;
  };
  watchlist: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  watched?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unsure: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  notFound: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
  conflictSamples: {
    titleId: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    current: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    incoming: number;
  }[];
  conflictsDated: boolean;
  progress?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    updated: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  favorites?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  dropped?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
}

export interface ImportJob {
  id: string;
  state: "matching" | "ready" | "failed";
  progress: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    done: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    total: number;
  };
  error?: "catalog";
  preview?: ImportPreview;
}

export interface ImportSummary {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  imported: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unchanged: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped?: number;
}

export interface ImportOverview {
  job: ImportJob | null;
  last: {
    id: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    appliedAt: string;
    summary: ImportSummary;
    canUndo: boolean;
  } | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
}

export interface ApplyProfileImport {
  conflicts: "keep" | "replace" | "newer";
}

export interface AppliedImport {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  imported: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unchanged: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  unmatched: number;
  history?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    seen: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      same: number;
    };
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped?: number;
  id: string;
}

export interface UndoneImport {
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  restored: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  kept: number;
}

export interface UnmatchedImportRow {
  id: string;
  list: "rating" | "watchlist" | "watched" | "history";
  status: "unsure" | "notFound";
  title: string;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year: number | null;
  kind: "movie" | "series" | null;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  rating: number | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  historyCount?: number;
  suggestion: Card | null;
}

export interface UnmatchedImportRows {
  items: UnmatchedImportRow[];
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
}

export interface MatchImportRow {
  /**
   * @minLength 1
   * @maxLength 100
   */
  titleId: string;
}

export interface HistoryMatchConflict {
  kind: "historyMatchConflict";
  reason: "titleKind" | "sourceIdentity";
}

export interface JellyfinImportError {
  kind:
    | "address"
    | "addressChanged"
    | "httpsRequired"
    | "auth"
    | "unsupported"
    | "response"
    | "limit"
    | "busy"
    | "expired"
    | "catalog"
    | "profileChanged";
}

export interface JellyfinConnectionBody {
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url: string;
}

export interface JellyfinConnection {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  address: string;
  addresses: string[];
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  expiresAt: string;
}

export interface JellyfinPreviewBody {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  /**
   * @minLength 1
   * @maxLength 256
   */
  username: string;
  /** @maxLength 1024 */
  password: string;
}

export interface JellyfinPreviewStarted {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
}

export interface JellyfinPreview {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  state: "reading" | "ready" | "failed";
  source?: {
    server: string;
    user: string;
  };
  movies?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    added: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    existing: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    skipped: number;
  };
  episodes?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    added: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    existing: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    skipped: number;
  };
  skipped?: {
    /**
     * @min 0
     * @max 9007199254740991
     */
    invalid: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    unmatched: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    restricted: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    duplicate: number;
  };
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  lastActivityAt?: string;
  logoutWarning?: boolean;
  error?:
    | "address"
    | "addressChanged"
    | "httpsRequired"
    | "auth"
    | "unsupported"
    | "response"
    | "limit"
    | "busy"
    | "expired"
    | "catalog"
    | "profileChanged";
}

export interface SourcePreset {
  id: string;
  /**
   * @minLength 1
   * @maxLength 64
   */
  name: string;
  /**
   * @maxItems 4
   * @minItems 4
   */
  qualities: ("1080p" | "2160p" | "720p" | "SD")[];
  voiceTypes: ("D" | "MVO" | "DVO" | "AVO" | "VO" | "L")[];
  /**
   * @maxItems 11
   * @minItems 1
   */
  audioLanguages: (
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
  )[];
}

export interface SourceSettings {
  defaultPresetId: string;
  presets: SourcePreset[];
}

export interface UpdateSourceSettings {
  /**
   * @minLength 1
   * @maxLength 100
   */
  defaultPresetId: string;
}

export interface CreateSourcePreset {
  /**
   * @minLength 1
   * @maxLength 64
   */
  name: string;
}

export interface UpdateSourcePreset {
  /**
   * @maxItems 11
   * @minItems 1
   */
  audioLanguages?: (
    | "original"
    | "ru"
    | "en"
    | "uk"
    | "ja"
    | "de"
    | "fr"
    | "es"
    | "it"
    | "ko"
    | "zh"
  )[];
  /**
   * @minLength 1
   * @maxLength 64
   */
  name?: string;
  makeDefault?: boolean;
  /**
   * @maxItems 4
   * @minItems 4
   */
  qualities?: ("1080p" | "2160p" | "720p" | "SD")[];
  voiceTypes?: ("D" | "MVO" | "DVO" | "AVO" | "VO" | "L")[];
}

export interface ThumbnailSettings {
  automatic: boolean;
  running: boolean;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  total: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  completed: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  generated: number;
}

export interface UpdateThumbnailSettings {
  automatic: boolean;
}

export interface SimklDeviceInput {
  scope: "read" | "write";
}

export interface SimklDirectionsInput {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  expectedGeneration: string;
  pull: boolean;
  push: boolean;
}

export interface SimklSyncInput {
  mode: "auto" | "manual" | "full";
}

export interface SimklStatus {
  available: boolean;
  connection: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    generation: string;
    account: string;
    scope: "read" | "write";
    pull: boolean;
    push: boolean;
    reauthorize: boolean;
  } | null;
  challenge: {
    scope: "read" | "write";
    userCode: string;
    verificationUri: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    expiresAt: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    nextPollAt: string;
  } | null;
  syncing: boolean;
  syncError: boolean;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  lastSyncAt: string | null;
  /**
   * @min 0
   * @max 9007199254740991
   */
  pending: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  issues: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped: number;
  revokeWarning: boolean;
}

export interface SimklError {
  kind:
    | "unavailable"
    | "profile"
    | "busy"
    | "identity"
    | "scope"
    | "expired"
    | "denied"
    | "provider";
}

export interface WizardState {
  active: boolean;
  step: "storage" | "network" | "sources" | "done";
  skipped: ("storage" | "network" | "sources" | "done")[];
  completedAt: string | null;
}

export interface UpdateWizard {
  step: "storage" | "network" | "sources" | "done";
  /** @maxItems 4 */
  skipped: ("storage" | "network" | "sources" | "done")[];
  completed: boolean;
}

export interface StorageDirCheck {
  path: string;
  exists: boolean;
  writable: boolean;
}

export interface StorageCheck {
  data: StorageDirCheck;
  downloads: StorageDirCheck;
  library: StorageDirCheck;
  linkMode: "hardlink" | "reflink" | "copy" | null;
  space: {
    total: number;
    free: number;
    status: "ok" | "low" | "critical";
  };
}

export interface DiscoveredManager {
  kind: "prowlarr" | "jackett";
  url: string;
}

export interface DiscoverManagersResult {
  items: DiscoveredManager[];
}

export interface StorageQueueItem {
  torrentId: string;
  name: string;
  sizeOnDisk: number;
  lastAccessAt: string | null;
}

export interface StorageFolder {
  path: string;
  source: "env" | "panel";
  envPath: string;
  total: number;
  free: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  items: number;
  bytes: number;
  leftovers: {
    path: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    items: number;
    bytes: number;
  }[];
}

export interface StorageMoveState {
  id: string;
  kind: "downloads" | "library";
  target: string;
  status: "running" | "done" | "failed" | "cancelled";
  bytesTotal: number;
  bytesDone: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  itemsTotal: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  itemsDone: number;
  currentName: string | null;
  waiting: boolean;
  error: "no_space" | "denied" | "engine" | "exists" | "failed" | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface StoragePathCheckBody {
  kind: "downloads" | "library";
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string;
}

export interface StoragePathCheck {
  path: string;
  problem:
    | "not_absolute"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "overlaps_other"
    | "library_folder"
    | null;
  exists: boolean;
  writable: boolean;
  total: number;
  free: number;
  sameVolume: boolean;
  linkMode: "hardlink" | "reflink" | "copy" | null;
  moveBytes: number;
  moveTotalBytes: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  moveItems: number;
  moveAvailable?: boolean;
}

export interface UpdateStoragePath {
  kind: "downloads" | "library";
  /**
   * @minLength 1
   * @maxLength 4096
   */
  path: string | null;
  mode: "new_only" | "move";
}

export interface StartStorageMove {
  kind: "downloads" | "library";
}

export interface StoragePathErrorResponse {
  message: string;
  kind:
    | "not_absolute"
    | "not_directory"
    | "denied"
    | "inside_data"
    | "overlaps_other"
    | "library_folder"
    | "busy"
    | "no_space";
}

export interface StorageOverview {
  path: string;
  total: number;
  free: number;
  cacheUsed: number;
  obligatedUsed: number;
  keptUsed: number;
  library: {
    path: string;
    used: number;
    shared: number;
    own: number;
    linkMode: "hardlink" | "reflink" | "copy" | null;
  };
  other: number;
  policy: {
    cacheLimit: number;
    minFree: number;
    custom: boolean;
  };
  queue: StorageQueueItem[];
  folders: {
    downloads: StorageFolder;
    library: StorageFolder;
  };
  move: StorageMoveState | null;
}

export interface UpdateStoragePolicy {
  /**
   * @min 1073741824
   * @max 1125899906842624
   */
  cacheLimit: number;
  /**
   * @min 1073741824
   * @max 1125899906842624
   */
  minFree: number;
}

export interface TitleCleanupTitles {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    name: string;
    libraryBytes: number;
    downloadBytes: number | null;
  }[];
}

export interface TitleCleanupPreview {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    name: string;
    files: {
      path: string;
      size: number;
      kind: "library" | "download";
    }[];
    downloads: {
      id: string;
      name: string;
    }[];
    /** @pattern ^[a-f0-9]{64}$ */
    fingerprint: string | null;
    reason: "busy" | "private" | "conflict" | "unavailable" | "missing" | null;
  }[];
  reclaimableBytes: number | null;
}

export interface TitleCleanupResult {
  items: {
    /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
    id: string;
    status: "deleted" | "stale" | "blocked" | "partial";
    operationIds: string[];
  }[];
}

export interface CreateExport {
  scope: "server" | "profile";
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId?: string;
  include?: {
    collections?: boolean;
    libraries?: boolean;
    settings?: boolean;
  };
  /**
   * @minLength 8
   * @maxLength 1024
   */
  password?: string;
}

export interface ExportFile {
  format: "torsher-export";
  version: 2 | 3;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  exportedAt: string;
  torsher: {
    /** @maxLength 100 */
    version: string;
    /** @maxLength 100 */
    commit: string | null;
  };
  scope: "server" | "profile";
  encryption?: {
    kdf: "scrypt";
    /**
     * @minLength 1
     * @maxLength 200
     */
    salt: string;
    /**
     * @format starts_with
     * @maxLength 10000
     * @pattern ^p1:.*
     */
    check: string;
  };
  /** @minItems 1 */
  profiles: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    key: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    color:
      | "violet"
      | "green"
      | "orange"
      | "blue"
      | "rose"
      | "teal"
      | "amber"
      | "slate";
    language: "ru_RU" | "en_US" | "zh_CN" | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    ageLimit: number | null;
    posterRatings: ("tmdb" | "imdb")[];
    player: {
      autoNext?: boolean;
      subtitleSize?: "s" | "m" | "l";
      subtitleBackground?: "none" | "shadow" | "box";
      subtitlePosition?: "default" | "higher";
      subtitleColor?: "default" | "dimmed";
    } | null;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    position: number;
  }[];
  progress: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    profile: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    title?: string;
    file?: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      folder: string;
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
    };
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /**
     * @min 0
     * @max 9007199254740991
     */
    episode: number;
    /** @min 0 */
    position: number;
    /** @min 0 */
    duration: number | null;
    /** @maxLength 200 */
    voiceStudio: string | null;
    /** @maxLength 50 */
    voiceType: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchedAt?: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
  mine: {
    /**
     * @minLength 1
     * @maxLength 20
     */
    profile: string;
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchlistAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    favoriteAt: string | null;
    /**
     * @min 1
     * @max 10
     */
    rating: number | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    ratedAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    droppedAt: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    watchedMarkedAt?: string | null;
  }[];
  collections?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    showOnHome: boolean;
    hiddenFrom: string[];
    titles: {
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      addedAt: string;
      /**
       * @minLength 1
       * @maxLength 20
       */
      addedBy: string | null;
    }[];
  }[];
  voices?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @min 0
     * @max 9007199254740991
     */
    season: number;
    /** @maxLength 200 */
    studio: string | null;
    /** @maxLength 50 */
    type: string | null;
    /**
     * @format date-time
     * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
     */
    updatedAt: string;
  }[];
  aliases?: {
    /**
     * @minLength 1
     * @maxLength 100
     */
    title: string;
    /**
     * @minLength 1
     * @maxLength 500
     */
    value: string;
    /** @maxLength 20 */
    lang: string | null;
  }[];
  libraries?: {
    kind: "video" | "home";
    /**
     * @minLength 1
     * @maxLength 100
     */
    name: string;
    exclude: string[];
    watch: boolean;
    hiddenFrom: string[];
    folders: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
      hint: "auto" | "movies" | "shows";
    }[];
    files: {
      /**
       * @minLength 1
       * @maxLength 4096
       */
      folder: string;
      /**
       * @minLength 1
       * @maxLength 4096
       */
      path: string;
      match?: {
        status: "matched" | "unsure" | "unmatched" | "ignored";
        /**
         * @minLength 1
         * @maxLength 100
         */
        title: string | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        season: number | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episode: number | null;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        episodeTo: number | null;
        /** @maxLength 200 */
        version: string | null;
      };
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      capturedAt?: string;
    }[];
  }[];
  settings?: {
    routes?: {
      /**
       * @minLength 1
       * @maxLength 255
       */
      match: string;
      via: "direct" | "socks5h" | "http";
      /** @maxLength 300 */
      proxyAddress: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      proxyUsername: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      proxyPassword: string | null;
      dns: "system" | "quad9" | "google" | "cloudflare" | "custom";
      /** @maxLength 2048 */
      dohUrl: string | null;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      position: number;
    }[];
    managers?: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      key: string;
      kind: "prowlarr" | "jackett";
      /**
       * @minLength 1
       * @maxLength 2048
       */
      url: string;
      /**
       * @format uri
       * @maxLength 2000
       */
      browserUrl?: string | null;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      apiKey: string | null;
    }[];
    indexers?: {
      /**
       * @minLength 1
       * @maxLength 200
       */
      name: string;
      /**
       * @minLength 1
       * @maxLength 2048
       */
      url: string;
      /**
       * @format starts_with
       * @maxLength 10000
       * @pattern ^p1:.*
       */
      apiKey: string | null;
      /**
       * @format starts_with
       * @maxLength 12000
       * @pattern ^p1:.*
       */
      sessionCookie?: string | null;
      enabled: boolean;
      knownPrivacy?: "public" | "semi_private" | "private" | null;
      isPrivate?: boolean;
      allowAutomation?: boolean;
      /**
       * @min 0
       * @exclusiveMin true
       */
      minSeedRatio?: number | null;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      minSeedTimeMinutes?: number | null;
      seedCriteriaMode?: "or" | "and" | null;
      policyCustomized?: boolean;
      /** @maxLength 20 */
      manager: string | null;
      /** @maxLength 200 */
      externalId: string | null;
    }[];
    channels?: {
      /**
       * @minLength 1
       * @maxLength 50
       */
      kind: string;
      /**
       * @minLength 1
       * @maxLength 200
       */
      name: string;
      enabled: boolean;
      language: "ru_RU" | "en_US" | "zh_CN";
      /** @maxLength 2048 */
      panelUrl: string | null;
      config: Record<string, any>;
      events: string[];
      includeWarnings: boolean;
      notifyResolved: boolean;
    }[];
    /**
     * @format starts_with
     * @maxLength 10000
     * @pattern ^p1:.*
     */
    tmdbKey?: string | null;
  };
  personalSpace: {
    /** @maxLength 100 */
    timeZone: string;
    diary: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      id: string;
      precision: "instant" | "day" | "unknown";
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      instant: string | null;
      /**
       * @format date
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
       */
      day: string | null;
      origin: "playback" | "manual" | "letterboxd" | "trakt" | "simkl";
      /**
       * @minLength 1
       * @maxLength 500
       */
      originKey: string | null;
      /** @pattern ^[0-9a-f]{64}$ */
      sourceMatchKey?: string;
      rewatch: boolean;
      /** @maxLength 10000 */
      note: string | null;
      /** @maxLength 1000 */
      viewingContext: string | null;
      context:
        | {
            kind: "normal";
          }
        | {
            kind: "cycle";
            /**
             * @format uuid
             * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
             */
            cycleId: string;
          }
        | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      createdAt: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    seen: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      episode: number;
    }[];
    cycles: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      id: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      state: "active" | "paused" | "ended";
      /**
       * @min 0
       * @max 9007199254740991
       */
      startSeason: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      startEpisode: number;
      /**
       * @min 0
       * @max 9007199254740991
       */
      targetSeason: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      targetEpisode: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      createdAt: string;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    cycleProgress: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @format uuid
       * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
       */
      cycleId: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      episode: number;
      /** @min 0 */
      position: number;
      /** @min 0 */
      duration: number | null;
      source:
        | {
            /**
             * @minLength 1
             * @maxLength 4096
             */
            folder: string;
            /**
             * @minLength 1
             * @maxLength 4096
             */
            path: string;
            kind: "library";
          }
        | {
            kind: "torrent";
            /** @pattern ^[0-9a-f]{40}(?:[0-9a-f]{24})?$ */
            infoHash: string;
            /**
             * @min 0
             * @max 9007199254740991
             */
            fileIndex: number;
          }
        | null;
      /** @maxLength 200 */
      voiceStudio: string | null;
      /** @maxLength 50 */
      voiceType: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      completedAt?: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    cyclePlayback: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /**
       * @min 0
       * @max 9007199254740991
       */
      season: number;
      /**
       * @min 0
       * @exclusiveMin true
       * @max 9007199254740991
       */
      episode: number;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      watchedAt: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      lastPlayedAt: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    titlePreferences: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      /**
       * @minLength 1
       * @maxLength 100
       */
      title: string;
      /** @maxLength 10000 */
      note: string | null;
      continuation: "normal" | "paused" | "hidden";
      notInterested: boolean;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
    profilePreferences: {
      /**
       * @minLength 1
       * @maxLength 20
       */
      profile: string;
      startSection:
        | "continue"
        | "recommendations"
        | "schedule"
        | "overview"
        | "diary"
        | "watched"
        | "watchlist"
        | "favorites"
        | "ratings"
        | "dropped";
      /**
       * @minLength 1
       * @maxLength 100
       */
      startCollectionName?: string | null;
      /**
       * @format date-time
       * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
       */
      updatedAt: string;
    }[];
  };
}

export interface TransferErrorResponse {
  message: string;
  kind: "notExport" | "newerVersion" | "broken" | "tooLarge";
}

export interface PreviewServerImport {
  /** @minLength 1 */
  data: string;
  /**
   * @minLength 1
   * @maxLength 1024
   */
  password?: string;
}

export interface ProfileMergeCounts {
  progress: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    updated: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  ratings: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    conflicts: number;
  };
  watchlist: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  watched?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  favorites: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  dropped: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    same: number;
  };
  personal?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    unchanged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    skipped: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
  conflictSamples: {
    titleId: string;
    title: string;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    current: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    incoming: number;
  }[];
  conflictsDated: boolean;
}

export interface ServerImportPreview {
  token: string;
  /**
   * @format date-time
   * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
   */
  exportedAt: string;
  version: string;
  profiles: {
    key: string;
    name: string;
    target:
      | {
          kind: "existing";
          id: string;
        }
      | {
          kind: "new";
        }
      | {
          kind: "skip";
        };
    counts: ProfileMergeCounts;
  }[];
  collections?: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    new: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    merged: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  voices: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  aliases: number;
  libraries?: {
    folders: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    missingFolders: string[];
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    decisions: number;
  };
  settings?: {
    routes: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    managers: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    indexers: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    channels: {
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      new: number;
      /**
       * @min -9007199254740991
       * @max 9007199254740991
       */
      existing: number;
    };
    tmdbKey: boolean;
  };
  secrets: "none" | "locked" | "wrong" | "ok";
}

export interface ApplyServerImport {
  /**
   * @minLength 1
   * @maxLength 100
   */
  token: string;
  mapping: Record<string, string>;
  conflicts: "keep" | "replace" | "newer";
}

export interface ServerImportResult {
  backup: string | null;
  profiles: {
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    created: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    merged: number;
    /**
     * @min -9007199254740991
     * @max 9007199254740991
     */
    changed: number;
  };
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  collections: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  settings: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  folders: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  decisions: number;
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  skipped: number;
}

export interface ArrConnection {
  kind: "sonarr" | "radarr";
  /**
   * @minLength 1
   * @maxLength 2048
   */
  url: string;
}

export interface ArrConnectionResult {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  origin: string;
  addresses: string[];
}

export interface ArrPreview {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  connectionId: string;
  approveLan: boolean;
  /**
   * @minLength 1
   * @maxLength 512
   * @pattern ^[\x21-\x7E]+$
   */
  apiKey: string;
  /**
   * @minLength 1
   * @maxLength 100
   */
  profileId: string;
  language: "ru-RU" | "en-US" | "zh-CN";
}

export interface ArrPreviewStarted {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
}

export interface ArrPreviewRow {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  id: string;
  sourceTitle?: string;
  sourceStatus?: "upcoming" | "continuing" | "ended" | "deleted";
  /**
   * @min -9007199254740991
   * @max 9007199254740991
   */
  year?: number;
  title?: string;
  selectable: boolean;
  selected: boolean;
  reasons: (
    | "existing"
    | "duplicate"
    | "unmonitored"
    | "no_monitored_seasons"
    | "deleted"
    | "partial_monitoring"
    | "ended"
    | "has_file"
    | "unknown_file"
    | "invalid"
    | "unmatched"
    | "conflict"
    | "tmdb_unavailable"
    | "unknown_cursor"
  )[];
}

export interface ArrPreviewStatus {
  state: "preparing" | "ready";
  /**
   * @min 0
   * @max 9007199254740991
   */
  checked: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  total: number;
  rows: ArrPreviewRow[];
}

export interface ArrApply {
  /**
   * @format uuid
   * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
   */
  previewId: string;
  /**
   * @maxItems 1000
   * @minItems 1
   */
  rowIds: string[];
}

export interface ArrApplyResult {
  /**
   * @min 0
   * @max 9007199254740991
   */
  created: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  skipped: number;
  /**
   * @min 0
   * @max 9007199254740991
   */
  failed: number;
  rows: {
    /**
     * @format uuid
     * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
     */
    id: string;
    outcome: "created" | "skipped" | "failed";
    reason: "created" | "existing" | "failed";
  }[];
}

export interface ArrErrorResponse {
  message: string;
  kind:
    | "address"
    | "address_changed"
    | "auth"
    | "unsupported"
    | "bad_response"
    | "limit"
    | "expired"
    | "profile"
    | "busy"
    | "request";
}

export interface MeResponse {
  id: string;
  username: string;
  createdAt: string;
}

export interface ChangePassword {
  currentPassword: string;
  /** @minLength 8 */
  newPassword: string;
}

export interface ChangeUsername {
  /**
   * @minLength 2
   * @maxLength 64
   * @pattern ^\P{Cc}+$
   */
  username: string;
  currentPassword: string;
}

export interface WrongPasswordResponse {
  message: string;
  field: "currentPassword";
}

export interface TorrentUpdateList {
  items: TorrentUpdate[];
}

export type PostWatchTogetherCreateError = MessageResponse;

export type PostWatchTogetherJoinError = MessageResponse;

export type PostWatchTogetherJoinStatusError = MessageResponse;

export type PostWatchTogetherAdmissionError = MessageResponse;

export type PostWatchTogetherInvitationError = MessageResponse;

export type PostWatchTogetherStatusError = MessageResponse;

export type PostWatchTogetherClockError = MessageResponse;

export type PostWatchTogetherCommandError = MessageResponse;

export type PostWatchTogetherReportError = MessageResponse;

export type PostWatchTogetherLeaveError = MessageResponse;

export type PostWatchTogetherKickError = MessageResponse;

export type GetOverviewError = MessageResponse;

export type GetUpdateStatusError = MessageResponse;

export type UpdateUpdateSettingsError = MessageResponse;

export type CheckForUpdatesError = MessageResponse;

export type DismissUpdateError = MessageResponse;

export type GetNotificationsError = MessageResponse;

export type GetUnreadNotificationsError = MessageResponse;

export type MarkNotificationsReadError = MessageResponse;

export type GetNotificationChannelsError = MessageResponse;

export type CreateNotificationChannelError =
  MessageResponse | NotificationChannelConfigError;

export type PreviewPlaybackWebhookAddressError =
  MessageResponse | NotificationChannelConfigError;

export type UpdateNotificationChannelError =
  MessageResponse | NotificationChannelConfigError;

export type SetNotificationChannelEnabledError =
  MessageResponse | NotificationChannelConfigError;

export type DeleteNotificationChannelError = MessageResponse;

export type TestNotificationChannelError = MessageResponse;

export type TestNotificationChannelDraftError =
  MessageResponse | NotificationChannelConfigError;

export type FindTelegramChatsError = MessageResponse;

export type GetMyGuestRequestsError = MessageResponse;

export type PostGuestRequestError = MessageResponse;

export type DeleteMyGuestRequestError = MessageResponse;

export type GetGuestRequestsError = MessageResponse;

export type DeclineGuestRequestError = MessageResponse;

export type ObserveGuestDownloadError = MessageResponse;

export type PreviewGuestRequestDownloadError = MessageResponse;

export type StartGuestRequestDownloadError = MessageResponse;

export type PostAuthSignupError = MessageResponse;

export type PostAuthSigninError = MessageResponse | TooManyAttemptsResponse;

export type PostAuthRefreshError = MessageResponse;

export type GetUsersMeError = MessageResponse;

export type PutUsersMePasswordError =
  MessageResponse | WrongPasswordResponse | TooManyAttemptsResponse;

export type PutUsersMeUsernameError =
  MessageResponse | WrongPasswordResponse | TooManyAttemptsResponse;

export type GetGuestsError = MessageResponse | TooManyAttemptsResponse;

export type PostGuestInvitationError =
  MessageResponse | TooManyAttemptsResponse;

export type DeleteGuestInvitationError =
  MessageResponse | TooManyAttemptsResponse;

export type PutGuestError = MessageResponse | TooManyAttemptsResponse;

export type DisableGuestError = MessageResponse | TooManyAttemptsResponse;

export type ResetGuestError = MessageResponse | TooManyAttemptsResponse;

export type GetGuestDevicesError = MessageResponse | TooManyAttemptsResponse;

export type RevokeGuestSessionsError =
  MessageResponse | TooManyAttemptsResponse;

export type DeleteGuestDeviceError = MessageResponse | TooManyAttemptsResponse;

export type AcceptGuestInvitationError =
  MessageResponse | TooManyAttemptsResponse;

export type AcceptGuestResetError = MessageResponse | TooManyAttemptsResponse;

export type SigninGuestError = MessageResponse | TooManyAttemptsResponse;

export type GetGuestMeError = MessageResponse | TooManyAttemptsResponse;

export type SignoutGuestError = MessageResponse | TooManyAttemptsResponse;

export type GetMyGuestDevicesError = MessageResponse | TooManyAttemptsResponse;

export type DeleteMyGuestDeviceError =
  MessageResponse | TooManyAttemptsResponse;

export type StartGuestPairingError = MessageResponse | TooManyAttemptsResponse;

export type ConfirmGuestPairingError =
  MessageResponse | TooManyAttemptsResponse;

export type ConfirmGuestPairingByOwnerError =
  MessageResponse | TooManyAttemptsResponse;

export type ClaimGuestPairingError = MessageResponse | TooManyAttemptsResponse;

export type GetCatalogSearchError = MessageResponse;

export type GetCatalogTitleError = MessageResponse;

export type GetCatalogSeasonError = MessageResponse;

export type GetCatalogTitleExtrasError = MessageResponse;

export type GetCatalogPersonError = MessageResponse;

export type GetCatalogDiscoverError = MessageResponse;

export type GetCatalogGenresError = MessageResponse;

export type GetCatalogTrendingError = MessageResponse;

export type GetCatalogBackdropsError = MessageResponse;

export type GetAdminCatalogSearchError = MessageResponse;

export type GetAdminCatalogTitleError = MessageResponse;

export type GetHomeError = MessageResponse | MinePersonalError;

export type GetHomeContinueError = MessageResponse | MinePersonalError;

export type GetIndexersError = MessageResponse;

export type PostIndexerError = MessageResponse | SourceErrorResponse;

export type PatchIndexerError = MessageResponse | SourceErrorResponse;

export type DeleteIndexerError = MessageResponse;

export type PostIndexerTestError = MessageResponse;

export type GetTitleAddonSourcesError = MessageResponse | HttpAddonError;

export type PostTitleAddonSourcePlayError =
  MessageResponse | HttpAddonError | EngineUnavailableResponse;

export type GetHomeAddonRowsError = MessageResponse | HttpAddonError;

export type GetHttpAddonsError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type PostHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type PreviewHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type TestHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type PatchHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type DeleteHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type RecheckHttpAddonError =
  | {
      message: string;
      kind?:
        | "invalid_url"
        | "blocked_address"
        | "needs_confirmation"
        | "address_changed"
        | "unsupported_route"
        | "timeout"
        | "unavailable"
        | "bad_response"
        | "unsupported_manifest"
        | "rate_limited"
        | "busy"
        | "not_found"
        | "conflict";
    }
  | MessageResponse
  | HttpAddonError;

export type GetIndexerManagersError = MessageResponse;

export type PostIndexerManagerError = MessageResponse | SourceErrorResponse;

export type PatchIndexerManagerError = MessageResponse;

export type DeleteIndexerManagerError = MessageResponse;

export type PostIndexerManagerSyncError = MessageResponse | SourceErrorResponse;

export type GetTitleSourcesError = MessageResponse;

export type PutTitleVoiceError = MessageResponse;

export type PostTitleWatchError =
  | MessageResponse
  | ConflictResponse
  | WatchErrorResponse
  | EngineUnavailableResponse;

export type GetTitleProgressError = MessageResponse | MinePersonalError;

export type GetTitleUpNextError = MessageResponse;

export type PostTitleOpenError =
  | MessageResponse
  | ConflictResponse
  | WatchErrorResponse
  | EngineUnavailableResponse;

export type GetTitleTorrentsError = MessageResponse;

export type GetTitleFilesError = MessageResponse;

export type GetTitleLibraryError = MessageResponse;

export type GetTitleDownloadError = MessageResponse;

export type PostTitleDownloadError =
  | MessageResponse
  | ConflictResponse
  | WatchErrorResponse
  | EngineUnavailableResponse
  | InsufficientStorageResponse;

export type DeleteTitleDownloadError =
  MessageResponse | EngineUnavailableResponse;

export type PostTitleKeepError =
  MessageResponse | EngineUnavailableResponse | InsufficientStorageResponse;

export type PutTitleWatchedError = MessageResponse;

export type GetTitleMineError = MessageResponse;

export type PatchTitleMineError = MessageResponse;

export type GetTitleUsenetSourcesError = MessageResponse;

export type GetTitleUsenetJobsError = MessageResponse;

export type PostTitleUsenetJobError = MessageResponse;

export type GetUsenetConfigError = MessageResponse;

export type PutUsenetConfigError = MessageResponse;

export type PostUsenetCheckError = MessageResponse;

export type PostUsenetAddressError = MessageResponse;

export type GetUsenetJobsError = MessageResponse;

export type PostUsenetReconcileError = MessageResponse;

export type PostUsenetReleaseError = MessageResponse;

export type GetMineError = MessageResponse;

export type GetMineItemsError = MessageResponse;

export type GetMineBootstrapError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineSectionCountsError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PutMineStartError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineDiaryError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PostMineDiaryError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineDiaryMonthsError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PatchMineDiaryEntryError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type DeleteMineDiaryEntryError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineOverviewError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineTitlePersonalError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PatchMineTitlePersonalError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PutMineSeenError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PostMineCycleError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type PatchMineCycleError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMinePersonalContinueError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMinePersonalWatchedError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineRecommendationsError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetMineRecommendationExclusionsError =
  (MessageResponse | MinePersonalError) | MessageResponse | MinePersonalError;

export type GetSharedWatchlistProfilesError = MessageResponse;

export type GetSharedWatchlistError = MessageResponse;

export type GetSharedWatchlistAccessError = MessageResponse;

export type PutSharedWatchlistPermissionError =
  MessageResponse | (PinErrorResponse | MessageResponse) | PinErrorResponse;

export type DeleteSharedWatchlistPermissionError = MessageResponse;

export type GetCollectionsError = MessageResponse;

export type PostCollectionError = MessageResponse | CollectionErrorResponse;

export type PatchCollectionError = MessageResponse | CollectionErrorResponse;

export type DeleteCollectionError = MessageResponse;

export type GetCollectionTitlesError = MessageResponse;

export type PutCollectionTitleError = MessageResponse;

export type DeleteCollectionTitleError = MessageResponse;

export type DeleteAdminCollectionTitleError = MessageResponse;

export type GetTorrentsError = MessageResponse;

export type PostTorrentError =
  MessageResponse | ConflictResponse | EngineUnavailableResponse;

export type PostTorrentUpdateError =
  MessageResponse | EngineUnavailableResponse;

export type GetTorrentUpdatesError = MessageResponse;

export type GetTorrentUpdateError = MessageResponse;

export type DeleteTorrentUpdateError = MessageResponse;

export type PostTorrentUpdateConfirmError = MessageResponse;

export type GetTorrentError = MessageResponse;

export type DeleteTorrentError = MessageResponse | EngineUnavailableResponse;

export type GetTorrentDeletePreviewError =
  MessageResponse | EngineUnavailableResponse;

export type PostTorrentRetryError = MessageResponse | EngineUnavailableResponse;

export type PostTorrentDownloadError =
  MessageResponse | EngineUnavailableResponse;

export type PutTorrentPriorityError =
  MessageResponse | EngineUnavailableResponse;

export type PostTorrentPauseError = MessageResponse | EngineUnavailableResponse;

export type PostTorrentResumeError =
  MessageResponse | EngineUnavailableResponse;

export type PutTorrentRetentionError =
  MessageResponse | EngineUnavailableResponse;

export type PutTorrentSeedingError = MessageResponse;

export type PutTorrentTitleError = MessageResponse;

export type DeleteTorrentLibraryError =
  MessageResponse | EngineUnavailableResponse;

export type GetTorrentStatsError = MessageResponse | EngineUnavailableResponse;

export type GetTitleCleanupTitlesError = MessageResponse;

export type PostTitleCleanupPreviewError = MessageResponse;

export type PostTitleCleanupExecuteError = MessageResponse;

export type GetDefaultMaintenanceRuleError = MessageResponse;

export type SaveDefaultMaintenanceRuleError = MessageResponse;

export type PreviewDefaultMaintenanceRuleError = MessageResponse;

export type PreviewInheritedMaintenanceRuleError = MessageResponse;

export type InheritMaintenanceRuleError = MessageResponse;

export type GetLibraryMaintenanceConfigError = MessageResponse;

export type SaveLibraryMaintenanceConfigError = MessageResponse;

export type PreviewLibraryMaintenanceError = MessageResponse;

export type ProtectLibraryMaintenanceGroupError = MessageResponse;

export type UnsuppressLibraryMaintenanceError = MessageResponse;

export type GetLibraryMaintenanceStatusError = MessageResponse;

export type SetLibraryMaintenanceExecutionError = MessageResponse;

export type RetryLibraryMaintenanceOperationError = MessageResponse;

export type AcknowledgeLibraryMaintenanceRestoreError = MessageResponse;

export type CancelLibraryMaintenanceExternalFenceError = MessageResponse;

export type GetHomeVideoError = MessageResponse;

export type GetHomeVideosError = MessageResponse;

export type GetLibrariesError = MessageResponse;

export type PostLibraryError = MessageResponse | FolderPathErrorResponse;

export type PatchLibraryError = MessageResponse;

export type DeleteLibraryError = MessageResponse;

export type PostLibraryFolderError = MessageResponse | FolderPathErrorResponse;

export type DeleteLibraryFolderError = MessageResponse;

export type PostLibraryFolderScanError = MessageResponse;

export type GetLibraryUnmatchedError = MessageResponse;

export type PutLibraryGroupTitleError = MessageResponse;

export type GetLibraryGroupPreviewError = MessageResponse;

export type GetLibraryFilesError = MessageResponse;

export type PatchLibraryFileError = MessageResponse;

export type GetStorageError = MessageResponse | EngineUnavailableResponse;

export type PutStoragePolicyError = MessageResponse | EngineUnavailableResponse;

export type GetStorageBrowseError = MessageResponse;

export type PostStorageCheckError = MessageResponse | EngineUnavailableResponse;

export type PutStoragePathError =
  MessageResponse | StoragePathErrorResponse | EngineUnavailableResponse;

export type PostStorageMoveError =
  MessageResponse | StoragePathErrorResponse | EngineUnavailableResponse;

export type PostStorageMoveCancelError =
  MessageResponse | EngineUnavailableResponse;

export type GetLibraryNotifyError = MessageResponse | LibraryNotifyError;

export type PostLibraryNotifyAddressError =
  MessageResponse | LibraryNotifyError;

export type PostLibraryNotifyCheckError = MessageResponse | LibraryNotifyError;

export type PutLibraryNotifyError = MessageResponse | LibraryNotifyError;

export type DeleteLibraryNotifyError = MessageResponse | LibraryNotifyError;

export type GetBackupsError = MessageResponse;

export type PostBackupError = MessageResponse;

export type PutBackupSettingsError = MessageResponse | BackupErrorResponse;

export type PutBackupEncryptionError = MessageResponse;

export type PostBackupDirCheckError = MessageResponse;

export type GetBackupRestoreError = MessageResponse;

export type DeleteBackupRestoreError = MessageResponse;

export type DeleteBackupError = MessageResponse;

export type PostBackupRestoreError = MessageResponse | BackupErrorResponse;

export type PostTransferExportError = MessageResponse;

export type PostTransferImportPreviewError =
  TransferErrorResponse | MessageResponse;

export type PostTransferImportApplyError =
  MessageResponse | BackupErrorResponse;

export type PostArrConnectionError = MessageResponse | ArrErrorResponse;

export type PostArrPreviewError = MessageResponse | ArrErrorResponse;

export type GetArrPreviewError = MessageResponse | ArrErrorResponse;

export type DeleteArrPreviewError = MessageResponse | ArrErrorResponse;

export type PostArrApplyError = MessageResponse | ArrErrorResponse;

export type GetNetRoutesError = MessageResponse;

export type PostNetRouteError = MessageResponse | NetRouteErrorResponse;

export type PatchNetRouteError = MessageResponse | NetRouteErrorResponse;

export type DeleteNetRouteError = MessageResponse | NetRouteErrorResponse;

export type PutNetRouteOrderError = MessageResponse;

export type GetNetDnsProvidersError = MessageResponse;

export type GetNetCheckError = MessageResponse;

export type PostNetCheckError = MessageResponse;

export type PostLocalSpeedtestError = MessageResponse;

export type GetLocalSpeedtestLatencyError = MessageResponse;

export type GetLocalSpeedtestDownloadError = MessageResponse;

export type DeleteLocalSpeedtestError = MessageResponse;

export type PostInternetSpeedtestError = MessageResponse;

export type GetInternetSpeedtestError = MessageResponse;

export type DeleteInternetSpeedtestError = MessageResponse;

export type PostInternetSpeedtestHeartbeatError = MessageResponse;

export type GetSourceSettingsError = MessageResponse;

export type PutSourceSettingsError = MessageResponse;

export type PostSourcePresetError = MessageResponse;

export type PatchSourcePresetError = MessageResponse;

export type DeleteSourcePresetError = MessageResponse;

export type GetThumbnailSettingsError = MessageResponse;

export type PutThumbnailSettingsError = MessageResponse;

export type PostThumbnailRegenerateError = MessageResponse;

export type GetMetadataSettingsError = MessageResponse;

export type PutMetadataSettingsError = MessageResponse;

export type PostMetadataCheckError = MessageResponse;

export type PutImdbSettingsError = MessageResponse;

export type PostImdbRefreshError = MessageResponse;

export type GetPlaybackSettingsError = MessageResponse;

export type PutPlaybackSettingsError = MessageResponse;

export type GetTorrentSettingsError = MessageResponse;

export type PutTorrentSettingsError = MessageResponse;

export type PostTorrentRestartError = MessageResponse | RestartBlockedResponse;

export type PostPlaybackCheckError = MessageResponse;

export type GetFollowSettingsError = MessageResponse;

export type PutFollowSettingsError = MessageResponse;

export type GetExternalListsError = MessageResponse;

export type PutExternalListKeyError =
  MessageResponse | ExternalListsErrorResponse;

export type StartExternalListPreviewError =
  MessageResponse | ExternalListsErrorResponse;

export type GetExternalListPreviewError =
  MessageResponse | ExternalListsErrorResponse;

export type ConfirmExternalListError =
  MessageResponse | ExternalListsErrorResponse;

export type PatchExternalListError =
  MessageResponse | ExternalListsErrorResponse;

export type DeleteExternalListError =
  MessageResponse | ExternalListsErrorResponse;

export type RunExternalListError = MessageResponse | ExternalListsErrorResponse;

export type GetExternalListExclusionsError =
  MessageResponse | ExternalListsErrorResponse;

export type DeleteExternalListExclusionError =
  MessageResponse | ExternalListsErrorResponse;

export type GetSubtitleSettingsError = MessageResponse;

export type PutSubtitleSettingsError = MessageResponse;

export type TestSubtitleProviderError = MessageResponse;

export type GetSetupWizardError = MessageResponse;

export type PutSetupWizardError = MessageResponse;

export type GetSetupStorageCheckError = MessageResponse;

export type PostSetupDiscoverManagersError = MessageResponse;

export type GetViewingAttemptError = MessageResponse;

export type PostPlaybackError =
  | MessageResponse
  | PlaybackStartConflict
  | EngineUnavailableResponse
  | InsufficientStorageResponse;

export type PutPlaybackPreferencesError = MessageResponse;

export type GetPlaybackError = MessageResponse;

export type DeletePlaybackError = MessageResponse;

export type PostPlaybackObservationError = MessageResponse;

export type PostPlaybackErrorError = MessageResponse;

export type PostPlaybackSubtitleSearchError = MessageResponse;

export type PostPlaybackSubtitleApplyError = MessageResponse;

export type DeletePlaybackSubtitleError = MessageResponse;

export type GetPlaybackSubtitlesError = MessageResponse;

export type PutPlaybackSubtitleOffsetError = MessageResponse;

export type PutWatchStateError = MessageResponse;

export type GetTitleFollowError = MessageResponse;

export type FollowTitleError = MessageResponse;

export type UnfollowTitleError = MessageResponse;

export type GetFollowVoicesError = MessageResponse;

export type OpenFollowPickError =
  | MessageResponse
  | {
      message: string;
      kind: "follow_pick_unavailable";
    }
  | WatchErrorResponse
  | EngineUnavailableResponse;

export type GetScheduleError = MessageResponse;

export type GetAdminFollowVoicesError = MessageResponse;

export type GetFollowsError = MessageResponse;

export type GetFollowError = MessageResponse;

export type UpdateFollowError = MessageResponse;

export type DeleteFollowError = MessageResponse;

export type GetFollowEpisodeOrderError = MessageResponse;

export type PutFollowEpisodeOrderError = MessageResponse;

export type DeleteFollowEpisodeOrderError = MessageResponse;

export type GetFollowEpisodeOrderReleasesError = MessageResponse;

export type PostFollowEpisodeOrderPreviewError = MessageResponse;

export type GetFollowEpisodeOrderCatalogError = MessageResponse;

export type GetFollowCandidatesError = MessageResponse;

export type PostFollowSearchError = MessageResponse;

export type GetFollowActivityError = MessageResponse;

export type PostFollowUnsureConfirmError = MessageResponse;

export type PostFollowUnsureDismissError = MessageResponse;

export type GetFollowQueueError = MessageResponse;

export type GetFollowBlocklistError = MessageResponse;

export type PostFollowBlocklistError = MessageResponse;

export type DeleteFollowBlocklistError = MessageResponse;

export type GetProfilesError = MessageResponse;

export type PostProfileError = MessageResponse;

export type PutCurrentPlayerSettingsError = MessageResponse;

export type PatchProfileError = MessageResponse;

export type DeleteProfileError =
  MessageResponse | (MessageResponse | ProfileMoveConflict);

export type GetProfileHistoryError = MessageResponse;

export type PutProfilePinError = MessageResponse;

export type DeleteProfilePinError = MessageResponse;

export type PostProfileSelectError = MessageResponse | PinErrorResponse;

export type GetProfileImportsError = MessageResponse;

export type PostProfileImportError =
  ImportFormatErrorResponse | MessageResponse;

export type GetProfileImportUnmatchedError = MessageResponse;

export type PostProfileImportMatchError =
  MessageResponse | HistoryMatchConflict;

export type DeleteProfileImportUnmatchedError = MessageResponse;

export type GetProfileImportError = MessageResponse;

export type DeleteProfileImportError = MessageResponse;

export type PostProfileImportApplyError = MessageResponse;

export type PostProfileImportUndoError = MessageResponse;

export type PostProfileJellyfinConnectionError =
  MessageResponse | JellyfinImportError;

export type PostProfileJellyfinPreviewError =
  MessageResponse | JellyfinImportError;

export type GetProfileJellyfinPreviewError =
  MessageResponse | JellyfinImportError;

export type DeleteProfileJellyfinPreviewError =
  MessageResponse | JellyfinImportError;

export type PostProfileJellyfinApplyError =
  MessageResponse | JellyfinImportError;

export type GetProfileSimklError = MessageResponse | SimklError;

export type PatchProfileSimklError = MessageResponse | SimklError;

export type DeleteProfileSimklError = MessageResponse | SimklError;

export type PostProfileSimklDeviceError = MessageResponse | SimklError;

export type DeleteProfileSimklDeviceError = MessageResponse | SimklError;

export type PostProfileSimklDevicePollError = MessageResponse | SimklError;

export type PostProfileSimklSyncError = MessageResponse | SimklError;

export type PostProfileSimklRetryError = MessageResponse | SimklError;

export type PostDevicePairingError = MessageResponse;

export type GetDevicePairingError = MessageResponse;

export type PostDevicePairingConfirmError =
  MessageResponse | PairingErrorResponse;

export type GetDevicesError = MessageResponse;

export type PatchDeviceError = MessageResponse;

export type DeleteDeviceError = MessageResponse;

export type RestartEngineError = MessageResponse | EngineUnavailableResponse;

export type GetLogsError = MessageResponse;

export type PutLogLevelError = MessageResponse;

export type GetDiagnosticsError = MessageResponse;

export type PutDiagnosticSettingsError = MessageResponse;

export type PostDiagnosticEventsError = MessageResponse;

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<
  D extends unknown,
  E extends unknown = unknown,
> extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<T> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data.data;
    });
  };
}

/**
 * @title Torsher API
 * @version 0.0.0
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  health = {
    /**
     * No description
     *
     * @tags Health
     * @name GetHealth
     * @request GET:/api/health
     */
    getHealth: (params: RequestParams = {}) =>
      this.request<
        {
          status: "ok";
        },
        any
      >({
        path: `/api/health`,
        method: "GET",
        format: "json",
        ...params,
      }),
  };
  watchTogether = {
    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherCreate
     * @request POST:/api/watch-together/rooms
     */
    postWatchTogetherCreate: (
      data: WatchTogetherCreateInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherCreated, PostWatchTogetherCreateError>({
        path: `/api/watch-together/rooms`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherJoin
     * @request POST:/api/watch-together/join
     */
    postWatchTogetherJoin: (
      data: WatchTogetherJoinInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherRequest, PostWatchTogetherJoinError>({
        path: `/api/watch-together/join`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherJoinStatus
     * @request POST:/api/watch-together/join/status
     */
    postWatchTogetherJoinStatus: (
      data: WatchTogetherJoinPollInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherJoinState, PostWatchTogetherJoinStatusError>({
        path: `/api/watch-together/join/status`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherAdmission
     * @request POST:/api/watch-together/admission
     */
    postWatchTogetherAdmission: (
      data: WatchTogetherAdmissionInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherState, PostWatchTogetherAdmissionError>({
        path: `/api/watch-together/admission`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherInvitation
     * @request POST:/api/watch-together/invitation
     */
    postWatchTogetherInvitation: (
      data: WatchTogetherActionInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherInvitation, PostWatchTogetherInvitationError>({
        path: `/api/watch-together/invitation`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherStatus
     * @request POST:/api/watch-together/status
     */
    postWatchTogetherStatus: (
      data: WatchTogetherPresenceInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherState, PostWatchTogetherStatusError>({
        path: `/api/watch-together/status`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherClock
     * @request POST:/api/watch-together/clock
     */
    postWatchTogetherClock: (
      data: WatchTogetherActionInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherClock, PostWatchTogetherClockError>({
        path: `/api/watch-together/clock`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherCommand
     * @request POST:/api/watch-together/command
     */
    postWatchTogetherCommand: (
      data: WatchTogetherCommandInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherCommandResult, PostWatchTogetherCommandError>({
        path: `/api/watch-together/command`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherReport
     * @request POST:/api/watch-together/report
     */
    postWatchTogetherReport: (
      data: WatchTogetherReportInput,
      params: RequestParams = {},
    ) =>
      this.request<WatchTogetherReportResult, PostWatchTogetherReportError>({
        path: `/api/watch-together/report`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherLeave
     * @request POST:/api/watch-together/leave
     */
    postWatchTogetherLeave: (
      data: WatchTogetherActionInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PostWatchTogetherLeaveError>({
        path: `/api/watch-together/leave`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WatchTogether
     * @name PostWatchTogetherKick
     * @request POST:/api/watch-together/kick
     */
    postWatchTogetherKick: (
      data: WatchTogetherKickInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PostWatchTogetherKickError>({
        path: `/api/watch-together/kick`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  about = {
    /**
     * No description
     *
     * @tags About
     * @name GetAbout
     * @request GET:/api/about/
     */
    getAbout: (params: RequestParams = {}) =>
      this.request<AboutResponse, any>({
        path: `/api/about/`,
        method: "GET",
        format: "json",
        ...params,
      }),
  };
  overview = {
    /**
     * No description
     *
     * @tags Overview
     * @name GetOverview
     * @request GET:/api/overview
     */
    getOverview: (
      query?: {
        range?: "1m" | "15m" | "1h" | "24h" | "7d" | "14d";
      },
      params: RequestParams = {},
    ) =>
      this.request<OverviewResponse, GetOverviewError>({
        path: `/api/overview`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  updates = {
    /**
     * No description
     *
     * @tags Updates
     * @name GetUpdateStatus
     * @request GET:/api/updates
     */
    getUpdateStatus: (params: RequestParams = {}) =>
      this.request<UpdateStatusResponse, GetUpdateStatusError>({
        path: `/api/updates`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Updates
     * @name UpdateUpdateSettings
     * @request PUT:/api/updates/settings
     */
    updateUpdateSettings: (
      data: UpdateSettingsBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<UpdateStatusResponse, UpdateUpdateSettingsError>({
        path: `/api/updates/settings`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Updates
     * @name CheckForUpdates
     * @request POST:/api/updates/check
     */
    checkForUpdates: (params: RequestParams = {}) =>
      this.request<UpdateStatusResponse, CheckForUpdatesError>({
        path: `/api/updates/check`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Updates
     * @name DismissUpdate
     * @request POST:/api/updates/dismiss
     */
    dismissUpdate: (data: DismissUpdateBodyInput, params: RequestParams = {}) =>
      this.request<null, DismissUpdateError>({
        path: `/api/updates/dismiss`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  notifications = {
    /**
     * No description
     *
     * @tags Notifications
     * @name GetNotifications
     * @request GET:/api/notifications
     */
    getNotifications: (
      query?: {
        before?: string;
        /**
         * @min 1
         * @max 100
         * @default 20
         */
        limit?: number;
        group?: "problems" | "downloads" | "follow" | "updates" | "devices";
        unread?: "1";
      },
      params: RequestParams = {},
    ) =>
      this.request<NotificationList, GetNotificationsError>({
        path: `/api/notifications`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name GetUnreadNotifications
     * @request GET:/api/notifications/unread
     */
    getUnreadNotifications: (params: RequestParams = {}) =>
      this.request<NotificationUnreadCount, GetUnreadNotificationsError>({
        path: `/api/notifications/unread`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name MarkNotificationsRead
     * @request POST:/api/notifications/read
     */
    markNotificationsRead: (
      data: MarkNotificationsReadBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<null, MarkNotificationsReadError>({
        path: `/api/notifications/read`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name GetNotificationChannels
     * @request GET:/api/notifications/channels
     */
    getNotificationChannels: (params: RequestParams = {}) =>
      this.request<NotificationChannelList, GetNotificationChannelsError>({
        path: `/api/notifications/channels`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name CreateNotificationChannel
     * @request POST:/api/notifications/channels
     */
    createNotificationChannel: (
      data: NotificationChannelBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<NotificationChannel, CreateNotificationChannelError>({
        path: `/api/notifications/channels`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name PreviewPlaybackWebhookAddress
     * @request POST:/api/notifications/channels/playback/preview
     */
    previewPlaybackWebhookAddress: (
      data: PlaybackWebhookAddressBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<PlaybackWebhookPreview, PreviewPlaybackWebhookAddressError>({
        path: `/api/notifications/channels/playback/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name UpdateNotificationChannel
     * @request PUT:/api/notifications/channels/{id}
     */
    updateNotificationChannel: (
      id: string,
      data: NotificationChannelBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<NotificationChannel, UpdateNotificationChannelError>({
        path: `/api/notifications/channels/${id}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name SetNotificationChannelEnabled
     * @request PATCH:/api/notifications/channels/{id}
     */
    setNotificationChannelEnabled: (
      id: string,
      data: NotificationChannelEnabledBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<NotificationChannel, SetNotificationChannelEnabledError>({
        path: `/api/notifications/channels/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name DeleteNotificationChannel
     * @request DELETE:/api/notifications/channels/{id}
     */
    deleteNotificationChannel: (id: string, params: RequestParams = {}) =>
      this.request<null, DeleteNotificationChannelError>({
        path: `/api/notifications/channels/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name TestNotificationChannel
     * @request POST:/api/notifications/channels/{id}/test
     */
    testNotificationChannel: (id: string, params: RequestParams = {}) =>
      this.request<NotificationChannelTestResult, TestNotificationChannelError>(
        {
          path: `/api/notifications/channels/${id}/test`,
          method: "POST",
          format: "json",
          ...params,
        },
      ),

    /**
     * No description
     *
     * @tags Notifications
     * @name TestNotificationChannelDraft
     * @request POST:/api/notifications/channels/test
     */
    testNotificationChannelDraft: (
      data: NotificationChannelTestBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<
        NotificationChannelTestResult,
        TestNotificationChannelDraftError
      >({
        path: `/api/notifications/channels/test`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notifications
     * @name FindTelegramChats
     * @request POST:/api/notifications/telegram/chats
     */
    findTelegramChats: (
      data: TelegramChatsBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<TelegramChats, FindTelegramChatsError>({
        path: `/api/notifications/telegram/chats`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  guestRequests = {
    /**
     * No description
     *
     * @tags GuestRequests
     * @name GetMyGuestRequests
     * @request GET:/api/guest-requests
     */
    getMyGuestRequests: (params: RequestParams = {}) =>
      this.request<
        {
          items: GuestRequest[];
        },
        GetMyGuestRequestsError
      >({
        path: `/api/guest-requests`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name PostGuestRequest
     * @request POST:/api/guest-requests
     */
    postGuestRequest: (
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        titleId: string;
        /**
         * @min 1
         * @max 9999
         */
        season?: number;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GuestRequest, PostGuestRequestError>({
        path: `/api/guest-requests`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name DeleteMyGuestRequest
     * @request DELETE:/api/guest-requests/{id}
     */
    deleteMyGuestRequest: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteMyGuestRequestError>({
        path: `/api/guest-requests/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name GetGuestRequests
     * @request GET:/api/guest-requests/owner
     */
    getGuestRequests: (params: RequestParams = {}) =>
      this.request<
        {
          items: GuestRequest[];
        },
        GetGuestRequestsError
      >({
        path: `/api/guest-requests/owner`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name DeclineGuestRequest
     * @request POST:/api/guest-requests/owner/{id}/decline
     */
    declineGuestRequest: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeclineGuestRequestError>({
        path: `/api/guest-requests/owner/${id}/decline`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name ObserveGuestDownload
     * @request POST:/api/guest-requests/owner/{id}/observe
     */
    observeGuestDownload: (id: string, params: RequestParams = {}) =>
      this.request<GuestRequest, ObserveGuestDownloadError>({
        path: `/api/guest-requests/owner/${id}/observe`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name PreviewGuestRequestDownload
     * @request POST:/api/guest-requests/owner/{id}/preview
     */
    previewGuestRequestDownload: (
      id: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId: string;
        /**
         * @maxItems 500
         * @minItems 1
         */
        files: number[];
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          /**
           * @min 0
           * @max 9007199254740991
           */
          maxBytes: number;
          folderId: string;
          folderPath: string;
          fullDownload: boolean;
          targetRevision: string;
        },
        PreviewGuestRequestDownloadError
      >({
        path: `/api/guest-requests/owner/${id}/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags GuestRequests
     * @name StartGuestRequestDownload
     * @request POST:/api/guest-requests/owner/{id}/start
     */
    startGuestRequestDownload: (
      id: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId: string;
        /**
         * @maxItems 500
         * @minItems 1
         */
        files: number[];
        /**
         * @min 0
         * @max 9007199254740991
         */
        maxBytes: number;
        /**
         * @minLength 1
         * @maxLength 100
         */
        folderId: string;
        /** @pattern ^[a-f0-9]{64}$ */
        targetRevision: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GuestRequest, StartGuestRequestDownloadError>({
        path: `/api/guest-requests/owner/${id}/start`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  auth = {
    /**
     * No description
     *
     * @tags Auth
     * @name GetAuthSetup
     * @request GET:/api/auth/setup
     */
    getAuthSetup: (params: RequestParams = {}) =>
      this.request<SetupResponse, any>({
        path: `/api/auth/setup`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Auth
     * @name PostAuthSignup
     * @request POST:/api/auth/signup
     */
    postAuthSignup: (data: SignupInput, params: RequestParams = {}) =>
      this.request<MessageResponse, PostAuthSignupError>({
        path: `/api/auth/signup`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Auth
     * @name PostAuthSignin
     * @request POST:/api/auth/signin
     */
    postAuthSignin: (data: SigninInput, params: RequestParams = {}) =>
      this.request<MessageResponse, PostAuthSigninError>({
        path: `/api/auth/signin`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Auth
     * @name PostAuthRefresh
     * @request POST:/api/auth/refresh
     */
    postAuthRefresh: (params: RequestParams = {}) =>
      this.request<MessageResponse, PostAuthRefreshError>({
        path: `/api/auth/refresh`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Auth
     * @name PostAuthLogout
     * @request POST:/api/auth/logout
     */
    postAuthLogout: (params: RequestParams = {}) =>
      this.request<MessageResponse, any>({
        path: `/api/auth/logout`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  users = {
    /**
     * No description
     *
     * @tags Users
     * @name GetUsersMe
     * @request GET:/api/users/me
     */
    getUsersMe: (params: RequestParams = {}) =>
      this.request<MeResponse, GetUsersMeError>({
        path: `/api/users/me`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Users
     * @name PutUsersMePassword
     * @request PUT:/api/users/me/password
     */
    putUsersMePassword: (
      data: ChangePasswordInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PutUsersMePasswordError>({
        path: `/api/users/me/password`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Users
     * @name PutUsersMeUsername
     * @request PUT:/api/users/me/username
     */
    putUsersMeUsername: (
      data: ChangeUsernameInput,
      params: RequestParams = {},
    ) =>
      this.request<MeResponse, PutUsersMeUsernameError>({
        path: `/api/users/me/username`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  guests = {
    /**
     * No description
     *
     * @tags Guests
     * @name GetGuests
     * @request GET:/api/guests
     */
    getGuests: (params: RequestParams = {}) =>
      this.request<GuestList, GetGuestsError>({
        path: `/api/guests`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name PostGuestInvitation
     * @request POST:/api/guests/invitations
     */
    postGuestInvitation: (data: GuestPolicyInput, params: RequestParams = {}) =>
      this.request<GuestInvitationLink, PostGuestInvitationError>({
        path: `/api/guests/invitations`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name DeleteGuestInvitation
     * @request DELETE:/api/guests/invitations/{id}
     */
    deleteGuestInvitation: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteGuestInvitationError>({
        path: `/api/guests/invitations/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name PutGuest
     * @request PUT:/api/guests/{id}
     */
    putGuest: (
      id: string,
      data: GuestPolicyInput,
      params: RequestParams = {},
    ) =>
      this.request<GuestAccount, PutGuestError>({
        path: `/api/guests/${id}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name DisableGuest
     * @request POST:/api/guests/{id}/disable
     */
    disableGuest: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DisableGuestError>({
        path: `/api/guests/${id}/disable`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name ResetGuest
     * @request POST:/api/guests/{id}/reset
     */
    resetGuest: (id: string, params: RequestParams = {}) =>
      this.request<GuestResetLink, ResetGuestError>({
        path: `/api/guests/${id}/reset`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name GetGuestDevices
     * @request GET:/api/guests/{id}/devices
     */
    getGuestDevices: (id: string, params: RequestParams = {}) =>
      this.request<GuestDevices, GetGuestDevicesError>({
        path: `/api/guests/${id}/devices`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name RevokeGuestSessions
     * @request DELETE:/api/guests/{id}/devices
     */
    revokeGuestSessions: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, RevokeGuestSessionsError>({
        path: `/api/guests/${id}/devices`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name DeleteGuestDevice
     * @request DELETE:/api/guests/{id}/devices/{deviceId}
     */
    deleteGuestDevice: (
      id: string,
      deviceId: string,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteGuestDeviceError>({
        path: `/api/guests/${id}/devices/${deviceId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name AcceptGuestInvitation
     * @request POST:/api/guests/invitations/accept
     */
    acceptGuestInvitation: (
      data: GuestInvitationAcceptInput,
      params: RequestParams = {},
    ) =>
      this.request<GuestMe, AcceptGuestInvitationError>({
        path: `/api/guests/invitations/accept`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name AcceptGuestReset
     * @request POST:/api/guests/reset/accept
     */
    acceptGuestReset: (
      data: GuestResetAcceptInput,
      params: RequestParams = {},
    ) =>
      this.request<GuestMe, AcceptGuestResetError>({
        path: `/api/guests/reset/accept`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name SigninGuest
     * @request POST:/api/guests/signin
     */
    signinGuest: (data: GuestCredentialsInput, params: RequestParams = {}) =>
      this.request<GuestMe, SigninGuestError>({
        path: `/api/guests/signin`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name GetGuestMe
     * @request GET:/api/guests/me
     */
    getGuestMe: (params: RequestParams = {}) =>
      this.request<GuestMe, GetGuestMeError>({
        path: `/api/guests/me`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name SignoutGuest
     * @request POST:/api/guests/signout
     */
    signoutGuest: (params: RequestParams = {}) =>
      this.request<MessageResponse, SignoutGuestError>({
        path: `/api/guests/signout`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name GetMyGuestDevices
     * @request GET:/api/guests/me/devices
     */
    getMyGuestDevices: (params: RequestParams = {}) =>
      this.request<GuestDevices, GetMyGuestDevicesError>({
        path: `/api/guests/me/devices`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name DeleteMyGuestDevice
     * @request DELETE:/api/guests/me/devices/{deviceId}
     */
    deleteMyGuestDevice: (deviceId: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteMyGuestDeviceError>({
        path: `/api/guests/me/devices/${deviceId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name StartGuestPairing
     * @request POST:/api/guests/pairing
     */
    startGuestPairing: (params: RequestParams = {}) =>
      this.request<GuestPairingStart, StartGuestPairingError>({
        path: `/api/guests/pairing`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name ConfirmGuestPairing
     * @request POST:/api/guests/pairing/confirm
     */
    confirmGuestPairing: (
      data: GuestPairingConfirmInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, ConfirmGuestPairingError>({
        path: `/api/guests/pairing/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name ConfirmGuestPairingByOwner
     * @request POST:/api/guests/{id}/pairing/confirm
     */
    confirmGuestPairingByOwner: (
      id: string,
      data: GuestPairingConfirmInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, ConfirmGuestPairingByOwnerError>({
        path: `/api/guests/${id}/pairing/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guests
     * @name ClaimGuestPairing
     * @request POST:/api/guests/pairing/claim
     */
    claimGuestPairing: (
      data: GuestPairingSecretInput,
      params: RequestParams = {},
    ) =>
      this.request<GuestPairingClaim, ClaimGuestPairingError>({
        path: `/api/guests/pairing/claim`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  catalog = {
    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogSearch
     * @request GET:/api/catalog/search
     */
    getCatalogSearch: (
      query: {
        /**
         * @minLength 1
         * @maxLength 200
         */
        query: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogSearchResponse, GetCatalogSearchError>({
        path: `/api/catalog/search`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogTitle
     * @request GET:/api/catalog/titles/{id}
     */
    getCatalogTitle: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleDetails, GetCatalogTitleError>({
        path: `/api/catalog/titles/${id}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogSeason
     * @request GET:/api/catalog/titles/{id}/seasons/{number}
     */
    getCatalogSeason: (
      id: string,
      number: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<SeasonDetails, GetCatalogSeasonError>({
        path: `/api/catalog/titles/${id}/seasons/${number}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogTitleExtras
     * @request GET:/api/catalog/titles/{id}/extras
     */
    getCatalogTitleExtras: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleExtras, GetCatalogTitleExtrasError>({
        path: `/api/catalog/titles/${id}/extras`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogPerson
     * @request GET:/api/catalog/people/{id}
     */
    getCatalogPerson: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<PersonDetails, GetCatalogPersonError>({
        path: `/api/catalog/people/${id}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogDiscover
     * @request GET:/api/catalog/discover
     */
    getCatalogDiscover: (
      query?: {
        /** @default "movies" */
        type?: "movies" | "series" | "cartoons" | "cartoonSeries" | "anime";
        /** @pattern ^\d{1,9}$ */
        genre?: string;
        /**
         * @min 1900
         * @max 2100
         */
        year?: number;
        /**
         * @min 1900
         * @multipleOf 10
         * @max 2090
         */
        decade?: number;
        /**
         * @min 1
         * @max 9
         */
        rating?: number;
        /** @pattern ^[a-z]{2}$ */
        originalLanguage?: string;
        /** @pattern ^[A-Z]{2}$ */
        country?: string;
        /** @pattern ^\d{1,9}$ */
        keyword?: string;
        /** @pattern ^(?:company|network):\d{1,9}$ */
        studio?: string;
        /** @default "popularity" */
        sort?: "popularity" | "rating" | "date";
        /**
         * @min 1
         * @max 500
         * @default 1
         */
        page?: number;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogDiscoverResponse, GetCatalogDiscoverError>({
        path: `/api/catalog/discover`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogGenres
     * @request GET:/api/catalog/genres
     */
    getCatalogGenres: (
      query?: {
        /** @default "movies" */
        type?: "movies" | "series" | "cartoons" | "cartoonSeries" | "anime";
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogGenresResponse, GetCatalogGenresError>({
        path: `/api/catalog/genres`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogTrending
     * @request GET:/api/catalog/trending
     */
    getCatalogTrending: (
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogTrendingResponse, GetCatalogTrendingError>({
        path: `/api/catalog/trending`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetCatalogBackdrops
     * @request GET:/api/catalog/backdrops
     */
    getCatalogBackdrops: (
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogBackdropsResponse, GetCatalogBackdropsError>({
        path: `/api/catalog/backdrops`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetAdminCatalogSearch
     * @request GET:/api/catalog/admin/search
     */
    getAdminCatalogSearch: (
      query: {
        /**
         * @minLength 1
         * @maxLength 200
         */
        query: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CatalogSearchResponse, GetAdminCatalogSearchError>({
        path: `/api/catalog/admin/search`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetAdminCatalogTitle
     * @request GET:/api/catalog/admin/titles/{id}
     */
    getAdminCatalogTitle: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleDetails, GetAdminCatalogTitleError>({
        path: `/api/catalog/admin/titles/${id}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  home = {
    /**
     * No description
     *
     * @tags Catalog
     * @name GetHome
     * @request GET:/api/home
     */
    getHome: (
      query?: {
        /** @default "all" */
        mode?: "all" | "movies" | "series" | "library";
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        personalContinue?: "1";
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<HomeResponse, GetHomeError>({
        path: `/api/home`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetHomeContinue
     * @request GET:/api/home/continue
     */
    getHomeContinue: (
      query?: {
        /** @default "all" */
        mode?: "all" | "movies" | "series" | "library";
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        personalContinue?: "1";
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ContinueRow, GetHomeContinueError>({
        path: `/api/home/continue`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Catalog
     * @name GetHomeAddonRows
     * @request GET:/api/home/addon-rows
     */
    getHomeAddonRows: (
      query?: {
        /** @default "all" */
        mode?: "all" | "movies" | "series" | "library";
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<AddonCatalogRows, GetHomeAddonRowsError>({
        path: `/api/home/addon-rows`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  indexers = {
    /**
     * No description
     *
     * @tags Sources
     * @name GetIndexers
     * @request GET:/api/indexers
     */
    getIndexers: (params: RequestParams = {}) =>
      this.request<IndexerList, GetIndexersError>({
        path: `/api/indexers`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostIndexer
     * @request POST:/api/indexers
     */
    postIndexer: (data: CreateIndexerInput, params: RequestParams = {}) =>
      this.request<Indexer, PostIndexerError>({
        path: `/api/indexers`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PatchIndexer
     * @request PATCH:/api/indexers/{id}
     */
    patchIndexer: (
      id: string,
      data: UpdateIndexerInput,
      params: RequestParams = {},
    ) =>
      this.request<Indexer, PatchIndexerError>({
        path: `/api/indexers/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name DeleteIndexer
     * @request DELETE:/api/indexers/{id}
     */
    deleteIndexer: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteIndexerError>({
        path: `/api/indexers/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostIndexerTest
     * @request POST:/api/indexers/{id}/test
     */
    postIndexerTest: (id: string, params: RequestParams = {}) =>
      this.request<Indexer, PostIndexerTestError>({
        path: `/api/indexers/${id}/test`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  titles = {
    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleAddonSources
     * @request GET:/api/titles/{id}/addon-sources
     */
    getTitleAddonSources: (
      id: string,
      query?: {
        /** @pattern ^(?:0|[1-9]\d{0,2})$ */
        season?: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode?: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<AddonSources, GetTitleAddonSourcesError>({
        path: `/api/titles/${id}/addon-sources`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleAddonSourcePlay
     * @request POST:/api/titles/{id}/addon-sources/play
     */
    postTitleAddonSourcePlay: (
      id: string,
      data: PlayHttpAddonSourceInput,
      params: RequestParams = {},
    ) =>
      this.request<AddonSourcePlayback, PostTitleAddonSourcePlayError>({
        path: `/api/titles/${id}/addon-sources/play`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleSources
     * @request GET:/api/titles/{id}/sources
     */
    getTitleSources: (
      id: string,
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        presetId?: string;
        /** @pattern ^[1-9]\d{0,2}$ */
        season?: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode?: string;
        refresh?: "1";
        all?: "1";
        /**
         * @minLength 1
         * @maxLength 200
         */
        query?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleSources, GetTitleSourcesError>({
        path: `/api/titles/${id}/sources`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PutTitleVoice
     * @request PUT:/api/titles/{id}/voice
     */
    putTitleVoice: (
      id: string,
      data: PinTitleVoiceInput,
      params: RequestParams = {},
    ) =>
      this.request<PinTitleVoice, PutTitleVoiceError>({
        path: `/api/titles/${id}/voice`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleWatch
     * @request POST:/api/titles/{id}/watch
     */
    postTitleWatch: (
      id: string,
      data: WatchTitleInput,
      params: RequestParams = {},
    ) =>
      this.request<TitleWatch, PostTitleWatchError>({
        path: `/api/titles/${id}/watch`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleProgress
     * @request GET:/api/titles/{id}/progress
     */
    getTitleProgress: (
      id: string,
      query?: {
        /** @pattern ^[1-9]\d{0,2}$ */
        season?: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode?: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleProgress, GetTitleProgressError>({
        path: `/api/titles/${id}/progress`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleUpNext
     * @request GET:/api/titles/{id}/up-next
     */
    getTitleUpNext: (
      id: string,
      query: {
        /** @pattern ^[1-9]\d{0,2}$ */
        season: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode: string;
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId?: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<UpNext, GetTitleUpNextError>({
        path: `/api/titles/${id}/up-next`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleOpen
     * @request POST:/api/titles/{id}/open
     */
    postTitleOpen: (
      id: string,
      data: OpenTitleInput,
      params: RequestParams = {},
    ) =>
      this.request<TitleOpen, PostTitleOpenError>({
        path: `/api/titles/${id}/open`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleTorrents
     * @request GET:/api/titles/{id}/torrents
     */
    getTitleTorrents: (
      id: string,
      query?: {
        /** @pattern ^\d{1,3}$ */
        season?: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleTorrents, GetTitleTorrentsError>({
        path: `/api/titles/${id}/torrents`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleFiles
     * @request GET:/api/titles/{id}/files/{torrentId}
     */
    getTitleFiles: (
      id: string,
      torrentId: string,
      params: RequestParams = {},
    ) =>
      this.request<TitleFiles, GetTitleFilesError>({
        path: `/api/titles/${id}/files/${torrentId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleLibrary
     * @request GET:/api/titles/{id}/library
     */
    getTitleLibrary: (
      id: string,
      query?: {
        /** @pattern ^[1-9]\d{0,2}$ */
        season?: string;
        /** @pattern ^[1-9]\d{0,3}$ */
        episode?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleLibrary, GetTitleLibraryError>({
        path: `/api/titles/${id}/library`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleDownload
     * @request GET:/api/titles/{id}/download
     */
    getTitleDownload: (id: string, params: RequestParams = {}) =>
      this.request<TitleDownload, GetTitleDownloadError>({
        path: `/api/titles/${id}/download`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleDownload
     * @request POST:/api/titles/{id}/download
     */
    postTitleDownload: (
      id: string,
      data: DownloadTitleInput,
      params: RequestParams = {},
    ) =>
      this.request<TitleDownloadStart, PostTitleDownloadError>({
        path: `/api/titles/${id}/download`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name DeleteTitleDownload
     * @request DELETE:/api/titles/{id}/download
     */
    deleteTitleDownload: (
      id: string,
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        torrentId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleDownload, DeleteTitleDownloadError>({
        path: `/api/titles/${id}/download`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleKeep
     * @request POST:/api/titles/{id}/keep
     */
    postTitleKeep: (id: string, params: RequestParams = {}) =>
      this.request<TitleDownload, PostTitleKeepError>({
        path: `/api/titles/${id}/keep`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PutTitleWatched
     * @request PUT:/api/titles/{id}/watched
     */
    putTitleWatched: (
      id: string,
      data: MarkWatchedInput,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MarkWatched, PutTitleWatchedError>({
        path: `/api/titles/${id}/watched`,
        method: "PUT",
        query: query,
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleMine
     * @request GET:/api/titles/{id}/mine
     */
    getTitleMine: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleMine, GetTitleMineError>({
        path: `/api/titles/${id}/mine`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PatchTitleMine
     * @request PATCH:/api/titles/{id}/mine
     */
    patchTitleMine: (
      id: string,
      data: UpdateTitleMineInput,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleMine, PatchTitleMineError>({
        path: `/api/titles/${id}/mine`,
        method: "PATCH",
        query: query,
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleUsenetSources
     * @request GET:/api/titles/{id}/usenet-sources
     */
    getTitleUsenetSources: (
      id: string,
      query?: {
        /** @pattern ^\d{1,3}$ */
        season?: string;
        /** @pattern ^\d{1,4}$ */
        episode?: string;
        /**
         * @minLength 1
         * @maxLength 120
         */
        query?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleUsenetSources, GetTitleUsenetSourcesError>({
        path: `/api/titles/${id}/usenet-sources`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name GetTitleUsenetJobs
     * @request GET:/api/titles/{id}/usenet-jobs
     */
    getTitleUsenetJobs: (id: string, params: RequestParams = {}) =>
      this.request<UsenetJobList, GetTitleUsenetJobsError>({
        path: `/api/titles/${id}/usenet-jobs`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Titles
     * @name PostTitleUsenetJob
     * @request POST:/api/titles/{id}/usenet-jobs
     */
    postTitleUsenetJob: (
      id: string,
      data: TitleUsenetRequestInput,
      params: RequestParams = {},
    ) =>
      this.request<UsenetJob, PostTitleUsenetJobError>({
        path: `/api/titles/${id}/usenet-jobs`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetTitleFollow
     * @request GET:/api/titles/{id}/follow
     */
    getTitleFollow: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleFollowResponse, GetTitleFollowError>({
        path: `/api/titles/${id}/follow`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name FollowTitle
     * @request PUT:/api/titles/{id}/follow
     */
    followTitle: (
      id: string,
      data: FollowTitleInput,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleFollowResponse, FollowTitleError>({
        path: `/api/titles/${id}/follow`,
        method: "PUT",
        query: query,
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name UnfollowTitle
     * @request DELETE:/api/titles/{id}/follow
     */
    unfollowTitle: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleFollowResponse, UnfollowTitleError>({
        path: `/api/titles/${id}/follow`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowVoices
     * @request GET:/api/titles/{id}/follow/voices
     */
    getFollowVoices: (
      id: string,
      query: {
        /**
         * @min 0
         * @max 999
         */
        season: number;
        refresh?: "1";
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowVoicesResponse, GetFollowVoicesError>({
        path: `/api/titles/${id}/follow/voices`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name OpenFollowPick
     * @request POST:/api/titles/{id}/follow/open
     */
    openFollowPick: (
      id: string,
      data: OpenFollowPickInput,
      params: RequestParams = {},
    ) =>
      this.request<TitleOpen, OpenFollowPickError>({
        path: `/api/titles/${id}/follow/open`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  sources = {
    /**
     * No description
     *
     * @tags Sources
     * @name GetHttpAddons
     * @request GET:/api/sources/http-addons/
     */
    getHttpAddons: (params: RequestParams = {}) =>
      this.request<HttpAddonList, GetHttpAddonsError>({
        path: `/api/sources/http-addons/`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostHttpAddon
     * @request POST:/api/sources/http-addons/
     */
    postHttpAddon: (data: CreateHttpAddonInput, params: RequestParams = {}) =>
      this.request<HttpAddon, PostHttpAddonError>({
        path: `/api/sources/http-addons/`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PreviewHttpAddon
     * @request POST:/api/sources/http-addons/preview
     */
    previewHttpAddon: (
      data: InspectHttpAddonInput,
      params: RequestParams = {},
    ) =>
      this.request<HttpAddonPreview, PreviewHttpAddonError>({
        path: `/api/sources/http-addons/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name TestHttpAddon
     * @request POST:/api/sources/http-addons/test
     */
    testHttpAddon: (data: TestHttpAddonInput, params: RequestParams = {}) =>
      this.request<HttpAddonCapabilities, TestHttpAddonError>({
        path: `/api/sources/http-addons/test`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PatchHttpAddon
     * @request PATCH:/api/sources/http-addons/{id}
     */
    patchHttpAddon: (
      id: string,
      data: UpdateHttpAddonInput,
      params: RequestParams = {},
    ) =>
      this.request<HttpAddon, PatchHttpAddonError>({
        path: `/api/sources/http-addons/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name DeleteHttpAddon
     * @request DELETE:/api/sources/http-addons/{id}
     */
    deleteHttpAddon: (id: string, params: RequestParams = {}) =>
      this.request<void, DeleteHttpAddonError>({
        path: `/api/sources/http-addons/${id}`,
        method: "DELETE",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name RecheckHttpAddon
     * @request POST:/api/sources/http-addons/{id}/check
     */
    recheckHttpAddon: (
      id: string,
      data: RecheckHttpAddonInput,
      params: RequestParams = {},
    ) =>
      this.request<HttpAddon, RecheckHttpAddonError>({
        path: `/api/sources/http-addons/${id}/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  indexerManagers = {
    /**
     * No description
     *
     * @tags Sources
     * @name GetIndexerManagers
     * @request GET:/api/indexer-managers
     */
    getIndexerManagers: (params: RequestParams = {}) =>
      this.request<IndexerManagerList, GetIndexerManagersError>({
        path: `/api/indexer-managers`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostIndexerManager
     * @request POST:/api/indexer-managers
     */
    postIndexerManager: (
      data: CreateIndexerManagerInput,
      params: RequestParams = {},
    ) =>
      this.request<IndexerManagerSyncResult, PostIndexerManagerError>({
        path: `/api/indexer-managers`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PatchIndexerManager
     * @request PATCH:/api/indexer-managers/{id}
     */
    patchIndexerManager: (
      id: string,
      data: UpdateIndexerManagerInput,
      params: RequestParams = {},
    ) =>
      this.request<IndexerManager, PatchIndexerManagerError>({
        path: `/api/indexer-managers/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name DeleteIndexerManager
     * @request DELETE:/api/indexer-managers/{id}
     */
    deleteIndexerManager: (
      id: string,
      query?: {
        /** @default "keep" */
        indexers?: "keep" | "delete";
      },
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteIndexerManagerError>({
        path: `/api/indexer-managers/${id}`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostIndexerManagerSync
     * @request POST:/api/indexer-managers/{id}/sync
     */
    postIndexerManagerSync: (id: string, params: RequestParams = {}) =>
      this.request<IndexerManagerSyncResult, PostIndexerManagerSyncError>({
        path: `/api/indexer-managers/${id}/sync`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  usenet = {
    /**
     * No description
     *
     * @tags Sources
     * @name GetUsenetConfig
     * @request GET:/api/usenet
     */
    getUsenetConfig: (params: RequestParams = {}) =>
      this.request<UsenetConfigView, GetUsenetConfigError>({
        path: `/api/usenet`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PutUsenetConfig
     * @request PUT:/api/usenet
     */
    putUsenetConfig: (data: ConfigureUsenetInput, params: RequestParams = {}) =>
      this.request<UsenetConfig, PutUsenetConfigError>({
        path: `/api/usenet`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostUsenetCheck
     * @request POST:/api/usenet/check
     */
    postUsenetCheck: (data: ConfigureUsenetInput, params: RequestParams = {}) =>
      this.request<UsenetCheck, PostUsenetCheckError>({
        path: `/api/usenet/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostUsenetAddress
     * @request POST:/api/usenet/address
     */
    postUsenetAddress: (
      data: PreviewUsenetAddressInput,
      params: RequestParams = {},
    ) =>
      this.request<UsenetAddress, PostUsenetAddressError>({
        path: `/api/usenet/address`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name GetUsenetJobs
     * @request GET:/api/usenet/jobs
     */
    getUsenetJobs: (params: RequestParams = {}) =>
      this.request<UsenetJobList, GetUsenetJobsError>({
        path: `/api/usenet/jobs`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostUsenetReconcile
     * @request POST:/api/usenet/jobs/{id}/reconcile
     */
    postUsenetReconcile: (id: string, params: RequestParams = {}) =>
      this.request<UsenetJob, PostUsenetReconcileError>({
        path: `/api/usenet/jobs/${id}/reconcile`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Sources
     * @name PostUsenetRelease
     * @request POST:/api/usenet/jobs/{id}/release
     */
    postUsenetRelease: (id: string, params: RequestParams = {}) =>
      this.request<UsenetJob, PostUsenetReleaseError>({
        path: `/api/usenet/jobs/${id}/release`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  mine = {
    /**
     * No description
     *
     * @tags Mine
     * @name GetMine
     * @request GET:/api/mine
     */
    getMine: (
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineResponse, GetMineError>({
        path: `/api/mine`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineItems
     * @request GET:/api/mine/items
     */
    getMineItems: (
      query: {
        section:
          | "continue"
          | "watchlist"
          | "favorites"
          | "ratings"
          | "collection"
          | "watched"
          | "dropped";
        /** @maxLength 100 */
        collection?: string;
        /** @default "added" */
        sort?: "added" | "rating";
        /** @default "all" */
        kind?: "all" | "movie" | "series";
        /** @default "any" */
        rating?: "any" | "rated" | "unrated" | "9-10" | "7-8" | "5-6" | "1-4";
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 40
         * @default 40
         */
        limit?: number;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineItems, GetMineItemsError>({
        path: `/api/mine/items`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineBootstrap
     * @request GET:/api/mine/v1/bootstrap
     */
    getMineBootstrap: (
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineBootstrap, GetMineBootstrapError>({
        path: `/api/mine/v1/bootstrap`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineSectionCounts
     * @request GET:/api/mine/v1/section-counts
     */
    getMineSectionCounts: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineSectionCounts, GetMineSectionCountsError>({
        path: `/api/mine/v1/section-counts`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PutMineStart
     * @request PUT:/api/mine/v1/start-section
     */
    putMineStart: (
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        start:
          | {
              kind: "section";
              section:
                | "continue"
                | "recommendations"
                | "schedule"
                | "overview"
                | "diary"
                | "watched"
                | "watchlist"
                | "favorites"
                | "ratings"
                | "dropped";
            }
          | {
              kind: "collection";
              /**
               * @minLength 1
               * @maxLength 100
               */
              collectionId: string;
            };
      },
      params: RequestParams = {},
    ) =>
      this.request<MineStartResponse, PutMineStartError>({
        path: `/api/mine/v1/start-section`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineDiary
     * @request GET:/api/mine/v1/diary
     */
    getMineDiary: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @default "all" */
        kind?: "all" | "movie" | "episode" | "series";
        /** @default "any" */
        rewatch?: "any" | "only";
        /** @default "any" */
        date?: "any" | "dated" | "unknown";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day?: string;
        /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
        month?: string;
        /** @pattern ^\d{4}$ */
        year?: string;
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        genre?: number;
        /** @pattern ^[A-Z]{2}$ */
        country?: string;
        /**
         * @minLength 1
         * @maxLength 200
         */
        search?: string;
        /**
         * @minLength 1
         * @maxLength 500
         */
        cursor?: string;
        /** @default "older" */
        direction?: "older" | "newer";
        /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
        anchorMonth?: string;
        /**
         * @min 1
         * @max 40
         * @default 40
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineDiaryPage, GetMineDiaryError>({
        path: `/api/mine/v1/diary`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PostMineDiary
     * @request POST:/api/mine/v1/diary
     */
    postMineDiary: (
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /**
         * @format uuid
         * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
         */
        requestId: string;
        target: {
          /**
           * @minLength 1
           * @maxLength 100
           */
          titleId: string;
          /**
           * @min 0
           * @max 9007199254740991
           */
          season: number;
          /**
           * @min 0
           * @max 9007199254740991
           */
          episode: number;
        };
        date:
          | {
              precision: "instant";
              /**
               * @format date-time
               * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
               */
              instant: string;
            }
          | {
              precision: "day";
              /**
               * @format date
               * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
               */
              day: string;
            }
          | {
              precision: "unknown";
            };
        rewatch?: boolean;
        /** @maxLength 10000 */
        note?: string | null;
        /** @maxLength 1000 */
        viewingContext?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineDiaryCreated, PostMineDiaryError>({
        path: `/api/mine/v1/diary`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineDiaryMonths
     * @request GET:/api/mine/v1/diary/months
     */
    getMineDiaryMonths: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @default "all" */
        kind?: "all" | "movie" | "episode" | "series";
        /** @default "any" */
        rewatch?: "any" | "only";
        /** @default "any" */
        date?: "any" | "dated" | "unknown";
        /**
         * @format date
         * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
         */
        day?: string;
        /** @pattern ^\d{4}-(?:0[1-9]|1[0-2])$ */
        month?: string;
        /** @pattern ^\d{4}$ */
        year?: string;
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        genre?: number;
        /** @pattern ^[A-Z]{2}$ */
        country?: string;
        /**
         * @minLength 1
         * @maxLength 200
         */
        search?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineDiaryMonths, GetMineDiaryMonthsError>({
        path: `/api/mine/v1/diary/months`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PatchMineDiaryEntry
     * @request PATCH:/api/mine/v1/diary/{entryId}
     */
    patchMineDiaryEntry: (
      entryId: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        date?:
          | {
              precision: "instant";
              /**
               * @format date-time
               * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z))$
               */
              instant: string;
            }
          | {
              precision: "day";
              /**
               * @format date
               * @pattern ^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))$
               */
              day: string;
            }
          | {
              precision: "unknown";
            };
        rewatch?: boolean;
        /** @maxLength 10000 */
        note?: string | null;
        /** @maxLength 1000 */
        viewingContext?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineDiaryEntry, PatchMineDiaryEntryError>({
        path: `/api/mine/v1/diary/${entryId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name DeleteMineDiaryEntry
     * @request DELETE:/api/mine/v1/diary/{entryId}
     */
    deleteMineDiaryEntry: (
      entryId: string,
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<null, DeleteMineDiaryEntryError>({
        path: `/api/mine/v1/diary/${entryId}`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineOverview
     * @request GET:/api/mine/v1/overview
     */
    getMineOverview: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        period?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineOverview, GetMineOverviewError>({
        path: `/api/mine/v1/overview`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineTitlePersonal
     * @request GET:/api/mine/v1/title/{titleId}
     */
    getMineTitlePersonal: (
      titleId: string,
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        season?: number;
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        episode?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineTitlePersonal, GetMineTitlePersonalError>({
        path: `/api/mine/v1/title/${titleId}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PatchMineTitlePersonal
     * @request PATCH:/api/mine/v1/title/{titleId}
     */
    patchMineTitlePersonal: (
      titleId: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @maxLength 10000 */
        note?: string | null;
        continuation?: "normal" | "paused" | "hidden";
        notInterested?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineTitlePersonal, PatchMineTitlePersonalError>({
        path: `/api/mine/v1/title/${titleId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PutMineSeen
     * @request PUT:/api/mine/v1/title/{titleId}/seen
     */
    putMineSeen: (
      titleId: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        season: number;
        /**
         * @min 0
         * @max 9007199254740991
         */
        episode: number;
        watched: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineTitlePersonal, PutMineSeenError>({
        path: `/api/mine/v1/title/${titleId}/seen`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PostMineCycle
     * @request POST:/api/mine/v1/title/{titleId}/cycles
     */
    postMineCycle: (
      titleId: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /**
         * @format uuid
         * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
         */
        requestId: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        season: number;
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        episode: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MineCycle, PostMineCycleError>({
        path: `/api/mine/v1/title/${titleId}/cycles`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PatchMineCycle
     * @request PATCH:/api/mine/v1/cycles/{cycleId}
     */
    patchMineCycle: (
      cycleId: string,
      data: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        action: "pause" | "resume" | "end";
      },
      params: RequestParams = {},
    ) =>
      this.request<MineCycle, PatchMineCycleError>({
        path: `/api/mine/v1/cycles/${cycleId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMinePersonalContinue
     * @request GET:/api/mine/v1/continue
     */
    getMinePersonalContinue: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @default "added" */
        sort?: "added" | "rating";
        /** @default "all" */
        kind?: "all" | "movie" | "series";
        /** @default "any" */
        rating?: "any" | "rated" | "unrated" | "9-10" | "7-8" | "5-6" | "1-4";
        /** @default "normal" */
        state?: "normal" | "paused" | "hidden";
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 40
         * @default 40
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MinePersonalContinue, GetMinePersonalContinueError>({
        path: `/api/mine/v1/continue`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMinePersonalWatched
     * @request GET:/api/mine/v1/watched
     */
    getMinePersonalWatched: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @default "added" */
        sort?: "added" | "rating";
        /** @default "all" */
        kind?: "all" | "movie" | "series";
        /** @default "any" */
        rating?: "any" | "rated" | "unrated" | "9-10" | "7-8" | "5-6" | "1-4";
        /** @default "watched" */
        source?: "watched" | "ratingsAndFavorites" | "earlierMarks";
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        genre?: number;
        /** @pattern ^[A-Z]{2}$ */
        country?: string;
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 40
         * @default 40
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MinePersonalWatched, GetMinePersonalWatchedError>({
        path: `/api/mine/v1/watched`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineRecommendations
     * @request GET:/api/mine/v1/recommendations
     */
    getMineRecommendations: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /** @default "both" */
        source?: "both" | "watchlist" | "new";
        /** @default "all" */
        kind?: "all" | "movie" | "series";
        /** @default "any" */
        maxMinutes?: "90" | "120" | "150" | "any";
        /**
         * @min 0
         * @exclusiveMin true
         * @max 9007199254740991
         */
        genre?: number;
        /** @default "visible" */
        refresh?: "visible" | "poll";
      },
      params: RequestParams = {},
    ) =>
      this.request<MineRecommendations, GetMineRecommendationsError>({
        path: `/api/mine/v1/recommendations`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetMineRecommendationExclusions
     * @request GET:/api/mine/v1/recommendation-exclusions
     */
    getMineRecommendationExclusions: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 40
         * @default 40
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        MineRecommendationExclusions,
        GetMineRecommendationExclusionsError
      >({
        path: `/api/mine/v1/recommendation-exclusions`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetSharedWatchlistProfiles
     * @request GET:/api/mine/shared-watchlist/profiles
     */
    getSharedWatchlistProfiles: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<SharedWatchlistProfiles, GetSharedWatchlistProfilesError>({
        path: `/api/mine/shared-watchlist/profiles`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetSharedWatchlist
     * @request GET:/api/mine/shared-watchlist/{partnerId}
     */
    getSharedWatchlist: (
      partnerId: string,
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<SharedWatchlist, GetSharedWatchlistError>({
        path: `/api/mine/shared-watchlist/${partnerId}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name GetSharedWatchlistAccess
     * @request GET:/api/mine/shared-watchlist/{partnerId}/access
     */
    getSharedWatchlistAccess: (
      partnerId: string,
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<SharedWatchlistAccess, GetSharedWatchlistAccessError>({
        path: `/api/mine/shared-watchlist/${partnerId}/access`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name PutSharedWatchlistPermission
     * @request PUT:/api/mine/shared-watchlist/{partnerId}/permission
     */
    putSharedWatchlistPermission: (
      partnerId: string,
      data: SharedWatchlistGrantInput,
      params: RequestParams = {},
    ) =>
      this.request<null, PutSharedWatchlistPermissionError>({
        path: `/api/mine/shared-watchlist/${partnerId}/permission`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Mine
     * @name DeleteSharedWatchlistPermission
     * @request DELETE:/api/mine/shared-watchlist/{partnerId}/permission
     */
    deleteSharedWatchlistPermission: (
      partnerId: string,
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        expectedProfileId: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<null, DeleteSharedWatchlistPermissionError>({
        path: `/api/mine/shared-watchlist/${partnerId}/permission`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),
  };
  collections = {
    /**
     * No description
     *
     * @tags Collections
     * @name GetCollections
     * @request GET:/api/collections
     */
    getCollections: (params: RequestParams = {}) =>
      this.request<CollectionList, GetCollectionsError>({
        path: `/api/collections`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name PostCollection
     * @request POST:/api/collections
     */
    postCollection: (data: CreateCollectionInput, params: RequestParams = {}) =>
      this.request<Collection, PostCollectionError>({
        path: `/api/collections`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name PatchCollection
     * @request PATCH:/api/collections/{id}
     */
    patchCollection: (
      id: string,
      data: UpdateCollectionInput,
      params: RequestParams = {},
    ) =>
      this.request<Collection, PatchCollectionError>({
        path: `/api/collections/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name DeleteCollection
     * @request DELETE:/api/collections/{id}
     */
    deleteCollection: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteCollectionError>({
        path: `/api/collections/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name GetCollectionTitles
     * @request GET:/api/collections/{id}/titles
     */
    getCollectionTitles: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CollectionTitles, GetCollectionTitlesError>({
        path: `/api/collections/${id}/titles`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name PutCollectionTitle
     * @request PUT:/api/collections/{id}/titles/{titleId}
     */
    putCollectionTitle: (
      id: string,
      titleId: string,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PutCollectionTitleError>({
        path: `/api/collections/${id}/titles/${titleId}`,
        method: "PUT",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name DeleteCollectionTitle
     * @request DELETE:/api/collections/{id}/titles/{titleId}
     */
    deleteCollectionTitle: (
      id: string,
      titleId: string,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteCollectionTitleError>({
        path: `/api/collections/${id}/titles/${titleId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Collections
     * @name DeleteAdminCollectionTitle
     * @request DELETE:/api/collections/admin/{id}/titles/{titleId}
     */
    deleteAdminCollectionTitle: (
      id: string,
      titleId: string,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteAdminCollectionTitleError>({
        path: `/api/collections/admin/${id}/titles/${titleId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),
  };
  torrents = {
    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrents
     * @request GET:/api/torrents
     */
    getTorrents: (params: RequestParams = {}) =>
      this.request<TorrentList, GetTorrentsError>({
        path: `/api/torrents`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrent
     * @request POST:/api/torrents
     */
    postTorrent: (data: CreateTorrentInput, params: RequestParams = {}) =>
      this.request<Torrent, PostTorrentError>({
        path: `/api/torrents`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentUpdate
     * @request POST:/api/torrents/{id}/updates
     */
    postTorrentUpdate: (
      id: string,
      data: CreateTorrentInput,
      params: RequestParams = {},
    ) =>
      this.request<TorrentUpdate, PostTorrentUpdateError>({
        path: `/api/torrents/${id}/updates`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrentUpdates
     * @request GET:/api/torrents/{id}/updates
     */
    getTorrentUpdates: (id: string, params: RequestParams = {}) =>
      this.request<TorrentUpdateList, GetTorrentUpdatesError>({
        path: `/api/torrents/${id}/updates`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrentUpdate
     * @request GET:/api/torrents/{id}/updates/{updateId}
     */
    getTorrentUpdate: (
      id: string,
      updateId: string,
      params: RequestParams = {},
    ) =>
      this.request<TorrentUpdate, GetTorrentUpdateError>({
        path: `/api/torrents/${id}/updates/${updateId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name DeleteTorrentUpdate
     * @request DELETE:/api/torrents/{id}/updates/{updateId}
     */
    deleteTorrentUpdate: (
      id: string,
      updateId: string,
      params: RequestParams = {},
    ) =>
      this.request<TorrentUpdate, DeleteTorrentUpdateError>({
        path: `/api/torrents/${id}/updates/${updateId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentUpdateConfirm
     * @request POST:/api/torrents/{id}/updates/{updateId}/confirm
     */
    postTorrentUpdateConfirm: (
      id: string,
      updateId: string,
      data: ConfirmTorrentUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<TorrentUpdate, PostTorrentUpdateConfirmError>({
        path: `/api/torrents/${id}/updates/${updateId}/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrent
     * @request GET:/api/torrents/{id}
     */
    getTorrent: (id: string, params: RequestParams = {}) =>
      this.request<Torrent, GetTorrentError>({
        path: `/api/torrents/${id}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name DeleteTorrent
     * @request DELETE:/api/torrents/{id}
     */
    deleteTorrent: (
      id: string,
      query?: {
        files?: "keep" | "delete";
        confirmObligation?: "true";
      },
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteTorrentError>({
        path: `/api/torrents/${id}`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrentDeletePreview
     * @request GET:/api/torrents/{id}/delete-preview
     */
    getTorrentDeletePreview: (id: string, params: RequestParams = {}) =>
      this.request<TorrentDeletePreview, GetTorrentDeletePreviewError>({
        path: `/api/torrents/${id}/delete-preview`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentRetry
     * @request POST:/api/torrents/{id}/retry
     */
    postTorrentRetry: (id: string, params: RequestParams = {}) =>
      this.request<Torrent, PostTorrentRetryError>({
        path: `/api/torrents/${id}/retry`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentDownload
     * @request POST:/api/torrents/{id}/download
     */
    postTorrentDownload: (
      id: string,
      data: DownloadTorrentInput,
      params: RequestParams = {},
    ) =>
      this.request<Torrent, PostTorrentDownloadError>({
        path: `/api/torrents/${id}/download`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PutTorrentPriority
     * @request PUT:/api/torrents/{id}/priority
     */
    putTorrentPriority: (
      id: string,
      data: UpdateTorrentPriorityInput,
      params: RequestParams = {},
    ) =>
      this.request<Torrent, PutTorrentPriorityError>({
        path: `/api/torrents/${id}/priority`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentPause
     * @request POST:/api/torrents/{id}/pause
     */
    postTorrentPause: (id: string, params: RequestParams = {}) =>
      this.request<Torrent, PostTorrentPauseError>({
        path: `/api/torrents/${id}/pause`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTorrentResume
     * @request POST:/api/torrents/{id}/resume
     */
    postTorrentResume: (id: string, params: RequestParams = {}) =>
      this.request<Torrent, PostTorrentResumeError>({
        path: `/api/torrents/${id}/resume`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PutTorrentRetention
     * @request PUT:/api/torrents/{id}/retention
     */
    putTorrentRetention: (
      id: string,
      data: UpdateRetentionInput,
      params: RequestParams = {},
    ) =>
      this.request<Torrent, PutTorrentRetentionError>({
        path: `/api/torrents/${id}/retention`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PutTorrentSeeding
     * @request PUT:/api/torrents/{id}/seeding
     */
    putTorrentSeeding: (
      id: string,
      data: UpdateTorrentSeedingInput,
      params: RequestParams = {},
    ) =>
      this.request<Torrent, PutTorrentSeedingError>({
        path: `/api/torrents/${id}/seeding`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PutTorrentTitle
     * @request PUT:/api/torrents/{id}/title
     */
    putTorrentTitle: (
      id: string,
      data: UpdateTorrentTitleInput,
      params: RequestParams = {},
    ) =>
      this.request<Torrent, PutTorrentTitleError>({
        path: `/api/torrents/${id}/title`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name DeleteTorrentLibrary
     * @request DELETE:/api/torrents/{id}/library
     */
    deleteTorrentLibrary: (id: string, params: RequestParams = {}) =>
      this.request<Torrent, DeleteTorrentLibraryError>({
        path: `/api/torrents/${id}/library`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTorrentStats
     * @request GET:/api/torrents/{id}/stats
     */
    getTorrentStats: (
      id: string,
      query: {
        /**
         * @maxLength 32
         * @pattern ^\d+(?:\.\d+)?$
         */
        time?: string;
        /** @pattern ^\d{1,5}$ */
        fileIndex: string;
        /** @pattern ^\d{1,16}$ */
        offset?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<TorrentStats, GetTorrentStatsError>({
        path: `/api/torrents/${id}/stats`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name GetTitleCleanupTitles
     * @request GET:/api/torrents/cleanup/titles
     */
    getTitleCleanupTitles: (params: RequestParams = {}) =>
      this.request<TitleCleanupTitles, GetTitleCleanupTitlesError>({
        path: `/api/torrents/cleanup/titles`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTitleCleanupPreview
     * @request POST:/api/torrents/cleanup/preview
     */
    postTitleCleanupPreview: (
      data: {
        /**
         * @maxItems 50
         * @minItems 1
         */
        titleIds: string[];
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleCleanupPreview, PostTitleCleanupPreviewError>({
        path: `/api/torrents/cleanup/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Torrents
     * @name PostTitleCleanupExecute
     * @request POST:/api/torrents/cleanup/execute
     */
    postTitleCleanupExecute: (
      data: {
        /**
         * @maxItems 50
         * @minItems 1
         */
        items: {
          /** @pattern ^tmdb:(movie|tv):[1-9]\d{0,14}$ */
          id: string;
          /** @pattern ^[a-f0-9]{64}$ */
          fingerprint: string;
        }[];
      },
      params: RequestParams = {},
    ) =>
      this.request<TitleCleanupResult, PostTitleCleanupExecuteError>({
        path: `/api/torrents/cleanup/execute`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  libraryMaintenance = {
    /**
     * No description
     *
     * @tags Library maintenance
     * @name GetDefaultMaintenanceRule
     * @request GET:/api/library-maintenance/default
     */
    getDefaultMaintenanceRule: (params: RequestParams = {}) =>
      this.request<MaintenanceConfig, GetDefaultMaintenanceRuleError>({
        path: `/api/library-maintenance/default`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name SaveDefaultMaintenanceRule
     * @request PATCH:/api/library-maintenance/default
     */
    saveDefaultMaintenanceRule: (
      data: MaintenanceSaveInput,
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceConfig, SaveDefaultMaintenanceRuleError>({
        path: `/api/library-maintenance/default`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name PreviewDefaultMaintenanceRule
     * @request POST:/api/library-maintenance/default/preview
     */
    previewDefaultMaintenanceRule: (
      data: MaintenanceRuleOptionsInput,
      params: RequestParams = {},
    ) =>
      this.request<
        MaintenanceDefaultPreview,
        PreviewDefaultMaintenanceRuleError
      >({
        path: `/api/library-maintenance/default/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name PreviewInheritedMaintenanceRule
     * @request POST:/api/library-maintenance/titles/{titleId}/inherit/preview
     */
    previewInheritedMaintenanceRule: (
      titleId: string,
      params: RequestParams = {},
    ) =>
      this.request<MaintenancePreview, PreviewInheritedMaintenanceRuleError>({
        path: `/api/library-maintenance/titles/${titleId}/inherit/preview`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name InheritMaintenanceRule
     * @request POST:/api/library-maintenance/titles/{titleId}/inherit
     */
    inheritMaintenanceRule: (
      titleId: string,
      data: {
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        expectedRevision: number;
        /**
         * @min -9007199254740991
         * @max 9007199254740991
         */
        defaultRevision: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceConfig, InheritMaintenanceRuleError>({
        path: `/api/library-maintenance/titles/${titleId}/inherit`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name GetLibraryMaintenanceConfig
     * @request GET:/api/library-maintenance/titles/{titleId}
     */
    getLibraryMaintenanceConfig: (
      titleId: string,
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceConfig, GetLibraryMaintenanceConfigError>({
        path: `/api/library-maintenance/titles/${titleId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name SaveLibraryMaintenanceConfig
     * @request PATCH:/api/library-maintenance/titles/{titleId}
     */
    saveLibraryMaintenanceConfig: (
      titleId: string,
      data: MaintenanceSaveInput,
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceConfig, SaveLibraryMaintenanceConfigError>({
        path: `/api/library-maintenance/titles/${titleId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name PreviewLibraryMaintenance
     * @request POST:/api/library-maintenance/titles/{titleId}/preview
     */
    previewLibraryMaintenance: (
      titleId: string,
      data: MaintenanceRuleOptionsInput,
      params: RequestParams = {},
    ) =>
      this.request<MaintenancePreview, PreviewLibraryMaintenanceError>({
        path: `/api/library-maintenance/titles/${titleId}/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name ProtectLibraryMaintenanceGroup
     * @request PATCH:/api/library-maintenance/groups/{id}/protection
     */
    protectLibraryMaintenanceGroup: (
      id: string,
      data: MaintenanceProtectionInput,
      params: RequestParams = {},
    ) =>
      this.request<
        {
          id: string;
          /**
           * @min -9007199254740991
           * @max 9007199254740991
           */
          revision: number;
        },
        ProtectLibraryMaintenanceGroupError
      >({
        path: `/api/library-maintenance/groups/${id}/protection`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name UnsuppressLibraryMaintenance
     * @request POST:/api/library-maintenance/titles/{titleId}/unsuppress
     */
    unsuppressLibraryMaintenance: (
      titleId: string,
      data: MaintenanceUnsuppressInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, UnsuppressLibraryMaintenanceError>({
        path: `/api/library-maintenance/titles/${titleId}/unsuppress`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name GetLibraryMaintenanceStatus
     * @request GET:/api/library-maintenance/status
     */
    getLibraryMaintenanceStatus: (params: RequestParams = {}) =>
      this.request<MaintenanceStatus, GetLibraryMaintenanceStatusError>({
        path: `/api/library-maintenance/status`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name SetLibraryMaintenanceExecution
     * @request PATCH:/api/library-maintenance/execution
     */
    setLibraryMaintenanceExecution: (
      data: MaintenanceExecutionInput,
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceStatus, SetLibraryMaintenanceExecutionError>({
        path: `/api/library-maintenance/execution`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name RetryLibraryMaintenanceOperation
     * @request POST:/api/library-maintenance/operations/{id}/retry
     */
    retryLibraryMaintenanceOperation: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<MaintenanceStatus, RetryLibraryMaintenanceOperationError>({
        path: `/api/library-maintenance/operations/${id}/retry`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name AcknowledgeLibraryMaintenanceRestore
     * @request POST:/api/library-maintenance/restore/acknowledge
     */
    acknowledgeLibraryMaintenanceRestore: (params: RequestParams = {}) =>
      this.request<
        MaintenanceStatus,
        AcknowledgeLibraryMaintenanceRestoreError
      >({
        path: `/api/library-maintenance/restore/acknowledge`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library maintenance
     * @name CancelLibraryMaintenanceExternalFence
     * @request POST:/api/library-maintenance/external-fences/{id}/cancel
     */
    cancelLibraryMaintenanceExternalFence: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        MaintenanceStatus,
        CancelLibraryMaintenanceExternalFenceError
      >({
        path: `/api/library-maintenance/external-fences/${id}/cancel`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  library = {
    /**
     * No description
     *
     * @tags Library
     * @name GetHomeVideo
     * @request GET:/api/library/home
     */
    getHomeVideo: (params: RequestParams = {}) =>
      this.request<HomeVideoSection, GetHomeVideoError>({
        path: `/api/library/home`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Library
     * @name GetHomeVideos
     * @request GET:/api/library/home/videos
     */
    getHomeVideos: (
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        libraryId?: string;
        /** @maxLength 4096 */
        album?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<HomeVideoList, GetHomeVideosError>({
        path: `/api/library/home/videos`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  libraries = {
    /**
     * No description
     *
     * @tags Libraries
     * @name GetLibraries
     * @request GET:/api/libraries
     */
    getLibraries: (params: RequestParams = {}) =>
      this.request<LibraryList, GetLibrariesError>({
        path: `/api/libraries`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PostLibrary
     * @request POST:/api/libraries
     */
    postLibrary: (data: CreateLibraryInput, params: RequestParams = {}) =>
      this.request<Library, PostLibraryError>({
        path: `/api/libraries`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PatchLibrary
     * @request PATCH:/api/libraries/{id}
     */
    patchLibrary: (
      id: string,
      data: UpdateLibraryInput,
      params: RequestParams = {},
    ) =>
      this.request<Library, PatchLibraryError>({
        path: `/api/libraries/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name DeleteLibrary
     * @request DELETE:/api/libraries/{id}
     */
    deleteLibrary: (id: string, params: RequestParams = {}) =>
      this.request<null, DeleteLibraryError>({
        path: `/api/libraries/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PostLibraryFolder
     * @request POST:/api/libraries/{id}/folders
     */
    postLibraryFolder: (
      id: string,
      data: AddLibraryFolderInput,
      params: RequestParams = {},
    ) =>
      this.request<Library, PostLibraryFolderError>({
        path: `/api/libraries/${id}/folders`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name DeleteLibraryFolder
     * @request DELETE:/api/libraries/folders/{folderId}
     */
    deleteLibraryFolder: (folderId: string, params: RequestParams = {}) =>
      this.request<null, DeleteLibraryFolderError>({
        path: `/api/libraries/folders/${folderId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PostLibraryFolderScan
     * @request POST:/api/libraries/folders/{folderId}/scan
     */
    postLibraryFolderScan: (folderId: string, params: RequestParams = {}) =>
      this.request<null, PostLibraryFolderScanError>({
        path: `/api/libraries/folders/${folderId}/scan`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name GetLibraryUnmatched
     * @request GET:/api/libraries/unmatched
     */
    getLibraryUnmatched: (params: RequestParams = {}) =>
      this.request<UnmatchedGroupList, GetLibraryUnmatchedError>({
        path: `/api/libraries/unmatched`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PutLibraryGroupTitle
     * @request PUT:/api/libraries/groups/title
     */
    putLibraryGroupTitle: (
      data: SetGroupTitleInput,
      params: RequestParams = {},
    ) =>
      this.request<null, PutLibraryGroupTitleError>({
        path: `/api/libraries/groups/title`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name GetLibraryGroupPreview
     * @request GET:/api/libraries/groups/preview
     */
    getLibraryGroupPreview: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        folderId: string;
        /**
         * @minLength 1
         * @maxLength 4096
         */
        group: string;
        /** @pattern ^tmdb:(?:movie|tv):\d{1,10}$ */
        titleId: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GroupPreview, GetLibraryGroupPreviewError>({
        path: `/api/libraries/groups/preview`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name GetLibraryFiles
     * @request GET:/api/libraries/{id}/files
     */
    getLibraryFiles: (
      id: string,
      query?: {
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 200
         * @default 50
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<LibraryFileList, GetLibraryFilesError>({
        path: `/api/libraries/${id}/files`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Libraries
     * @name PatchLibraryFile
     * @request PATCH:/api/libraries/files/{fileId}
     */
    patchLibraryFile: (
      fileId: string,
      data: UpdateLibraryFileInput,
      params: RequestParams = {},
    ) =>
      this.request<null, PatchLibraryFileError>({
        path: `/api/libraries/files/${fileId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  storage = {
    /**
     * No description
     *
     * @tags Storage
     * @name GetStorage
     * @request GET:/api/storage
     */
    getStorage: (params: RequestParams = {}) =>
      this.request<StorageOverview, GetStorageError>({
        path: `/api/storage`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PutStoragePolicy
     * @request PUT:/api/storage/policy
     */
    putStoragePolicy: (
      data: UpdateStoragePolicyInput,
      params: RequestParams = {},
    ) =>
      this.request<StorageOverview, PutStoragePolicyError>({
        path: `/api/storage/policy`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name GetStorageBrowse
     * @request GET:/api/storage/browse
     */
    getStorageBrowse: (
      query?: {
        /** @maxLength 4096 */
        path?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<FolderBrowse, GetStorageBrowseError>({
        path: `/api/storage/browse`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PostStorageCheck
     * @request POST:/api/storage/check
     */
    postStorageCheck: (
      data: StoragePathCheckBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<StoragePathCheck, PostStorageCheckError>({
        path: `/api/storage/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PutStoragePath
     * @request PUT:/api/storage/paths
     */
    putStoragePath: (
      data: UpdateStoragePathInput,
      params: RequestParams = {},
    ) =>
      this.request<StorageOverview, PutStoragePathError>({
        path: `/api/storage/paths`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PostStorageMove
     * @request POST:/api/storage/move
     */
    postStorageMove: (
      data: StartStorageMoveInput,
      params: RequestParams = {},
    ) =>
      this.request<StorageOverview, PostStorageMoveError>({
        path: `/api/storage/move`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PostStorageMoveCancel
     * @request POST:/api/storage/move/cancel
     */
    postStorageMoveCancel: (params: RequestParams = {}) =>
      this.request<StorageOverview, PostStorageMoveCancelError>({
        path: `/api/storage/move/cancel`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name GetLibraryNotify
     * @request GET:/api/storage/media-servers
     */
    getLibraryNotify: (params: RequestParams = {}) =>
      this.request<LibraryNotifyView, GetLibraryNotifyError>({
        path: `/api/storage/media-servers`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PostLibraryNotifyAddress
     * @request POST:/api/storage/media-servers/address
     */
    postLibraryNotifyAddress: (
      data: PreviewLibraryNotifyAddressInput,
      params: RequestParams = {},
    ) =>
      this.request<LibraryNotifyAddress, PostLibraryNotifyAddressError>({
        path: `/api/storage/media-servers/address`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PostLibraryNotifyCheck
     * @request POST:/api/storage/media-servers/check
     */
    postLibraryNotifyCheck: (
      data: CheckLibraryNotifyInput,
      params: RequestParams = {},
    ) =>
      this.request<LibraryNotifyCheck, PostLibraryNotifyCheckError>({
        path: `/api/storage/media-servers/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name PutLibraryNotify
     * @request PUT:/api/storage/media-servers/{provider}
     */
    putLibraryNotify: (
      provider: "plex" | "jellyfin",
      data: LibraryNotifyUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<LibraryNotifyConnection, PutLibraryNotifyError>({
        path: `/api/storage/media-servers/${provider}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Storage
     * @name DeleteLibraryNotify
     * @request DELETE:/api/storage/media-servers/{provider}
     */
    deleteLibraryNotify: (
      provider: "plex" | "jellyfin",
      params: RequestParams = {},
    ) =>
      this.request<void, DeleteLibraryNotifyError>({
        path: `/api/storage/media-servers/${provider}`,
        method: "DELETE",
        ...params,
      }),
  };
  backups = {
    /**
     * No description
     *
     * @tags Backups
     * @name GetBackups
     * @request GET:/api/backups
     */
    getBackups: (params: RequestParams = {}) =>
      this.request<BackupStatus, GetBackupsError>({
        path: `/api/backups`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name PostBackup
     * @request POST:/api/backups
     */
    postBackup: (params: RequestParams = {}) =>
      this.request<BackupStatus, PostBackupError>({
        path: `/api/backups`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name PutBackupSettings
     * @request PUT:/api/backups/settings
     */
    putBackupSettings: (
      data: UpdateBackupSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<BackupStatus, PutBackupSettingsError>({
        path: `/api/backups/settings`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name PutBackupEncryption
     * @request PUT:/api/backups/encryption
     */
    putBackupEncryption: (
      data: UpdateBackupEncryptionInput,
      params: RequestParams = {},
    ) =>
      this.request<BackupStatus, PutBackupEncryptionError>({
        path: `/api/backups/encryption`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name PostBackupDirCheck
     * @request POST:/api/backups/check
     */
    postBackupDirCheck: (
      data: BackupDirCheckBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<BackupDirCheck, PostBackupDirCheckError>({
        path: `/api/backups/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name GetBackupRestore
     * @request GET:/api/backups/restore
     */
    getBackupRestore: (params: RequestParams = {}) =>
      this.request<RestoreStateResponse, GetBackupRestoreError>({
        path: `/api/backups/restore`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name DeleteBackupRestore
     * @request DELETE:/api/backups/restore
     */
    deleteBackupRestore: (params: RequestParams = {}) =>
      this.request<null, DeleteBackupRestoreError>({
        path: `/api/backups/restore`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name DeleteBackup
     * @request DELETE:/api/backups/{name}
     */
    deleteBackup: (name: string, params: RequestParams = {}) =>
      this.request<null, DeleteBackupError>({
        path: `/api/backups/${name}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Backups
     * @name PostBackupRestore
     * @request POST:/api/backups/{name}/restore
     */
    postBackupRestore: (
      name: string,
      data: RestoreBackupBodyInput | null,
      params: RequestParams = {},
    ) =>
      this.request<RestoreResponse, PostBackupRestoreError>({
        path: `/api/backups/${name}/restore`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  transfer = {
    /**
     * No description
     *
     * @tags Transfer
     * @name PostTransferExport
     * @request POST:/api/transfer/export
     */
    postTransferExport: (data: CreateExportInput, params: RequestParams = {}) =>
      this.request<ExportFile, PostTransferExportError>({
        path: `/api/transfer/export`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name PostTransferImportPreview
     * @request POST:/api/transfer/import/preview
     */
    postTransferImportPreview: (
      data: PreviewServerImportInput,
      params: RequestParams = {},
    ) =>
      this.request<ServerImportPreview, PostTransferImportPreviewError>({
        path: `/api/transfer/import/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name PostTransferImportApply
     * @request POST:/api/transfer/import/apply
     */
    postTransferImportApply: (
      data: ApplyServerImportInput,
      params: RequestParams = {},
    ) =>
      this.request<ServerImportResult, PostTransferImportApplyError>({
        path: `/api/transfer/import/apply`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name PostArrConnection
     * @request POST:/api/transfer/arr/connection
     */
    postArrConnection: (data: ArrConnectionInput, params: RequestParams = {}) =>
      this.request<ArrConnectionResult, PostArrConnectionError>({
        path: `/api/transfer/arr/connection`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name PostArrPreview
     * @request POST:/api/transfer/arr/preview
     */
    postArrPreview: (data: ArrPreviewInput, params: RequestParams = {}) =>
      this.request<ArrPreviewStarted, PostArrPreviewError>({
        path: `/api/transfer/arr/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name GetArrPreview
     * @request GET:/api/transfer/arr/preview/{id}
     */
    getArrPreview: (id: string, params: RequestParams = {}) =>
      this.request<ArrPreviewStatus, GetArrPreviewError>({
        path: `/api/transfer/arr/preview/${id}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name DeleteArrPreview
     * @request DELETE:/api/transfer/arr/preview/{id}
     */
    deleteArrPreview: (id: string, params: RequestParams = {}) =>
      this.request<void, DeleteArrPreviewError>({
        path: `/api/transfer/arr/preview/${id}`,
        method: "DELETE",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name PostArrApply
     * @request POST:/api/transfer/arr/apply
     */
    postArrApply: (data: ArrApplyInput, params: RequestParams = {}) =>
      this.request<ArrApplyResult, PostArrApplyError>({
        path: `/api/transfer/arr/apply`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  net = {
    /**
     * No description
     *
     * @tags Network
     * @name GetNetRoutes
     * @request GET:/api/net/routes
     */
    getNetRoutes: (params: RequestParams = {}) =>
      this.request<NetRouteList, GetNetRoutesError>({
        path: `/api/net/routes`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name PostNetRoute
     * @request POST:/api/net/routes
     */
    postNetRoute: (data: CreateNetRouteInput, params: RequestParams = {}) =>
      this.request<NetRoute, PostNetRouteError>({
        path: `/api/net/routes`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name PatchNetRoute
     * @request PATCH:/api/net/routes/{id}
     */
    patchNetRoute: (
      id: string,
      data: UpdateNetRouteInput,
      params: RequestParams = {},
    ) =>
      this.request<NetRoute, PatchNetRouteError>({
        path: `/api/net/routes/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name DeleteNetRoute
     * @request DELETE:/api/net/routes/{id}
     */
    deleteNetRoute: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteNetRouteError>({
        path: `/api/net/routes/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name PutNetRouteOrder
     * @request PUT:/api/net/routes/order
     */
    putNetRouteOrder: (data: NetRouteOrderInput, params: RequestParams = {}) =>
      this.request<NetRouteList, PutNetRouteOrderError>({
        path: `/api/net/routes/order`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name GetNetDnsProviders
     * @request GET:/api/net/dns-providers
     */
    getNetDnsProviders: (params: RequestParams = {}) =>
      this.request<DnsProviderList, GetNetDnsProvidersError>({
        path: `/api/net/dns-providers`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name GetNetCheck
     * @request GET:/api/net/check
     */
    getNetCheck: (params: RequestParams = {}) =>
      this.request<NetCheckState, GetNetCheckError>({
        path: `/api/net/check`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Network
     * @name PostNetCheck
     * @request POST:/api/net/check
     */
    postNetCheck: (data: StartNetCheckInput, params: RequestParams = {}) =>
      this.request<NetCheckState, PostNetCheckError>({
        path: `/api/net/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  speedtest = {
    /**
     * No description
     *
     * @tags Speedtest
     * @name PostLocalSpeedtest
     * @request POST:/api/speedtest/local
     */
    postLocalSpeedtest: (
      data: SpeedtestStartInput,
      params: RequestParams = {},
    ) =>
      this.request<LocalSpeedtest, PostLocalSpeedtestError>({
        path: `/api/speedtest/local`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name GetLocalSpeedtestLatency
     * @request GET:/api/speedtest/local/{id}/latency
     */
    getLocalSpeedtestLatency: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, GetLocalSpeedtestLatencyError>({
        path: `/api/speedtest/local/${id}/latency`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name GetLocalSpeedtestDownload
     * @request GET:/api/speedtest/local/{id}/download
     */
    getLocalSpeedtestDownload: (
      id: string,
      query: {
        /**
         * @min 1
         * @max 67108864
         */
        bytes: number;
        /**
         * @min 0
         * @max 4095
         */
        seq: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<Blob, GetLocalSpeedtestDownloadError>({
        path: `/api/speedtest/local/${id}/download`,
        method: "GET",
        query: query,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name DeleteLocalSpeedtest
     * @request DELETE:/api/speedtest/local/{id}
     */
    deleteLocalSpeedtest: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteLocalSpeedtestError>({
        path: `/api/speedtest/local/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name PostInternetSpeedtest
     * @request POST:/api/speedtest/internet
     */
    postInternetSpeedtest: (
      data: SpeedtestStartInput,
      params: RequestParams = {},
    ) =>
      this.request<InternetSpeedtest, PostInternetSpeedtestError>({
        path: `/api/speedtest/internet`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name GetInternetSpeedtest
     * @request GET:/api/speedtest/internet/{id}
     */
    getInternetSpeedtest: (id: string, params: RequestParams = {}) =>
      this.request<InternetSpeedtest, GetInternetSpeedtestError>({
        path: `/api/speedtest/internet/${id}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name DeleteInternetSpeedtest
     * @request DELETE:/api/speedtest/internet/{id}
     */
    deleteInternetSpeedtest: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteInternetSpeedtestError>({
        path: `/api/speedtest/internet/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Speedtest
     * @name PostInternetSpeedtestHeartbeat
     * @request POST:/api/speedtest/internet/{id}/heartbeat
     */
    postInternetSpeedtestHeartbeat: (
      id: string,
      data: SpeedtestStartInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PostInternetSpeedtestHeartbeatError>({
        path: `/api/speedtest/internet/${id}/heartbeat`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  settings = {
    /**
     * No description
     *
     * @tags Settings
     * @name GetSourceSettings
     * @request GET:/api/settings/sources
     */
    getSourceSettings: (params: RequestParams = {}) =>
      this.request<SourceSettings, GetSourceSettingsError>({
        path: `/api/settings/sources`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutSourceSettings
     * @request PUT:/api/settings/sources
     */
    putSourceSettings: (
      data: UpdateSourceSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<SourceSettings, PutSourceSettingsError>({
        path: `/api/settings/sources`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostSourcePreset
     * @request POST:/api/settings/sources/presets
     */
    postSourcePreset: (
      data: CreateSourcePresetInput,
      params: RequestParams = {},
    ) =>
      this.request<SourceSettings, PostSourcePresetError>({
        path: `/api/settings/sources/presets`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PatchSourcePreset
     * @request PATCH:/api/settings/sources/presets/{presetId}
     */
    patchSourcePreset: (
      presetId: string,
      data: UpdateSourcePresetInput,
      params: RequestParams = {},
    ) =>
      this.request<SourceSettings, PatchSourcePresetError>({
        path: `/api/settings/sources/presets/${presetId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name DeleteSourcePreset
     * @request DELETE:/api/settings/sources/presets/{presetId}
     */
    deleteSourcePreset: (presetId: string, params: RequestParams = {}) =>
      this.request<SourceSettings, DeleteSourcePresetError>({
        path: `/api/settings/sources/presets/${presetId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetThumbnailSettings
     * @request GET:/api/settings/thumbnails
     */
    getThumbnailSettings: (params: RequestParams = {}) =>
      this.request<ThumbnailSettings, GetThumbnailSettingsError>({
        path: `/api/settings/thumbnails`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutThumbnailSettings
     * @request PUT:/api/settings/thumbnails
     */
    putThumbnailSettings: (
      data: UpdateThumbnailSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<ThumbnailSettings, PutThumbnailSettingsError>({
        path: `/api/settings/thumbnails`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostThumbnailRegenerate
     * @request POST:/api/settings/thumbnails/regenerate
     */
    postThumbnailRegenerate: (params: RequestParams = {}) =>
      this.request<ThumbnailSettings, PostThumbnailRegenerateError>({
        path: `/api/settings/thumbnails/regenerate`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetMetadataSettings
     * @request GET:/api/settings/metadata
     */
    getMetadataSettings: (params: RequestParams = {}) =>
      this.request<MetadataSettings, GetMetadataSettingsError>({
        path: `/api/settings/metadata`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutMetadataSettings
     * @request PUT:/api/settings/metadata
     */
    putMetadataSettings: (
      data: UpdateMetadataSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<MetadataSettings, PutMetadataSettingsError>({
        path: `/api/settings/metadata`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostMetadataCheck
     * @request POST:/api/settings/metadata/check
     */
    postMetadataCheck: (
      data: CheckMetadataKeyInput,
      params: RequestParams = {},
    ) =>
      this.request<MetadataKeyCheck, PostMetadataCheckError>({
        path: `/api/settings/metadata/check`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutImdbSettings
     * @request PUT:/api/settings/metadata/imdb
     */
    putImdbSettings: (
      data: UpdateImdbSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<ImdbDatasetStatus, PutImdbSettingsError>({
        path: `/api/settings/metadata/imdb`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostImdbRefresh
     * @request POST:/api/settings/metadata/imdb/refresh
     */
    postImdbRefresh: (params: RequestParams = {}) =>
      this.request<ImdbDatasetStatus, PostImdbRefreshError>({
        path: `/api/settings/metadata/imdb/refresh`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetPlaybackSettings
     * @request GET:/api/settings/playback
     */
    getPlaybackSettings: (params: RequestParams = {}) =>
      this.request<PlaybackSettings, GetPlaybackSettingsError>({
        path: `/api/settings/playback`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutPlaybackSettings
     * @request PUT:/api/settings/playback
     */
    putPlaybackSettings: (
      data: UpdatePlaybackSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<PlaybackSettings, PutPlaybackSettingsError>({
        path: `/api/settings/playback`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetTorrentSettings
     * @request GET:/api/settings/torrent
     */
    getTorrentSettings: (params: RequestParams = {}) =>
      this.request<TorrentSettings, GetTorrentSettingsError>({
        path: `/api/settings/torrent`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutTorrentSettings
     * @request PUT:/api/settings/torrent
     */
    putTorrentSettings: (
      data: UpdateTorrentSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<TorrentSettings, PutTorrentSettingsError>({
        path: `/api/settings/torrent`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostTorrentRestart
     * @request POST:/api/settings/torrent/restart
     */
    postTorrentRestart: (params: RequestParams = {}) =>
      this.request<MessageResponse, PostTorrentRestartError>({
        path: `/api/settings/torrent/restart`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PostPlaybackCheck
     * @request POST:/api/settings/playback/check
     */
    postPlaybackCheck: (params: RequestParams = {}) =>
      this.request<PlaybackSettings, PostPlaybackCheckError>({
        path: `/api/settings/playback/check`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetFollowSettings
     * @request GET:/api/settings/follow
     */
    getFollowSettings: (params: RequestParams = {}) =>
      this.request<FollowSettings, GetFollowSettingsError>({
        path: `/api/settings/follow`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutFollowSettings
     * @request PUT:/api/settings/follow
     */
    putFollowSettings: (
      data: UpdateFollowSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<FollowSettings, PutFollowSettingsError>({
        path: `/api/settings/follow`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name GetExternalLists
     * @request GET:/api/settings/external-lists/
     */
    getExternalLists: (params: RequestParams = {}) =>
      this.request<ExternalListSettings, GetExternalListsError>({
        path: `/api/settings/external-lists/`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name PutExternalListKey
     * @request PUT:/api/settings/external-lists/key
     */
    putExternalListKey: (
      data: UpdateExternalListKeyInput,
      params: RequestParams = {},
    ) =>
      this.request<ExternalListSettings, PutExternalListKeyError>({
        path: `/api/settings/external-lists/key`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name StartExternalListPreview
     * @request POST:/api/settings/external-lists/preview
     */
    startExternalListPreview: (
      data: ExternalListPreviewInputInput,
      params: RequestParams = {},
    ) =>
      this.request<ExternalListPreviewJob, StartExternalListPreviewError>({
        path: `/api/settings/external-lists/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name GetExternalListPreview
     * @request GET:/api/settings/external-lists/preview/{token}
     */
    getExternalListPreview: (token: string, params: RequestParams = {}) =>
      this.request<ExternalListPreviewJob, GetExternalListPreviewError>({
        path: `/api/settings/external-lists/preview/${token}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name ConfirmExternalList
     * @request POST:/api/settings/external-lists/confirm
     */
    confirmExternalList: (
      data: ExternalListPreviewTokenInput,
      params: RequestParams = {},
    ) =>
      this.request<ExternalList, ConfirmExternalListError>({
        path: `/api/settings/external-lists/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name PatchExternalList
     * @request PATCH:/api/settings/external-lists/{listId}
     */
    patchExternalList: (
      listId: string,
      data: UpdateExternalListInput,
      params: RequestParams = {},
    ) =>
      this.request<ExternalList, PatchExternalListError>({
        path: `/api/settings/external-lists/${listId}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name DeleteExternalList
     * @request DELETE:/api/settings/external-lists/{listId}
     */
    deleteExternalList: (listId: string, params: RequestParams = {}) =>
      this.request<void, DeleteExternalListError>({
        path: `/api/settings/external-lists/${listId}`,
        method: "DELETE",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name RunExternalList
     * @request POST:/api/settings/external-lists/{listId}/run
     */
    runExternalList: (listId: string, params: RequestParams = {}) =>
      this.request<ExternalList, RunExternalListError>({
        path: `/api/settings/external-lists/${listId}/run`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name GetExternalListExclusions
     * @request GET:/api/settings/external-lists/exclusions
     */
    getExternalListExclusions: (
      query: {
        /**
         * @minLength 1
         * @maxLength 128
         */
        profileId: string;
        /** @pattern ^\d{1,8}$ */
        offset?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ExternalListExclusions, GetExternalListExclusionsError>({
        path: `/api/settings/external-lists/exclusions`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ExternalLists
     * @name DeleteExternalListExclusion
     * @request DELETE:/api/settings/external-lists/exclusions
     */
    deleteExternalListExclusion: (
      data: ExternalListExclusionInput,
      params: RequestParams = {},
    ) =>
      this.request<void, DeleteExternalListExclusionError>({
        path: `/api/settings/external-lists/exclusions`,
        method: "DELETE",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name GetSubtitleSettings
     * @request GET:/api/settings/subtitles
     */
    getSubtitleSettings: (params: RequestParams = {}) =>
      this.request<SubtitleSettings, GetSubtitleSettingsError>({
        path: `/api/settings/subtitles`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name PutSubtitleSettings
     * @request PUT:/api/settings/subtitles
     */
    putSubtitleSettings: (
      data: UpdateSubtitleSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<SubtitleSettings, PutSubtitleSettingsError>({
        path: `/api/settings/subtitles`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Settings
     * @name TestSubtitleProvider
     * @request POST:/api/settings/subtitles/{provider}/test
     */
    testSubtitleProvider: (
      provider: "opensubtitles" | "subdl",
      params: RequestParams = {},
    ) =>
      this.request<SubtitleProviderStatus, TestSubtitleProviderError>({
        path: `/api/settings/subtitles/${provider}/test`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  setup = {
    /**
     * No description
     *
     * @tags Setup
     * @name GetSetupWizard
     * @request GET:/api/setup/wizard
     */
    getSetupWizard: (params: RequestParams = {}) =>
      this.request<WizardState, GetSetupWizardError>({
        path: `/api/setup/wizard`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Setup
     * @name PutSetupWizard
     * @request PUT:/api/setup/wizard
     */
    putSetupWizard: (data: UpdateWizardInput, params: RequestParams = {}) =>
      this.request<WizardState, PutSetupWizardError>({
        path: `/api/setup/wizard`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Setup
     * @name GetSetupStorageCheck
     * @request GET:/api/setup/storage-check
     */
    getSetupStorageCheck: (params: RequestParams = {}) =>
      this.request<StorageCheck, GetSetupStorageCheckError>({
        path: `/api/setup/storage-check`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Setup
     * @name PostSetupDiscoverManagers
     * @request POST:/api/setup/discover-managers
     */
    postSetupDiscoverManagers: (params: RequestParams = {}) =>
      this.request<DiscoverManagersResult, PostSetupDiscoverManagersError>({
        path: `/api/setup/discover-managers`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  playback = {
    /**
     * No description
     *
     * @tags Playback
     * @name GetViewingAttempt
     * @request GET:/api/playback/viewing-attempt
     */
    getViewingAttempt: (
      query: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        titleId: string;
        /**
         * @min 0
         * @max 999
         */
        season?: number;
        /**
         * @min 1
         * @max 9999
         */
        episode?: number;
        /**
         * @format uuid
         * @pattern ^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$
         */
        cycleId?: string;
        /**
         * @minLength 1
         * @maxLength 100
         */
        profileId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ViewingAttemptResponse, GetViewingAttemptError>({
        path: `/api/playback/viewing-attempt`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PostPlayback
     * @request POST:/api/playback
     */
    postPlayback: (data: CreatePlaybackInput, params: RequestParams = {}) =>
      this.request<Playback, PostPlaybackError>({
        path: `/api/playback`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PutPlaybackPreferences
     * @request PUT:/api/playback/{id}/preferences
     */
    putPlaybackPreferences: (
      id: string,
      data: UpdatePlaybackPreferencesInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PutPlaybackPreferencesError>({
        path: `/api/playback/${id}/preferences`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name GetPlayback
     * @request GET:/api/playback/{id}
     */
    getPlayback: (id: string, params: RequestParams = {}) =>
      this.request<Playback, GetPlaybackError>({
        path: `/api/playback/${id}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name DeletePlayback
     * @request DELETE:/api/playback/{id}
     */
    deletePlayback: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeletePlaybackError>({
        path: `/api/playback/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PostPlaybackObservation
     * @request POST:/api/playback/{id}/observation
     */
    postPlaybackObservation: (
      id: string,
      data: PlaybackObservationInputInput,
      params: RequestParams = {},
    ) =>
      this.request<PlaybackObservationResponse, PostPlaybackObservationError>({
        path: `/api/playback/${id}/observation`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PostPlaybackError
     * @request POST:/api/playback/{id}/error
     */
    postPlaybackError: (
      id: string,
      data: PlaybackErrorInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PostPlaybackErrorError>({
        path: `/api/playback/${id}/error`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PostPlaybackSubtitleSearch
     * @request POST:/api/playback/{id}/subtitles/search
     */
    postPlaybackSubtitleSearch: (
      id: string,
      data: SubtitleSearchInputInput,
      params: RequestParams = {},
    ) =>
      this.request<SubtitleSearchResponse, PostPlaybackSubtitleSearchError>({
        path: `/api/playback/${id}/subtitles/search`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PostPlaybackSubtitleApply
     * @request POST:/api/playback/{id}/subtitles/apply
     */
    postPlaybackSubtitleApply: (
      id: string,
      data: SubtitleApplyInputInput,
      params: RequestParams = {},
    ) =>
      this.request<MediaSubtitleTrack, PostPlaybackSubtitleApplyError>({
        path: `/api/playback/${id}/subtitles/apply`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name DeletePlaybackSubtitle
     * @request DELETE:/api/playback/{id}/subtitles/{trackId}
     */
    deletePlaybackSubtitle: (
      id: string,
      trackId: string,
      params: RequestParams = {},
    ) =>
      this.request<any, DeletePlaybackSubtitleError>({
        path: `/api/playback/${id}/subtitles/${trackId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name GetPlaybackSubtitles
     * @request GET:/api/playback/{id}/subtitles/{trackId}
     */
    getPlaybackSubtitles: (
      id: string,
      trackId: string,
      query?: {
        /** @pattern ^\d{1,7}(?:\.\d+)?$ */
        from?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<SubtitleCues, GetPlaybackSubtitlesError>({
        path: `/api/playback/${id}/subtitles/${trackId}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Playback
     * @name PutPlaybackSubtitleOffset
     * @request PUT:/api/playback/{id}/subtitles/{trackId}/offset
     */
    putPlaybackSubtitleOffset: (
      id: string,
      trackId: string,
      data: SubtitleOffsetInput,
      params: RequestParams = {},
    ) =>
      this.request<SubtitleOffset, PutPlaybackSubtitleOffsetError>({
        path: `/api/playback/${id}/subtitles/${trackId}/offset`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  watchState = {
    /**
     * No description
     *
     * @tags Playback
     * @name PutWatchState
     * @request PUT:/api/watch-state
     */
    putWatchState: (data: UpdateWatchStateInput, params: RequestParams = {}) =>
      this.request<WatchState, PutWatchStateError>({
        path: `/api/watch-state`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  schedule = {
    /**
     * No description
     *
     * @tags Follow
     * @name GetSchedule
     * @request GET:/api/schedule
     */
    getSchedule: (
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ScheduleResponse, GetScheduleError>({
        path: `/api/schedule`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  follows = {
    /**
     * No description
     *
     * @tags Follow
     * @name GetAdminFollowVoices
     * @request GET:/api/follows/{id}/voices
     */
    getAdminFollowVoices: (
      id: string,
      query: {
        /**
         * @min 0
         * @max 999
         */
        season: number;
        refresh?: "1";
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowVoicesResponse, GetAdminFollowVoicesError>({
        path: `/api/follows/${id}/voices`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollows
     * @request GET:/api/follows
     */
    getFollows: (
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowListResponse, GetFollowsError>({
        path: `/api/follows`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollow
     * @request GET:/api/follows/{id}
     */
    getFollow: (
      id: string,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowDetails, GetFollowError>({
        path: `/api/follows/${id}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name UpdateFollow
     * @request PATCH:/api/follows/{id}
     */
    updateFollow: (
      id: string,
      data: UpdateFollowInput,
      query?: {
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowDetails, UpdateFollowError>({
        path: `/api/follows/${id}`,
        method: "PATCH",
        query: query,
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name DeleteFollow
     * @request DELETE:/api/follows/{id}
     */
    deleteFollow: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteFollowError>({
        path: `/api/follows/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowEpisodeOrder
     * @request GET:/api/follows/{id}/episode-order
     */
    getFollowEpisodeOrder: (id: string, params: RequestParams = {}) =>
      this.request<FollowEpisodeOrder, GetFollowEpisodeOrderError>({
        path: `/api/follows/${id}/episode-order`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PutFollowEpisodeOrder
     * @request PUT:/api/follows/{id}/episode-order
     */
    putFollowEpisodeOrder: (
      id: string,
      data: UpdateFollowEpisodeOrderInput,
      params: RequestParams = {},
    ) =>
      this.request<FollowEpisodeOrderSaved, PutFollowEpisodeOrderError>({
        path: `/api/follows/${id}/episode-order`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name DeleteFollowEpisodeOrder
     * @request DELETE:/api/follows/{id}/episode-order
     */
    deleteFollowEpisodeOrder: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteFollowEpisodeOrderError>({
        path: `/api/follows/${id}/episode-order`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowEpisodeOrderReleases
     * @request GET:/api/follows/{id}/episode-order/releases
     */
    getFollowEpisodeOrderReleases: (id: string, params: RequestParams = {}) =>
      this.request<
        FollowEpisodeOrderReleases,
        GetFollowEpisodeOrderReleasesError
      >({
        path: `/api/follows/${id}/episode-order/releases`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PostFollowEpisodeOrderPreview
     * @request POST:/api/follows/{id}/episode-order/preview
     */
    postFollowEpisodeOrderPreview: (
      id: string,
      data: PreviewFollowEpisodeOrderInput,
      params: RequestParams = {},
    ) =>
      this.request<
        FollowEpisodeOrderExample,
        PostFollowEpisodeOrderPreviewError
      >({
        path: `/api/follows/${id}/episode-order/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowEpisodeOrderCatalog
     * @request GET:/api/follows/{id}/episode-order/catalog
     */
    getFollowEpisodeOrderCatalog: (
      id: string,
      query?: {
        season?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        FollowEpisodeOrderCatalog,
        GetFollowEpisodeOrderCatalogError
      >({
        path: `/api/follows/${id}/episode-order/catalog`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowCandidates
     * @request GET:/api/follows/{id}/candidates
     */
    getFollowCandidates: (
      id: string,
      query: {
        /**
         * @min 0
         * @max 999
         */
        season: number;
        /**
         * @min 0
         * @max 9999
         */
        episode: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowCandidatesResponse, GetFollowCandidatesError>({
        path: `/api/follows/${id}/candidates`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PostFollowSearch
     * @request POST:/api/follows/{id}/search
     */
    postFollowSearch: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, PostFollowSearchError>({
        path: `/api/follows/${id}/search`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  follow = {
    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowActivity
     * @request GET:/api/follow/activity
     */
    getFollowActivity: (
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        follow?: string;
        kind?:
          | "found"
          | "pending"
          | "grabbed"
          | "picked"
          | "downloaded"
          | "upgraded"
          | "failed"
          | "blocklisted"
          | "missing"
          | "search"
          | "gap"
          | "unsure"
          | "topic_updated";
        /**
         * @minLength 1
         * @maxLength 100
         */
        before?: string;
        /**
         * @min 1
         * @max 100
         * @default 50
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<FollowActivityResponse, GetFollowActivityError>({
        path: `/api/follow/activity`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PostFollowUnsureConfirm
     * @request POST:/api/follow/unsure/{id}/confirm
     */
    postFollowUnsureConfirm: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, PostFollowUnsureConfirmError>({
        path: `/api/follow/unsure/${id}/confirm`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PostFollowUnsureDismiss
     * @request POST:/api/follow/unsure/{id}/dismiss
     */
    postFollowUnsureDismiss: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, PostFollowUnsureDismissError>({
        path: `/api/follow/unsure/${id}/dismiss`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowQueue
     * @request GET:/api/follow/queue
     */
    getFollowQueue: (params: RequestParams = {}) =>
      this.request<FollowQueueResponse, GetFollowQueueError>({
        path: `/api/follow/queue`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name GetFollowBlocklist
     * @request GET:/api/follow/blocklist
     */
    getFollowBlocklist: (params: RequestParams = {}) =>
      this.request<BlocklistResponse, GetFollowBlocklistError>({
        path: `/api/follow/blocklist`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name PostFollowBlocklist
     * @request POST:/api/follow/blocklist
     */
    postFollowBlocklist: (
      data: BlockReleaseInput,
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, PostFollowBlocklistError>({
        path: `/api/follow/blocklist`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Follow
     * @name DeleteFollowBlocklist
     * @request DELETE:/api/follow/blocklist/{id}
     */
    deleteFollowBlocklist: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteFollowBlocklistError>({
        path: `/api/follow/blocklist/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),
  };
  profiles = {
    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfiles
     * @request GET:/api/profiles
     */
    getProfiles: (params: RequestParams = {}) =>
      this.request<ProfileList, GetProfilesError>({
        path: `/api/profiles`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfile
     * @request POST:/api/profiles
     */
    postProfile: (data: CreateProfileInput, params: RequestParams = {}) =>
      this.request<Profile, PostProfileError>({
        path: `/api/profiles`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PutCurrentPlayerSettings
     * @request PUT:/api/profiles/current/player
     */
    putCurrentPlayerSettings: (
      data: UpdatePlayerSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<PlayerSettings, PutCurrentPlayerSettingsError>({
        path: `/api/profiles/current/player`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PatchProfile
     * @request PATCH:/api/profiles/{id}
     */
    patchProfile: (
      id: string,
      data: UpdateProfileInput,
      params: RequestParams = {},
    ) =>
      this.request<Profile, PatchProfileError>({
        path: `/api/profiles/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfile
     * @request DELETE:/api/profiles/{id}
     */
    deleteProfile: (
      id: string,
      query?: {
        /**
         * @minLength 1
         * @maxLength 100
         */
        moveTo?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<MessageResponse, DeleteProfileError>({
        path: `/api/profiles/${id}`,
        method: "DELETE",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileHistory
     * @request GET:/api/profiles/{id}/history
     */
    getProfileHistory: (
      id: string,
      query?: {
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 50
         * @default 50
         */
        limit?: number;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ProfileHistory, GetProfileHistoryError>({
        path: `/api/profiles/${id}/history`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PutProfilePin
     * @request PUT:/api/profiles/{id}/pin
     */
    putProfilePin: (
      id: string,
      data: SetProfilePinInput,
      params: RequestParams = {},
    ) =>
      this.request<Profile, PutProfilePinError>({
        path: `/api/profiles/${id}/pin`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfilePin
     * @request DELETE:/api/profiles/{id}/pin
     */
    deleteProfilePin: (id: string, params: RequestParams = {}) =>
      this.request<Profile, DeleteProfilePinError>({
        path: `/api/profiles/${id}/pin`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileSelect
     * @request POST:/api/profiles/{id}/select
     */
    postProfileSelect: (
      id: string,
      data: SelectProfileInput,
      params: RequestParams = {},
    ) =>
      this.request<Profile, PostProfileSelectError>({
        path: `/api/profiles/${id}/select`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileImports
     * @request GET:/api/profiles/{id}/imports
     */
    getProfileImports: (id: string, params: RequestParams = {}) =>
      this.request<ImportOverview, GetProfileImportsError>({
        path: `/api/profiles/${id}/imports`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileImport
     * @request POST:/api/profiles/{id}/imports
     */
    postProfileImport: (
      id: string,
      data: CreateProfileImportInput,
      params: RequestParams = {},
    ) =>
      this.request<ImportJob, PostProfileImportError>({
        path: `/api/profiles/${id}/imports`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileImportUnmatched
     * @request GET:/api/profiles/{id}/imports/unmatched
     */
    getProfileImportUnmatched: (
      id: string,
      query?: {
        /**
         * @min 0
         * @max 9007199254740991
         * @default 0
         */
        offset?: number;
        /**
         * @min 1
         * @max 50
         * @default 50
         */
        limit?: number;
        /**
         * @default "en-US"
         * @pattern ^[a-z]{2}-[A-Z]{2}$
         */
        language?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<UnmatchedImportRows, GetProfileImportUnmatchedError>({
        path: `/api/profiles/${id}/imports/unmatched`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileImportMatch
     * @request POST:/api/profiles/{id}/imports/unmatched/{rowId}
     */
    postProfileImportMatch: (
      id: string,
      rowId: string,
      data: MatchImportRowInput,
      params: RequestParams = {},
    ) =>
      this.request<null, PostProfileImportMatchError>({
        path: `/api/profiles/${id}/imports/unmatched/${rowId}`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfileImportUnmatched
     * @request DELETE:/api/profiles/{id}/imports/unmatched/{rowId}
     */
    deleteProfileImportUnmatched: (
      id: string,
      rowId: string,
      params: RequestParams = {},
    ) =>
      this.request<null, DeleteProfileImportUnmatchedError>({
        path: `/api/profiles/${id}/imports/unmatched/${rowId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileImport
     * @request GET:/api/profiles/{id}/imports/{importId}
     */
    getProfileImport: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<ImportJob, GetProfileImportError>({
        path: `/api/profiles/${id}/imports/${importId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfileImport
     * @request DELETE:/api/profiles/{id}/imports/{importId}
     */
    deleteProfileImport: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<null, DeleteProfileImportError>({
        path: `/api/profiles/${id}/imports/${importId}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileImportApply
     * @request POST:/api/profiles/{id}/imports/{importId}/apply
     */
    postProfileImportApply: (
      id: string,
      importId: string,
      data: ApplyProfileImportInput,
      params: RequestParams = {},
    ) =>
      this.request<AppliedImport, PostProfileImportApplyError>({
        path: `/api/profiles/${id}/imports/${importId}/apply`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileImportUndo
     * @request POST:/api/profiles/{id}/imports/{importId}/undo
     */
    postProfileImportUndo: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<UndoneImport, PostProfileImportUndoError>({
        path: `/api/profiles/${id}/imports/${importId}/undo`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileJellyfinConnection
     * @request POST:/api/profiles/{id}/imports/jellyfin/connection
     */
    postProfileJellyfinConnection: (
      id: string,
      data: JellyfinConnectionBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<JellyfinConnection, PostProfileJellyfinConnectionError>({
        path: `/api/profiles/${id}/imports/jellyfin/connection`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileJellyfinPreview
     * @request POST:/api/profiles/{id}/imports/jellyfin/preview
     */
    postProfileJellyfinPreview: (
      id: string,
      data: JellyfinPreviewBodyInput,
      params: RequestParams = {},
    ) =>
      this.request<JellyfinPreviewStarted, PostProfileJellyfinPreviewError>({
        path: `/api/profiles/${id}/imports/jellyfin/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileJellyfinPreview
     * @request GET:/api/profiles/{id}/imports/jellyfin/preview/{importId}
     */
    getProfileJellyfinPreview: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<JellyfinPreview, GetProfileJellyfinPreviewError>({
        path: `/api/profiles/${id}/imports/jellyfin/preview/${importId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfileJellyfinPreview
     * @request DELETE:/api/profiles/{id}/imports/jellyfin/preview/{importId}
     */
    deleteProfileJellyfinPreview: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, DeleteProfileJellyfinPreviewError>({
        path: `/api/profiles/${id}/imports/jellyfin/preview/${importId}`,
        method: "DELETE",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileJellyfinApply
     * @request POST:/api/profiles/{id}/imports/jellyfin/preview/{importId}/apply
     */
    postProfileJellyfinApply: (
      id: string,
      importId: string,
      params: RequestParams = {},
    ) =>
      this.request<AppliedImport, PostProfileJellyfinApplyError>({
        path: `/api/profiles/${id}/imports/jellyfin/preview/${importId}/apply`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name GetProfileSimkl
     * @request GET:/api/profiles/{id}/simkl
     */
    getProfileSimkl: (id: string, params: RequestParams = {}) =>
      this.request<SimklStatus, GetProfileSimklError>({
        path: `/api/profiles/${id}/simkl`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PatchProfileSimkl
     * @request PATCH:/api/profiles/{id}/simkl
     */
    patchProfileSimkl: (
      id: string,
      data: SimklDirectionsInputInput,
      params: RequestParams = {},
    ) =>
      this.request<SimklStatus, PatchProfileSimklError>({
        path: `/api/profiles/${id}/simkl`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfileSimkl
     * @request DELETE:/api/profiles/{id}/simkl
     */
    deleteProfileSimkl: (id: string, params: RequestParams = {}) =>
      this.request<SimklStatus, DeleteProfileSimklError>({
        path: `/api/profiles/${id}/simkl`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileSimklDevice
     * @request POST:/api/profiles/{id}/simkl/device
     */
    postProfileSimklDevice: (
      id: string,
      data: SimklDeviceInputInput,
      params: RequestParams = {},
    ) =>
      this.request<SimklStatus, PostProfileSimklDeviceError>({
        path: `/api/profiles/${id}/simkl/device`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name DeleteProfileSimklDevice
     * @request DELETE:/api/profiles/{id}/simkl/device
     */
    deleteProfileSimklDevice: (id: string, params: RequestParams = {}) =>
      this.request<SimklStatus, DeleteProfileSimklDeviceError>({
        path: `/api/profiles/${id}/simkl/device`,
        method: "DELETE",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileSimklDevicePoll
     * @request POST:/api/profiles/{id}/simkl/device/poll
     */
    postProfileSimklDevicePoll: (id: string, params: RequestParams = {}) =>
      this.request<SimklStatus, PostProfileSimklDevicePollError>({
        path: `/api/profiles/${id}/simkl/device/poll`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileSimklSync
     * @request POST:/api/profiles/{id}/simkl/sync
     */
    postProfileSimklSync: (
      id: string,
      data: SimklSyncInputInput,
      params: RequestParams = {},
    ) =>
      this.request<SimklStatus, PostProfileSimklSyncError>({
        path: `/api/profiles/${id}/simkl/sync`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Profiles
     * @name PostProfileSimklRetry
     * @request POST:/api/profiles/{id}/simkl/retry
     */
    postProfileSimklRetry: (id: string, params: RequestParams = {}) =>
      this.request<SimklStatus, PostProfileSimklRetryError>({
        path: `/api/profiles/${id}/simkl/retry`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  devices = {
    /**
     * No description
     *
     * @tags Devices
     * @name PostDevicePairing
     * @request POST:/api/devices/pairing
     */
    postDevicePairing: (data: StartPairingInput, params: RequestParams = {}) =>
      this.request<Pairing, PostDevicePairingError>({
        path: `/api/devices/pairing`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Devices
     * @name GetDevicePairing
     * @request GET:/api/devices/pairing/{secret}
     */
    getDevicePairing: (secret: string, params: RequestParams = {}) =>
      this.request<PairingStatus, GetDevicePairingError>({
        path: `/api/devices/pairing/${secret}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Devices
     * @name PostDevicePairingConfirm
     * @request POST:/api/devices/pairing/confirm
     */
    postDevicePairingConfirm: (
      data: ConfirmPairingInput,
      params: RequestParams = {},
    ) =>
      this.request<ConfirmedPairing, PostDevicePairingConfirmError>({
        path: `/api/devices/pairing/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Devices
     * @name GetDevices
     * @request GET:/api/devices
     */
    getDevices: (params: RequestParams = {}) =>
      this.request<DeviceList, GetDevicesError>({
        path: `/api/devices`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Devices
     * @name PatchDevice
     * @request PATCH:/api/devices/{id}
     */
    patchDevice: (
      id: string,
      data: UpdateDeviceInput,
      params: RequestParams = {},
    ) =>
      this.request<Device, PatchDeviceError>({
        path: `/api/devices/${id}`,
        method: "PATCH",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Devices
     * @name DeleteDevice
     * @request DELETE:/api/devices/{id}
     */
    deleteDevice: (id: string, params: RequestParams = {}) =>
      this.request<MessageResponse, DeleteDeviceError>({
        path: `/api/devices/${id}`,
        method: "DELETE",
        format: "json",
        ...params,
      }),
  };
  engine = {
    /**
     * No description
     *
     * @tags Torrents
     * @name RestartEngine
     * @request POST:/api/engine/restart
     */
    restartEngine: (params: RequestParams = {}) =>
      this.request<MessageResponse, RestartEngineError>({
        path: `/api/engine/restart`,
        method: "POST",
        format: "json",
        ...params,
      }),
  };
  logs = {
    /**
     * No description
     *
     * @tags Logs
     * @name GetLogs
     * @request GET:/api/logs
     */
    getLogs: (
      query?: {
        level?: "debug" | "info" | "warn" | "error";
        /** @pattern ^(?:server|engine|playback|storage|sources|catalog|network|notifications|auth|backups|client)(?:,(?:server|engine|playback|storage|sources|catalog|network|notifications|auth|backups|client))*$ */
        source?: string;
        /** @maxLength 200 */
        q?: string;
        /**
         * @min 0
         * @max 9007199254740991
         */
        before?: number;
        /**
         * @min 0
         * @max 9007199254740991
         */
        after?: number;
        /**
         * @min 1
         * @max 500
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<LogsResponse, GetLogsError>({
        path: `/api/logs`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Logs
     * @name PutLogLevel
     * @request PUT:/api/logs/level
     */
    putLogLevel: (data: LogLevelBodyInput, params: RequestParams = {}) =>
      this.request<LogLevelResponse, PutLogLevelError>({
        path: `/api/logs/level`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  diagnostics = {
    /**
     * No description
     *
     * @tags Diagnostics
     * @name GetDiagnostics
     * @request GET:/api/diagnostics
     */
    getDiagnostics: (params: RequestParams = {}) =>
      this.request<DiagnosticStatus, GetDiagnosticsError>({
        path: `/api/diagnostics`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Diagnostics
     * @name PutDiagnosticSettings
     * @request PUT:/api/diagnostics/settings
     */
    putDiagnosticSettings: (
      data: DiagnosticSettingsInput,
      params: RequestParams = {},
    ) =>
      this.request<DiagnosticSettings, PutDiagnosticSettingsError>({
        path: `/api/diagnostics/settings`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Diagnostics
     * @name PostDiagnosticEvents
     * @request POST:/api/diagnostics/events
     */
    postDiagnosticEvents: (
      data: DiagnosticBatchInput,
      params: RequestParams = {},
    ) =>
      this.request<DiagnosticAck, PostDiagnosticEventsError>({
        path: `/api/diagnostics/events`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
}

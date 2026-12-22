import { describe, expect, it } from 'vitest'
import {
  backAction,
  BUFFER_TARGET_BYTES,
  bufferingStep,
  bufferProgress,
  canDimPause,
  canRetry,
  clampTime,
  countdownOf,
  directAudioFallbackCodec,
  endedEarly,
  endsAt,
  errorKeyOf,
  formatClock,
  formatDuration,
  formatGigabytes,
  formatMegabits,
  formatSpeed,
  freshBudget,
  holdScrub,
  MEDIA_ERROR_WINDOW_MS,
  mediaErrorAction,
  mediaFailureAction,
  networkState,
  nextRetry,
  playbackCacheAtPosition,
  playerBufferedSeconds,
  playerPrompt,
  pressScrub,
  RETRY_RESET_MS,
  RETRY_WINDOW_MS,
  retryDelay,
  SCRUB_TICK_MS,
  seekStep,
  settleBudget,
  stallAction,
  startErrorAction,
  STATS_STALE_MS,
  streamLive,
  upNextVisible,
  videoTimePolicy,
} from './player.ts'

function peers(connected: number) {
  return {
    connected,
    found: connected * 3,
    seeders: 0,
  }
}

const waitingStats = {
  activity: 'downloading' as const,
  peers: peers(0),
  downloadSpeed: 0,
  file: { size: BUFFER_TARGET_BYTES * 2, downloaded: 0, bufferedAhead: 0 },
}

describe('шаги буферизации', () => {
  it('даёт время на поиск и не считает idle отсутствием пиров', () => {
    expect(bufferingStep(null, 0)).toBe('connecting')
    expect(bufferingStep(waitingStats, 14_999)).toBe('connecting')
    expect(bufferingStep({ ...waitingStats, activity: 'idle' }, 60_000)).toBe(
      'connecting',
    )
  })

  it('ожидает участников только по свежему активному ответу без известных пиров', () => {
    expect(bufferingStep(waitingStats, 15_000)).toBe('waitingPeers')
    expect(bufferingStep(null, 20_000)).toBe('reconnecting')
    expect(bufferingStep(waitingStats, 20_000, false)).toBe('reconnecting')
    expect(bufferingStep(waitingStats, 20_000, true)).toBe('waitingPeers')
  })

  it('отличает найденные адреса без соединений от ещё не найденных участников', () => {
    const found = {
      ...waitingStats,
      peers: { connected: 0, found: 40, seeders: 0 },
    }
    expect(bufferingStep(found, 14_999)).toBe('connecting')
    expect(bufferingStep(found, 15_000)).toBe('connectingPeers')
    expect(bufferingStep(found, 20_000, false)).toBe('reconnecting')
    expect(bufferingStep({ ...found, peers: peers(4) }, 20_000)).toBe(
      'buffering',
    )
    expect(bufferingStep(waitingStats, 20_000)).toBe('waitingPeers')
  })

  it.each([
    ['подключённые пиры', { peers: peers(4) }],
    [
      'поступающие данные без соединений в текущем снимке',
      { downloadSpeed: 1024 },
    ],
    [
      'проверенный хвост',
      {
        file: {
          ...waitingStats.file,
          playbackCache: {
            sampledAtSeconds: 20,
            anchorOffset: 10,
            contiguousEndOffset: 100,
            bufferedUntilSeconds: 100,
            verifiedToEnd: true,
          },
        },
      },
    ],
    [
      'проверенный файл',
      {
        file: {
          size: 100,
          downloaded: 100,
          bufferedAhead: 100,
          playbackCache: {
            sampledAtSeconds: 20,
            anchorOffset: 0,
            contiguousEndOffset: 100,
            bufferedUntilSeconds: 100,
            verifiedToEnd: true,
          },
        },
      },
    ],
  ])('буферизует, когда есть %s', (_name, change) => {
    const stats = { ...waitingStats, ...change }
    expect(bufferingStep(stats, 1000)).toBe('buffering')
    expect(bufferingStep(stats, 60_000)).toBe('buffering')
    expect(bufferingStep(stats, 60_000, false)).toBe('reconnecting')
  })
})

describe('back в два шага', () => {
  it('сначала закрывает панель дорожек, потом прячет OSD, потом выходит', () => {
    expect(backAction({ panelOpen: true, osdVisible: true })).toBe(
      'closePanel',
    )
    expect(backAction({ panelOpen: false, osdVisible: true })).toBe('hideOsd')
    expect(backAction({ panelOpen: false, osdVisible: false })).toBe('exit')
  })
})

describe('перемотка', () => {
  it('шаг растёт с временем удержания', () => {
    expect(seekStep(0)).toBe(10)
    expect(seekStep(1500)).toBe(30)
    expect(seekStep(4000)).toBe(60)
    expect(seekStep(10_000)).toBe(120)
  })

  it('отдельные нажатия копятся от уже набранной цели', () => {
    const first = pressScrub(null, 100, 1, 0, 5400)
    const second = pressScrub(first, 999, 1, 300, 5400)

    expect(first.target).toBe(110)
    expect(second.target).toBe(120)
  })

  it('смена направления начинает отсчёт удержания заново', () => {
    const forward = pressScrub(null, 100, 1, 0, 5400)
    const back = pressScrub(forward, 100, -1, 5000, 5400)

    expect(back.target).toBe(100)
    expect(back.startedAt).toBe(5000)
  })

  it('при удержании шаг не чаще тика и ускоряется', () => {
    let scrub = pressScrub(null, 0, 1, 0, 5400)

    expect(holdScrub(scrub, SCRUB_TICK_MS - 1, 5400)).toBe(scrub)

    scrub = holdScrub(scrub, 250, 5400)
    expect(scrub.target).toBe(20)

    scrub = holdScrub(scrub, 2000, 5400)
    expect(scrub.target).toBe(50)

    scrub = holdScrub(scrub, 7000, 5400)
    expect(scrub.target).toBe(170)
  })

  it('не уходит за начало и за конец', () => {
    expect(pressScrub(null, 4, -1, 0, 5400).target).toBe(0)
    expect(pressScrub(null, 5395, 1, 0, 5400).target).toBe(5399)
    expect(clampTime(50, Number.NaN)).toBe(50)
  })
})

describe('время', () => {
  it('длительность в часах и минутах', () => {
    expect(formatDuration(3723)).toBe('1:02:03')
    expect(formatDuration(1124)).toBe('18:44')
    expect(formatDuration(-5)).toBe('0:00')
  })

  it('«закончится в» — от текущего времени плюс остаток', () => {
    const now = new Date(2026, 9, 21, 18, 2, 30)

    expect(endsAt(now, 1124).getMinutes()).toBe(21)
    expect(formatClock(endsAt(now, 1124), 'ru_RU')).toBe('18:21')
  })
})

it.each([0.5, 0.75, 1, 1.25, 1.5, 2])(
  'calculates wall-clock ETA at %sx',
  (rate) => {
    const now = new Date(2026, 10, 17, 18, 0, 0)
    expect(endsAt(now, 900, rate).getTime() - now.getTime()).toBe(
      900000 / rate,
    )
    expect(endsAt(now, -5, rate).getTime()).toBe(now.getTime())
  },
)

it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
  'uses normal ETA for invalid rate %s',
  (rate) => {
    const now = new Date(2026, 10, 17, 18, 0, 0)
    expect(endsAt(now, 900, rate).getTime() - now.getTime()).toBe(900000)
  },
)

describe('место на диске', () => {
  it('гигабайты с одним знаком по локали', () => {
    expect(formatGigabytes(2.25 * 1024 ** 3, 'ru_RU')).toBe('2,3')
    expect(formatGigabytes(0, 'en_US')).toBe('0.0')
  })
})

describe('скорость OSD', () => {
  it('считает десятичные Мбит/с из байт/с и округляет по локали', () => {
    expect(formatMegabits(5.5 * 1024 ** 2, 'ru_RU')).toBe('46')
    expect(formatMegabits(40 * 1024 ** 2, 'en_US')).toBe('336')
    expect(formatMegabits(1_000_000, 'en_US')).toBe('8.0')
    expect(formatMegabits(0, 'ru_RU')).toBe('0,0')
    expect(formatMegabits(12_500, 'en_US')).toBe('0.1')
    expect(formatMegabits(1_237_500, 'ru_RU')).toBe('9,9')
    expect(formatMegabits(1_250_000, 'ru_RU')).toBe('10')
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'не подменяет неизвестную скорость %s нулём',
    (value) => {
      expect(formatMegabits(value, 'en_US')).toBe('—')
    },
  )

  it('сохраняет единицы экрана подготовки', () => {
    expect(formatSpeed(5.5 * 1024 ** 2, 'en_US')).toBe('5.5')
  })
})

describe('networkState', () => {
  // 1 ГБ на 1000 с — битрейт 1 МБ/с
  const base = {
    size: 1e9,
    duration: 1000,
  }

  it('файл скачан или скачан до конца от позиции — сеть не важна', () => {
    expect(networkState({ ...base, speed: 0, verifiedToEnd: true })).toEqual({
      kind: 'done',
    })
    expect(networkState({ ...base, speed: 0, verifiedToEnd: true })).toEqual({
      kind: 'done',
    })
  })

  it('палочки — скорость против битрейта', () => {
    const level = (speed: number) => {
      const state = networkState({ ...base, speed })
      return state.kind === 'signal' ? state.level : -1
    }

    expect([0, 0.5e6, 1e6, 1.5e6, 3e6].map(level)).toEqual([0, 1, 2, 3, 4])
  })

  it('тревога — только когда запас кончается и сеть не успевает', () => {
    expect(networkState({ ...base, speed: 0, stalled: false })).toMatchObject({
      low: false,
    })
    expect(
      networkState({ ...base, speed: 0.5e6, stalled: true }),
    ).toMatchObject({ low: true })
    expect(networkState({ ...base, speed: 2e6, stalled: true })).toMatchObject({
      low: false,
    })
  })
})

describe('network warning suppression', () => {
  const base = { speed: 0, size: 1e9, duration: 1000, stalled: true }
  it.each([
    { playerBufferSeconds: 0, cacheSeconds: 120 },
    { playerBufferSeconds: 60, cacheSeconds: 0 },
    { playerBufferSeconds: 120, cacheSeconds: null },
    { playerBufferSeconds: Number.NaN, cacheSeconds: 60 },
  ])(
    'uses either sufficient measurement only to suppress a warning: %j',
    (buffers) => {
      expect(networkState({ ...base, ...buffers })).toEqual({
        kind: 'signal',
        level: 0,
        low: false,
      })
    },
  )
  it('keeps a small or unknown lower bound neutral without a stall', () => {
    for (const cacheSeconds of [
      null,
      undefined,
      0,
      59.99,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      -1,
    ]) {
      expect(
        networkState({
          ...base,
          stalled: false,
          cacheSeconds,
          playerBufferSeconds: 0,
        }),
      ).toMatchObject({ low: false })
    }
  })
  it('warns on a stall and insufficient measured speed when neither buffer rules shortage out', () => {
    expect(
      networkState({
        ...base,
        cacheSeconds: 59.99,
        playerBufferSeconds: 59.99,
      }),
    ).toMatchObject({ low: true })
  })
  it('requires known speed and bitrate for a network warning', () => {
    for (const speed of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      -1,
    ]) {
      expect(networkState({ ...base, speed })).toMatchObject({
        level: undefined,
        low: false,
      })
    }
    for (const duration of [0, Number.NaN, Number.POSITIVE_INFINITY, -1])
      expect(networkState({ ...base, duration })).toMatchObject({ low: false })
    for (const size of [0, Number.NaN, Number.POSITIVE_INFINITY, -1])
      expect(networkState({ ...base, size })).toMatchObject({ low: false })
  })
})

describe('mediaErrorAction', () => {
  it('сначала восстанавливает', () => {
    expect(mediaErrorAction([], 10_000)).toBe('recover')
  })

  it('вторая ошибка в окне — смена аудиокодека и восстановление', () => {
    expect(mediaErrorAction([10_000], 12_000)).toBe('swapAndRecover')
  })

  it('третья ошибка в окне — отказ', () => {
    expect(mediaErrorAction([10_000, 11_000], 12_000)).toBe('fail')
  })

  it('ошибки реже окна снова восстанавливаются', () => {
    expect(mediaErrorAction([10_000], 10_000 + MEDIA_ERROR_WINDOW_MS)).toBe(
      'recover',
    )
    expect(
      mediaErrorAction([1000, 5000], 5000 + MEDIA_ERROR_WINDOW_MS + 1),
    ).toBe('recover')
  })
})

describe('videoTimePolicy', () => {
  it('во время просмотра позиция идёт и сохраняется', () => {
    expect(videoTimePolicy({ phase: 'playing', restarting: false })).toEqual({
      track: true,
      save: true,
    })
  })

  it('до первых кадров позиция идёт, но не сохраняется', () => {
    expect(videoTimePolicy({ phase: 'buffering', restarting: false })).toEqual({
      track: true,
      save: false,
    })
  })

  it('перезапуск дорожки: сброс currentTime в 0 не трогает позицию и не сохраняется', () => {
    expect(videoTimePolicy({ phase: 'playing', restarting: true })).toEqual({
      track: false,
      save: false,
    })
  })
})

describe('паузы между повторами', () => {
  it.each([
    [0, 2000],
    [1, 5000],
    [2, 10_000],
    [3, 20_000],
    [4, 30_000],
    [5, 30_000],
    [12, 30_000],
  ])('попытка %i — через %i мс', (attempt, delay) => {
    expect(retryDelay(attempt)).toBe(delay)
  })
})

describe('бюджет повторов', () => {
  it('первый сбой открывает серию, паузы растут', () => {
    const first = nextRetry(freshBudget(), 1000)!

    expect(first).toEqual({
      budget: { firstFailureAt: 1000, attempts: 1 },
      delayMs: 2000,
    })
    expect(nextRetry(first.budget, 5000)).toEqual({
      budget: { firstFailureAt: 1000, attempts: 2 },
      delayMs: 5000,
    })
  })

  it('повторы идут 3 минуты с первого сбоя серии, дальше — ошибка', () => {
    const budget = { firstFailureAt: 0, attempts: 9 }

    expect(canRetry(budget, RETRY_WINDOW_MS - 1)).toBe(true)
    expect(nextRetry(budget, RETRY_WINDOW_MS - 1)?.delayMs).toBe(30_000)
    expect(canRetry(budget, RETRY_WINDOW_MS)).toBe(false)
    expect(nextRetry(budget, RETRY_WINDOW_MS)).toBeNull()
    expect(canRetry(freshBudget(), 10 * RETRY_WINDOW_MS)).toBe(true)
  })

  it('минута воспроизведения без остановки сбрасывает серию', () => {
    const budget = { firstFailureAt: 0, attempts: 3 }

    expect(settleBudget(budget, 1000, 1000 + RETRY_RESET_MS)).toEqual(
      freshBudget(),
    )
    expect(settleBudget(budget, 1000, RETRY_RESET_MS)).toBe(budget)
    expect(settleBudget(budget, null, 10 * RETRY_RESET_MS)).toBe(budget)
  })

  it('сбои подряд без действий зрителя исчерпывают окно за 3 минуты', () => {
    let budget = freshBudget()
    let at = 1000
    let attempts = 0

    for (;;) {
      const next = nextRetry(budget, at)

      if (!next)
        break

      budget = next.budget
      attempts++
      at += next.delayMs
    }

    expect(budget.firstFailureAt).toBe(1000)
    expect(at - 1000).toBeGreaterThanOrEqual(RETRY_WINDOW_MS)
    expect(at - 1000).toBeLessThan(RETRY_WINDOW_MS + 30_000)
    expect(attempts).toBe(budget.attempts)
  })
})

describe('streamLive', () => {
  it('пауза и «играть» зрителя считаются только на идущем потоке', () => {
    const live = {
      phase: 'playing',
      restarting: false,
      failed: false,
    } as const

    expect(streamLive(live)).toBe(true)
    expect(streamLive({ ...live, restarting: true })).toBe(false)
    expect(streamLive({ ...live, failed: true })).toBe(false)
    expect(streamLive({ ...live, phase: 'buffering' })).toBe(false)
    expect(streamLive({ ...live, phase: 'starting' })).toBe(false)
  })
})

describe('сторож прогресса', () => {
  const base = {
    now: 100_000,
    statsAt: 99_000,
    peers: 5,
    aheadSeconds: 0,
    stuckMs: 0,
    peersMs: 200_000,
    budgetLeft: true,
  }

  it.each([
    ['видео идёт', {}, 'ok'],
    ['стоит недолго при пирах', { stuckMs: 30_000 }, 'wait'],
    [
      'статистика молчит дольше 15 с, видео идёт',
      { statsAt: base.now - STATS_STALE_MS - 1 },
      'ok',
    ],
    [
      'статистика молчит, видео стоит меньше 20 с',
      { statsAt: base.now - STATS_STALE_MS - 1, stuckMs: 19_000 },
      'wait',
    ],
    [
      'статистика молчит, видео стоит 20 с',
      { statsAt: base.now - STATS_STALE_MS - 1, stuckMs: 20_000 },
      'retry',
    ],
    [
      'статистика молчит ровно 15 с, видео стоит 20 с при пирах',
      { statsAt: base.now - STATS_STALE_MS, stuckMs: 20_000 },
      'wait',
    ],
    [
      'статистика молчит ровно 15 с',
      { statsAt: base.now - STATS_STALE_MS },
      'ok',
    ],
    ['пиров нет — ждём без лимита', { peers: 0, stuckMs: 600_000 }, 'wait'],
    ['статистики ещё не было', { peers: null, stuckMs: 60_000 }, 'wait'],
    [
      'данные впереди, видео стоит 20 с',
      { aheadSeconds: 30, stuckMs: 20_000 },
      'retry',
    ],
    [
      'данные впереди и без пиров: файл скачан, стоит конвейер',
      { peers: 0, aheadSeconds: 45, stuckMs: 20_000 },
      'retry',
    ],
    [
      'данные впереди, видео стоит меньше 20 с',
      { aheadSeconds: 30, stuckMs: 19_000 },
      'wait',
    ],
    ['данных впереди мало', { aheadSeconds: 29, stuckMs: 60_000 }, 'wait'],
    ['пиры есть, стоит 2 минуты', { stuckMs: 120_000 }, 'retry'],
    [
      'пиры есть, стоит 2 минуты, повторы кончились',
      { stuckMs: 120_000, budgetLeft: false },
      'slow',
    ],
    [
      'пиры подключились недавно после простоя',
      { stuckMs: 300_000, peersMs: 30_000 },
      'wait',
    ],
  ] as const)('%s → %s', (_, change, action) => {
    expect(stallAction({ ...base, ...change })).toBe(action)
  })
})

describe('ранний конец файла', () => {
  it.each([
    ['конец файла', 100, 100, 100, false],
    ['за 2 с до конца', 98, 100, 100, false],
    ['обрыв посреди файла', 50, 100, 100, true],
    ['длительность уточнилась у видео', 98, 200, 100, true],
    ['видео не знает длительность — по сессии', 50, Number.NaN, 100, true],
    ['поток без длительности', 50, Infinity, Number.NaN, false],
    ['длительности нет совсем', 50, Number.NaN, Number.NaN, false],
  ] as const)('%s', (_, time, media, known, early) => {
    expect(endedEarly(time, media, known)).toBe(early)
  })
})

describe('сбой запуска', () => {
  it.each([
    [{ status: 502 }, 'retry'],
    [{ status: 503, engineKind: 'starting' }, 'retry'],
    [{ status: 503, engineKind: 'stopped' }, 'retry'],
    [{ status: 503 }, 'retry'],
    [{ status: 503, engineKind: 'not_installed' }, 'fail'],
    [{ status: 504 }, 'retry'],
    [{ status: undefined, name: 'TypeError' }, 'retry'],
    [{ status: undefined, name: 'TimeoutError' }, 'retry'],
    [{ status: 401 }, 'fail'],
    [{ status: 404 }, 'fail'],
    [{ status: 409 }, 'fail'],
    [{ status: 507 }, 'fail'],
    [{ status: 500 }, 'fail'],
    [{ status: undefined, name: 'SyntaxError' }, 'fail'],
    [{ status: undefined }, 'fail'],
  ] as const)('%o → %s', (error, action) => {
    expect(startErrorAction(error)).toBe(action)
  })
})

describe('canDimPause', () => {
  const pause = {
    phase: 'playing',
    paused: true,
    restarting: false,
    panelOpen: false,
    error: false,
  }

  it('затемняет только паузу зрителя', () => {
    expect(canDimPause(pause)).toBe(true)
    expect(canDimPause({ ...pause, paused: false })).toBe(false)
    expect(canDimPause({ ...pause, phase: 'buffering' })).toBe(false)
  })

  it('не затемняет перезапуск, открытую панель и ошибку', () => {
    expect(canDimPause({ ...pause, restarting: true })).toBe(false)
    expect(canDimPause({ ...pause, panelOpen: true })).toBe(false)
    expect(canDimPause({ ...pause, error: true })).toBe(false)
  })
})

describe('следующая серия', () => {
  const base = { available: true, dismissed: false, ended: false }

  it('за 60 с до конца и в конце, если не отменили', () => {
    expect(upNextVisible({ ...base, remaining: 61 })).toBe(false)
    for (const remaining of [60, 41.322, 30, 0])
      expect(upNextVisible({ ...base, remaining })).toBe(true)
    expect(upNextVisible({ ...base, remaining: 300, credits: true })).toBe(
      true,
    )
    expect(upNextVisible({ ...base, remaining: 300, credits: false })).toBe(
      false,
    )
    expect(upNextVisible({ ...base, remaining: 600, ended: true })).toBe(true)
    expect(upNextVisible({ ...base, remaining: 10, dismissed: true })).toBe(
      false,
    )
    expect(upNextVisible({ ...base, remaining: 10, available: false })).toBe(
      false,
    )
    expect(upNextVisible({ ...base, remaining: Number.NaN })).toBe(false)
  })

  it('при активных титрах пульт управляет видимой подсказкой', () => {
    const prompt = (remaining: number, override: Partial<typeof base> = {}) =>
      playerPrompt(upNextVisible({ ...base, remaining, ...override }), true)

    expect(prompt(61)).toBe('skip')
    expect(prompt(30)).toBe('upNext')
    expect(prompt(10, { dismissed: true })).toBe('skip')
    expect(prompt(10, { available: false })).toBe('skip')
  })

  it('отсчёт — остаток целыми вверх', () => {
    expect(countdownOf(12.2)).toBe(13)
    expect(countdownOf(-1)).toBe(0)
    expect(countdownOf(Number.NaN)).toBe(0)
  })
})

describe('bufferProgress', () => {
  it('grows with the buffer ahead', () => {
    expect(bufferProgress(0)).toBe(0)
    expect(bufferProgress(BUFFER_TARGET_BYTES / 2)).toBe(0.5)
  })

  it('moves with every downloaded byte while the run ahead stalls', () => {
    expect(bufferProgress(1024, BUFFER_TARGET_BYTES / 4)).toBe(0.25)
  })

  it('counts a cached run ahead even when nothing downloads', () => {
    expect(bufferProgress(BUFFER_TARGET_BYTES / 2, 0)).toBe(0.5)
  })

  it('never promises a finished buffer', () => {
    expect(bufferProgress(BUFFER_TARGET_BYTES)).toBe(0.99)
    expect(bufferProgress(BUFFER_TARGET_BYTES * 4)).toBe(0.99)
  })
})

describe('errorKeyOf', () => {
  it('про ffmpeg — только когда сервер не смог перекодировать', () => {
    expect(
      errorKeyOf({
        error: 'unsupported',
        reasons: ['VideoCodecNotSupported', 'ToolsMissing'],
      }),
    ).toBe('player.errors.unsupported')
    expect(errorKeyOf({ error: 'unsupported', reasons: [] })).toBe(
      'player.errors.unreadable',
    )
    expect(errorKeyOf({ error: 'unsupported' })).toBe(
      'player.errors.unreadable',
    )
  })

  it('битые данные, движок, место и прочее', () => {
    expect(errorKeyOf({ error: 'corrupt', reasons: [] })).toBe(
      'player.errors.corrupt',
    )
    expect(errorKeyOf({ error: 'engine' })).toBe(
      'player.errors.engine.starting',
    )
    expect(errorKeyOf({ error: 'storage', storageKind: 'cache_limit' })).toBe(
      'player.errors.storage.cache_limit',
    )
    expect(errorKeyOf({ error: undefined })).toBe('player.errors.unknown')
  })
})

describe('mediaFailureAction', () => {
  it('данные у позиции не проверены — повтор', () => {
    expect(
      mediaFailureAction({
        badPieces: 0,
        verifiedToEnd: false,
      }),
    ).toEqual({ action: 'retry', cause: 'unsupported' })
  })

  it('битые куски — повтор и ошибка `corrupt`, даже на проверенных данных', () => {
    expect(
      mediaFailureAction({
        badPieces: 2,
        verifiedToEnd: true,
      }),
    ).toEqual({ action: 'retry', cause: 'corrupt' })
  })

  it('проверенные данные целой раздачи — ошибка формата', () => {
    expect(
      mediaFailureAction({
        badPieces: 0,
        verifiedToEnd: true,
      }),
    ).toEqual({ action: 'fail', cause: 'unsupported' })
  })

  it('у конца файла проверено до конца — ошибка формата', () => {
    expect(
      mediaFailureAction({
        badPieces: 0,
        verifiedToEnd: true,
      }),
    ).toEqual({ action: 'fail', cause: 'unsupported' })
  })
})

describe('playback cache samples', () => {
  const cache = {
    sampledAtSeconds: 100,
    anchorOffset: 700,
    contiguousEndOffset: 900,
    bufferedUntilSeconds: 130,
    verifiedToEnd: false,
  }
  const stats = {
    ...waitingStats,
    uploadSpeed: 0,
    badPieces: 0,
    file: { ...waitingStats.file, playbackCache: cache },
  }
  const input = {
    stats,
    position: 102,
    receivedAt: 100_000,
    now: 102_000,
    failed: false,
  }
  it('accepts a fresh sample but rejects stale, failed, seeked and old-server samples', () => {
    expect(playbackCacheAtPosition(input)).toEqual(cache)
    expect(playbackCacheAtPosition({ ...input, now: 116_000 })).toBeNull()
    expect(playbackCacheAtPosition({ ...input, failed: true })).toBeNull()
    expect(playbackCacheAtPosition({ ...input, position: 120 })).toBeNull()
    expect(playbackCacheAtPosition({ ...input, position: 90 })).toBeNull()
    expect(
      playbackCacheAtPosition({
        ...input,
        stats: { ...stats, file: waitingStats.file },
      }),
    ).toBeNull()
  })
  it('does not infer low cache or done from downloaded bytes or zero lower bounds', () => {
    expect(networkState({ speed: 0, size: 1000, duration: 100 })).toMatchObject(
      { kind: 'signal', low: false },
    )
    expect(
      bufferingStep(
        {
          ...waitingStats,
          file: {
            size: 100,
            downloaded: 100,
            bufferedAhead: BUFFER_TARGET_BYTES,
          },
        },
        20_000,
      ),
    ).toBe('waitingPeers')
    expect(mediaFailureAction({ badPieces: 0, verifiedToEnd: false })).toEqual({
      action: 'retry',
      cause: 'unsupported',
    })
  })
})

it('distinguishes tiny positive torrent speed from a measured zero', () => {
  expect(formatMegabits(0, 'en_US')).toBe('0.0')
  expect(formatMegabits(1, 'en_US')).toBe('<0.1')
  expect(formatMegabits(6249, 'ru_RU')).toBe('<0,1')
  expect(formatMegabits(6250, 'en_US')).toBe('0.1')
})

it('does not diagnose missing peers from malformed external counters', () => {
  for (const invalid of [Number.NaN, Infinity, -1, 1.5]) {
    expect(
      bufferingStep(
        {
          ...waitingStats,
          peers: { connected: invalid, found: 0, seeders: 0 },
        },
        16_000,
      ),
    ).toBe('connecting')
    expect(
      bufferingStep(
        {
          ...waitingStats,
          peers: { connected: 0, found: invalid, seeders: 0 },
        },
        16_000,
      ),
    ).toBe('connecting')
  }
  expect(
    bufferingStep(
      { ...waitingStats, downloadSpeed: 100, downloadSpeedMeasured: false },
      16_000,
    ),
  ).toBe('waitingPeers')
})

it('keeps malformed player positions or ranges unknown while valid empty ranges measure zero', () => {
  const video = (position: number, ranges: [number, number][]) =>
    ({
      currentTime: position,
      buffered: {
        length: ranges.length,
        start: (i: number) => ranges[i]![0],
        end: (i: number) => ranges[i]![1],
      },
    }) as HTMLVideoElement
  for (const position of [Number.NaN, Infinity, -1])
    expect(playerBufferedSeconds(video(position, [[0, 50]]))).toBeNaN()
  for (const range of [
    [Number.NaN, 50],
    [0, Infinity],
    [5, 4],
    [-1, 50],
  ] as [number, number][])
    expect(playerBufferedSeconds(video(20, [range]))).toBeNaN()
  expect(playerBufferedSeconds(video(20, []))).toBe(0)
  expect(playerBufferedSeconds(video(20, [[25, 30]]))).toBe(0)
  expect(playerBufferedSeconds(video(20, [[10, 49]]))).toBe(29)
})

describe('directAudioFallbackCodec', () => {
  const base = {
    mode: 'direct' as const,
    reasons: [] as string[],
    mediaError: 4,
    audioCodec: 'ac3',
    deviceAudio: ['aac', 'ac3', 'eac3', 'dts'],
    deviceHls: true,
    badPieces: 0,
  }

  it.each([
    ['direct ac3 mediaError 4', { audioCodec: 'ac3', mediaError: 4 }, 'ac3'],
    [
      'direct eac3 mediaError 3',
      { audioCodec: 'EAC3 ', mediaError: 3 },
      'eac3',
    ],
    [
      'decode error blocked mid-playback',
      { mediaError: 3, allowDecodeFallback: false },
      null,
    ],
    [
      'source error allowed despite blocked decode',
      { mediaError: 4, allowDecodeFallback: false },
      'ac3',
    ],
    ['direct dts mediaError 4', { audioCodec: 'dts', mediaError: 4 }, 'dts'],
    ['hls mode', { mode: 'hls' as const }, null],
    ['aac codec', { audioCodec: 'aac' }, null],
    ['empty codec', { audioCodec: ' ' }, null],
    ['missing codec', { audioCodec: null }, null],
    ['mediaError aborted', { mediaError: 1 }, null],
    ['mediaError network', { mediaError: 2 }, null],
    ['mediaError undefined', { mediaError: undefined }, null],
    ['bad pieces present', { badPieces: 1 }, null],
    ['hls unsupported by device', { deviceHls: false }, null],
    ['ToolsMissing reason', { reasons: ['ToolsMissing'] }, null],
    ['HlsNotSupported reason', { reasons: ['HlsNotSupported'] }, null],
    ['codec already excluded', { deviceAudio: ['aac'] }, null],
  ])('%s → %s', (_, change, expected) => {
    expect(directAudioFallbackCodec({ ...base, ...change })).toBe(expected)
  })
})

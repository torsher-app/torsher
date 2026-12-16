import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  buildPlaylist,
  encodeSegmentStarts,
  frameAtNearest,
  hasDenseCues,
  HlsTranscode,
  secondsAhead,
  seekTargetOf,
  segmentStarts,
  SegmentTimeoutError,
  TranscodeFailedError,
  TS_OFFSET_SECONDS,
} from './hls.ts'
import { EngineError } from '../engine/client.ts'
import { readCueTimes } from './matroska.ts'
import { hlsTiming, parseProbe } from './probe.ts'
import { planEncode } from './encode.ts'

describe('segmentStarts', () => {
  it('первый разрез — не раньше 2 с, дальше не раньше 2 + k × 6 с', () => {
    const cues = [0, 1.2, 4.7, 9.4, 11.1, 15.8, 20.5, 22.2, 26.9, 31.6]

    expect(segmentStarts(33, cues)).toEqual([0, 4.7, 9.4, 15.8, 20.5, 26.9])
  })

  it('частые точки — первый сегмент около 2 с', () => {
    const cues = Array.from({ length: 20 }, (_, i) => i * 1.001)

    expect(segmentStarts(20, cues).slice(0, 3)).toEqual([0, 2.002, 8.008])
  })

  it('длинный промежуток между точками — один сегмент', () => {
    expect(segmentStarts(40, [0, 25, 31])).toEqual([0, 25, 31])
  })

  it('без точек — равные сегменты', () => {
    expect(segmentStarts(20, null)).toEqual([0, 2, 8, 14])
  })
  it.each([null, [0, 2, 8, 14, 20, 26]])(
    'объединяет короткий хвост с предыдущим сегментом: %j',
    (cues) => {
      expect(segmentStarts(26.021, cues)).toEqual([0, 2, 8, 14, 20])
      expect(segmentStarts(27.999, cues)).toEqual([0, 2, 8, 14, 20])
      expect(segmentStarts(28, cues)).toEqual([0, 2, 8, 14, 20, 26])
      expect(segmentStarts(28.001, cues)).toEqual([0, 2, 8, 14, 20, 26])
    },
  )

  it('короткий файл остаётся целым, длина плейлиста включает хвост', () => {
    expect(segmentStarts(0.021, null)).toEqual([0])
    expect(segmentStarts(2.021, [0, 2])).toEqual([0])
    const playlist = buildPlaylist(
      segmentStarts(26.021, null),
      26.021,
      i => `${i}.ts`,
    )
    expect(playlist).toContain('#EXTINF:6.021000,\n4.ts')
    expect(playlist).not.toContain('5.ts')
    const lengths = [...playlist.matchAll(/#EXTINF:([\d.]+)/g)].map(match =>
      Number(match[1]),
    )
    expect(lengths.reduce((sum, length) => sum + length, 0)).toBeCloseTo(
      26.021,
    )
  })
})

describe('frameAtNearest and encodeSegmentStarts', () => {
  it('rounds half away from zero like FFmpeg AV_ROUND_NEAR_INF without -0', () => {
    expect(frameAtNearest(-0.5, 1)).toBe(-1)
    expect(Object.is(frameAtNearest(-0.49, 1), 0)).toBe(true)
    expect(Object.is(frameAtNearest(0, 24), 0)).toBe(true)
    expect(frameAtNearest(0.01, 24)).toBe(0)
    expect(frameAtNearest(0.5, 1)).toBe(1)
    expect(frameAtNearest(0.042, 24)).toBe(1)
  })

  it('uses nearest frame for firstFrame while keeping segment cuts at or after target', () => {
    // 2.001 * 24 = 48.024 -> firstFrame = 48, so cut 2.0 (48) is skipped.
    expect(encodeSegmentStarts(12, 2.001, 24)).toEqual([0, 8])
    // 1.97 * 24 = 47.28 -> firstFrame = 47, so cut 2.0 (48) is kept.
    expect(encodeSegmentStarts(12, 1.97, 24)).toEqual([0, 2, 8])
  })
})

describe('buildPlaylist', () => {
  it('vOD с длинами сегментов и адресами', () => {
    const playlist = buildPlaylist(
      [0, 9.4, 15.8],
      20,
      i => `${i}.ts?token=t`,
    )

    expect(playlist).toBe(
      [
        '#EXTM3U',
        '#EXT-X-VERSION:3',
        '#EXT-X-PLAYLIST-TYPE:VOD',
        '#EXT-X-TARGETDURATION:10',
        '#EXT-X-MEDIA-SEQUENCE:0',
        '#EXTINF:9.400000,',
        '0.ts?token=t',
        '#EXTINF:6.400000,',
        '1.ts?token=t',
        '#EXTINF:4.200000,',
        '2.ts?token=t',
        '#EXT-X-ENDLIST',
        '',
      ].join('\n'),
    )
  })
})

describe('dense cue detection', () => {
  it('checks a long sparse index in linear work and finds a dense gap near the end', () => {
    const cues = Array.from({ length: 21_601 }, (_, i) => i * 2)
    const starts = Array.from({ length: 7200 }, (_, i) => i * 6)
    let reads = 0
    const counted = new Proxy(cues, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key))
          reads++
        return Reflect.get(target, key, receiver)
      },
    })
    expect(hasDenseCues(starts, counted)).toBe(false)
    expect(reads).toBeLessThan(cues.length * 3 + starts.length * 3)
    const last = starts.at(-1)!
    cues.splice(
      cues.findIndex(time => time > last),
      0,
      last + 0.2,
    )
    reads = 0
    expect(hasDenseCues(starts, counted)).toBe(true)
    expect(reads).toBeLessThan(cues.length * 3 + starts.length * 3)
  })
})

describe('seekTargetOf', () => {
  it('чуть позже начала сегмента, но до следующего', () => {
    expect(seekTargetOf([0, 9.4, 15.8], 0)).toBe(0)
    expect(seekTargetOf([0, 9.4, 15.8], 1)).toBeCloseTo(9.9)
    expect(seekTargetOf([0, 9.4, 9.6], 1)).toBeCloseTo(9.5)
    expect(seekTargetOf([0, 2, 8], 1, [0, 2, 2.2, 8], 0)).toBeCloseTo(2.001)
    expect(seekTargetOf([0, 2, 8], 1, [0, 2, 2.2, 8], 2)).toBeCloseTo(2.1)
  })
})

describe('secondsAhead', () => {
  const starts = [0, 2, 8, 14, 20]

  it('от начала запрошенного сегмента до конца записанного', () => {
    expect(secondsAhead(starts, 24, 3, 1)).toBe(18)
    expect(secondsAhead(starts, 24, 4, 1)).toBe(22)
  })

  it('ничего не запрошено или плеер впереди записанного — ноль', () => {
    expect(secondsAhead(starts, 24, 3, -1)).toBe(0)
    expect(secondsAhead(starts, 24, 1, 3)).toBe(0)
  })
})

function hasFfmpeg() {
  // В `.env.test` ffmpeg нет нарочно: здесь нужен настоящий
  vi.stubEnv('FFMPEG_PATH', 'ffmpeg')
  vi.stubEnv('FFPROBE_PATH', 'ffprobe')

  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    execFileSync('ffprobe', ['-version'], { stdio: 'ignore' })
    return true
  }
  catch {
    return false
  }
}

function packetTimes(path: string, stream: string) {
  return execFileSync('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    stream,
    '-show_entries',
    'packet=pts_time',
    '-of',
    'csv=p=0',
    path,
  ])
    .toString()
    .split('\n')
    .map(line => Number.parseFloat(line))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)
}

function decodedFrame(
  path: string,
  presentationSeconds: number,
  format: 'framemd5' | 'rawvideo',
) {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-copyts',
    '-i',
    path,
    '-map',
    '0:v:0',
    '-vf',
    `select=gte(t\\,${presentationSeconds})`,
    '-frames:v',
    '1',
    '-fps_mode',
    'passthrough',
    ...(format === 'rawvideo' ? ['-pix_fmt', 'gray', '-threads', '1'] : []),
    '-f',
    format,
    'pipe:1',
  ])
}

function frameHash(path: string, presentationSeconds: number) {
  const frame = decodedFrame(path, presentationSeconds, 'framemd5')
    .toString()
    .split('\n')
    .find(line => line && !line.startsWith('#'))
  if (!frame)
    throw new Error(`No decoded frame at ${presentationSeconds}s in ${path}`)

  return frame.split(',').at(-1)!.trim()
}

// The top row of blocks stores the source frame number before either encoding.
function frameNumber(path: string, presentationSeconds: number) {
  const frame = decodedFrame(path, presentationSeconds, 'rawvideo')
  expect(frame.length).toBe(80 * 48)
  let number = 0
  for (let bit = 0; bit < 8; bit++)
    number |= (frame[8 * 80 + bit * 10 + 5]! > 127 ? 1 : 0) << bit

  return number
}

function probeFile(path: string) {
  return parseProbe(
    JSON.parse(
      execFileSync('ffprobe', [
        '-v',
        'error',
        '-show_format',
        '-show_streams',
        '-of',
        'json',
        path,
      ]).toString(),
    ),
    path,
  )
}

// Настоящий ffmpeg: синтетический MKV с неровными ключевыми кадрами,
// AC3 5.1 и встроенными SRT-субтитрами
describe.runIf(hasFfmpeg())('hlsTranscode на ffmpeg', () => {
  let dir = ''
  let file = ''
  let bytes = Buffer.alloc(0)

  // Файл собирается в хуке: тело пропущенного `describe` vitest тоже выполняет
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'torsher-hls-'))
    file = join(dir, 'input.mkv')

    let srt = ''

    for (let i = 0; i < 20; i++) {
      const at = (s: number) =>
        `00:00:${String(Math.floor(s)).padStart(2, '0')},${String(Math.round((s % 1) * 1000)).padStart(3, '0')}`

      srt += `${i + 1}\n${at(i * 2 + 0.2)} --> ${at(i * 2 + 1.5)}\nРеплика ${i + 1}\n\n`
    }

    writeFileSync(join(dir, 'subs.srt'), srt)
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=size=160x90:rate=24',
      '-f',
      'lavfi',
      '-i',
      'sine=f=440:r=48000',
      '-i',
      join(dir, 'subs.srt'),
      '-t',
      '40',
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-map',
      '2',
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-pix_fmt',
      'yuv420p',
      '-bf',
      '2',
      '-g',
      '400',
      '-sc_threshold',
      '0',
      '-force_key_frames',
      'expr:gte(t,n_forced*3.7+mod(n_forced,3))',
      '-c:a',
      'ac3',
      '-ac',
      '6',
      '-c:s',
      'srt',
      file,
    ])
    bytes = readFileSync(file)
  })

  const transcodes: HlsTranscode[] = []

  afterAll(async () => {
    await Promise.all(transcodes.map(job => job.stop()))
    rmSync(dir, { recursive: true, force: true })
  })

  async function job(url = file) {
    const media = probeFile(file)
    const cues = (await readCueTimes(async (start, end) =>
      bytes.subarray(start, Math.min(end, bytes.length)),
    ))!.map(time => time - (media.startTime ?? 0))
    const starts = segmentStarts(40, cues)
    const transcode = new HlsTranscode(
      join(dir, `out-${transcodes.length}`),
      {
        url: () => url,
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [2],
        starts,
        cues,
        videoDelay: media.video?.videoDelay,
        firstVideoTime: cues[0],
        duration: 40,
      },
      { debug: () => {}, warn: () => {} },
    )

    transcodes.push(transcode)
    return { transcode, starts }
  }

  // Ключевой кадр каждую секунду: разрезы по 1 с совпадают с ними
  function steadyMkv() {
    const steady = join(dir, 'steady.mkv')

    if (!existsSync(steady)) {
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=size=160x90:rate=24',
        '-t',
        '40',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-pix_fmt',
        'yuv420p',
        '-bf',
        '0',
        '-g',
        '24',
        '-keyint_min',
        '24',
        '-sc_threshold',
        '0',
        steady,
      ])
    }

    return readFileSync(steady)
  }

  // ffprobe и проверкам нужен путь, а сегмент отдаётся открытым файлом
  async function segmentPath(
    transcode: HlsTranscode,
    index: number,
    signal?: AbortSignal,
  ) {
    const file = await transcode.segment(index, signal)

    await file.close()
    return join(transcode.dir, `${index}.ts`)
  }

  it('remux with a delayed first video timestamp cuts at the indexed keyframes', async () => {
    const delayed = join(dir, 'delayed.mkv')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      file,
      '-map',
      '0:v',
      '-map',
      '0:a',
      '-c',
      'copy',
      '-output_ts_offset',
      '0.083',
      delayed,
    ])
    const bytes = readFileSync(delayed)
    const media = probeFile(delayed)
    const cues = (await readCueTimes(async (a, b) =>
      bytes.subarray(a, b),
    ))!.map(time => time - (media.startTime ?? 0))
    expect(cues[0]).toBeGreaterThan(0)
    const starts = segmentStarts(40.1, cues)
    const transcode = new HlsTranscode(
      join(dir, `out-${transcodes.length}`),
      {
        url: () => delayed,
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [],
        starts,
        duration: 40.1,
        firstVideoTime: cues![0],
      },
      { debug: () => {}, warn: () => {} },
    )
    transcodes.push(transcode)
    const sourcePackets = packetTimes(delayed, 'v')
      .map(time => time - (media.startTime ?? 0))
      .sort((a, b) => a - b)
    const outputPackets: number[] = []
    for (const index of [...starts.keys(), starts.length - 1, 2]) {
      const path = await segmentPath(transcode, index)
      const times = packetTimes(path, 'v')
      if (outputPackets.length < sourcePackets.length)
        outputPackets.push(...times.map(time => time - TS_OFFSET_SECONDS))
      const first = index === 0 ? cues![0]! : starts[index]!
      expect(times[0]).toBeCloseTo(first + TS_OFFSET_SECONDS, 2)
      if ([0, 2, starts.length - 1].includes(index)) {
        const target = first + 0.1
        expect(frameHash(path, target + TS_OFFSET_SECONDS)).toBe(
          frameHash(delayed, target + (media.startTime ?? 0)),
        )
      }
      expect(Math.max(...times)).toBeLessThan(
        (starts[index + 1] ?? 40.1) + TS_OFFSET_SECONDS,
      )
    }
    expect(outputPackets).toHaveLength(sourcePackets.length)
    outputPackets
      .sort((a, b) => a - b)
      .forEach((time, i) => {
        expect(time).toBeCloseTo(sourcePackets[i]!, 3)
      })
  }, 30_000)

  it('сегменты подряд и после перезапуска совпадают с плейлистом', async () => {
    const { transcode, starts } = await job()
    const last = starts.length - 1

    expect(starts.length).toBeGreaterThan(4)

    const offsets: number[] = []

    for (const index of [0, 1, last, 2]) {
      const path = await segmentPath(transcode, index)
      const video = packetTimes(path, 'v')
      const end = starts[index + 1] ?? 40
      // Метки сегментов сдвинуты на общий сдвиг — одинаково у всех запусков
      const offset = video[0]! - starts[index]!

      offsets.push(offset)
      expect(offset).toBeCloseTo(TS_OFFSET_SECONDS, 1)
      expect(video.at(-1)!).toBeLessThan(end + offset)
    }

    expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThan(0.01)
  }, 60_000)

  it('bounds cuts by video and keeps only the selected audio tail in the final segment', async () => {
    const path = join(dir, 'different-lengths.mkv')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'color=s=80x48:r=10:d=60',
      '-f',
      'lavfi',
      '-i',
      'sine=r=8000:d=60',
      '-f',
      'lavfi',
      '-i',
      'sine=r=8000:d=75',
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-map',
      '2:a',
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-bf',
      '0',
      '-g',
      '20',
      '-sc_threshold',
      '0',
      '-c:a',
      'aac',
      path,
    ])
    const media = probeFile(path)
    const bytes = readFileSync(path)
    const cues = (await readCueTimes(async (a, b) =>
      bytes.subarray(a, b),
    ))!.map(time => time - (media.startTime ?? 0))
    const rawDuration = media.duration
    for (const audioStream of [1, 2]) {
      const timing = hlsTiming(media, audioStream)
      expect(timing.videoEnd).toBeCloseTo(60, 0)
      expect(timing.duration).toBeCloseTo(audioStream === 1 ? 60 : 75, 0)
      const starts = segmentStarts(timing.videoEnd!, cues)
      expect(starts.every(time => time < timing.videoEnd!)).toBe(true)
      const transcode = new HlsTranscode(
        join(dir, `out-${transcodes.length}`),
        {
          url: () => path,
          videoStream: 0,
          audioStream,
          audio: 'copy',
          subtitleStreams: [],
          starts,
          cues,
          videoDelay: 0,
          firstVideoTime: cues[0],
          duration: timing.duration!,
        },
        { debug: () => {}, warn: () => {} },
      )
      transcodes.push(transcode)
      const last = starts.length - 1
      for (const index of [last, 0, 3]) {
        const output = await segmentPath(transcode, index)
        const video = packetTimes(output, 'v')
        const first = index === 0 ? cues[0]! : starts[index]!
        expect(video[0]! - TS_OFFSET_SECONDS).toBeCloseTo(first, 2)
        if (index === last) {
          const audio = packetTimes(output, 'a')
          expect(audio.at(-1)! - TS_OFFSET_SECONDS).toBeCloseTo(
            timing.duration!,
            0,
          )
          expect(video.at(-1)! - TS_OFFSET_SECONDS).toBeLessThan(
            timing.videoEnd!,
          )
        }
      }
      const playlist = buildPlaylist(
        starts,
        transcode.duration,
        i => `${i}.ts`,
      )
      const total = [...playlist.matchAll(/#EXTINF:([\d.]+)/g)].reduce(
        (sum, match) => sum + Number(match[1]),
        0,
      )
      expect(total).toBeCloseTo(timing.duration!, 4)
    }
    expect(media.duration).toBe(rawDuration)
  }, 30_000)

  it.each([0, 2])(
    'dense 0.2-second Cues with %i B frames preserve fresh seek PTS',
    async (bframes) => {
      const path = join(dir, `dense-${bframes}.mkv`)
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=80x48:r=25:d=12',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-bf',
        String(bframes),
        '-g',
        '5',
        '-keyint_min',
        '5',
        '-sc_threshold',
        '0',
        path,
      ])
      const media = probeFile(path)
      const bytes = readFileSync(path)
      const cues = (await readCueTimes(async (a, b) =>
        bytes.subarray(a, b),
      ))!.map(time => time - (media.startTime ?? 0))
      const encode = bframes
        ? planEncode(
            media.video!,
            {
              encoder: 'software',
              device: null,
              lowPower: false,
              decode: [],
              maxHeight: 720,
              toneMapping: null,
              toneMappingMaxHeight: 720,
            },
            null,
            null,
          )
        : null
      const starts = segmentStarts(media.duration!, encode ? null : cues)
      const transcode = new HlsTranscode(
        join(dir, `out-${transcodes.length}`),
        {
          url: () => path,
          videoStream: 0,
          audioStream: null,
          audio: 'copy',
          subtitleStreams: [],
          starts,
          cues,
          videoDelay: media.video?.videoDelay,
          firstVideoTime: cues[0],
          duration: media.duration!,
          encode,
        },
        { debug: () => {}, warn: () => {} },
      )
      transcodes.push(transcode)
      for (const index of [starts.length - 1, 0, 1]) {
        const output = await segmentPath(transcode, index)
        const pts = packetTimes(output, 'v').map(
          time => time - TS_OFFSET_SECONDS,
        )
        expect(pts[0]).toBeCloseTo(starts[index]!, 2)
        expect(pts.at(-1)!).toBeLessThan(starts[index + 1] ?? media.duration!)
      }
    },
    30_000,
  )

  it('normalizes a TS origin near one hour and keeps encoded seeks on the same clock', async () => {
    const path = join(dir, 'origin.ts')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=s=80x48:r=25:d=6',
      '-f',
      'lavfi',
      '-i',
      'sine=r=48000:d=6',
      '-vf',
      `geq=lum='if(lt(Y,16),if(bitand(floor(N/pow(2,floor(X/10))),1),235,16),lum(X,Y))':cb='cb(X,Y)':cr='cr(X,Y)'`,
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-bf',
      '0',
      '-g',
      '25',
      '-c:a',
      'aac',
      '-muxdelay',
      '0',
      '-output_ts_offset',
      '3600',
      path,
    ])
    const media = probeFile(path)
    expect(media.startTime).toBeGreaterThan(3599)
    const timing = hlsTiming(media, 1)
    const starts = segmentStarts(timing.videoEnd!, null, 2)
    const encode = planEncode(
      media.video!,
      {
        encoder: 'software',
        device: null,
        lowPower: false,
        decode: [],
        maxHeight: 720,
        toneMapping: null,
        toneMappingMaxHeight: 720,
      },
      null,
      null,
    )
    const transcode = new HlsTranscode(
      join(dir, `out-${transcodes.length}`),
      {
        url: () => path,
        videoStream: 0,
        audioStream: 1,
        audio: 'copy',
        subtitleStreams: [],
        starts,
        duration: timing.duration!,
        encode,
      },
      { debug: () => {}, warn: () => {} },
    )
    transcodes.push(transcode)
    for (const index of [starts.length - 1, 0, 1]) {
      const output = await segmentPath(transcode, index)
      const pts = packetTimes(output, 'v').map(
        time => time - TS_OFFSET_SECONDS,
      )
      expect(Math.abs(pts[0]! - starts[index]!)).toBeLessThan(0.05)
      expect(pts.at(-1)!).toBeLessThan(
        (starts[index + 1] ?? timing.duration!) + 0.05,
      )
      const target = starts[index]! + 0.37
      const directFrame = frameNumber(path, target + media.startTime!)
      const hlsFrame = frameNumber(output, target + TS_OFFSET_SECONDS)
      expect(directFrame).toBeGreaterThan(0)
      expect(Math.abs(hlsFrame - directFrame)).toBeLessThanOrEqual(1)
      const audio = packetTimes(output, 'a').map(
        time => time - TS_OFFSET_SECONDS,
      )
      // A fresh encoded seek trims copied audio; cached sequential segments
      // may include the muxer's small audio preroll around the cut.
      const preroll = index === starts.length - 1 ? 0.03 : 0.15
      expect(audio[0]!).toBeGreaterThanOrEqual(starts[index]! - preroll)
      expect(audio.at(-1)!).toBeLessThan(timing.duration! + 0.05)
    }
  }, 30_000)

  it('normalizes extracted embedded subtitle timestamps with a nonzero Matroska origin', async () => {
    const path = join(dir, 'subtitle-origin.mkv')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      file,
      '-map',
      '0',
      '-c',
      'copy',
      '-output_ts_offset',
      '100',
      path,
    ])
    const media = probeFile(path)
    const bytes = readFileSync(path)
    const cues = (await readCueTimes(async (a, b) =>
      bytes.subarray(a, b),
    ))!.map(time => time - (media.startTime ?? 0))
    const timing = hlsTiming(media, 1)
    const starts = segmentStarts(timing.videoEnd!, cues)
    const transcode = new HlsTranscode(
      join(dir, `out-${transcodes.length}`),
      {
        url: () => path,
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [2],
        starts,
        cues,
        videoDelay: media.video?.videoDelay,
        firstVideoTime: cues[0],
        duration: timing.duration!,
      },
      { debug: () => {}, warn: () => {} },
    )
    transcodes.push(transcode)
    await segmentPath(transcode, starts.length - 1)
    const extracted = await transcode.cues(2)
    expect(extracted.length).toBeGreaterThan(0)
    const first = extracted[0]!
    expect(first.start).toBeGreaterThan(starts.at(-1)! - 2)
    expect(first.end).toBeLessThan(41)
    const pts = packetTimes(
      join(transcode.dir, `${starts.length - 1}.ts`),
      'v',
    )
    expect(pts[0]! - TS_OFFSET_SECONDS).toBeCloseTo(starts.at(-1)!, 2)
  }, 30_000)

  it('на месте данных нули — ошибка, а не пустой сегмент', async () => {
    // Так выглядит недокачанный кусок, который движок считает готовым
    const broken = Buffer.from(bytes)
    const zeros = join(dir, 'zeros.mkv')

    broken.fill(
      0,
      Math.floor(bytes.length * 0.3),
      Math.floor(bytes.length * 0.95),
    )
    writeFileSync(zeros, broken)

    const { transcode, starts } = await job(zeros)

    await expect(
      transcode.segment(Math.floor(starts.length / 2)),
    ).rejects.toBeInstanceOf(TranscodeFailedError)
  }, 60_000)

  it('встроенные субтитры копятся тем же процессом', async () => {
    const { transcode, starts } = await job()

    await segmentPath(transcode, starts.length - 1)
    const cues = await transcode.cues(2)
    const tail = cues.filter(cue => cue.start >= starts.at(-1)! - 1)

    expect(tail.length).toBeGreaterThan(0)
    expect(tail[0]!.text).toMatch(/^Реплика \d+$/)
  }, 60_000)
  function listOf(transcode: HlsTranscode, runId: number) {
    const path = join(transcode.dir, `list-${runId}.csv`)

    return existsSync(path)
      ? readFileSync(path, 'utf8')
          .split('\n')
          .map(line => Number.parseInt(line, 10))
          .filter(Number.isInteger)
      : []
  }

  it('остановка во время старта не запускает ffmpeg', async () => {
    const debug = vi.fn()
    const transcode = new HlsTranscode(
      join(dir, 'out-stopped'),
      {
        url: () => file,
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [],
        starts: segmentStarts(40, null),
        duration: 40,
      },
      { debug, warn: () => {} },
    )

    transcodes.push(transcode)

    const pending = transcode.segment(0).catch(() => {})

    await transcode.stop()
    await pending

    expect(debug).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.stringContaining('ffmpeg run'),
    )
    expect(existsSync(transcode.dir)).toBe(false)
  })

  it('перемотка назад не отдаёт сегмент прошлого запуска', async () => {
    const { transcode, starts } = await job()
    const far = Math.min(6, starts.length - 1)
    const back = far - 3

    await segmentPath(transcode, far)
    await segmentPath(transcode, back)

    // Сегменты с места перемотки — только из списка нового запуска: старые
    // файлы новый ffmpeg перезапишет
    const current = listOf(transcode, 2)

    for (const index of transcode.readySegments()) {
      if (index >= back)
        expect(current).toContain(index)
    }

    const path = await segmentPath(transcode, far)

    expect(listOf(transcode, 2)).toContain(far)
    expect(statSync(path).size % 188).toBe(0)
  }, 60_000)

  it('сегмент, удалённый как старый, перезапускает ffmpeg', async () => {
    const body = steadyMkv()
    const stallAt = Math.floor(body.length * 0.9)
    let stalled = false
    // Первое чтение подряд через границу встаёт на ней: первый запуск жив и
    // ждёт данных. Дальше файл отдаётся целиком: следующий запуск идёт к
    // `Cues` в конце файла и, если это ближе окна TCP, не переподключается, а
    // дочитывает тот же ответ — встань он, ffmpeg ждал бы до `-rw_timeout`
    const server = createServer((request, response) => {
      const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '')
      const start = range ? Number(range[1]) : 0
      const end = range?.[2]
        ? Math.min(Number(range[2]), body.length - 1)
        : body.length - 1

      if (start >= body.length) {
        response.statusCode = 416
        response.end()
        return
      }

      response.statusCode = range ? 206 : 200
      response.setHeader('Accept-Ranges', 'bytes')
      response.setHeader('Content-Length', end - start + 1)

      if (range) {
        response.setHeader(
          'Content-Range',
          `bytes ${start}-${end}/${body.length}`,
        )
      }

      if (!stalled && start < stallAt && end >= stallAt) {
        stalled = true
        response.write(body.subarray(start, stallAt))
        return
      }

      response.end(body.subarray(start, end + 1))
    })

    await new Promise<void>(resolve =>
      server.listen(0, '127.0.0.1', resolve),
    )

    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/steady.mkv`
    const runs: string[] = []
    const transcode = new HlsTranscode(
      join(dir, 'out-dropped'),
      {
        url: () => url,
        videoStream: 0,
        audioStream: null,
        audio: 'aac',
        subtitleStreams: [],
        starts: segmentStarts(40, null, 1),
        duration: 40,
      },
      {
        debug: (...args: unknown[]) => runs.push(String(args.at(-1))),
        warn: () => {},
      },
    )

    transcodes.push(transcode)

    try {
      for (const index of [0, 4, 8, 12, 16, 20, 24, 28, 30])
        await segmentPath(transcode, index)

      // Старые сегменты удалены к ответу, а не когда-нибудь после
      expect(existsSync(join(transcode.dir, '8.ts'))).toBe(false)

      // Один запуск с начала прошёл сегмент 2: иначе его перезапустило бы и
      // прежнее условие — запрос позади начала запуска
      expect(runs).toEqual(['hls: ffmpeg run 1 from segment 0'])

      await vi.waitFor(() =>
        expect(transcode.readySegments()).not.toContain(2),
      )

      // Без перезапуска ответ пришёл бы только по таймауту ожидания в 60 с:
      // ждём вдвое меньше и проверяем, был ли перезапуск
      const path = await segmentPath(
        transcode,
        2,
        AbortSignal.timeout(30_000),
      ).catch((err: unknown) => err)

      expect(runs).toEqual([
        'hls: ffmpeg run 1 from segment 0',
        'hls: ffmpeg run 2 from segment 2',
      ])
      expect(path).toBeTypeOf('string')
      expect(statSync(path as string).size).toBeGreaterThan(0)
    }
    finally {
      await transcode.stop()
      server.closeAllConnections()
      server.close()
    }
  }, 60_000)

  it('ffmpeg без сегмента к дедлайну убит, следующий запрос запускает новый', async () => {
    const body = steadyMkv()
    const stallAt = Math.floor(body.length * 0.3)
    let stalling = true
    // Зависший движок: отдаёт начало файла и держит соединение без байтов
    const server = createServer((request, response) => {
      const range = /bytes=(\d+)-/.exec(request.headers.range ?? '')
      const start = range ? Number(range[1]) : 0

      response.statusCode = range ? 206 : 200
      response.setHeader('Accept-Ranges', 'bytes')
      response.setHeader('Content-Length', body.length - start)

      if (range) {
        response.setHeader(
          'Content-Range',
          `bytes ${start}-${body.length - 1}/${body.length}`,
        )
      }

      if (stalling) {
        response.write(body.subarray(start, Math.max(start, stallAt)))
        return
      }

      response.end(body.subarray(start))
    })

    await new Promise<void>(resolve =>
      server.listen(0, '127.0.0.1', resolve),
    )

    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/steady.mkv`
    const runs: string[] = []
    const warn = vi.fn()
    const transcode = new HlsTranscode(
      join(dir, 'out-stalled'),
      {
        url: () => url,
        videoStream: 0,
        audioStream: null,
        audio: 'aac',
        subtitleStreams: [],
        starts: segmentStarts(40, null, 1),
        duration: 40,
        segmentWaitMs: 3000,
      },
      { debug: (...args: unknown[]) => runs.push(String(args.at(-1))), warn },
    )

    transcodes.push(transcode)

    try {
      await expect(transcode.segment(20)).rejects.toBeInstanceOf(
        SegmentTimeoutError,
      )
      expect(warn).toHaveBeenCalledWith(
        'hls: ffmpeg run 1 stalled before segment 20, killed',
      )

      stalling = false

      const path = await segmentPath(transcode, 20)

      expect(runs).toEqual([
        'hls: ffmpeg run 1 from segment 20',
        'hls: ffmpeg run 2 from segment 20',
      ])
      expect(statSync(path).size).toBeGreaterThan(0)
    }
    finally {
      await transcode.stop()
      server.closeAllConnections()
      server.close()
    }
  }, 60_000)

  it('движок недоступен на перезапуске — готовые сегменты остаются', async () => {
    let engineDown = false
    const starts = segmentStarts(40, null)
    const transcode = new HlsTranscode(
      join(dir, 'out-engine-down'),
      {
        url: () => {
          if (engineDown) {
            throw new EngineError(
              'unavailable',
              'Torrent engine is not running',
            )
          }
          return file
        },
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [],
        starts,
        duration: 40,
      },
      { debug: () => {}, warn: () => {} },
    )

    transcodes.push(transcode)

    const far = Math.min(6, starts.length - 1)

    await segmentPath(transcode, far)
    engineDown = true

    // Временная недоступность движка — не провал перепаковки: клиент повторит
    await expect(transcode.segment(far - 3)).rejects.toBeInstanceOf(
      EngineError,
    )
    expect(transcode.readySegments()).toContain(far)
    expect(existsSync(join(transcode.dir, `${far}.ts`))).toBe(true)
  }, 60_000)

  it('перезапуск берёт актуальный адрес потока', async () => {
    let url = join(dir, 'missing.mkv')
    const transcode = new HlsTranscode(
      join(dir, 'out-url'),
      {
        url: () => url,
        videoStream: 0,
        audioStream: 1,
        audio: 'aac',
        subtitleStreams: [],
        starts: segmentStarts(40, null),
        duration: 40,
      },
      { debug: () => {}, warn: () => {} },
    )

    transcodes.push(transcode)

    await expect(transcode.segment(0)).rejects.toBeInstanceOf(
      TranscodeFailedError,
    )

    url = file

    const path = await segmentPath(transcode, 0)

    expect(statSync(path).size).toBeGreaterThan(0)
  }, 60_000)

  it('ушёл вперёд от плеера — ffmpeg на паузе, плеер догнал — продолжает', async () => {
    const body = steadyMkv()
    const chunk = Math.ceil(body.length / 200)
    // Вход приходит медленно, как из торрента: без паузы ffmpeg дописал бы
    // все 40 сегментов за пару секунд
    const server = createServer((request, response) => {
      const range = /bytes=(\d+)-/.exec(request.headers.range ?? '')
      const start = range ? Number(range[1]) : 0

      response.statusCode = range ? 206 : 200
      response.setHeader('Accept-Ranges', 'bytes')
      response.setHeader('Content-Length', body.length - start)

      if (range) {
        response.setHeader(
          'Content-Range',
          `bytes ${start}-${body.length - 1}/${body.length}`,
        )
      }

      let offset = start
      const timer = setInterval(() => {
        if (offset >= body.length) {
          clearInterval(timer)
          response.end()
          return
        }

        response.write(body.subarray(offset, offset + chunk))
        offset += chunk
      }, 15)

      response.on('close', () => clearInterval(timer))
    })

    await new Promise<void>(resolve =>
      server.listen(0, '127.0.0.1', resolve),
    )

    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/steady.mkv`
    const transcode = new HlsTranscode(
      join(dir, 'out-throttled'),
      {
        url: () => url,
        videoStream: 0,
        audioStream: null,
        audio: 'aac',
        subtitleStreams: [],
        starts: segmentStarts(40, null, 1),
        duration: 40,
        ahead: { seconds: 5, checkMs: 50 },
      },
      { debug: () => {}, warn: () => {} },
    )

    transcodes.push(transcode)

    try {
      await segmentPath(transcode, 0)

      // Встал на запасе: дальше нескольких сегментов за запасом не пишет
      await vi.waitFor(
        () => expect(transcode.readySegments().length).toBeGreaterThan(4),
        { timeout: 10_000 },
      )
      await new Promise(resolve => setTimeout(resolve, 1500))

      const held = Math.max(...transcode.readySegments())

      expect(held).toBeLessThan(12)

      // Плеер запросил следующий сегмент за записанным — ffmpeg продолжает
      // тот же запуск, а не начинает заново
      const path = await segmentPath(
        transcode,
        held + 1,
        AbortSignal.timeout(20_000),
      )

      expect(statSync(path).size).toBeGreaterThan(0)
    }
    finally {
      await transcode.stop()
      server.closeAllConnections()
      server.close()
    }
  }, 60_000)
})

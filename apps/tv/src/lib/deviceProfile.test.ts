import { describe, expect, it } from 'vitest'
import {
  deviceProfileOf,
  webosRoomProfile,
  withoutAudioCodecs,
} from './deviceProfile.ts'

function supportOf(
  types: string[],
  options: { webos?: boolean, audioTracks?: boolean } = {},
) {
  const has = (type: string) => types.includes(type)

  return {
    canPlay: has,
    mse: has,
    audioTracks: options.audioTracks ?? false,
    webos: options.webos ?? false,
  }
}

// Ответы Chrome на Mac: MKV и AC3 не объявляет
const CHROME = [
  'video/mp4',
  'video/webm',
  'video/mp4; codecs="avc1.640029"',
  'video/webm; codecs="vp9"',
  'audio/mp4; codecs="mp4a.40.2"',
  'audio/mpeg',
  'audio/webm; codecs="opus"',
  'video/mp4; codecs="avc1.42E01E,mp4a.40.2"',
]

describe('deviceProfileOf', () => {
  it('chrome: без MKV и AC3, с HLS через MSE', () => {
    expect(deviceProfileOf(supportOf(CHROME))).toEqual({
      containers: ['mp4', 'webm'],
      video: ['h264', 'vp9'],
      audio: ['aac', 'mp3', 'opus'],
      audioTracks: false,
      embeddedSubtitles: false,
      hls: true,
    })
  })

  it('webOS: MKV, HEVC, AC3 и E-AC3 — всегда, дорожки переключает сам', () => {
    expect(
      deviceProfileOf(supportOf(CHROME, { webos: true, audioTracks: true })),
    ).toMatchObject({
      containers: ['mp4', 'webm', 'mkv', 'ts'],
      video: ['h264', 'vp9', 'hevc'],
      audio: ['aac', 'mp3', 'opus', 'ac3', 'eac3'],
      audioTracks: true,
    })
  })

  it('браузер с AC3 и MKV', () => {
    const profile = deviceProfileOf(
      supportOf([...CHROME, 'video/x-matroska', 'audio/mp4; codecs="ac-3"']),
    )

    expect(profile.containers).toContain('mkv')
    expect(profile.audio).toContain('ac3')
  })

  it('без MSE и нативного HLS — HLS нет', () => {
    expect(deviceProfileOf(supportOf(['video/mp4'])).hls).toBe(false)
    expect(
      deviceProfileOf(supportOf(['application/vnd.apple.mpegurl'])).hls,
    ).toBe(true)
  })
})

describe('webosRoomProfile', () => {
  it('requests HLS with H.264 and AAC on a webOS device with MSE', () => {
    expect(
      webosRoomProfile(supportOf(CHROME, { webos: true, audioTracks: true })),
    ).toEqual({
      containers: [],
      video: ['h264'],
      audio: ['aac'],
      audioTracks: false,
      embeddedSubtitles: false,
      hls: true,
    })
  })

  it('requires MSE even if the device has built-in HLS', () => {
    expect(
      webosRoomProfile(
        supportOf(['application/vnd.apple.mpegurl'], { webos: true }),
      ).hls,
    ).toBe(false)
  })
})

describe('withoutAudioCodecs', () => {
  it('returns the same profile when nothing is excluded or audio is empty', () => {
    const profile = deviceProfileOf(supportOf(CHROME))
    const empty = { ...profile, audio: [] }

    expect(withoutAudioCodecs(profile, new Set())).toBe(profile)
    expect(withoutAudioCodecs(empty, new Set(['ac3']))).toBe(empty)
  })

  it('removes excluded codecs without mutating the original profile', () => {
    const profile = deviceProfileOf(
      supportOf([...CHROME, 'audio/mp4; codecs="ac-3"']),
    )
    const filtered = withoutAudioCodecs(profile, new Set(['ac3', 'dts']))

    expect(filtered).not.toBe(profile)
    expect(filtered).toEqual({
      ...profile,
      audio: ['aac', 'mp3', 'opus'],
    })
    expect(profile.audio).toContain('ac3')
  })
})

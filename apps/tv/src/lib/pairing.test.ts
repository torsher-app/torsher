import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formatCode,
  guestPairUrl,
  panelAddress,
  panelPairUrl,
  POLL_BACKOFF_MS,
  POLL_MS,
  pollStep,
} from './pairing.ts'

describe('formatCode', () => {
  it('делит код на тройки', () => {
    expect(formatCode('ABCDEF')).toBe('ABC DEF')
  })
})

describe('panelAddress', () => {
  it('адрес панели рядом с витриной, без протокола и хэша', () => {
    expect(
      panelAddress(
        { href: 'http://192.168.1.10:8080/?platform=tv#/connect' },
        './',
      ),
    ).toBe('192.168.1.10:8080/panel')
    expect(
      panelAddress({ href: 'http://192.168.1.10:8080/index.html#/' }, './'),
    ).toBe('192.168.1.10:8080/panel')
  })

  it('за прокси с подпутём', () => {
    expect(
      panelAddress({ href: 'https://media.example.com/torsher/#/' }, './'),
    ).toBe('media.example.com/torsher/panel')
  })

  it('витрина открыта на чужом пути — адрес от её базы', () => {
    expect(
      panelAddress(
        { href: 'http://localhost:5173/panel/auth/login?next=%2F#/connect' },
        '/',
      ),
    ).toBe('localhost:5173/panel')
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('panelPairUrl & guestPairUrl', () => {
  it('строит ссылку на диалог подключения в панели с параметром pair', () => {
    vi.stubGlobal('__DEMO__', false)
    expect(
      panelPairUrl(
        'ABC123',
        { href: 'http://192.168.1.10:8080/?platform=tv#/connect' },
        './',
      ),
    ).toBe('http://192.168.1.10:8080/panel/people?pair=ABC123')
    expect(
      panelPairUrl(
        'ABC123',
        { href: 'https://media.example.com/torsher/#/' },
        './',
      ),
    ).toBe('https://media.example.com/torsher/panel/people?pair=ABC123')
  })

  it('в demo-режиме дописывает pair внутрь hash-маршрута панели', () => {
    vi.stubGlobal('__DEMO__', true)
    expect(
      panelPairUrl(
        'ABC123',
        { href: 'https://torsher.app/demo/tv/#/connect' },
        './',
      ),
    ).toBe('https://torsher.app/demo/#/people?pair=ABC123')
  })

  it('строит ссылку для гостя без platform=tv и с кодом в hash', () => {
    expect(
      guestPairUrl(
        'XYZ789',
        { href: 'http://192.168.1.10:8080/?platform=tv#/guest/pair' },
        './',
      ),
    ).toBe('http://192.168.1.10:8080/#/guest/devices?code=XYZ789')
    expect(
      guestPairUrl(
        'XYZ789',
        { href: 'https://media.example.com/torsher/index.html#/guest/pair' },
        './',
      ),
    ).toBe('https://media.example.com/torsher/#/guest/devices?code=XYZ789')
  })
})

describe('pollStep', () => {
  it('ждёт подтверждения', () => {
    expect(pollStep({ status: 'pending' })).toEqual({
      kind: 'wait',
      ms: POLL_MS,
    })
    expect(pollStep({ status: 'approved' })).toEqual({ kind: 'approved' })
  })

  it('истёкший или забытый код меняет на новый', () => {
    expect(pollStep({ status: 'expired' })).toEqual({ kind: 'restart' })
    expect(pollStep({ error: 404 })).toEqual({ kind: 'restart' })
  })

  it('без ответа и при лимите опрашивает реже', () => {
    expect(pollStep({ error: undefined })).toEqual({
      kind: 'wait',
      ms: POLL_BACKOFF_MS,
    })
    expect(pollStep({ error: 429 })).toEqual({
      kind: 'wait',
      ms: POLL_BACKOFF_MS,
    })
  })
})

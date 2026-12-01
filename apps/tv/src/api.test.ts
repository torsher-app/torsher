import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  api,
  loadErrorOf,
  onProfileRequired,
  onSessionExpired,
} from './api.ts'
import { guestSession } from './lib/guestSession.ts'

function respond(status: number, body: object) {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
    ),
  )
}

describe('api of the showcase', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    onProfileRequired(() => {})
    onSessionExpired(() => {})
    guestSession.value = undefined
  })

  it('reports that the server wants a profile chosen', async () => {
    const handler = vi.fn()

    onProfileRequired(handler)
    respond(403, { message: 'profile_required' })

    await expect(api.mine.getMine()).rejects.toThrow()
    expect(handler).toHaveBeenCalledOnce()
  })

  it('keeps a guest signed in when an owner-only endpoint returns 401', async () => {
    const expired = vi.fn()
    onSessionExpired(expired)
    guestSession.value = {
      id: 'guest',
      username: 'guest',
      profileId: 'guest-profile',
      kind: 'browser',
      canRequest: true,
      profile: {
        id: 'guest-profile',
        name: 'Guest',
        color: 'blue',
        language: null,
        ageLimit: null,
        hasPin: false,
        posterRatings: [],
        player: {
          autoNext: true,
          subtitleSize: 'm',
          subtitleBackground: 'box',
        },
      },
    }
    respond(401, { message: 'Unauthorized' })

    await expect(api.profiles.getProfiles()).rejects.toThrow()
    expect(fetch).toHaveBeenCalledOnce()
    expect(expired).not.toHaveBeenCalled()
    expect(guestSession.value?.profileId).toBe('guest-profile')
  })

  it('leaves other refusals to the screen', async () => {
    const handler = vi.fn()

    onProfileRequired(handler)
    respond(403, { message: 'Forbidden' })

    await expect(api.mine.getMine()).rejects.toThrow()
    respond(404, { message: 'profile_required' })
    await expect(api.mine.getMine()).rejects.toThrow()
    expect(handler).not.toHaveBeenCalled()
  })
})

// Exercise the real fetch core (including its automatic GET retry).
describe('catalog load errors', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    [undefined, 'unavailable'],
    ['config', 'notConfigured'],
    ['unknown', 'unavailable'],
  ] as const)(
    'classifies 503 with reason %s as %s',
    async (reason, expected) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(
          async () =>
            new Response(JSON.stringify({ message: 'Service unavailable' }), {
              status: 503,
              headers: reason ? { 'X-Torsher-Catalog-Error': reason } : {},
            }),
        ),
      )
      const error = await api.catalog
        .getCatalogTitle('tmdb:tv:1396')
        .catch(error => error)
      expect(loadErrorOf(error)).toBe(expected)
    },
  )

  it('handles a proxy HTML response without claiming a missing key', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Service unavailable', { status: 503 })),
    )
    const error = await api.catalog
      .getCatalogTitle('tmdb:tv:1396')
      .catch(error => error)
    expect(loadErrorOf(error)).toBe('unavailable')
    expect(loadErrorOf(new TypeError('offline'))).toBe('unknown')
  })
})

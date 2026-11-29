import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import { ACCESS_TOKEN_COOKIE } from '../config.ts'
import { getDb, migrateDb } from '../db/index.ts'
import {
  libraries,
  libraryFolders,
  libraryNotifyConnections,
  users,
} from '../db/schema.ts'
import { netResolveDeps } from '../services/net/index.ts'
import { trustedHttpDeps } from '../services/net/trustedHttp.ts'
import { signToken } from '../utils/token.ts'

const app = createApp()
const base = '/api/storage/media-servers'
const owner = {
  [ACCESS_TOKEN_COOKIE]: signToken('notify-owner', 'user_access'),
}
const token = 'synthetic-notify-key'
const lan = ['192.168.20.12']
const binding = {
  folderId: 'notify-root',
  localRoot: '',
  branch: 'movies',
  libraryId: 'movie-library',
  location: '/media',
  remoteRoot: '/media/movies',
}

beforeAll(async () => {
  await migrateDb()
  binding.localRoot = await mkdtemp(join(tmpdir(), 'torsher-notify-route-'))
  getDb()
    .insert(users)
    .values({
      id: 'notify-owner',
      username: 'Notify owner',
      passwordHash: 'unused',
    })
    .run()
  getDb()
    .insert(libraries)
    .values({
      id: 'notify-library',
      managed: true,
      name: 'Notify library',
      kind: 'video',
    })
    .run()
  getDb()
    .insert(libraryFolders)
    .values({
      id: binding.folderId,
      libraryId: 'notify-library',
      path: binding.localRoot,
    })
    .run()
})

afterEach(() => {
  vi.restoreAllMocks()
  getDb().delete(libraryNotifyConnections).run()
})
afterAll(async () => {
  await app.close()
  await rm(binding.localRoot, { recursive: true, force: true })
})

it('requires the owner and a same-origin request before DNS or secret handling', async () => {
  const dns = vi.spyOn(netResolveDeps, 'routeAddresses')
  expect((await app.inject(base)).statusCode).toBe(401)

  const headers = {
    'sec-fetch-site': 'cross-site',
    'origin': 'https://foreign.example',
  }
  expect(
    (await app.inject({ url: base, cookies: owner, headers })).statusCode,
  ).toBe(403)
  expect(
    (
      await app.inject({
        method: 'POST',
        url: `${base}/address`,
        cookies: owner,
        headers,
        payload: { url: 'http://media.example/video' },
      })
    ).statusCode,
  ).toBe(403)
  expect(dns).not.toHaveBeenCalled()
})

it('rejects a Plex credential that can read libraries but cannot manage them', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(lan)
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async (url) => {
      const json
        = url.pathname === '/'
          ? {
              MediaContainer: {
                machineIdentifier: 'plex',
                friendlyName: 'Plex',
                version: '1.43.5',
              },
            }
          : {
              MediaContainer: {
                MediaProvider: [
                  {
                    identifier: 'com.plexapp.plugins.library',
                    Feature: [{ type: 'content' }],
                  },
                  {
                    identifier: 'other.provider',
                    Feature: [{ type: 'manage' }],
                  },
                ],
              },
            }
      return {
        response: new Response(JSON.stringify(json), { status: 200 }),
        destroy: async () => {},
      }
    })

  const check = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: {
      provider: 'plex',
      url: 'http://media.example',
      token,
      lanAddresses: lan,
    },
  })

  expect(check.statusCode).toBe(422)
  expect(check.json()).toEqual({ kind: 'auth' })
  expect(wire.mock.calls.map(([url]) => url.pathname)).toEqual([
    '/',
    '/media/providers',
  ])
})

it('confirms the whole LAN set, discovers libraries and keeps credentials on the server', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(lan)
  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async (url, addresses, options) => {
      expect(addresses).toEqual(lan)
      expect(url.origin).toBe('http://media.example')
      expect(url.search).toBe('')
      expect(options.headers.get('authorization')).toContain(
        `Token="${token}"`,
      )
      const json
        = url.pathname === '/video/System/Info'
          ? {
              Id: 'synthetic-instance',
              ServerName: 'Media example',
              Version: '12.4',
            }
          : [
              {
                ItemId: 'movie-library',
                Name: 'Movies',
                CollectionType: 'movies',
                Locations: ['/media'],
              },
            ]

      return {
        response: new Response(JSON.stringify(json), { status: 200 }),
        destroy: async () => {},
      }
    })

  const config = {
    provider: 'jellyfin',
    url: 'http://media.example/video',
    token,
  }
  const needsApproval = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: config,
  })
  expect(needsApproval.statusCode, needsApproval.body).toBe(422)
  expect(needsApproval.json()).toEqual({
    kind: 'needs_confirmation',
    lanAddresses: lan,
  })
  expect(wire).not.toHaveBeenCalled()

  const check = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: { ...config, lanAddresses: lan },
  })
  expect(check.statusCode, check.body).toBe(200)
  expect(check.json().libraries).toEqual([
    {
      id: 'movie-library',
      name: 'Movies',
      branches: ['movies'],
      locations: ['/media'],
    },
  ])

  const put = await app.inject({
    method: 'PUT',
    url: `${base}/jellyfin`,
    cookies: owner,
    payload: {
      token,
      url: config.url,
      lanAddresses: lan,
      expectedServerId: 'synthetic-instance',
      enabled: true,
      bindings: [binding],
    },
  })
  expect(put.statusCode, put.body).toBe(200)
  expect(put.headers['cache-control']).toBe('no-store')
  expect(put.body).not.toContain(token)
  expect(put.json()).toMatchObject({ hasToken: true, bindings: [binding] })
  const saved = getDb().select().from(libraryNotifyConnections).get()!
  expect(saved.encryptedToken).not.toContain(token)
  const info = await stat(binding.localRoot, { bigint: true })
  expect(saved.bindings[0]?.localIdentity).toEqual({
    device: info.dev.toString(),
    inode: info.ino.toString(),
  })
  expect(put.json().bindings[0]).not.toHaveProperty('localIdentity')

  wire.mockClear()
  const movedBase = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: {
      provider: 'jellyfin',
      url: `${config.url}-new`,
      lanAddresses: lan,
    },
  })
  expect(movedBase.json()).toEqual({ kind: 'auth' })
  expect(wire).not.toHaveBeenCalled()

  const read = await app.inject({ url: base, cookies: owner })
  expect(read.statusCode, read.body).toBe(200)
  expect(read.body).not.toContain(token)
  expect(read.body).not.toContain(saved.encryptedToken)
  expect(read.json().roots).toContainEqual({
    id: binding.folderId,
    path: binding.localRoot,
  })

  const disabled = await app.inject({
    method: 'PUT',
    url: `${base}/jellyfin`,
    cookies: owner,
    payload: { enabled: false },
  })
  expect(disabled.json().enabled).toBe(false)
  expect(wire).not.toHaveBeenCalled()

  const deleted = await app.inject({
    method: 'DELETE',
    url: `${base}/jellyfin`,
    cookies: owner,
  })
  expect(deleted.statusCode, deleted.body).toBe(204)
  expect(getDb().select().from(libraryNotifyConnections).get()).toBeUndefined()
})

it('rejects credentials in URLs, path traversal and redirects', async () => {
  const dns = vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(lan)
  for (const url of [
    'http://owner:secret@media.example',
    'http://media.example/base/%2e%2e',
    'http://media.example/base?token=bad',
  ]) {
    const rejected = await app.inject({
      method: 'POST',
      url: `${base}/address`,
      cookies: owner,
      payload: { url },
    })
    expect(rejected.statusCode).toBe(422)
    expect(rejected.body).not.toContain('secret')
  }
  expect(dns).not.toHaveBeenCalled()

  const wire = vi
    .spyOn(trustedHttpDeps, 'send')
    .mockImplementation(async () => ({
      response: new Response(null, {
        status: 302,
        headers: { Location: 'http://different.example' },
      }),
      destroy: async () => {},
    }))
  const redirected = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: {
      provider: 'jellyfin',
      url: 'http://media.example',
      token,
      lanAddresses: lan,
    },
  })
  expect(redirected.statusCode).toBe(422)
  expect(wire).toHaveBeenCalledTimes(1)
})

it('considers the POSIX filesystem root during Jellyfin overlap verification', async () => {
  vi.spyOn(netResolveDeps, 'routeAddresses').mockResolvedValue(lan)
  const specific = {
    ItemId: binding.libraryId,
    Name: 'Movies',
    CollectionType: 'movies',
    Locations: [binding.location],
  }
  const global = {
    ItemId: 'root-library',
    Name: 'Entire volume',
    CollectionType: 'movies',
    Locations: ['/'],
  }
  let folders = [specific, global]
  vi.spyOn(trustedHttpDeps, 'send').mockImplementation(async url => ({
    response: new Response(
      JSON.stringify(
        url.pathname === '/System/Info'
          ? { Id: 'synthetic-instance', ServerName: 'Example', Version: '12.4' }
          : folders,
      ),
      { status: 200 },
    ),
    destroy: async () => {},
  }))

  const config = {
    provider: 'jellyfin',
    url: 'http://media.example',
    token,
    lanAddresses: lan,
  }
  const check = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: config,
  })
  expect(check.statusCode, check.body).toBe(200)
  expect(check.json().libraries).toContainEqual({
    id: global.ItemId,
    name: global.Name,
    branches: ['movies'],
    locations: ['/'],
  })

  const save = {
    url: config.url,
    token,
    lanAddresses: lan,
    expectedServerId: 'synthetic-instance',
    enabled: true,
    bindings: [binding],
  }
  const overlap = await app.inject({
    method: 'PUT',
    url: `${base}/jellyfin`,
    cookies: owner,
    payload: save,
  })
  expect(overlap.statusCode, overlap.body).toBe(422)
  expect(overlap.json()).toEqual({ kind: 'mapping' })

  folders = [global]
  const wholeVolume = await app.inject({
    method: 'PUT',
    url: `${base}/jellyfin`,
    cookies: owner,
    payload: {
      ...save,
      bindings: [
        {
          ...binding,
          libraryId: global.ItemId,
          location: '/',
          remoteRoot: '/',
        },
      ],
    },
  })
  expect(wholeVolume.statusCode, wholeVolume.body).toBe(422)
  expect(wholeVolume.json()).toEqual({ kind: 'mapping' })

  folders = [specific, { ...global, Locations: ['/media/..'] }]
  const ambiguous = await app.inject({
    method: 'POST',
    url: `${base}/check`,
    cookies: owner,
    payload: config,
  })
  expect(ambiguous.statusCode, ambiguous.body).toBe(422)
  expect(ambiguous.json()).toEqual({ kind: 'unsupported' })
  expect(getDb().select().from(libraryNotifyConnections).all()).toEqual([])
})

import type {
  LibraryNotifyBranch,
  LibraryNotifyErrorKind,
  LibraryNotifyProvider,
} from '../../db/schema.ts'
import { z } from 'zod'
import { BodyTooLargeError, readBodyLimited } from '../net/body.ts'
import {
  TrustedHttpError,
  trustedHttpRequest,
  trustedUrl,
} from '../net/trustedHttp.ts'
import { notifyLocation } from './paths.ts'

interface ErrorDetails {
  lanAddresses?: string[]
  retryAfter?: number
  status?: number
}

export class LibraryNotifyError extends Error {
  readonly kind: LibraryNotifyErrorKind
  readonly details: ErrorDetails

  constructor(kind: LibraryNotifyErrorKind, details: ErrorDetails = {}) {
    super(kind)
    this.name = 'LibraryNotifyError'
    this.kind = kind
    this.details = details
  }
}

export function notifyError(error: unknown) {
  if (error instanceof LibraryNotifyError)
    return error

  if (error instanceof TrustedHttpError) {
    switch (error.kind) {
      case 'invalid_url':
        return new LibraryNotifyError('invalid')
      case 'blocked_address':
      case 'unsupported_route':
        return new LibraryNotifyError('blocked')
      case 'needs_confirmation':
      case 'address_changed':
        return new LibraryNotifyError(error.kind)
    }
  }

  return new LibraryNotifyError('unavailable')
}

export function notifyBase(input: string) {
  const prefix = /^https?:\/\/[^/?#]+(\/[^?#]*)?$/i.exec(input)
  const path = (prefix?.[1] ?? '').replace(/\/$/, '')

  // Validate before URL normalization can silently remove a dot segment.
  if (
    !prefix
    || (path && !/^\/(?:[\w.~+-]+\/)*[\w.~+-]+$/.test(path))
    || path.split('/').some(part => part === '.' || part === '..')
  ) {
    throw new LibraryNotifyError('invalid')
  }

  try {
    const base = trustedUrl(input)
    return `${base.origin}${path}`
  }
  catch (error) {
    throw notifyError(error)
  }
}

export interface NotifyPeer {
  provider: LibraryNotifyProvider
  url: string
  clientId: string
  token: string
  lanAddresses: string[]
}

export interface NotifyLibrary {
  id: string
  key?: string
  name: string
  branches: LibraryNotifyBranch[]
  locations: string[]
}

export interface NotifyDiscovery {
  server: { id: string, name: string, version: string }
  libraries: NotifyLibrary[]
}

const name = z.string().min(1).max(256)
const id = z.string().min(1).max(256)
const version = z.string().min(1).max(128)
const path = z.string().min(1).max(4096)
const plexIdentity = z.object({
  MediaContainer: z.object({
    machineIdentifier: id,
    friendlyName: name,
    version,
  }),
})
const plexProviders = z.object({
  MediaContainer: z.object({
    MediaProvider: z
      .array(
        z.object({
          identifier: id,
          Feature: z.array(z.object({ type: z.string() })).optional(),
        }),
      )
      .optional(),
  }),
})
const plexSectionId = z
  .union([z.string(), z.number()])
  .transform(String)
  .pipe(z.string().regex(/^[1-9]\d{0,14}$/))
const plexSections = z.object({
  MediaContainer: z
    .object({
      size: z.number().int().nonnegative(),
      Directory: z
        .array(
          z.object({
            key: plexSectionId,
            uuid: id.optional(),
            title: name,
            type: z.string(),
            Location: z.array(z.object({ path })).max(128).optional(),
          }),
        )
        .max(512)
        .optional(),
    })
    .refine(row => row.Directory !== undefined || row.size === 0),
})

const jellyIdentity = z.object({ Id: id, ServerName: name, Version: version })
const jellyFolders = z
  .array(
    z.object({
      ItemId: id,
      Name: name,
      CollectionType: z.string().nullish(),
      Locations: z.array(path).max(128),
    }),
  )
  .max(512)

function posixLocations(paths: string[]) {
  const locations = new Set<string>()
  for (const value of paths) {
    // Windows paths do not overlap the supported POSIX namespace. An invalid
    // POSIX path must fail discovery, as dropping it can disguise an overlap.
    if (!value.startsWith('/'))
      continue

    const location = notifyLocation(value)
    if (!location)
      throw new LibraryNotifyError('unsupported')

    locations.add(location)
  }
  return [...locations]
}

function plexBranches(kind: string): LibraryNotifyBranch[] {
  if (kind === 'movie')
    return ['movies']
  if (kind === 'show')
    return ['shows']
  return []
}

function jellyBranches(kind?: string | null): LibraryNotifyBranch[] {
  if (kind === 'movies')
    return ['movies']
  if (kind === 'tvshows')
    return ['shows']
  if (kind == null || kind === '' || kind === 'mixed')
    return ['movies', 'shows']
  return []
}

function headersOf(peer: NotifyPeer): Record<string, string> {
  if (peer.provider === 'plex') {
    return {
      'Accept': 'application/json',
      'X-Plex-Token': peer.token,
      'X-Plex-Pms-Api-Version': '1.0',
      'X-Plex-Client-Identifier': peer.clientId,
      'X-Plex-Product': 'Torsher',
    }
  }
  return {
    Accept: 'application/json',
    Authorization: `MediaBrowser Client="Torsher", Device="Torsher", DeviceId="${peer.clientId}", Version="1", Token="${peer.token}"`,
  }
}

function retryAfterMs(value: string | null) {
  if (!value)
    return undefined
  const seconds = /^\d{1,10}$/.test(value) ? Number(value) : undefined
  const wait
    = seconds === undefined ? Date.parse(value) - Date.now() : seconds * 1000
  return Number.isFinite(wait) && wait >= 0 ? wait : undefined
}

function checkStatus(response: Response, expected: number) {
  const { status } = response
  if (status === expected)
    return
  if (status === 401 || status === 403 || status === 498)
    throw new LibraryNotifyError('auth', { status })
  if (status === 429 || status >= 500) {
    throw new LibraryNotifyError('unavailable', {
      status,
      retryAfter: retryAfterMs(response.headers.get('retry-after')),
    })
  }
  throw new LibraryNotifyError('unsupported', { status })
}

async function request<T>(
  peer: NotifyPeer,
  url: URL,
  method: 'GET' | 'POST',
  expected: number,
  signal: AbortSignal | undefined,
  consume: (response: Response) => Promise<T>,
  body?: string,
) {
  const headers = headersOf(peer)
  if (body !== undefined)
    headers['Content-Type'] = 'application/json'

  let request: Awaited<ReturnType<typeof trustedHttpRequest>> | undefined
  try {
    request = await trustedHttpRequest(
      url,
      { origin: new URL(peer.url).origin, lanAddresses: peer.lanAddresses },
      { method, headers, body, signal },
    )
    checkStatus(request.response, expected)
    return await consume(request.response)
  }
  catch (error) {
    throw notifyError(error)
  }
  finally {
    await request?.close()
  }
}

async function readJson<T>(
  peer: NotifyPeer,
  endpoint: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  return request(
    peer,
    new URL(`${peer.url}${endpoint}`),
    'GET',
    200,
    signal,
    async (response) => {
      const body = await readBodyLimited(response, 1024 * 1024).catch(
        (error) => {
          if (error instanceof BodyTooLargeError)
            throw new LibraryNotifyError('unsupported')
          throw error
        },
      )
      let json: unknown
      try {
        json = JSON.parse(body.toString('utf8'))
      }
      catch {
        throw new LibraryNotifyError('unsupported')
      }
      const parsed = schema.safeParse(json)
      if (!parsed.success)
        throw new LibraryNotifyError('unsupported')

      return parsed.data
    },
  )
}

export async function discoverNotifyPeer(
  peer: NotifyPeer,
  signal?: AbortSignal,
): Promise<NotifyDiscovery> {
  if (peer.provider === 'plex') {
    const identity = await readJson(peer, '/', plexIdentity, signal)
    const providers = await readJson(
      peer,
      '/media/providers',
      plexProviders,
      signal,
    )
    // A shared user can read library locations but cannot request a scan.
    const canManageLibrary = providers.MediaContainer.MediaProvider?.some(
      provider =>
        provider.identifier === 'com.plexapp.plugins.library'
        && provider.Feature?.some(feature => feature.type === 'manage'),
    )
    if (!canManageLibrary)
      throw new LibraryNotifyError('auth')

    const rows = await readJson(
      peer,
      '/library/sections/all',
      plexSections,
      signal,
    )
    const { machineIdentifier, friendlyName, version }
      = identity.MediaContainer

    return {
      server: { id: machineIdentifier, name: friendlyName, version },
      libraries: (rows.MediaContainer.Directory ?? []).map(row => ({
        id: row.key,
        key: row.uuid,
        name: row.title,
        branches: plexBranches(row.type),
        locations: posixLocations(
          row.Location?.map(location => location.path) ?? [],
        ),
      })),
    }
  }

  const identity = await readJson(peer, '/System/Info', jellyIdentity, signal)
  const folders = await readJson(
    peer,
    '/Library/VirtualFolders',
    jellyFolders,
    signal,
  )

  return {
    server: {
      id: identity.Id,
      name: identity.ServerName,
      version: identity.Version,
    },
    libraries: folders.map(folder => ({
      id: folder.ItemId,
      name: folder.Name,
      branches: jellyBranches(folder.CollectionType),
      locations: posixLocations(folder.Locations),
    })),
  }
}

export async function sendNotifyPaths(
  peer: NotifyPeer,
  libraryId: string,
  paths: string[],
  signal: AbortSignal,
) {
  if (peer.provider === 'plex') {
    if (
      paths.length !== 1
      || !paths[0]
      || !plexSectionId.safeParse(libraryId).success
    ) {
      throw new LibraryNotifyError('mapping')
    }

    const url = new URL(`${peer.url}/library/sections/${libraryId}/refresh`)
    url.searchParams.set('path', paths[0])

    return request(peer, url, 'POST', 200, signal, async () => {})
  }
  if (!paths.length || paths.some(path => !path))
    throw new LibraryNotifyError('mapping')

  return request(
    peer,
    new URL(`${peer.url}/Library/Media/Updated`),
    'POST',
    204,
    signal,
    async () => {},
    JSON.stringify({ Updates: paths.map(Path => ({ Path })) }),
  )
}

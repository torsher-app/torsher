import { z } from 'zod'
import {
  libraryNotifyBranches,
  libraryNotifyErrors,
  libraryNotifyProviders,
} from '../db/schema.ts'

const provider = z.enum(libraryNotifyProviders)
const branch = z.enum(libraryNotifyBranches)
const id = z.string().min(1).max(256)
const path = z.string().min(1).max(4096)
const url = z.string().trim().min(1).max(2000)
const addresses = z.array(z.union([z.ipv4(), z.ipv6()])).max(32)
const token = z.string().trim().min(1).max(512)
const connectionInput = {
  url,
  token: token.optional(),
  lanAddresses: addresses.optional(),
}
const binding = z
  .object({
    folderId: id,
    localRoot: path,
    branch,
    libraryId: id,
    location: path,
    remoteRoot: path,
  })
  .meta({ id: 'libraryNotifyBinding' })
const server = z
  .object({
    id,
    name: z.string(),
    version: z.string(),
  })
  .meta({ id: 'libraryNotifyServer' })

export const libraryNotifyConnection = z
  .object({
    provider,
    url,
    enabled: z.boolean(),
    hasToken: z.boolean(),
    server,
    lanAddresses: addresses,
    bindings: z.array(binding),
    pendingCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
    acceptedAt: z.string().nullable(),
    retryAt: z.string().nullable(),
    errorKind: z.enum(libraryNotifyErrors).nullable(),
  })
  .meta({ id: 'libraryNotifyConnection' })

export const libraryNotifyView = z
  .object({
    roots: z.array(z.object({ id, path })),
    connections: z.array(libraryNotifyConnection),
  })
  .meta({ id: 'libraryNotifyView' })

export const libraryNotifyAddressInput = z
  .strictObject({ url })
  .meta({ id: 'previewLibraryNotifyAddress' })

export const libraryNotifyAddress = z
  .object({
    url,
    addresses,
    private: z.boolean(),
  })
  .meta({ id: 'libraryNotifyAddress' })

export const libraryNotifyCheckInput = z
  .strictObject({ provider, ...connectionInput })
  .meta({ id: 'checkLibraryNotify' })

export const libraryNotifyCheck = z
  .object({
    server,
    libraries: z.array(
      z.object({
        id,
        name: z.string(),
        branches: z.array(branch),
        locations: z.array(path),
      }),
    ),
    lanAddresses: addresses,
  })
  .meta({ id: 'libraryNotifyCheck' })

export const libraryNotifyUpdate = z
  .discriminatedUnion('enabled', [
    z.strictObject({
      ...connectionInput,
      enabled: z.literal(true),
      expectedServerId: id,
      bindings: z.array(binding).min(1).max(64),
    }),
    z.strictObject({ enabled: z.literal(false) }),
  ])
  .meta({ id: 'libraryNotifyUpdate' })

export const libraryNotifyParams = z.object({ provider })

export const libraryNotifyError = z
  .object({
    kind: z.enum(libraryNotifyErrors),
    lanAddresses: addresses.optional(),
  })
  .meta({ id: 'libraryNotifyError' })

export type LibraryNotifyCheckInput = z.infer<typeof libraryNotifyCheckInput>
export type LibraryNotifyUpdate = z.infer<typeof libraryNotifyUpdate>
export type LibraryNotifyCheck = z.infer<typeof libraryNotifyCheck>

import { z } from 'zod'
import { guestSessionKinds } from '../db/schema.ts'
import { newPassword, username } from './auth.ts'
import { profile } from './profiles.ts'

const id = z.string().min(1).max(100)
const guestToken = z.string().regex(/^[\w-]{43}$/)
const guestPassword = newPassword.max(1024)

export const guestIdParams = z.object({ id })
export const guestDeviceParams = z.object({ deviceId: id })
export const guestAccountDeviceParams = z.object({ id, deviceId: id })

export const guestPolicy = z
  .strictObject({
    ageLimit: profile.shape.ageLimit,
    libraryIds: z.array(id).max(100),
    canRequest: z.boolean(),
  })
  .meta({ id: 'guestPolicy' })

export const guestAccount = z
  .object({
    id,
    username: z.string(),
    profileId: id,
    active: z.boolean(),
    createdAt: z.string(),
    ...guestPolicy.shape,
  })
  .meta({ id: 'guestAccount' })

export const guestInvitation = z
  .object({
    id,
    status: z.enum(['pending', 'accepted', 'expired', 'revoked']),
    expiresAt: z.string(),
    createdAt: z.string(),
    ...guestPolicy.shape,
  })
  .meta({ id: 'guestInvitation' })

export const guestList = z
  .object({
    accounts: z.array(guestAccount),
    invitations: z.array(guestInvitation),
  })
  .meta({ id: 'guestList' })

export const guestResetLink = z
  .object({
    token: guestToken,
    expiresAt: z.string(),
  })
  .meta({ id: 'guestResetLink' })

export const guestInvitationLink = guestResetLink
  .extend({ id })
  .meta({ id: 'guestInvitationLink' })

export const guestInvitationAccept = z
  .strictObject({
    token: guestToken,
    username,
    password: guestPassword,
  })
  .meta({ id: 'guestInvitationAccept' })

export const guestResetAccept = z
  .strictObject({
    token: guestToken,
    password: guestPassword,
  })
  .meta({ id: 'guestResetAccept' })

export const guestCredentials = z
  .strictObject({
    username: z.string().max(256),
    password: z.string().max(1024),
  })
  .meta({ id: 'guestCredentials' })

export const guestMe = z
  .object({
    id,
    username: z.string(),
    profileId: id,
    profile,
    canRequest: z.boolean(),
    kind: z.enum(guestSessionKinds),
  })
  .meta({ id: 'guestMe' })

export const guestDevice = z
  .object({
    id,
    kind: z.enum(guestSessionKinds),
    createdAt: z.string(),
    expiresAt: z.string(),
    current: z.boolean(),
  })
  .meta({ id: 'guestDevice' })

export const guestDevices = z
  .object({
    devices: z.array(guestDevice),
  })
  .meta({ id: 'guestDevices' })

export const guestPairingStart = z
  .object({
    code: z.string(),
    secret: guestToken,
    expiresAt: z.string(),
  })
  .meta({ id: 'guestPairingStart' })

export const guestPairingConfirm = z
  .strictObject({
    code: z.string().min(1).max(32),
  })
  .meta({ id: 'guestPairingConfirm' })

export const guestPairingSecret = z
  .strictObject({
    secret: guestToken,
  })
  .meta({ id: 'guestPairingSecret' })

export const guestPairingClaim = z
  .object({
    status: z.enum(['pending', 'paired']),
  })
  .meta({ id: 'guestPairingClaim' })

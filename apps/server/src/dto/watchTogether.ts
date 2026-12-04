import { z } from 'zod'
import { playbackTitle } from './titles.ts'

const key = z.uuid()
const seconds = z.number().min(0).max(1_000_000)
const version = z.number().int().min(0)

export const watchTogetherBinding = z
  .object({
    roomEpoch: key,
    memberId: key,
    instanceId: key,
  })
  .meta({ id: 'watchTogetherBinding' })

export const watchTogetherSource = z
  .object({
    mediaFileId: z.string().min(1).max(100),
    title: playbackTitle,
    durationSec: z.number().positive(),
  })
  .meta({ id: 'watchTogetherSource' })

export const watchTogetherSnapshot = z
  .object({
    roomEpoch: key,
    stateVersion: version,
    controlVersion: version,
    preparationGeneration: version,
    phase: z.enum(['paused', 'preparing', 'playing', 'closed']),
    anchorPositionSec: z.number().min(0),
    anchorServerTimeMs: z.number().min(0),
    durationSec: z.number().positive(),
    members: z.array(
      z.object({
        memberId: key,
        name: z.string().optional(),
        role: z.enum(['host', 'participant']),
        status: z.enum([
          'preparing',
          'ready',
          'buffering',
          'catchingUp',
          'disconnected',
        ]),
      }),
    ),
  })
  .meta({ id: 'watchTogetherSnapshot' })

export const watchTogetherState = z
  .object({
    binding: watchTogetherBinding,
    connectionId: key,
    source: watchTogetherSource,
    snapshot: watchTogetherSnapshot,
    pending: z.array(z.object({ requestId: key, name: z.string() })),
  })
  .meta({ id: 'watchTogetherState' })

const code = z.string().regex(/^\d{6}$/u)
const token = z.string().regex(/^[\w-]{22}$/u)

export const watchTogetherInvitation = z
  .object({
    code,
    token,
    expiresInSec: z.number().int().positive(),
  })
  .meta({ id: 'watchTogetherInvitation' })

export const watchTogetherCreate = z
  .object({
    sessionId: key,
    positionSec: seconds,
  })
  .meta({ id: 'watchTogetherCreate' })

export const watchTogetherCreated = watchTogetherState
  .extend({
    invitation: watchTogetherInvitation,
  })
  .meta({ id: 'watchTogetherCreated' })

const clientId = z.string().regex(/^[0-9a-f]{32}$/u)

export const watchTogetherJoin = z
  .union([
    z.strictObject({ code, clientId }),
    z.strictObject({ token, clientId }),
  ])
  .meta({ id: 'watchTogetherJoin' })

export const watchTogetherRequest = z
  .object({ requestId: key })
  .meta({ id: 'watchTogetherRequest' })

export const watchTogetherJoinPoll = watchTogetherRequest
  .extend({ clientId })
  .meta({ id: 'watchTogetherJoinPoll' })

const admission = z.discriminatedUnion('status', [
  z.object({ status: z.literal('pending') }),
  z.object({ status: z.literal('admitted'), state: watchTogetherState }),
])

export const watchTogetherJoinState = admission.meta({
  id: 'watchTogetherJoinState',
})

export const watchTogetherAction = z
  .object({
    binding: watchTogetherBinding,
  })
  .meta({ id: 'watchTogetherAction' })

export const watchTogetherAdmission = watchTogetherAction
  .extend({
    requestId: key,
    admit: z.boolean(),
  })
  .meta({ id: 'watchTogetherAdmission' })

export const watchTogetherPresence = watchTogetherAction
  .extend({
    pulseId: key.optional(),
  })
  .meta({ id: 'watchTogetherPresence' })

export const watchTogetherClock = z
  .object({
    roomEpoch: key,
    t1: z.number().min(0),
    t2: z.number().min(0),
  })
  .meta({ id: 'watchTogetherClock' })

const command = watchTogetherAction.extend({
  commandId: z.string().min(1).max(128),
  controlVersion: version,
})

export const watchTogetherCommand = z
  .discriminatedUnion('action', [
    command.extend({ action: z.literal('play') }),
    command.extend({ action: z.literal('pause') }),
    command.extend({ action: z.literal('seek'), positionSec: seconds }),
  ])
  .meta({ id: 'watchTogetherCommand' })

export const watchTogetherCommandResult = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('accepted'), controlVersion: version }),
    z.object({ kind: z.literal('conflict'), snapshot: watchTogetherSnapshot }),
  ])
  .meta({ id: 'watchTogetherCommandResult' })

const report = watchTogetherAction.extend({
  connectionId: key,
  mediaGeneration: version,
  preparationGeneration: version,
  sequence: version,
})

export const watchTogetherReport = z
  .discriminatedUnion('status', [
    report.extend({ status: z.literal('buffering') }),
    report.extend({ status: z.literal('catchingUp') }),
    report.extend({
      status: z.literal('ready'),
      actualPositionSec: seconds,
      hasUsableBuffer: z.boolean(),
      canPlay: z.boolean(),
      rttMs: z.number().min(0).max(60_000),
    }),
  ])
  .meta({ id: 'watchTogetherReport' })

export const watchTogetherReportResult = z
  .object({
    accepted: z.boolean(),
  })
  .meta({ id: 'watchTogetherReportResult' })

export const watchTogetherKick = watchTogetherAction
  .extend({
    targetMemberId: key,
  })
  .meta({ id: 'watchTogetherKick' })

export const watchTogetherEventParams = watchTogetherBinding.pick({
  roomEpoch: true,
  memberId: true,
})

export const watchTogetherEventQuery = watchTogetherBinding.pick({
  instanceId: true,
})

import { describe, expect, it } from 'vitest'
import { WatchTogetherRoom } from './room.ts'
import type { RoomSnapshot } from './room.ts'

function identity(name: string) {
  return {
    memberId: name,
    profileId: `${name}-profile`,
    instanceId: `${name}-instance`,
    connectionId: `${name}-connection`,
  }
}

function setup(initialPositionSec = 20, durationSec = 600) {
  let now = 100
  const room = new WatchTogetherRoom({
    host: identity('host'),
    initialPositionSec,
    durationSec,
    now: () => now,
  })
  const actor = (name: string) => {
    const { profileId: _profileId, ...member } = identity(name)
    return { ...member, roomEpoch: room.roomEpoch }
  }
  const host = actor('host')
  const guest = actor('guest')
  const advance = (ms: number) => {
    now += ms
    room.advance()
  }

  let sequence = 0
  function ready(
    who = host,
    options: {
      actualPositionSec?: number
      hasUsableBuffer?: boolean
      canPlay?: boolean
      rttMs?: number
      sequence?: number
      mediaGeneration?: number
      preparationGeneration?: number
    } = {},
  ) {
    return room.report(who, {
      status: 'ready',
      mediaGeneration: 0,
      preparationGeneration: room.snapshot().preparationGeneration,
      sequence: sequence++,
      actualPositionSec: room.snapshot().anchorPositionSec,
      hasUsableBuffer: true,
      canPlay: true,
      rttMs: 120,
      ...options,
    })
  }
  function report(who: typeof host, status: 'buffering' | 'catchingUp') {
    return room.report(who, {
      status,
      mediaGeneration: 0,
      preparationGeneration: room.snapshot().preparationGeneration,
      sequence: sequence++,
    })
  }
  let commands = 0
  function command(action: 'play' | 'pause', who = host) {
    return room.command(who, {
      action,
      commandId: String(++commands),
      controlVersion: room.snapshot().controlVersion,
    })
  }
  function seek(positionSec: number) {
    return room.command(host, {
      action: 'seek',
      commandId: String(++commands),
      controlVersion: room.snapshot().controlVersion,
      positionSec,
    })
  }
  function guestJoins() {
    expect(room.admit(identity('guest'))).toBe(true)
    expect(ready(guest)).toBe(true)
  }
  function play() {
    expect(command('play')).toMatchObject({ kind: 'accepted' })
    expect(ready(host)).toBe(true)
    expect(ready(guest)).toBe(true)
    expect(room.snapshot().phase).toBe('playing')
    advance(500)
  }
  return {
    room,
    actor,
    host,
    guest,
    now: () => now,
    advance,
    ready,
    report,
    command,
    seek,
    guestJoins,
    play,
  }
}

describe('watch together room commands', () => {
  it('keeps composition changes separate from controls and requires a current host actor', () => {
    const { room, host, guest } = setup()
    const command = {
      action: 'play',
      commandId: 'original',
      controlVersion: 0,
    } as const
    expect(room.admit(identity('guest'))).toBe(true)
    expect(room.snapshot()).toMatchObject({
      stateVersion: 1,
      controlVersion: 0,
    })
    expect(room.command(guest, command)).toEqual({ kind: 'unavailable' })
    expect(room.command({ ...host, roomEpoch: 'old-room' }, command)).toEqual({
      kind: 'unavailable',
    })
    expect(room.command(host, command)).toEqual({
      kind: 'accepted',
      controlVersion: 1,
    })
    expect(room.snapshot()).toMatchObject({
      phase: 'preparing',
      controlVersion: 1,
    })
    expect(room.disconnect(host)).toBe(true)
    expect(room.command(host, command)).toEqual({ kind: 'unavailable' })
  })

  it('replays the exact accepted result before CAS and rejects mismatched IDs and stale commands', () => {
    const { room, host, seek } = setup()
    const command = {
      action: 'seek',
      positionSec: 80,
      commandId: 'original',
      controlVersion: 0,
    } as const
    const receipt = room.command(host, command)
    expect(seek(35)).toMatchObject({ kind: 'accepted' })
    const snapshot = room.snapshot()
    expect(room.command(host, command)).toEqual(receipt)
    expect(room.command(host, { ...command, positionSec: 15 })).toEqual({
      kind: 'conflict',
      snapshot,
    })
    expect(room.command(host, { ...command, commandId: 'concurrent' })).toEqual(
      { kind: 'conflict', snapshot },
    )
    expect(room.snapshot()).toEqual(snapshot)
  })

  it('consumes the version for no-op commands so a retry stays stale after receipt eviction', () => {
    const { room, host, command } = setup()
    const first = {
      action: 'pause',
      commandId: 'original',
      controlVersion: 0,
    } as const
    expect(room.command(host, first)).toEqual({
      kind: 'accepted',
      controlVersion: 1,
    })
    for (let index = 0; index < 64; index++)
      expect(command('pause')).toMatchObject({ kind: 'accepted' })
    expect(room.command(host, first)).toMatchObject({ kind: 'conflict' })
    expect(room.snapshot()).toMatchObject({
      phase: 'paused',
      controlVersion: 65,
    })
  })

  it('clamps a finite seek and makes an explicit seek create a new generation even on pause', () => {
    const { room, seek } = setup(700)
    expect(room.snapshot().anchorPositionSec).toBe(600)
    expect(seek(Number.NaN)).toEqual({ kind: 'invalid' })
    expect(seek(-42)).toMatchObject({ kind: 'accepted' })
    expect(room.snapshot()).toMatchObject({
      phase: 'paused',
      anchorPositionSec: 0,
      preparationGeneration: 1,
    })
    expect(seek(0)).toMatchObject({ kind: 'accepted' })
    expect(room.snapshot().preparationGeneration).toBe(2)
  })
})

describe('watch together playback preparation', () => {
  it('waits for position, buffer and permission for the active preparation before choosing a future start', () => {
    const { room, host, guest, now, command, guestJoins, ready } = setup()
    guestJoins()
    command('play')
    expect(ready(host, { preparationGeneration: 0 })).toBe(false)
    expect(ready(host, { actualPositionSec: 21 })).toBe(false)
    expect(ready(host, { hasUsableBuffer: false })).toBe(false)
    expect(ready(host, { canPlay: false })).toBe(false)
    expect(ready(host, { rttMs: -120 })).toBe(false)
    expect(ready(guest, { rttMs: 300 })).toBe(true)
    expect(room.snapshot().phase).toBe('preparing')
    expect(ready(host)).toBe(true)
    expect(room.snapshot()).toMatchObject({
      phase: 'playing',
      anchorServerTimeMs: now() + 750,
    })
  })

  it('pauses before the scheduled start at the existing position and cancels an older seek barrier', () => {
    const { room, command, ready, seek, advance } = setup()
    command('play')
    ready()
    advance(200)
    expect(command('pause')).toMatchObject({ kind: 'accepted' })
    expect(room.snapshot()).toMatchObject({
      phase: 'paused',
      anchorPositionSec: 20,
    })
    advance(800)
    command('play')
    ready()
    advance(1000)
    expect(room.snapshot().phase).toBe('playing')
    expect(seek(90)).toMatchObject({ kind: 'accepted' })
    const preparationGeneration = room.snapshot().preparationGeneration
    expect(room.snapshot()).toMatchObject({
      phase: 'preparing',
      anchorPositionSec: 90,
    })
    command('pause')
    expect(ready(undefined, { preparationGeneration })).toBe(false)
    advance(15_000)
    expect(room.snapshot()).toMatchObject({
      phase: 'paused',
      anchorPositionSec: 90,
    })
  })

  it('excludes a late join and a local media replacement from the barrier and rejects their stale reports', () => {
    const { room, host, guest, actor, command, guestJoins, ready, advance }
      = setup()
    guestJoins()
    command('play')
    ready(host)
    expect(room.admit(identity('late'))).toBe(true)
    expect(room.replaceMedia(guest, 0)).toBe(1)
    expect(room.replaceMedia(guest, 0)).toBeUndefined()
    expect(room.snapshot().phase).toBe('playing')
    advance(2500)
    expect(ready(guest)).toBe(false)
    expect(ready(guest, { mediaGeneration: 1 })).toBe(false)
    expect(ready(guest, { mediaGeneration: 1, actualPositionSec: 22 })).toBe(
      true,
    )
    expect(ready(actor('late'), { sequence: 20, actualPositionSec: 22 })).toBe(
      true,
    )
    expect(ready(actor('late'), { sequence: 19, actualPositionSec: 22 })).toBe(
      false,
    )
  })

  it('holds at the first elapsed stall when one tick also crosses the source end', () => {
    const { room, host, guest, guestJoins, play, advance, report } = setup(
      0,
      8,
    )
    guestJoins()
    play()
    advance(6900)
    report(guest, 'buffering')
    advance(50)
    report(host, 'buffering')
    advance(1050)

    expect(room.snapshot()).toMatchObject({
      phase: 'preparing',
      anchorPositionSec: 7.9,
      members: [{ status: 'preparing' }, { status: 'buffering' }],
    })
  })

  it('bounds stalls, resumes ready members and allows only local recovery on a repeat stall', () => {
    const {
      room,
      host,
      guest,
      command,
      guestJoins,
      play,
      advance,
      report,
      ready,
    } = setup()
    guestJoins()
    play()
    expect(report(guest, 'buffering')).toBe(true)
    advance(999)
    expect(room.snapshot().phase).toBe('playing')
    advance(1)
    expect(room.snapshot()).toMatchObject({
      phase: 'preparing',
      anchorPositionSec: 21,
    })
    ready(host)
    advance(14_999)
    expect(room.snapshot().phase).toBe('preparing')
    advance(1)
    expect(room.snapshot()).toMatchObject({
      phase: 'playing',
      members: [{ status: 'ready' }, { status: 'catchingUp' }],
    })
    ready(guest)
    advance(500)
    report(guest, 'buffering')
    advance(1000)
    expect(room.snapshot()).toMatchObject({
      phase: 'playing',
      members: [{ status: 'ready' }, { status: 'catchingUp' }],
    })

    report(host, 'buffering')
    advance(1000)
    expect(room.snapshot().phase).toBe('preparing')
    advance(15_000)
    expect(room.snapshot().phase).toBe('paused')
    ready(host)
    expect(room.snapshot().phase).toBe('paused')
    command('play')
    expect(room.snapshot().phase).toBe('preparing')
  })
})

describe('watch together room lifetime', () => {
  it('retains a slot for reconnect, ignores old disconnects and keeps a returned host paused', () => {
    const { room, host, guest, guestJoins, play, advance, ready } = setup()
    guestJoins()
    play()
    advance(2000)
    const playing = room.snapshot()
    expect(room.disconnect(host)).toBe(true)
    const paused = room.snapshot()
    expect(paused).toMatchObject({
      phase: 'paused',
      anchorPositionSec: 22,
      controlVersion: playing.controlVersion + 1,
      preparationGeneration: playing.preparationGeneration + 1,
    })
    advance(29_999)
    const replacement = { ...host, connectionId: 'new-host-connection' }
    expect(room.reconnect(host, replacement.connectionId)).toBe(true)
    expect(room.disconnect(host)).toBe(false)
    expect(ready(host)).toBe(false)
    expect(ready(replacement)).toBe(true)
    expect(room.snapshot()).toMatchObject({
      phase: 'paused',
      anchorPositionSec: paused.anchorPositionSec,
      anchorServerTimeMs: paused.anchorServerTimeMs,
      controlVersion: paused.controlVersion,
      preparationGeneration: paused.preparationGeneration,
    })
    advance(30_000)
    expect(room.snapshot().phase).toBe('paused')
    expect(room.disconnect(guest)).toBe(true)
    advance(30_000)
    expect(room.snapshot().members).toHaveLength(1)
    expect(room.reconnect(guest, 'returned-too-late')).toBe(false)
  })

  it.each([
    { timing: 'before the scheduled start', elapsed: 200, position: 20 },
    { timing: 'during playback', elapsed: 2500, position: 22 },
  ])(
    'pauses if the host replaces its connected stream $timing',
    ({ elapsed, position }) => {
      const { room, host, command, advance, now, ready } = setup()
      command('play')
      ready(host)
      advance(elapsed)
      const playing = room.snapshot()
      expect(playing.phase).toBe('playing')

      const replacement = { ...host, connectionId: 'replacement-connection' }
      expect(room.reconnect(host, replacement.connectionId)).toBe(true)
      const paused = room.snapshot()
      expect(paused).toMatchObject({
        phase: 'paused',
        anchorPositionSec: position,
        anchorServerTimeMs: now(),
        stateVersion: playing.stateVersion + 1,
        controlVersion: playing.controlVersion + 1,
        preparationGeneration: playing.preparationGeneration + 1,
      })
      expect(room.disconnect(host)).toBe(false)
      expect(room.snapshot()).toEqual(paused)
      expect(
        ready(replacement, {
          preparationGeneration: playing.preparationGeneration,
        }),
      ).toBe(false)
      expect(ready(replacement)).toBe(true)
      advance(1000)
      expect(room.snapshot()).toMatchObject({
        phase: 'paused',
        anchorPositionSec: position,
      })
      expect(command('play', replacement)).toMatchObject({ kind: 'accepted' })
      expect(room.snapshot().phase).toBe('preparing')
    },
  )

  it('applies an explicit leave after a stream disconnect without allowing an old connection to leave', () => {
    const { room, host, guest, guestJoins } = setup()
    guestJoins()

    expect(room.disconnect(guest)).toBe(true)
    expect(room.reconnect(guest, 'second-connection')).toBe(true)
    expect(room.disconnect(guest)).toBe(false)
    expect(room.leave(guest)).toBe(false)

    const currentGuest = { ...guest, connectionId: 'second-connection' }
    expect(room.disconnect(currentGuest)).toBe(true)
    expect(room.leave(currentGuest)).toBe(true)
    expect(room.snapshot().members).toHaveLength(1)

    expect(room.disconnect(host)).toBe(true)
    expect(room.leave(host)).toBe(true)
    expect(room.snapshot().phase).toBe('closed')
  })

  it('closes on lost host, leaving host, source end or room expiry and emits a terminal snapshot', () => {
    const idle = setup()
    const snapshots: RoomSnapshot[] = []
    const unsubscribe = idle.room.subscribe(snapshot =>
      snapshots.push(snapshot),
    )
    idle.room.disconnect(idle.host)
    idle.advance(30_000)
    expect(snapshots.at(-1)).toMatchObject({ phase: 'closed', members: [] })
    expect(idle.room.reconnect(idle.host, 'returned-too-late')).toBe(false)
    unsubscribe()

    const left = setup()
    expect(left.room.leave(left.host)).toBe(true)
    expect(left.room.snapshot().phase).toBe('closed')

    const end = setup(599)
    end.command('play')
    end.ready()
    end.advance(1500)
    expect(end.room.snapshot()).toMatchObject({
      phase: 'closed',
      anchorPositionSec: 600,
    })

    const expired = setup()
    expired.advance(8 * 60 * 60 * 1000)
    expect(expired.room.snapshot().phase).toBe('closed')
  })

  it('limits admitted slots and exports only member ID, role and status', () => {
    const { room } = setup()
    expect(
      room.admit({
        ...identity('duplicate'),
        profileId: identity('host').profileId,
      }),
    ).toBe(false)
    expect(room.admit(identity('guest'))).toBe(true)
    expect(room.admit(identity('first-friend'))).toBe(true)
    expect(room.admit(identity('second-friend'))).toBe(true)
    expect(room.admit(identity('overflow'))).toBe(false)
    expect(room.snapshot().members[0]).toEqual({
      memberId: 'host',
      role: 'host',
      status: 'preparing',
    })
  })
})

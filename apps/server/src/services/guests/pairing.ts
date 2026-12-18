import type { GuestSessionBinding } from './index.ts'
import { randomInt } from 'node:crypto'
import { and, count, eq, gt, isNull, lte } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { guestPairings } from '../../db/schema.ts'
import {
  hashToken,
  normalizeCode,
  PAIRING_CODE_LENGTH,
  PAIRING_TTL_MS,
} from '../devices/index.ts'
import {
  createGuestSession,
  findGuestBinding,
  getGuestAccount,
  GuestError,
  newGuestSecret,
} from './index.ts'

const ACTIVE_PAIRING_LIMIT = 50
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function newCode() {
  return Array.from(
    { length: PAIRING_CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join('')
}

export function startGuestPairing(now = new Date()) {
  return getDb().transaction((tx) => {
    tx.delete(guestPairings).where(lte(guestPairings.expiresAt, now)).run()
    const active = tx.select({ total: count() }).from(guestPairings).get()
    if ((active?.total ?? 0) >= ACTIVE_PAIRING_LIMIT)
      throw new GuestError('guest_pairing_limit')

    const secret = newGuestSecret()
    const secretHash = hashToken(secret)
    const expiresAt = new Date(now.getTime() + PAIRING_TTL_MS)

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode()
      const created = tx
        .insert(guestPairings)
        .values({ secretHash, code, expiresAt })
        .onConflictDoNothing({ target: guestPairings.code })
        .run()
      if (created.changes)
        return { code, secret, expiresAt: expiresAt.toISOString() }
    }

    throw new GuestError('guest_pairing_limit')
  })
}

export function confirmGuestPairing(
  code: string,
  browser: GuestSessionBinding,
  now = new Date(),
) {
  return getDb().transaction((tx) => {
    const current = findGuestBinding({ sessionId: browser.sessionId }, tx, now)
    if (
      !current
      || current.kind !== 'browser'
      || current.version !== browser.version
    ) {
      throw new GuestError('guest_pairing_unavailable')
    }

    const updated = tx
      .update(guestPairings)
      .set({
        accountId: current.accountId,
        profileId: current.profileId,
        browserSessionId: current.sessionId,
        version: current.version,
      })
      .where(
        and(
          eq(guestPairings.code, normalizeCode(code)),
          gt(guestPairings.expiresAt, now),
          isNull(guestPairings.accountId),
        ),
      )
      .run()

    if (!updated.changes)
      throw new GuestError('guest_pairing_unavailable')
  })
}

export function confirmGuestPairingByOwner(
  accountId: string,
  code: string,
  now = new Date(),
) {
  return getDb().transaction((tx) => {
    const account = getGuestAccount(accountId, tx)
    if (!account)
      throw new GuestError('guest_not_found')
    if (!account.active)
      throw new GuestError('guest_pairing_unavailable')

    const updated = tx
      .update(guestPairings)
      .set({
        accountId: account.id,
        profileId: account.profileId,
        browserSessionId: null,
        version: account.version,
      })
      .where(
        and(
          eq(guestPairings.code, normalizeCode(code)),
          gt(guestPairings.expiresAt, now),
          isNull(guestPairings.accountId),
        ),
      )
      .run()

    if (!updated.changes)
      throw new GuestError('guest_pairing_unavailable')
  })
}

export function claimGuestPairing(secret: string, now = new Date()) {
  return getDb().transaction((tx) => {
    const hash = hashToken(secret)
    const pending = tx
      .select()
      .from(guestPairings)
      .where(
        and(
          eq(guestPairings.secretHash, hash),
          gt(guestPairings.expiresAt, now),
        ),
      )
      .get()

    if (!pending)
      throw new GuestError('guest_pairing_unavailable')
    if (!pending.accountId)
      return { status: 'pending' as const }

    const account = getGuestAccount(pending.accountId, tx)
    if (
      !account?.active
      || account.profileId !== pending.profileId
      || account.version !== pending.version
    ) {
      throw new GuestError('guest_pairing_unavailable')
    }

    if (pending.browserSessionId !== null) {
      const browser = findGuestBinding(
        { sessionId: pending.browserSessionId },
        tx,
        now,
      )
      if (
        !browser
        || browser.kind !== 'browser'
        || browser.accountId !== account.id
        || browser.profileId !== pending.profileId
      ) {
        throw new GuestError('guest_pairing_unavailable')
      }
    }

    const issued = createGuestSession(tx, account, 'tv', now)
    tx.delete(guestPairings).where(eq(guestPairings.secretHash, hash)).run()
    return { status: 'paired' as const, issued }
  })
}

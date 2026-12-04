import type { GuestAccount, guestSessionKinds } from '../../db/schema.ts'
import { randomBytes } from 'node:crypto'
import {
  and,
  asc,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  lte,
  notExists,
  placeholder,
  sql,
} from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { prepareForDb } from '../../db/prepare.ts'
import {
  guestAccounts,
  guestInvitations,
  guestInviteLibraries,
  guestLibraries,
  guestMediaRequests,
  guestSessions,
  libraries,
  libraryHiddenProfiles,
  profiles,
  users,
} from '../../db/schema.ts'
import { hashPassword, verifyPassword } from '../../utils/password.ts'
import { normalizeUsername } from '../../utils/username.ts'
import { hashToken } from '../devices/index.ts'

const HOUR = 60 * 60 * 1000
const INVITATION_TTL = 48 * HOUR
const RESET_TTL = HOUR
const SESSION_TTL = {
  browser: 7 * 24 * HOUR,
  tv: 365 * 24 * HOUR,
  jellyfin: 365 * 24 * HOUR,
}

export type GuestSessionKind = (typeof guestSessionKinds)[number]
export type GuestConnection = Pick<
  ReturnType<typeof getDb>,
  'select' | 'insert' | 'update' | 'delete'
>

export interface GuestPolicy {
  ageLimit: number | null
  libraryIds: string[]
  canRequest: boolean
}

export interface GuestSessionBinding {
  sessionId: string
  accountId: string
  profileId: string
  version: number
  kind: GuestSessionKind
  canRequest: boolean
}

export type GuestErrorKind
  = | 'guest_invalid_credentials'
    | 'guest_invalid_token'
    | 'guest_username_taken'
    | 'guest_library_not_found'
    | 'guest_not_found'
    | 'guest_pairing_limit'
    | 'guest_pairing_unavailable'

export class GuestError extends Error {
  readonly kind: GuestErrorKind

  constructor(kind: GuestErrorKind) {
    super(kind)
    this.kind = kind
  }
}

export function newGuestSecret() {
  return randomBytes(32).toString('base64url')
}

const guestAccountByProfile = prepareForDb(db =>
  db
    .select()
    .from(guestAccounts)
    .where(eq(guestAccounts.profileId, placeholder('profileId')))
    .prepare(),
)

export function guestByProfile(profileId: string) {
  return guestAccountByProfile().get({ profileId })
}

const visibleLibrariesByGuest = prepareForDb((db) => {
  const profile = placeholder('profileId')
  return db
    .select({ id: guestLibraries.libraryId })
    .from(guestLibraries)
    .innerJoin(guestAccounts, eq(guestAccounts.id, guestLibraries.accountId))
    .where(
      and(
        eq(guestAccounts.profileId, profile),
        eq(guestAccounts.active, true),
        notExists(
          db
            .select({ id: libraryHiddenProfiles.libraryId })
            .from(libraryHiddenProfiles)
            .where(
              and(
                eq(libraryHiddenProfiles.libraryId, guestLibraries.libraryId),
                eq(libraryHiddenProfiles.profileId, profile),
              ),
            ),
        ),
      ),
    )
    .prepare()
})

export function guestAccessibleLibraryIds(profileId: string) {
  const account = guestByProfile(profileId)
  if (!account)
    return null
  if (!account.active)
    return []

  return visibleLibrariesByGuest()
    .all({ profileId })
    .map(row => row.id)
}

export function guestCanAccessLibrary(profileId: string, libraryId: string) {
  return guestAccessibleLibraryIds(profileId)?.includes(libraryId) ?? false
}

export function getGuestAccount(id: string, db: GuestConnection = getDb()) {
  return db.select().from(guestAccounts).where(eq(guestAccounts.id, id)).get()
}

function requireGuestAccount(id: string, db: GuestConnection) {
  const account = getGuestAccount(id, db)
  if (!account)
    throw new GuestError('guest_not_found')
  return account
}

function libraryIdsForAccount(id: string) {
  return getDb()
    .select({ id: guestLibraries.libraryId })
    .from(guestLibraries)
    .where(eq(guestLibraries.accountId, id))
    .orderBy(asc(guestLibraries.libraryId))
    .all()
    .map(row => row.id)
}

function libraryIdsForInvitation(id: string, db: GuestConnection = getDb()) {
  return db
    .select({ id: guestInviteLibraries.libraryId })
    .from(guestInviteLibraries)
    .where(eq(guestInviteLibraries.invitationId, id))
    .orderBy(asc(guestInviteLibraries.libraryId))
    .all()
    .map(row => row.id)
}

function validatedLibraries(db: GuestConnection, ids: string[]) {
  const distinct = [...new Set(ids)]
  if (distinct.length === 0)
    return distinct

  const rows = db
    .select({ id: libraries.id })
    .from(libraries)
    .where(inArray(libraries.id, distinct))
    .all()
  if (rows.length !== distinct.length)
    throw new GuestError('guest_library_not_found')

  return distinct
}

function setGuestLibraries(
  db: GuestConnection,
  accountId: string,
  ids: string[],
) {
  db.delete(guestLibraries)
    .where(eq(guestLibraries.accountId, accountId))
    .run()
  if (ids.length) {
    db.insert(guestLibraries)
      .values(ids.map(libraryId => ({ accountId, libraryId })))
      .run()
  }
}

export function toGuestAccount(account: GuestAccount) {
  const profile = getDb()
    .select({ ageLimit: profiles.ageLimit })
    .from(profiles)
    .where(eq(profiles.id, account.profileId))
    .get()!

  return {
    id: account.id,
    username: account.username,
    profileId: account.profileId,
    active: account.active,
    canRequest: account.canRequest,
    ageLimit: profile.ageLimit as 6 | 12 | 16 | 18 | null,
    libraryIds: libraryIdsForAccount(account.id),
    createdAt: account.createdAt.toISOString(),
  }
}

function invitationStatus(
  row: typeof guestInvitations.$inferSelect,
  now: Date,
) {
  if (row.usedAt)
    return 'accepted' as const
  if (row.revokedAt)
    return 'revoked' as const
  return row.expiresAt > now ? ('pending' as const) : ('expired' as const)
}

export function listGuests(now = new Date()) {
  const db = getDb()
  const accounts = db
    .select()
    .from(guestAccounts)
    .orderBy(asc(guestAccounts.createdAt))
    .all()
  const invitations = db
    .select()
    .from(guestInvitations)
    .where(eq(guestInvitations.kind, 'invite'))
    .orderBy(desc(guestInvitations.createdAt))
    .all()

  return {
    accounts: accounts.map(toGuestAccount),
    invitations: invitations.map(invitation => ({
      id: invitation.id,
      status: invitationStatus(invitation, now),
      expiresAt: invitation.expiresAt.toISOString(),
      createdAt: invitation.createdAt.toISOString(),
      ageLimit: invitation.ageLimit as 6 | 12 | 16 | 18 | null,
      libraryIds: libraryIdsForInvitation(invitation.id),
      canRequest: invitation.canRequest,
    })),
  }
}

export function issueGuestInvitation(policy: GuestPolicy, now = new Date()) {
  const token = newGuestSecret()
  const expiresAt = new Date(now.getTime() + INVITATION_TTL)

  return getDb().transaction((tx) => {
    const ids = validatedLibraries(tx, policy.libraryIds)
    const { id } = tx
      .insert(guestInvitations)
      .values({
        kind: 'invite',
        tokenHash: hashToken(token),
        canRequest: policy.canRequest,
        ageLimit: policy.ageLimit,
        createdAt: now,
        expiresAt,
      })
      .returning({ id: guestInvitations.id })
      .get()

    if (ids.length) {
      tx.insert(guestInviteLibraries)
        .values(ids.map(libraryId => ({ invitationId: id, libraryId })))
        .run()
    }

    return { id, token, expiresAt: expiresAt.toISOString() }
  })
}

export function revokeGuestInvitation(id: string, now = new Date()) {
  return (
    getDb()
      .update(guestInvitations)
      .set({ revokedAt: now })
      .where(
        and(
          eq(guestInvitations.id, id),
          eq(guestInvitations.kind, 'invite'),
          isNull(guestInvitations.usedAt),
          isNull(guestInvitations.revokedAt),
        ),
      )
      .run()
      .changes > 0
  )
}

function getToken(
  db: GuestConnection,
  tokenHash: string,
  kind: 'invite' | 'reset',
  now: Date,
) {
  return db
    .select()
    .from(guestInvitations)
    .where(
      and(
        eq(guestInvitations.tokenHash, tokenHash),
        eq(guestInvitations.kind, kind),
        gt(guestInvitations.expiresAt, now),
        isNull(guestInvitations.usedAt),
        isNull(guestInvitations.revokedAt),
      ),
    )
    .get()
}

function consumeToken(
  db: GuestConnection,
  invitationId: string,
  accountId: string,
  now: Date,
) {
  db.update(guestInvitations)
    .set({ accountId, usedAt: now })
    .where(eq(guestInvitations.id, invitationId))
    .run()
}

function requireAvailableUsername(db: GuestConnection, key: string) {
  const owner = db.select({ username: users.username }).from(users).get()
  const guest = db
    .select({ id: guestAccounts.id })
    .from(guestAccounts)
    .where(eq(guestAccounts.usernameKey, key))
    .get()

  if (!key || (owner && normalizeUsername(owner.username) === key) || guest)
    throw new GuestError('guest_username_taken')
}

export function createGuestSession(
  db: GuestConnection,
  account: GuestAccount,
  kind: GuestSessionKind,
  now: Date,
) {
  const token = newGuestSecret()
  const expiresAt = new Date(now.getTime() + SESSION_TTL[kind])
  db.delete(guestSessions)
    .where(
      and(
        eq(guestSessions.accountId, account.id),
        lte(guestSessions.expiresAt, now),
      ),
    )
    .run()

  const row = db
    .insert(guestSessions)
    .values({
      accountId: account.id,
      version: account.version,
      kind,
      tokenHash: hashToken(token),
      createdAt: now,
      expiresAt,
    })
    .returning()
    .get()
  return { token, row }
}

export async function acceptGuestInvitation(input: {
  token: string
  username: string
  password: string
}) {
  const tokenHash = hashToken(input.token)
  const db = getDb()
  if (!getToken(db, tokenHash, 'invite', new Date()))
    throw new GuestError('guest_invalid_token')

  const passwordHash = await hashPassword(input.password)
  const usernameKey = normalizeUsername(input.username)

  return db.transaction((tx) => {
    const now = new Date()
    const invitation = getToken(tx, tokenHash, 'invite', now)
    if (!invitation)
      throw new GuestError('guest_invalid_token')

    requireAvailableUsername(tx, usernameKey)
    const { id: profileId } = tx
      .insert(profiles)
      .values({
        name: input.username,
        color: 'violet',
        ageLimit: invitation.ageLimit,
      })
      .returning({ id: profiles.id })
      .get()

    const account = tx
      .insert(guestAccounts)
      .values({
        username: input.username,
        usernameKey,
        passwordHash,
        profileId,
        canRequest: invitation.canRequest,
        createdAt: now,
      })
      .returning()
      .get()

    setGuestLibraries(
      tx,
      account.id,
      libraryIdsForInvitation(invitation.id, tx),
    )
    consumeToken(tx, invitation.id, account.id, now)
    return createGuestSession(tx, account, 'browser', now)
  })
}

const currentSessionColumns = {
  sessionId: guestSessions.id,
  accountId: guestAccounts.id,
  profileId: guestAccounts.profileId,
  version: guestAccounts.version,
  kind: guestSessions.kind,
  canRequest: guestAccounts.canRequest,
}

export function findGuestBinding(
  match: { sessionId: string } | { token: string },
  db: GuestConnection = getDb(),
  now = new Date(),
): GuestSessionBinding | undefined {
  return db
    .select(currentSessionColumns)
    .from(guestSessions)
    .innerJoin(guestAccounts, eq(guestAccounts.id, guestSessions.accountId))
    .innerJoin(profiles, eq(profiles.id, guestAccounts.profileId))
    .where(
      and(
        'sessionId' in match
          ? eq(guestSessions.id, match.sessionId)
          : eq(guestSessions.tokenHash, hashToken(match.token)),
        eq(guestAccounts.active, true),
        eq(guestAccounts.version, guestSessions.version),
        gt(guestSessions.expiresAt, now),
      ),
    )
    .get()
}

let dummyHash: Promise<string> | undefined

/** Guest credentials and attempt budgets use their own namespace. */
export async function verifyGuestCredentials(input: {
  username: string
  password: string
}) {
  const key = normalizeUsername(input.username)
  const db = getDb()
  const account = db
    .select()
    .from(guestAccounts)
    .where(eq(guestAccounts.usernameKey, key))
    .get()
  const hash
    = account?.passwordHash
      ?? (await (dummyHash ??= hashPassword(newGuestSecret())))
  const valid = await verifyPassword(input.password, hash)

  if (!account?.active || !valid)
    return undefined

  const current = getGuestAccount(account.id, db)
  return current?.active
    && current.version === account.version
    && current.passwordHash === account.passwordHash
    ? current
    : undefined
}

export async function signinGuest(
  input: { username: string, password: string },
  kind: Exclude<GuestSessionKind, 'tv'> = 'browser',
) {
  const account = await verifyGuestCredentials(input)
  const db = getDb()

  return db.transaction((tx) => {
    const current = account && getGuestAccount(account.id, tx)
    if (!current?.active || current.version !== account?.version)
      throw new GuestError('guest_invalid_credentials')

    return createGuestSession(tx, current, kind, new Date())
  })
}

export function updateGuestPolicy(id: string, policy: GuestPolicy) {
  return getDb().transaction((tx) => {
    const account = requireGuestAccount(id, tx)
    setGuestLibraries(tx, id, validatedLibraries(tx, policy.libraryIds))
    tx.update(profiles)
      .set({ ageLimit: policy.ageLimit })
      .where(eq(profiles.id, account.profileId))
      .run()

    return tx
      .update(guestAccounts)
      .set({ canRequest: policy.canRequest })
      .where(eq(guestAccounts.id, id))
      .returning()
      .get()
  })
}

function invalidateGuestSessions(
  db: GuestConnection,
  account: GuestAccount,
  active: boolean,
) {
  db.update(guestAccounts)
    .set({ version: sql`${guestAccounts.version} + 1`, active })
    .where(eq(guestAccounts.id, account.id))
    .run()
  db.delete(guestSessions).where(eq(guestSessions.accountId, account.id)).run()
}

function revokeGuestResets(db: GuestConnection, accountId: string, now: Date) {
  db.update(guestInvitations)
    .set({ revokedAt: now })
    .where(
      and(
        eq(guestInvitations.accountId, accountId),
        eq(guestInvitations.kind, 'reset'),
        isNull(guestInvitations.usedAt),
        isNull(guestInvitations.revokedAt),
      ),
    )
    .run()
}

export function disableGuest(id: string) {
  getDb().transaction((tx) => {
    const account = requireGuestAccount(id, tx)
    const now = new Date()
    invalidateGuestSessions(tx, account, false)
    revokeGuestResets(tx, id, now)
    tx.update(guestMediaRequests)
      .set({ state: 'cancelled', decidedAt: now })
      .where(
        and(
          eq(guestMediaRequests.accountId, id),
          eq(guestMediaRequests.state, 'pending'),
        ),
      )
      .run()
  })
}

export function revokeAllGuestSessions(id: string) {
  getDb().transaction((tx) => {
    const account = requireGuestAccount(id, tx)
    invalidateGuestSessions(tx, account, account.active)
  })
}

export function issueGuestReset(id: string, now = new Date()) {
  const token = newGuestSecret()
  const expiresAt = new Date(now.getTime() + RESET_TTL)

  return getDb().transaction((tx) => {
    const account = requireGuestAccount(id, tx)
    invalidateGuestSessions(tx, account, false)
    revokeGuestResets(tx, id, now)
    tx.insert(guestInvitations)
      .values({
        kind: 'reset',
        tokenHash: hashToken(token),
        accountId: id,
        createdAt: now,
        expiresAt,
      })
      .run()
    return { token, expiresAt: expiresAt.toISOString() }
  })
}

export async function acceptGuestReset(input: {
  token: string
  password: string
}) {
  const hash = hashToken(input.token)
  const db = getDb()
  if (!getToken(db, hash, 'reset', new Date()))
    throw new GuestError('guest_invalid_token')

  const passwordHash = await hashPassword(input.password)
  return db.transaction((tx) => {
    const now = new Date()
    const invitation = getToken(tx, hash, 'reset', now)
    if (!invitation?.accountId)
      throw new GuestError('guest_invalid_token')

    const account = tx
      .update(guestAccounts)
      .set({ passwordHash, active: true })
      .where(eq(guestAccounts.id, invitation.accountId))
      .returning()
      .get()
    if (!account)
      throw new GuestError('guest_invalid_token')

    consumeToken(tx, invitation.id, account.id, now)
    return createGuestSession(tx, account, 'browser', now)
  })
}

export function listGuestDevices(
  accountId: string,
  currentSessionId?: string,
  now = new Date(),
) {
  requireGuestAccount(accountId, getDb())
  return getDb()
    .select()
    .from(guestSessions)
    .where(
      and(
        eq(guestSessions.accountId, accountId),
        gt(guestSessions.expiresAt, now),
      ),
    )
    .orderBy(desc(guestSessions.createdAt))
    .all()
    .map(row => ({
      id: row.id,
      kind: row.kind,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      current: row.id === currentSessionId,
    }))
}

export function revokeGuestDevice(accountId: string, sessionId: string) {
  return (
    getDb()
      .delete(guestSessions)
      .where(
        and(
          eq(guestSessions.id, sessionId),
          eq(guestSessions.accountId, accountId),
        ),
      )
      .run()
      .changes > 0
  )
}

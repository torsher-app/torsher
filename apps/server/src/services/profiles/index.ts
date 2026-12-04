import { forgetSimklConnection } from '../simkl/index.ts'
import { connectionOf as simklConnectionOf } from '../simkl/store.ts'
import { cancelJellyfinProfileImports } from '../transfer/jellyfinImport.ts'
import { assertMaintenancePolicyChange } from '../libraryMaintenance/admission.ts'
import type { PlayerSettings, Profile } from '../../db/schema.ts'
import { movePersonalSpace } from '../transfer/personalSpace.ts'
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  lt,
  notExists,
  or,
  placeholder,
  sql,
} from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { prepareForDb } from '../../db/prepare.ts'
import {
  followProfiles,
  follows,
  guestAccounts,
  profiles,
  profileTitles,
  sharedWatchlistPermissions,
  titleProgress,
  users,
  watchStates,
} from '../../db/schema.ts'
import { hashPassword, verifyPassword } from '../../utils/password.ts'
import { cancelPendingSharedWatchlistGrants } from '../mine/sharedWatchlistPending.ts'

export { checkPinAttempt, PinLockedError, resetPinAttempts } from './pin.ts'

export type ProfileColor = Profile['color']
export type ProfileLanguage = NonNullable<Profile['language']>

export interface ProfileInput {
  name: string
  color: ProfileColor
  language: ProfileLanguage | null
  ageLimit: number | null
  posterRatings?: Profile['posterRatings']
}

/** Последний профиль удалить нельзя: витрине и сессии владельца нужен профиль */
export class LastProfileError extends Error {
  constructor() {
    super('The last profile cannot be deleted')
    this.name = 'LastProfileError'
  }
}

const DEFAULT_COLOR: ProfileColor = 'violet'

function isHouseholdProfile(db = getDb()) {
  return notExists(
    db
      .select({ id: guestAccounts.id })
      .from(guestAccounts)
      .where(eq(guestAccounts.profileId, profiles.id)),
  )
}

export function listProfiles() {
  return getDb()
    .select()
    .from(profiles)
    .where(isHouseholdProfile())
    .orderBy(asc(profiles.position), asc(profiles.createdAt))
    .all()
}

const profileById = prepareForDb(db =>
  db
    .select()
    .from(profiles)
    .where(eq(profiles.id, placeholder('id')))
    .prepare(),
)

const householdProfileById = prepareForDb(db =>
  db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, placeholder('id')), isHouseholdProfile(db)))
    .prepare(),
)

export function getProfile(id: string) {
  return profileById().get({ id })
}

export function getHouseholdProfile(id: string) {
  return householdProfileById().get({ id })
}

/**
 * Профиль по умолчанию — первый по порядку. Без профилей (сервер обновили
 * до появления аккаунта) создаётся профиль с именем владельца.
 */
export function defaultProfile(): Profile {
  const first = listProfiles()[0]

  if (first)
    return first

  const owner = getDb()
    .select({ name: users.username })
    .from(users)
    .orderBy(asc(users.createdAt))
    .get()

  return ensureDefaultProfile(owner?.name ?? 'Profile')
}

/** Первый профиль сервера; если профили уже есть, ничего не меняет */
export function ensureDefaultProfile(name: string) {
  return getDb().transaction((tx) => {
    const existing = tx
      .select()
      .from(profiles)
      .where(isHouseholdProfile())
      .orderBy(asc(profiles.position), asc(profiles.createdAt))
      .get()

    if (existing)
      return existing

    return tx
      .insert(profiles)
      .values({ name, color: DEFAULT_COLOR, position: 0 })
      .returning()
      .get()
  })
}

export function createProfile(input: ProfileInput & { pinHash?: string }) {
  assertMaintenancePolicyChange({ global: true })

  const last = getDb()
    .select({ position: profiles.position })
    .from(profiles)
    .where(isHouseholdProfile())
    .orderBy(desc(profiles.position))
    .get()

  return getDb()
    .insert(profiles)
    .values({ ...input, position: (last?.position ?? -1) + 1 })
    .returning()
    .get()
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  autoNext: true,
  subtitleSize: 'm',
  subtitleBackground: 'box',
  subtitlePosition: 'default',
  subtitleColor: 'default',
}

export function playerSettingsOf(row: Pick<Profile, 'player'>): PlayerSettings {
  return { ...DEFAULT_PLAYER_SETTINGS, ...row.player }
}

/** Меняет только переданные настройки, остальные остаются как были */
export function updatePlayerSettings(
  id: string,
  patch: Partial<PlayerSettings>,
) {
  const row = getProfile(id)

  if (!row)
    return undefined

  const player = { ...row.player, ...patch }

  getDb().update(profiles).set({ player }).where(eq(profiles.id, id)).run()

  return playerSettingsOf({ player })
}

export function updateProfile(id: string, input: Partial<ProfileInput>) {
  return getDb()
    .update(profiles)
    .set(input)
    .where(and(eq(profiles.id, id), isHouseholdProfile()))
    .returning()
    .get()
}

export async function setPin(id: string, pin: string | null) {
  const pinHash = pin === null ? null : await hashPassword(pin)

  const updated = getDb().transaction((tx) => {
    const row = tx
      .update(profiles)
      .set({ pinHash })
      .where(and(eq(profiles.id, id), isHouseholdProfile()))
      .returning()
      .get()

    if (row) {
      tx.delete(sharedWatchlistPermissions)
        .where(
          or(
            eq(sharedWatchlistPermissions.sourceProfileId, id),
            eq(sharedWatchlistPermissions.recipientProfileId, id),
          ),
        )
        .run()
    }

    return row
  })

  if (updated)
    cancelPendingSharedWatchlistGrants({ profileId: id })

  return updated
}

export function verifyPin(profile: Profile, pin: string | undefined) {
  if (!profile.pinHash)
    return Promise.resolve(true)

  return pin ? verifyPassword(pin, profile.pinHash) : Promise.resolve(false)
}

/**
 * Удаляет профиль. С `moveTo` его позиции и прогресс переходят в другой
 * профиль: при совпадении остаётся более свежая запись. Без `moveTo` они
 * удаляются вместе с профилем (каскад).
 */
export function deleteProfile(id: string, moveTo?: string) {
  if (!getHouseholdProfile(id) || (moveTo && !getHouseholdProfile(moveTo)))
    return

  assertMaintenancePolicyChange({ global: true })
  const simklConnection = simklConnectionOf(id)

  getDb().transaction((tx) => {
    const count = tx
      .select({ count: sql<number>`count(*)` })
      .from(profiles)
      .where(isHouseholdProfile())
      .get()

    if ((count?.count ?? 0) <= 1)
      throw new LastProfileError()

    if (moveTo) {
      movePersonalSpace(id, moveTo)

      for (const row of tx
        .select()
        .from(titleProgress)
        .where(eq(titleProgress.profileId, id))
        .all()) {
        const { mutationToken: _token, ...progress } = row
        tx.insert(titleProgress)
          .values({ ...progress, profileId: moveTo })
          .onConflictDoUpdate({
            target: [
              titleProgress.profileId,
              titleProgress.titleId,
              titleProgress.season,
              titleProgress.episode,
            ],
            set: { ...progress, profileId: moveTo },
            setWhere: lt(titleProgress.updatedAt, row.updatedAt),
          })
          .run()
      }

      for (const row of tx
        .select()
        .from(watchStates)
        .where(eq(watchStates.profileId, id))
        .all()) {
        tx.insert(watchStates)
          .values({ ...row, profileId: moveTo })
          .onConflictDoUpdate({
            target: [
              watchStates.profileId,
              watchStates.torrentId,
              watchStates.fileIndex,
            ],
            set: { ...row, profileId: moveTo },
            setWhere: lt(watchStates.updatedAt, row.updatedAt),
          })
          .run()
      }

      // Списки объединяются, оценка остаётся более свежая
      for (const row of tx
        .select()
        .from(profileTitles)
        .where(eq(profileTitles.profileId, id))
        .all()) {
        tx.insert(profileTitles)
          .values({ ...row, profileId: moveTo })
          .onConflictDoUpdate({
            target: [profileTitles.profileId, profileTitles.titleId],
            set: {
              watchlistAt: sql`coalesce(${profileTitles.watchlistAt}, excluded.watchlist_at)`,
              favoriteAt: sql`coalesce(${profileTitles.favoriteAt}, excluded.favorite_at)`,
              droppedAt: sql`coalesce(${profileTitles.droppedAt}, excluded.dropped_at)`,
              watchedMarkedAt: sql`coalesce(${profileTitles.watchedMarkedAt}, excluded.watched_marked_at)`,
              rating: sql`case when excluded.rated_at > coalesce(${profileTitles.ratedAt}, 0) then excluded.rating else ${profileTitles.rating} end`,
              ratedAt: sql`case when excluded.rated_at > coalesce(${profileTitles.ratedAt}, 0) then excluded.rated_at else ${profileTitles.ratedAt} end`,
              updatedAt: row.updatedAt,
            },
          })
          .run()
      }
    }

    const subscribed = tx
      .select({ followId: followProfiles.followId })
      .from(followProfiles)
      .where(eq(followProfiles.profileId, id))
      .all()
      .map(row => row.followId)

    if (moveTo) {
      for (const followId of subscribed) {
        tx.insert(followProfiles)
          .values({ followId, profileId: moveTo, createdAt: new Date() })
          .onConflictDoNothing()
          .run()
      }
    }

    tx.delete(profiles).where(eq(profiles.id, id)).run()
    cancelPendingSharedWatchlistGrants({ profileId: id })

    // Профиль был последним подписчиком — слежение останавливается, как при отписке
    if (subscribed.length) {
      tx.update(follows)
        .set({ state: 'stopped', nextSearchAt: null, updatedAt: new Date() })
        .where(
          and(
            inArray(follows.id, subscribed),
            inArray(follows.state, ['active', 'paused']),
            notExists(
              tx
                .select({ id: followProfiles.followId })
                .from(followProfiles)
                .where(eq(followProfiles.followId, follows.id)),
            ),
          ),
        )
        .run()
    }
  })
  cancelJellyfinProfileImports(id)
  forgetSimklConnection(id, simklConnection)
}

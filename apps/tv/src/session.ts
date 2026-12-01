import type {
  GuestMe,
  PlayerSettings,
  Profile,
  ProfileList,
} from '@torsher/api-client'
import type { SessionStatus } from './lib/session.ts'
import type { RouteLocationNormalized } from 'vue-router'
import { getErrorStatus } from '@torsher/api-client'
import { reactive, readonly, watch } from 'vue'
import { beforeDiagnosticProfileChange } from './diagnostics/index.ts'
import { api } from './api.ts'
import { setTitleViewer } from './titleActions.ts'
import { applyLanguage } from './i18n.ts'
import { guestSession } from './lib/guestSession.ts'
import { autoProfile, gateTarget } from './lib/session.ts'

let revision = 0

const state = reactive({
  status: 'unknown' as SessionStatus,
  profile: undefined as Profile | undefined,
  guest: guestSession,
})

/** Подключение витрины и профиль зрителя; меняется только функциями ниже */
export const session = readonly(state)

watch(() => state.profile?.id, setTitleViewer, { flush: 'sync' })

function enter(profile: Profile, guest?: GuestMe) {
  revision++
  state.guest = guest
  state.profile = profile
  state.status = 'ready'
  applyLanguage(profile.language)
}

export function enterGuest(guest: GuestMe) {
  if (state.profile?.id !== guest.profileId)
    beforeDiagnosticProfileChange(guest.profileId)
  enter(guest.profile, guest)
}

/** Профили сервера. `undefined` — витрина не подключена (401) */
export async function loadProfiles(): Promise<ProfileList | undefined> {
  const started = revision
  try {
    return await api.profiles.getProfiles()
  }
  catch (err) {
    if (getErrorStatus(err) !== 401)
      throw err

    if (revision === started)
      expireSession()

    return undefined
  }
}

/**
 * Профиль становится текущим на этом устройстве (у владельца — в браузере).
 * Ошибки PIN (403, 429) разбирает экран выбора.
 */
export async function chooseProfile(id: string, pin?: string) {
  revision++
  beforeDiagnosticProfileChange(id)
  enter(await api.profiles.postProfileSelect(id, pin ? { pin } : {}))
}

/**
 * Решает по списку профилей, нужен ли экран выбора: выбранный на устройстве
 * профиль сразу ведёт к просмотру, единственный без PIN выбирается сам.
 * `true` — выбирать не нужно.
 */
export async function settleSession(list: ProfileList) {
  const current = list.items.find(item => item.id === list.currentId)

  if (list.selected && current) {
    enter(current)
    return true
  }

  const auto = autoProfile(list)

  if (auto) {
    await chooseProfile(auto.id)
    return true
  }

  state.status = 'choosing'
  state.profile = undefined
  revision++

  return false
}

/**
 * Спрашивает сервер, подключена ли витрина и выбран ли профиль. Ошибка
 * сервера ведёт на выбор профиля: там она видна и повторяется.
 */
export async function resolveSession() {
  const started = ++revision
  const wasReady = state.status === 'ready'
  try {
    if (state.guest) {
      try {
        const guest = await api.guests.getGuestMe()
        if (revision === started)
          enterGuest(guest)
      }
      catch (err) {
        if (revision === started && getErrorStatus(err) === 401)
          expireSession()
      }
      return
    }

    const list = await api.profiles.getProfiles().catch(async (err) => {
      const status = getErrorStatus(err)
      if (status !== 401 && status !== 403 && status !== 404)
        throw err
      const guest = await api.guests.getGuestMe().catch(() => undefined)
      if (revision !== started)
        return undefined
      if (guest)
        enterGuest(guest)
      else if (status === 401)
        expireSession()
      else throw err
      return undefined
    })

    if (!list || revision !== started)
      return

    const current = list.items.find(item => item.id === list.currentId)

    // A working viewer follows the same permitted fallback as the server.
    // Initial connection still offers the usual profile choice.
    if (wasReady && current && (list.selected || !current.hasPin)) {
      // The owner may still carry the deleted profile cookie: stream tokens
      // must agree with it, so commit the permitted fallback on the server.
      const profile = list.selected
        ? current
        : await api.profiles.postProfileSelect(current.id, {})

      if (revision !== started)
        return

      if (profile.id !== state.profile?.id)
        beforeDiagnosticProfileChange(profile.id)
      enter(profile)
    }
    else {
      state.status = 'choosing'
      state.profile = undefined
      await settleSession(list)
    }
  }
  catch {
    if (revision !== started)
      return
    state.status = 'choosing'
    state.profile = undefined
    revision++
  }
}

/** Revalidate before creating a screen that captures the viewer actor. */
export async function guardSession(
  to: Pick<RouteLocationNormalized, 'path' | 'fullPath' | 'query'>,
) {
  const guestKind = state.guest?.kind
  if (state.status === 'unknown' || state.status === 'ready')
    await resolveSession()

  if (guestKind === 'browser' && !state.guest && state.status === 'unpaired')
    return { path: '/guest/login', query: { next: to.fullPath } }

  return gateTarget(state.status, to) ?? true
}

/**
 * Сервер больше не знает профиль этого устройства: снова «Кто смотрит?».
 * `false` — витрина ещё не смотрела, выбор и так впереди.
 */
export function requireProfile() {
  if (state.status !== 'ready' || state.guest)
    return false

  state.status = 'choosing'
  state.profile = undefined
  revision++

  return true
}

/** Устройство отключили или сессия кончилась: витрина снова ждёт кода */
export function expireSession() {
  revision++
  state.status = 'unpaired'
  state.guest = undefined
  state.profile = undefined
  applyLanguage(null)
}

/**
 * Настройки плеера текущего профиля: применяются сразу, а сервер запоминает их
 * для профиля. Сервер не принял — возвращаются прежние.
 */
export async function updatePlayerSettings(patch: Partial<PlayerSettings>) {
  const profile = state.profile

  if (!profile)
    return

  const previous = profile.player

  profile.player = { ...previous, ...patch }

  try {
    profile.player = await api.profiles.putCurrentPlayerSettings(patch)
  }
  catch {
    if (state.profile === profile)
      profile.player = previous
  }
}

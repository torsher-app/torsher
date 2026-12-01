import type { GuestMe } from '@torsher/api-client'
import { shallowRef } from 'vue'

export const guestSession = shallowRef<GuestMe>()

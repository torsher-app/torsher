import { resolvePlatform } from '../lib/platform.ts'

export const platform = resolvePlatform(
  typeof window !== 'undefined' ? window.location.search : '',
)

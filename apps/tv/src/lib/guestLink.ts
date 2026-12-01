const tokens = new Map<string, string>()

export function setGuestLink(path: string, token: string | undefined) {
  tokens.clear()
  if (token && /^[\w-]{43}$/.test(token))
    tokens.set(path, token)
}

export function takeGuestLink(path: string) {
  const token = tokens.get(path)
  tokens.clear()
  return token
}

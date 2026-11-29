import type {
  LibraryNotifyBinding,
  LibraryNotifyBranch,
} from '../../db/schema.ts'
import { readFile, realpath, stat } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'

const forbidden = /[\\\p{Cc}]/u

function segments(path: string) {
  if (path.length > 4096 || forbidden.test(path))
    return undefined

  const parts = path.split('/')

  return parts.every(part => part && part !== '.' && part !== '..')
    ? parts
    : undefined
}

export function notifyRoot(path: string) {
  const relative = path.slice(1).replace(/\/$/, '')

  if (!path.startsWith('/') || !segments(relative))
    return undefined

  return `/${relative}`
}

export function notifyLocation(path: string) {
  return path === '/' ? path : notifyRoot(path)
}

export function containsNotifyPath(root: string, path: string) {
  return path === root || path.startsWith(root === '/' ? '/' : `${root}/`)
}

export async function notifyRootIdentity(path: string) {
  const info = await stat(path, { bigint: true }).catch(() => undefined)
  if (!info)
    return undefined

  return info.isDirectory()
    ? { device: info.dev.toString(), inode: info.ino.toString() }
    : null
}

export const notifyPathDeps = {
  readMountInfo: async () =>
    process.platform === 'linux'
      ? readFile('/proc/self/mountinfo', 'utf8')
      : undefined,
}

function unescapeMountField(value: string) {
  return value.replace(/\\(040|011|012|134)/g, (_whole, octal: string) =>
    String.fromCharCode(Number.parseInt(octal, 8)))
}

function mountRootAt(table: string, canonical: string) {
  const matches = table.split('\n').flatMap((line) => {
    const [id, parentId, , root, point] = line.split(' ')
    if (
      !id
      || !parentId
      || !root
      || !point
      || unescapeMountField(point) !== canonical
    ) {
      return []
    }

    return [{ id, parentId, root: unescapeMountField(root) }]
  })
  if (!matches.length)
    return undefined

  // A mount stacked directly over another names that mount as its parent.
  const parents = new Set(matches.map(mount => mount.parentId))
  const visible = matches.filter(mount => !parents.has(mount.id))
  return visible.length === 1 ? visible[0]!.root : null
}

/** An independent mount stamp, no independent mount, or a temporarily unreadable boundary. */
export async function notifyBranchIdentity(
  localRoot: string,
  branch: LibraryNotifyBranch,
  rootDevice: string,
): Promise<LibraryNotifyBinding['branchIdentity'] | null> {
  const path = join(localRoot, branch)
  // The linker removes empty ordinary branch folders after deleting the last
  // video. Missing here is only a failure for a previously mounted branch.
  const info = await stat(path, { bigint: true }).catch(
    (error: NodeJS.ErrnoException) =>
      error.code === 'ENOENT' ? undefined : null,
  )
  if (info === null || (info && !info.isDirectory()))
    return null

  try {
    // This looks only at the movies/shows boundary, not mounts further inside
    // it. Namespace-local mount IDs are not stable across container restarts.
    const table = await notifyPathDeps.readMountInfo()
    let mountRoot: string | null | undefined
    if (table !== undefined) {
      const canonical = info
        ? await realpath(path)
        : join(await realpath(localRoot), branch)
      mountRoot = mountRootAt(table, canonical)
    }
    if (mountRoot === null || (!info && mountRoot !== undefined))
      return null
    if (!info)
      return undefined

    const device = info.dev.toString()
    if (device !== rootDevice || mountRoot !== undefined)
      return { device, inode: info.ino.toString(), mountRoot }
  }
  catch {
    return null
  }
}

export function overlappingNotifyPaths(a: string, b: string) {
  return containsNotifyPath(a, b) || containsNotifyPath(b, a)
}

export function managedNotifyPath(
  path: string,
): { branch: LibraryNotifyBranch, relative: string } | undefined {
  const parts = segments(path)
  const branch = parts?.[0]

  if (!parts || (branch !== 'movies' && branch !== 'shows') || parts.length < 3)
    return undefined

  return { branch, relative: parts.slice(1).join('/') }
}

export function bindingKeyOf(folderId: string, branch: LibraryNotifyBranch) {
  return JSON.stringify([folderId, branch])
}

export function mappedNotifyPath(binding: LibraryNotifyBinding, path: string) {
  if (!segments(path))
    return undefined

  const full = `${binding.remoteRoot}/${path}`

  if (full.length <= 4096 && containsNotifyPath(binding.location, full))
    return full
}

import { getDb } from './index.ts'

/** Prepare once per current connection and still read fresh rows on every execution. */
export function prepareForDb<T>(prepare: (db: ReturnType<typeof getDb>) => T) {
  let prepared: { db: ReturnType<typeof getDb>, statement: T } | undefined
  return () => {
    const db = getDb()
    if (prepared?.db !== db)
      prepared = { db, statement: prepare(db) }
    return prepared.statement
  }
}

import { and, eq, ne } from 'drizzle-orm'
import { getDb } from '../../db/index.ts'
import { guestRequestRuns } from '../../db/schema.ts'

export function guestDownloadPlacement(torrentId: string) {
  return getDb()
    .select()
    .from(guestRequestRuns)
    .where(
      and(
        eq(guestRequestRuns.torrentId, torrentId),
        eq(guestRequestRuns.managed, true),
        ne(guestRequestRuns.state, 'blocked'),
      ),
    )
    .all()
}

export function holdGuestPlacement(id: string) {
  getDb()
    .update(guestRequestRuns)
    .set({ state: 'manual' })
    .where(
      and(eq(guestRequestRuns.id, id), ne(guestRequestRuns.state, 'finished')),
    )
    .run()
}

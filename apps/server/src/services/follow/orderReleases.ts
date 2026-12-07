import type { Follow } from '../../db/schema.ts'
import { matchTitle, parseRelease } from '@torsher/release-parser'
import { previewTitleAliases } from '../sources/aliases.ts'
import { automationIndexer } from '../sources/search.ts'
import { getTitleIdentity } from '../tmdb/index.ts'
import { validAnimeListing } from './animeMap.ts'
import { followReleases } from './search.ts'

function publicDetails(url: string | undefined) {
  const parsed = url && URL.parse(url)
  // Индексатор может вернуть URL с ключом, особенно вместо comments.
  return parsed
    && (parsed.protocol === 'https:' || parsed.protocol === 'http:')
    && !parsed.username
    && !parsed.password
    && !parsed.search
    && !parsed.hash
    ? parsed.href
    : null
}

/** Поиск для выбора примера, без записи кандидатов и запуска закачки. */
export async function findFollowOrderReleases(follow: Follow) {
  const found = await followReleases(follow, new Date())
  if (!found || !('outcome' in found)) {
    return {
      status:
        !found || found.paused
          ? ('unavailable' as const)
          : ('no_indexers' as const),
      items: [],
    }
  }

  const identity = await getTitleIdentity(follow.titleId)
  if (!identity)
    return { status: 'unavailable' as const, items: [] }
  const matchContext = {
    kind: 'series' as const,
    aliases: previewTitleAliases(follow.titleId, identity).map(
      alias => alias.value,
    ),
    year: identity.year,
    endYear: identity.endYear,
    seasonYears: identity.seasonYears,
  }

  const items = new Map<
    string,
    {
      title: string
      indexer: string
      publishedAt: string | null
      detailsUrl: string | null
    }
  >()
  for (const release of [
    ...found.outcome.releases,
    ...found.outcome.unmatched,
  ]) {
    for (const source of release.sources ?? []) {
      const indexer = automationIndexer(source.id)
      const { title } = source
      if (
        !title
        || title.length > 500
        || items.has(title)
        || !indexer
        || ((indexer.isPrivate || source.isPrivate) && !source.link)
      ) {
        continue
      }
      const parsed = parseRelease(title)
      if (
        !validAnimeListing(parsed)
        || matchTitle(parsed, matchContext).confidence !== 'high'
      ) {
        continue
      }
      items.set(title, {
        title,
        indexer: source.name,
        publishedAt: source.publishedAt?.toISOString() ?? null,
        detailsUrl:
          indexer.isPrivate || source.isPrivate
            ? null
            : publicDetails(source.detailsUrl),
      })
    }
  }
  const status
    = found.outcome.failed.length >= found.outcome.indexerCount && !items.size
      ? 'unavailable'
      : 'ready'
  return {
    status,
    items: [...items.values()]
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .slice(0, 12),
  } as const
}

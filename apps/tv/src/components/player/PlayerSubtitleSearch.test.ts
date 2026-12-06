import type { Playback } from '@torsher/api-client'
import { messages, pluralRules } from '@torsher/i18n'
import { createRenderer, ssrContextKey } from 'vue'
import { createI18n } from 'vue-i18n'
import { expect, it, vi } from 'vitest'
import PlayerSubtitleSearch from './PlayerSubtitleSearch.vue'

const searchSubtitles = vi.hoisted(() =>
  vi.fn(async () => ({ items: [], issues: [] })),
)
vi.mock('../../api.ts', () => ({
  api: { playback: { postPlaybackSubtitleSearch: searchSubtitles } },
}))
vi.mock('../../focus/index.ts', () => ({ useFocus: () => ({}) }))

const renderer = createRenderer({
  createElement: () => ({}),
  createText: () => ({}),
  createComment: () => ({}),
  setText() {},
  setElementText() {},
  patchProp() {},
  insert() {},
  remove() {},
  parentNode: () => null,
  nextSibling: () => null,
})

type Search = NonNullable<Playback['subtitleSearch']>

it.each([
  ['zh_CN', ['en', 'zh-cn'], 'en', 'zh-cn'],
  ['ru_RU', ['en', 'ru'], 'en', 'ru'],
  ['zh_CN', ['en', 'ru'], 'en', 'en'],
] as const)(
  'starts the first subtitle search for %s with the available language',
  (locale, languages, defaultLanguage, expected) => {
    searchSubtitles.mockClear()
    const search: Search = {
      providers: ['opensubtitles'],
      languages: [...languages],
      defaultLanguage,
      canRemove: false,
    }
    const app = renderer.createApp(
      { ...PlayerSubtitleSearch, render: () => null },
      { sessionId: 'player', search, applying: false },
    )
    app.use(createI18n({ legacy: false, locale, messages, pluralRules }))
    app.provide(ssrContextKey, {})
    app.mount({})

    try {
      expect(searchSubtitles).toHaveBeenCalledExactlyOnceWith(
        'player',
        { language: expected },
        { signal: expect.any(AbortSignal) },
      )
    }
    finally {
      app.unmount()
    }
  },
)

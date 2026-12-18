import WatchTogetherPage from './pages/WatchTogetherPage.vue'
import { roomSupported, watchTogetherEntry } from './lib/watchTogether.ts'
import { diagnostic, diagnosticAction } from './diagnostics/index.ts'
import type {
  DiagnosticContext,
  DiagnosticInput,
} from './diagnostics/index.ts'
import { automaticFromQuery } from './lib/continue.ts'
import type { LocationQueryValue, RouteLocationNormalized } from 'vue-router'
import { ref } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import AboutPage from './pages/AboutPage.vue'
import CatalogPage from './pages/CatalogPage.vue'
import ConnectPage from './pages/ConnectPage.vue'
import FilesPage from './pages/FilesPage.vue'
import { createScreenKeys } from './lib/screenKeys.ts'
import GuestAccessPage from './pages/GuestAccessPage.vue'
import GuestPairPage from './pages/GuestPairPage.vue'
import GuestDevicesPage from './pages/GuestDevicesPage.vue'
import GuestRequestsPage from './pages/GuestRequestsPage.vue'
import { setGuestLink } from './lib/guestLink.ts'
import HomePage from './pages/HomePage.vue'
import HomeVideoPage from './pages/HomeVideoPage.vue'
import PersonPage from './pages/PersonPage.vue'
import PlayerPage from './pages/PlayerPage.vue'
import ProfilesPage from './pages/ProfilesPage.vue'
import MinePage from './pages/MinePage.vue'
import ResolvePage from './pages/ResolvePage.vue'
import SearchPage from './pages/SearchPage.vue'
import SettingsPage from './pages/SettingsPage.vue'
import SourcesPage from './pages/SourcesPage.vue'
import TitlePage from './pages/TitlePage.vue'
import { guardSession, session } from './session.ts'

function queryOf(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  return typeof value === 'string' ? value : undefined
}

// Hash-история: витрине не нужен fallback на index.html ни на сервере, ни в обёртке ТВ
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomePage, props: { mode: 'all' } },
    { path: '/movies', component: HomePage, props: { mode: 'movies' } },
    { path: '/series', component: HomePage, props: { mode: 'series' } },
    { path: '/library', component: HomePage, props: { mode: 'library' } },
    { path: '/home-video', component: HomeVideoPage },
    // Альбом домашнего видео: та же страница, видео одной папки
    {
      path: '/home-video/album',
      component: HomeVideoPage,
      props: route => ({
        libraryId: queryOf(route.query.library),
        album: queryOf(route.query.album) ?? '',
      }),
    },
    // Тайтл для раздачи без тайтла: тот же поиск, OK по постеру — выбор
    {
      path: '/library/pick',
      component: SearchPage,
      props: route => ({
        pick: queryOf(route.query.torrent),
        initialQuery: queryOf(route.query.q),
        pickName: queryOf(route.query.name),
      }),
    },
    { path: '/search', component: SearchPage },
    { path: '/mine', component: MinePage },
    // Фильтр каталога — в query
    { path: '/catalog', component: CatalogPage },
    // Карточка и персона — стек экранов: по цепочке «актёр → фильм → режиссёр»
    // Back возвращает каждый экран с его фокусом (App.vue)
    {
      path: '/title/:id',
      component: TitlePage,
      props: route => ({
        id: route.params.id,
        initialSeason: queryOf(route.query.season),
      }),
      meta: { stack: true },
    },
    {
      path: '/person/:id',
      component: PersonPage,
      props: true,
      meta: { stack: true },
    },
    // «Смотреть» на карточке → все раздачи тайтла → файлы выбранной → плеер.
    // «Источники» — тоже в стеке: Back из «Файлов» возвращает тот же список,
    // а новый вход с карточки открывает его с начала
    {
      path: '/title/:id/sources',
      component: SourcesPage,
      meta: { stack: true },
      // «Скачать фильм / сезон» — тот же выбор раздачи, дальше «Файлы» с отметками
      props: route => ({
        id: route.params.id,
        download: route.query.download === '1',
        guestRequest: queryOf(route.query.guestRequest),
        episode: queryOf(route.query.episode),
        addonSeason: queryOf(route.query.addonSeason),
        addonEpisode: queryOf(route.query.addonEpisode),
        start: queryOf(route.query.start),
        restartRequest: queryOf(route.query.restart),
        cycleId: queryOf(route.query.cycleId),
        season: queryOf(route.query.season),
      }),
    },
    {
      path: '/title/:id/files/:torrentId',
      component: FilesPage,
      // Из истории «Источников» — серия, на которую встаёт фокус
      props: route => ({
        id: route.params.id,
        torrentId: route.params.torrentId,
        season: queryOf(route.query.season),
        episode: queryOf(route.query.episode),
        start: queryOf(route.query.start),
        restartRequest: queryOf(route.query.restart),
        cycleId: queryOf(route.query.cycleId),
        voice: queryOf(route.query.voice),
        download: route.query.download === '1',
        guestRequest: queryOf(route.query.guestRequest),
        addonSelection: route.query.addonSelection === '1',
      }),
    },
    { path: '/settings', component: SettingsPage },
    // «Продолжить», следующая серия без известного файла и другая раздача из
    // плеера: поиск файла серии → плеер
    {
      path: '/title/:id/play',
      component: ResolvePage,
      props: route => ({
        id: route.params.id,
        season: queryOf(route.query.season),
        episode: queryOf(route.query.episode),
        start: queryOf(route.query.start),
        restartRequest: queryOf(route.query.restart),
        cycleId: queryOf(route.query.cycleId),
        torrent: queryOf(route.query.torrent),
        candidate: queryOf(route.query.candidate),
        query: queryOf(route.query.q),
        intent: queryOf(route.query.intent),
        voice: queryOf(route.query.voice),
        automatic: automaticFromQuery(
          route.query.automatic,
          route.query.reference,
        ),
      }),
    },
    { path: '/about', component: AboutPage },
    // Подключение по коду и «Кто смотрит?»: сюда ведёт гейт ниже
    { path: '/connect', component: ConnectPage },
    { path: '/profiles', component: ProfilesPage },
    {
      path: '/guest/login',
      component: GuestAccessPage,
      props: { mode: 'login' },
      meta: { guestPublic: true },
    },
    {
      path: '/invite',
      component: GuestAccessPage,
      props: { mode: 'invite' },
      meta: { guestPublic: true },
    },
    {
      path: '/guest/reset',
      component: GuestAccessPage,
      props: { mode: 'reset' },
      meta: { guestPublic: true },
    },
    {
      path: '/guest/pair',
      component: GuestPairPage,
      meta: { guestPublic: true },
    },
    { path: '/guest/devices', component: GuestDevicesPage },
    { path: '/guest/requests', component: GuestRequestsPage },
    { path: '/watch-together', component: WatchTogetherPage },
    {
      path: '/play/library/room',
      component: PlayerPage,
      props: () => {
        const entry = watchTogetherEntry.value
        return (
          entry && {
            mediaFileId: entry.source.mediaFileId,
            titleId: entry.source.title.id,
            season: entry.source.title.season?.toString(),
            episode: entry.source.title.episode?.toString(),
            start: entry.snapshot.anchorPositionSec.toString(),
            roomEntry: entry,
          }
        )
      },
    },
    // Файл библиотеки играется с диска сервера, без раздачи
    {
      path: '/play/addon/:instance',
      component: PlayerPage,
      props: route => ({
        addonInstance:
          typeof route.params.instance === 'string'
            ? route.params.instance
            : undefined,
        titleId: queryOf(route.query.title),
        season: queryOf(route.query.season),
        episode: queryOf(route.query.episode),
        start: queryOf(route.query.start),
      }),
    },
    {
      path: '/play/library/:mediaFileId',
      component: PlayerPage,
      props: route => ({
        mediaFileId: route.params.mediaFileId,
        voice: queryOf(route.query.voice),
        automatic: automaticFromQuery(
          route.query.automatic,
          route.query.reference,
        ),
        titleId: queryOf(route.query.title),
        season: queryOf(route.query.season),
        episode: queryOf(route.query.episode),
        start: queryOf(route.query.start),
        restartRequest: queryOf(route.query.restart),
        cycleId: queryOf(route.query.cycleId),
      }),
    },
    {
      path: '/play/:torrentId/:fileIndex',
      component: PlayerPage,
      // Из карточки тайтла плеер получает тайтл и серию в query
      props: route => ({
        torrentId: route.params.torrentId,
        fileIndex: route.params.fileIndex,
        titleId: queryOf(route.query.title),
        season: queryOf(route.query.season),
        episode: queryOf(route.query.episode),
        start: queryOf(route.query.start),
        restartRequest: queryOf(route.query.restart),
        cycleId: queryOf(route.query.cycleId),
        voice: queryOf(route.query.voice),
        automatic: automaticFromQuery(
          route.query.automatic,
          route.query.reference,
        ),
      }),
    },
  ],
})

// Без подключения и выбранного профиля витрина ведёт на экран кода или выбора.
// На первом переходе ждёт ответа сервера: экран не мигает главной
router.beforeEach(async (to) => {
  if (to.meta.guestPublic) {
    if (to.path === '/invite' || to.path === '/guest/reset') {
      if (to.query.token !== undefined) {
        setGuestLink(to.path, queryOf(to.query.token))
        return { path: to.path, replace: true }
      }
    }
    return __DEMO__ ? '/' : true
  }
  const gate = await guardSession(to)
  if (gate !== true)
    return gate

  if (to.path === '/watch-together' && !roomSupported())
    return '/'
  if (to.path === '/play/library/room' && !watchTogetherEntry.value)
    return '/watch-together'

  if (
    session.guest
    && (to.path === '/profiles'
      || to.path === '/settings'
      || to.path === '/library/pick'
      || to.path.endsWith('/sources')
      || to.path.includes('/files/')
      || (to.path.startsWith('/play/') && !to.path.startsWith('/play/library/'))
      || to.path.endsWith('/play'))
  ) {
    return '/'
  }
  if (
    !session.guest
    && (to.path === '/guest/devices' || to.path === '/guest/requests')
  ) {
    return '/'
  }

  return true
})

/** Экран живёт в стеке KeepAlive по записи истории, а не по пути */
export function isStacked(route: RouteLocationNormalized) {
  return route.meta.stack === true
}

const keyOf = createScreenKeys()
let popped = false

/** Ключ экрана стека для текущей записи истории */
export const screenKey = ref('')

// Слушатели истории vue-router вызываются только на popstate: шаг по истории
router.options.history.listen(() => {
  popped = true
})

// afterEach идёт до отрисовки нового маршрута: ключ готов к рендеру RouterView
function diagnosticRouteType(
  path: string,
): Extract<DiagnosticInput, { event: 'navigation.completed' }>['route'] {
  if (path === '/')
    return 'home'
  if (path.startsWith('/play/'))
    return 'player'
  if (path.endsWith('/play'))
    return 'resolve'
  if (path.endsWith('/sources'))
    return 'sources'
  if (path.includes('/files'))
    return 'files'
  if (path.startsWith('/title/'))
    return 'title'
  if (path.startsWith('/library'))
    return 'library'
  if (path.startsWith('/profiles'))
    return 'profile'
  return 'other'
}
router.afterEach((to, from, failure) => {
  if (!failure) {
    const state = router.options.history.state
    const context = popped
      ? diagnosticAction()
      : (state.diagnostic as DiagnosticContext | undefined)
    diagnostic(
      {
        event: 'navigation.completed',
        route: diagnosticRouteType(to.path),
        previousRoute: diagnosticRouteType(from.path),
        method: popped ? 'back' : state.replaced ? 'replace' : 'push',
        trigger: popped ? 'back' : 'automatic',
      },
      context,
    )
    const position = router.options.history.state.position

    screenKey.value = keyOf(
      typeof position === 'number' ? position : 0,
      to.path,
      popped,
    )
  }

  popped = false
})

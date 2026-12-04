import { createRenderer, nextTick, ssrContextKey } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setTitleViewer } from '../../titleActions.ts'
import MineSharedWatchlist from './MineSharedWatchlist.vue'

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  access: vi.fn(),
  grant: vi.fn(),
  revoke: vi.fn(),
  push: vi.fn(),
  currentFocus: vi.fn(),
  activateFocus: vi.fn(),
}))

vi.mock('../../api.ts', () => ({
  api: {
    mine: {
      getSharedWatchlist: mocks.read,
      getSharedWatchlistAccess: mocks.access,
      putSharedWatchlistPermission: mocks.grant,
      deleteSharedWatchlistPermission: mocks.revoke,
    },
  },
}))
vi.mock('../../session.ts', () => ({ session: {} }))
vi.mock('../PinPad.vue', () => ({ default: {} }))
vi.mock('../MineSectionHeader.vue', () => ({ default: {} }))
vi.mock('../ScreenState.vue', () => ({ default: {} }))
vi.mock('../ActionButton.vue', () => ({ default: {} }))
vi.mock('../PosterCard.vue', () => ({ default: {} }))
vi.mock('../PosterSkeleton.vue', () => ({ default: {} }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
vi.mock('../../composables/useCatalogLanguage.ts', async () => {
  const { ref } = await import('vue')
  return { useCatalogLanguage: () => ref('en-US') }
})
vi.mock('../../focus/index.ts', () => ({
  useFocus: () => ({
    activate: mocks.activateFocus,
    current: mocks.currentFocus,
    onKey: () => () => {},
    onFocus: () => () => {},
  }),
}))

const renderer = createRenderer<object, object>({
  patchProp() {},
  insert() {},
  remove() {},
  setElementText() {},
  setText() {},
  createElement: () => ({}),
  createText: () => ({}),
  createComment: () => ({}),
  parentNode: () => null,
  nextSibling: () => null,
})

const shared = {
  allowed: true,
  canGrant: false,
  canRevoke: false,
  needsPartnerPermission: false,
  policyVersion: 'first',
  items: [{ id: 'tmdb:movie:123', title: 'Shared film' }],
}

let dispose: (() => void) | undefined
const documentStub = {
  visibilityState: 'visible',
  listeners: new Map<string, () => void>(),
  addEventListener(event: string, listener: () => void) {
    this.listeners.set(event, listener)
  },
  removeEventListener(event: string) {
    this.listeners.delete(event)
  },
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  vi.stubGlobal('window', {
    setTimeout,
    clearTimeout,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
  vi.stubGlobal('document', documentStub)
  vi.stubGlobal('__DEMO__', false)
  vi.resetAllMocks()
  documentStub.visibilityState = 'visible'
  setTitleViewer('viewer')
})
afterEach(() => {
  dispose?.()
  setTitleViewer(undefined)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function settle() {
  for (let index = 0; index < 5; index++) await nextTick()
}

async function mount() {
  const app = renderer.createApp(
    { ...MineSharedWatchlist, render: () => null },
    {
      active: true,
      profiles: [{ id: 'partner', name: 'Partner', hasPin: false }],
    },
  )
  app.provide(ssrContextKey, { modules: new Set() })
  app.mount({})
  dispose = () => app.unmount()
  const vm = (
    app as unknown as {
      _instance: {
        setupState: {
          root?: { contains: (element: unknown) => boolean }
          result: typeof shared | undefined
          cards: typeof shared.items
          failed: boolean
          verify: (pin: string) => Promise<void>
          open: (id: string) => void
        }
      }
    }
  )._instance.setupState
  await settle()
  return vm
}

it('opens an eligible movie and hides the list if a later access check hangs', async () => {
  mocks.read.mockResolvedValue(shared)
  mocks.access.mockReturnValue(new Promise(() => {}))
  const vm = await mount()

  expect(mocks.read).toHaveBeenCalledWith(
    'partner',
    { expectedProfileId: 'viewer', language: 'en-US' },
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
  expect(vm.result?.items).toEqual(shared.items)
  vm.open(shared.items[0].id)
  expect(mocks.push).toHaveBeenCalledWith('/title/tmdb:movie:123')
  await vi.advanceTimersByTimeAsync(5000)

  expect(mocks.access).toHaveBeenCalledOnce()
  expect(vm.result).toBeUndefined()
  expect(vm.failed).toBe(true)
  vm.open(shared.items[0].id)
  expect(mocks.push).toHaveBeenCalledOnce()
})

it('reloads the intersection after an age-policy change and hides it on loss of visibility', async () => {
  mocks.read
    .mockResolvedValueOnce(shared)
    .mockResolvedValueOnce({ ...shared, policyVersion: 'new', items: [] })
  mocks.access.mockResolvedValue({ allowed: true, policyVersion: 'new' })
  const vm = await mount()
  expect(vm.result?.items).toHaveLength(1)

  await vi.advanceTimersByTimeAsync(2000)
  expect(vm.result?.items).toEqual([])

  documentStub.visibilityState = 'hidden'
  documentStub.listeners.get('visibilitychange')?.()
  expect(vm.result).toBeUndefined()
})

it('opens the list when the partner grants permission on another device', async () => {
  mocks.read
    .mockResolvedValueOnce({
      ...shared,
      allowed: false,
      needsPartnerPermission: true,
      items: [],
    })
    .mockResolvedValueOnce(shared)
  const vm = await mount()
  expect(vm.result?.allowed).toBe(false)
  const backButton = {}
  vm.root = { contains: element => element === backButton }
  mocks.currentFocus.mockReturnValue(backButton)

  await vi.advanceTimersByTimeAsync(2000)
  expect(vm.result?.items).toEqual(shared.items)
  expect(mocks.activateFocus).toHaveBeenCalledWith('mine-shared-watchlist')
})

it('keeps only a window of standard cards mounted for a large intersection', async () => {
  const items = Array.from({ length: 2000 }, (_, index) => ({
    id: `tmdb:movie:${index + 1}`,
    title: `Test film ${index + 1}`,
  }))
  mocks.read.mockResolvedValue({ ...shared, items })
  const vm = await mount()
  expect(vm.result?.items).toHaveLength(2000)
  expect(vm.cards.length).toBeGreaterThan(0)
  expect(vm.cards.length).toBeLessThan(32)
})

it('updates whose permission is missing if the viewer revokes it on another device', async () => {
  mocks.read
    .mockResolvedValueOnce({
      ...shared,
      allowed: false,
      canRevoke: true,
      needsPartnerPermission: true,
      items: [],
    })
    .mockResolvedValueOnce({
      ...shared,
      allowed: false,
      canGrant: true,
      items: [],
    })
  const vm = await mount()
  expect(vm.result?.needsPartnerPermission).toBe(true)

  await vi.advanceTimersByTimeAsync(2000)
  expect(vm.result?.canGrant).toBe(true)
  expect(vm.result?.needsPartnerPermission).toBe(false)
})

it('drops a late reply from the previously selected viewer', async () => {
  let reply: ((value: typeof shared) => void) | undefined
  mocks.read
    .mockImplementationOnce(() => new Promise(resolve => (reply = resolve)))
    .mockResolvedValueOnce({ ...shared, items: [] })
  const vm = await mount()
  setTitleViewer('next-viewer')
  await settle()

  reply?.(shared)
  await settle()
  expect(vm.result?.items).toEqual([])
  expect(mocks.read).toHaveBeenLastCalledWith(
    'partner',
    { expectedProfileId: 'next-viewer', language: 'en-US' },
    expect.anything(),
  )
})

it('checks the PIN for the current profile without switching profiles', async () => {
  mocks.read.mockResolvedValue({
    ...shared,
    allowed: false,
    canGrant: true,
    items: [],
  })
  mocks.grant.mockResolvedValue(undefined)
  const vm = await mount()

  await vm.verify('0012')
  expect(mocks.grant).toHaveBeenCalledWith(
    'partner',
    { expectedProfileId: 'viewer', pin: '0012' },
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
})

import { afterEach, expect, it, vi } from 'vitest'

const preferenceKey = 'math-sites:appearance'

async function openPage(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, dark = false) {
  vi.resetModules()
  const dataset: { theme?: string } = {}
  const button = Object.assign(new EventTarget(), {
    dataset: {} as { nextTheme?: string }, title: '', setAttribute: vi.fn(),
  })
  const system = Object.assign(new EventTarget(), { matches: dark })
  const page = Object.assign(new EventTarget(), { matchMedia: () => system })
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('document', { documentElement: { dataset }, querySelector: () => button })
  vi.stubGlobal('window', page)
  await import('../src/appearance')
  function changeSystem(dark: boolean) {
    system.matches = dark
    system.dispatchEvent(new Event('change'))
  }
  function expectAction(theme: string) {
    expect(button.dataset.nextTheme).toBe(theme)
    expect(button.title).toBe(`Switch to ${theme} mode`)
    expect(button.setAttribute).toHaveBeenLastCalledWith('aria-label', button.title)
  }
  return { dataset, page, changeSystem, expectAction, toggle: () => button.dispatchEvent(new Event('click')) }
}

function memoryStorage() {
  const saved = new Map<string, string>()
  return {
    saved,
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  }
}

afterEach(() => vi.unstubAllGlobals())

it('follows the live system palette and resumes following it when toggled back', async () => {
  const storage = memoryStorage()
  const { dataset, expectAction, changeSystem, toggle } = await openPage(storage, true)
  expect(dataset.theme).toBeUndefined()
  expectAction('light')
  changeSystem(false)
  expectAction('dark')
  toggle()
  expect(dataset.theme).toBe('dark')
  expect(storage.saved.get(preferenceKey)).toBe('dark')
  expectAction('light')
  toggle()
  expect(dataset.theme).toBeUndefined()
  expect(storage.saved.size).toBe(0)
  changeSystem(true)
  expectAction('light')
})

it('restores existing overrides, changes from other tabs and pages restored from history', async () => {
  const storage = memoryStorage()
  storage.saved.set(preferenceKey, 'light')
  const { dataset, page, changeSystem, expectAction } = await openPage(storage, true)
  expect(dataset.theme).toBe('light')
  expectAction('dark')
  changeSystem(false)
  changeSystem(true)
  expectAction('dark')

  storage.saved.set(preferenceKey, 'dark')
  page.dispatchEvent(Object.assign(new Event('storage'), { key: preferenceKey }))
  expect(dataset.theme).toBe('dark')
  expectAction('light')
  storage.saved.set(preferenceKey, 'invalid')
  page.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
  expect(dataset.theme).toBeUndefined()
  expectAction('light')
  changeSystem(false)
  expectAction('dark')
})

it('lets readers switch the current page when browser storage is blocked', async () => {
  const blocked = () => { throw new Error('Storage unavailable') }
  const { dataset, toggle, expectAction } = await openPage({
    getItem: blocked, setItem: blocked, removeItem: blocked,
  })
  toggle()
  expect(dataset.theme).toBe('dark')
  expectAction('light')
  toggle()
  expect(dataset.theme).toBeUndefined()
  expectAction('dark')
})

const preferenceKey = 'math-sites:appearance'

export function bindAppearance(button: HTMLButtonElement) {
  const root = document.documentElement
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const systemTheme = () => system.matches ? 'dark' : 'light'
  const nextTheme = () => (root.dataset.theme ?? systemTheme()) === 'dark' ? 'light' : 'dark'
  function updateButton() {
    const next = nextTheme()
    button.dataset.nextTheme = next
    button.title = `Switch to ${next} mode`
    button.setAttribute('aria-label', button.title)
  }
  function apply(value: string | null) {
    if (value === 'light' || value === 'dark') root.dataset.theme = value
    else delete root.dataset.theme
    updateButton()
  }

  function restore() {
    try {
      apply(localStorage.getItem(preferenceKey))
    } catch {
      apply(root.dataset.theme ?? null)
    }
  }

  restore()
  system.addEventListener('change', updateButton)
  button.addEventListener('click', () => {
    const next = nextTheme()
    const value = next === systemTheme() ? null : next
    apply(value)
    try {
      if (value === null) localStorage.removeItem(preferenceKey)
      else localStorage.setItem(preferenceKey, value)
    } catch {
      // The choice still applies to this page when the browser declines to save it.
    }
  })
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) restore()
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore()
  })
}

const control = document.querySelector<HTMLButtonElement>('button[data-appearance]')
if (control) bindAppearance(control)

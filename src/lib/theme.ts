import { createStore, useStore } from './storage'

export type Theme = 'light' | 'dark'

const prefersDark = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches

/** null = follow the OS. index.html applies the same rule before first paint. */
export const themeStore = createStore<Theme | null>('theme', null)

export function resolvedTheme(): Theme {
  return themeStore.get() ?? (prefersDark() ? 'dark' : 'light')
}

export function applyTheme() {
  const t = resolvedTheme()
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#1d2c6b' : '#5f7bff')
}

if (typeof window !== 'undefined') {
  themeStore.subscribe(applyTheme)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme)
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const stored = useStore(themeStore)
  return [stored ?? (prefersDark() ? 'dark' : 'light'), (t) => themeStore.set(t)]
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

// Site-wide overlays (search palette, newsletter modal) and toasts.
export interface Toast {
  id: number
  message: string
  action?: { label: string; to: string }
}

interface UiState {
  searchOpen: boolean
  openSearch: () => void
  closeSearch: () => void
  newsletter: { open: boolean; preselect?: string }
  openNewsletter: (preselect?: string) => void
  closeNewsletter: () => void
  toasts: Toast[]
  toast: (message: string, action?: Toast['action']) => void
  dismissToast: (id: number) => void
}

const UiContext = createContext<UiState | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [newsletter, setNewsletter] = useState<{ open: boolean; preselect?: string }>({ open: false })
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)

  const openSearch = useCallback(() => setSearchOpen(true), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const openNewsletter = useCallback((preselect?: string) => setNewsletter({ open: true, preselect }), [])
  const closeNewsletter = useCallback(() => setNewsletter((s) => ({ ...s, open: false })), [])
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (message: string, action?: Toast['action']) => {
      const id = nextId.current++
      setToasts((t) => [...t.slice(-2), { id, message, action }])
      setTimeout(() => dismissToast(id), 3600)
    },
    [dismissToast],
  )

  // Cmd/Ctrl+K or "/" opens search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setSearchOpen((o) => !o || e.key === '/')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value = useMemo(
    () => ({ searchOpen, openSearch, closeSearch, newsletter, openNewsletter, closeNewsletter, toasts, toast, dismissToast }),
    [searchOpen, openSearch, closeSearch, newsletter, openNewsletter, closeNewsletter, toasts, toast, dismissToast],
  )
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export function useUi(): UiState {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi outside UiProvider')
  return ctx
}

/** Locks page scroll while an overlay is open (counts nested overlays). */
let locks = 0
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    if (locks++ === 0) document.documentElement.style.overflow = 'hidden'
    return () => {
      if (--locks === 0) document.documentElement.style.overflow = ''
    }
  }, [locked])
}

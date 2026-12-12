import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

const STORAGE_KEY = 'agri-intelligence.sidebar-collapsed'

interface SidebarState {
  /** Desktop (lg+) sidebar shows icons only. Tablets (md) always use the icon rail. */
  collapsed: boolean
  toggle: () => void
  /** Mobile drawer (below md). */
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
}

const SidebarContext = createContext<SidebarState | null>(null)

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const toggle = useCallback(() => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, c ? '0' : '1')
      } catch {
        /* storage unavailable: keep in memory only */
      }
      return !c
    })
  }, [])
  const value = useMemo(() => ({ collapsed, toggle, drawerOpen, setDrawerOpen }), [collapsed, toggle, drawerOpen])
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSidebar(): SidebarState {
  const ctx = useContext(SidebarContext)
  if (!ctx) throw new Error('useSidebar must be used inside SidebarProvider')
  return ctx
}

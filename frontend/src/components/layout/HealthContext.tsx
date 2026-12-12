/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from 'react'
import { useHealth } from '@/hooks/useHealth'
import type { ApiQueryState } from '@/hooks/useApiQuery'
import type { HealthResponse } from '@/types/api'

const HealthContext = createContext<ApiQueryState<HealthResponse> | null>(null)

/** Runs one shared /health query so the top bar, overview and settings agree. */
export function HealthProvider({ children }: { children: ReactNode }) {
  const health = useHealth()
  return <HealthContext.Provider value={health}>{children}</HealthContext.Provider>
}

export function useHealthContext() {
  const ctx = useContext(HealthContext)
  if (!ctx) throw new Error('useHealthContext must be used inside <HealthProvider>')
  return ctx
}

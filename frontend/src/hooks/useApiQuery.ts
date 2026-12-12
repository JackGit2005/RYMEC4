import { useCallback, useEffect, useRef, useState } from 'react'
import { describeError, type ApiErrorInfo } from '@/lib/api'

export interface ApiQueryState<T> {
  data: T | null
  error: ApiErrorInfo | null
  loading: boolean
  refetch: () => void
}

/**
 * Minimal data-fetching hook with loading / error / refetch states.
 * `fetcher` should be a stable function (e.g. a method of `api`).
 * Responses from superseded requests are ignored so rapid refetches cannot race.
 */
export function useApiQuery<T>(fetcher: () => Promise<T>): ApiQueryState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [nonce, setNonce] = useState(0)
  const requestId = useRef(0)

  useEffect(() => {
    const id = ++requestId.current
    fetcher()
      .then((result) => {
        if (id !== requestId.current) return
        setData(result)
        setError(null)
      })
      .catch((err: unknown) => {
        if (id !== requestId.current) return
        setData(null)
        setError(describeError(err))
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false)
      })
  }, [fetcher, nonce])

  const refetch = useCallback(() => {
    setLoading(true)
    setNonce((n) => n + 1)
  }, [])

  return { data, error, loading, refetch }
}

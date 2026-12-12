import axios, { AxiosError } from 'axios'
import { env } from '@/config/env'
import type { ApiErrorBody, HealthResponse } from '@/types/api'

/** Shared Axios instance — every backend call goes through here. */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

/** Turn any Axios/network failure into a single human-readable message. */
export function getErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const body = err.response?.data as Partial<ApiErrorBody> | undefined
    if (body?.error?.message) return body.error.message
    if (err.code === 'ECONNABORTED') return 'The request to the backend timed out.'
    if (!err.response) return `Cannot reach the backend at ${env.apiBaseUrl}. Is the API server running?`
    return `Backend responded with HTTP ${err.response.status}.`
  }
  return err instanceof Error ? err.message : 'Unexpected error.'
}

export const api = {
  health: async (): Promise<HealthResponse> => (await apiClient.get<HealthResponse>('/health')).data,
}

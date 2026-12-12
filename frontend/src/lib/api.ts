import axios, { AxiosError } from 'axios'
import { env } from '@/config/env'
import type { ApiErrorBody, HealthResponse } from '@/types/api'

/** Shared Axios instance — every backend call goes through here. */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

/**
 * Language-neutral description of a failed request. Components translate it with
 * `t(error.key, error.params)`, so error text follows the selected language.
 */
export type ApiErrorKey =
  | 'errors.network'
  | 'errors.timeout'
  | 'errors.http'
  | 'errors.unknown'
  | `errors.codes.${'not_found' | 'validation_failed' | 'insufficient_data' | 'request_validation_error' | 'internal_error' | 'service_unavailable'}`

export interface ApiErrorInfo {
  key: ApiErrorKey
  params?: Record<string, string | number>
  /** Original English message from the server, shown only as technical detail. */
  serverMessage?: string
}

const KNOWN_CODES = new Set([
  'not_found',
  'validation_failed',
  'insufficient_data',
  'request_validation_error',
  'internal_error',
  'service_unavailable',
])

export function describeError(err: unknown): ApiErrorInfo {
  if (err instanceof AxiosError) {
    const body = err.response?.data as Partial<ApiErrorBody> | undefined
    const code = body?.error?.code
    if (code && KNOWN_CODES.has(code)) {
      return { key: `errors.codes.${code}` as ApiErrorKey, serverMessage: body?.error?.message }
    }
    if (err.code === 'ECONNABORTED') return { key: 'errors.timeout' }
    if (!err.response) return { key: 'errors.network', serverMessage: `${env.apiBaseUrl} unreachable` }
    return { key: 'errors.http', params: { status: err.response.status }, serverMessage: body?.error?.message }
  }
  return { key: 'errors.unknown', serverMessage: err instanceof Error ? err.message : undefined }
}

export const api = {
  health: async (): Promise<HealthResponse> => (await apiClient.get<HealthResponse>('/health')).data,
}

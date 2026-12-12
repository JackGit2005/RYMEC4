import { apiClient } from '@/lib/api'
import type { CropId } from '@/config/catalog'
import type { ProducePriceResponse } from '@/types/produce'

export interface ProducePriceFilters {
  district?: string
  market?: string
}

export async function fetchProducePrices(
  commodity: CropId,
  state: string,
  filters: ProducePriceFilters = {},
): Promise<ProducePriceResponse> {
  const params: Record<string, string> = { commodity, state }
  if (filters.district?.trim()) params.district = filters.district.trim()
  if (filters.market?.trim()) params.market = filters.market.trim()
  return (await apiClient.get<ProducePriceResponse>('/produce/prices', { params })).data
}

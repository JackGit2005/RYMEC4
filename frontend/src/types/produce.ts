import type { CropId } from '@/config/catalog'

export interface MandiPriceRecord {
  date: string
  state: string
  district: string
  market: string
  commodity: string
  variety?: string | null
  grade?: string | null
  min_price: number | null
  max_price: number | null
  modal_price: number | null
}

export interface ProducePriceResponse {
  commodity: CropId
  commodity_name: string
  category: 'vegetable' | 'fruit'
  agmarknet_name: string
  state: string
  data: MandiPriceRecord[]
  total: number
  note: string
  source: {
    name: string
    url: string
    licence: string
    attribution: string
    retrieved: string | null
    checked_at: string
  }
}

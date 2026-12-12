import { isCropId, isMarketId, type CropId, type MarketId } from '@/config/catalog'
import type { SellRequest } from './validation'

/** Farmer preferences are stored only on this device (localStorage). */
const PREFS_KEY = 'agri-intelligence.farmer-preferences'
const LAST_SEARCH_KEY = 'agri-intelligence.last-sell-request'

export interface FarmerPreferences {
  crops: CropId[]
  usualQuantity?: number
  homeMarket?: MarketId
}

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full/disabled: preferences simply aren't remembered
  }
}

/** Validates stored data so a corrupted or old value can never crash the UI. */
export function loadPreferences(): FarmerPreferences {
  const raw = read(PREFS_KEY) as Partial<FarmerPreferences> | undefined
  return {
    crops: Array.isArray(raw?.crops) ? raw.crops.filter(isCropId) : [],
    usualQuantity:
      typeof raw?.usualQuantity === 'number' && raw.usualQuantity > 0 ? raw.usualQuantity : undefined,
    homeMarket: isMarketId(raw?.homeMarket) ? raw.homeMarket : undefined,
  }
}

export const savePreferences = (prefs: FarmerPreferences) => write(PREFS_KEY, prefs)

export function loadLastSellRequest(): SellRequest | undefined {
  const raw = read(LAST_SEARCH_KEY) as Partial<SellRequest> | undefined
  if (raw && isCropId(raw.crop) && isMarketId(raw.market) && typeof raw.quantity === 'number' && raw.quantity > 0) {
    return raw as SellRequest
  }
  return undefined
}

export const saveLastSellRequest = (req: SellRequest) => write(LAST_SEARCH_KEY, req)

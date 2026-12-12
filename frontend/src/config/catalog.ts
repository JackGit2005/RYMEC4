/**
 * Stable produce and market identifiers shared with backend/app/core/catalog.py.
 * Display names are loaded from the dedicated produce locale dictionaries.
 */
export const CROP_IDS = [
  'tomato','onion','potato','brinjal','cabbage','cauliflower','carrot','beans','capsicum',
  'green_chilli','ladies_finger','cucumber','bitter_gourd','bottle_gourd','ridge_gourd','pumpkin',
  'beetroot','radish','drumstick','spinach','peas_wet','sweet_potato','cluster_beans','snake_gourd',
  'ash_gourd','amaranthus','garlic','ginger','turnip',
  'banana','mango','papaya','orange','apple','grapes','pomegranate','guava','pineapple','watermelon',
  'lemon','lime','chikoo','jackfruit','coconut','tender_coconut','sweet_lime','amla',
] as const

/** These two crops currently have the bundled demo history and validated forecasting workflow. */
export const ANALYTICS_CROP_IDS = ['tomato', 'onion'] as const

export const VEGETABLE_IDS = [
  'tomato','onion','potato','brinjal','cabbage','cauliflower','carrot','beans','capsicum',
  'green_chilli','ladies_finger','cucumber','bitter_gourd','bottle_gourd','ridge_gourd','pumpkin',
  'beetroot','radish','drumstick','spinach','peas_wet','sweet_potato','cluster_beans','snake_gourd',
  'ash_gourd','amaranthus','garlic','ginger','turnip',
] as const satisfies readonly CropId[]

export const FRUIT_IDS = [
  'banana','mango','papaya','orange','apple','grapes','pomegranate','guava','pineapple','watermelon',
  'lemon','lime','chikoo','jackfruit','coconut','tender_coconut','sweet_lime','amla',
] as const satisfies readonly CropId[]

export const MARKET_IDS = ['hubballi', 'bengaluru', 'belagavi'] as const
export const LOCATION_IDS = [
  'hubballi','bengaluru','belagavi','dharwad','haveri','gadag','davanagere','tumakuru','kolar','chikkaballapur',
] as const

export type CropId = (typeof CROP_IDS)[number]
export type AnalyticsCropId = (typeof ANALYTICS_CROP_IDS)[number]
export type MarketId = (typeof MARKET_IDS)[number]
export type LocationId = (typeof LOCATION_IDS)[number]

export const isCropId = (v: unknown): v is CropId =>
  typeof v === 'string' && (CROP_IDS as readonly string[]).includes(v)
export const isAnalyticsCropId = (v: unknown): v is AnalyticsCropId =>
  typeof v === 'string' && (ANALYTICS_CROP_IDS as readonly string[]).includes(v)
export const isMarketId = (v: unknown): v is MarketId =>
  typeof v === 'string' && (MARKET_IDS as readonly string[]).includes(v)
export const isLocationId = (v: unknown): v is LocationId =>
  typeof v === 'string' && (LOCATION_IDS as readonly string[]).includes(v)

export const MAX_SELL_QUANTITY_QTL = 10_000
export const SELL_DAY_OPTIONS = [0, 1, 2, 3, 5, 7] as const

export const MARKET_COLORS: Record<MarketId, string> = {
  hubballi: '#0f9d6b',
  bengaluru: '#2563eb',
  belagavi: '#d97706',
}

export const STATUS_COLORS = {
  surplus: '#dc2626',
  shortage: '#d97706',
  balanced: '#059669',
  unknown: '#64748b',
} as const

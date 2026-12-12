/**
 * Reference identifiers for the initial scope (stable slugs — never translated).
 * Display names come from the locale files (`crops.<id>`, `markets.<id>`).
 * Phase 2 replaces these constants with the /crops and /markets API.
 */
export const CROP_IDS = ['tomato', 'onion'] as const
export const MARKET_IDS = ['hubballi', 'bengaluru', 'belagavi'] as const

export type CropId = (typeof CROP_IDS)[number]
export type MarketId = (typeof MARKET_IDS)[number]

export const isCropId = (v: unknown): v is CropId => typeof v === 'string' && (CROP_IDS as readonly string[]).includes(v)
export const isMarketId = (v: unknown): v is MarketId =>
  typeof v === 'string' && (MARKET_IDS as readonly string[]).includes(v)

/** Upper bound for a single farmer's selling quantity, to catch typos (e.g. 20000 instead of 20). */
export const MAX_SELL_QUANTITY_QTL = 10_000

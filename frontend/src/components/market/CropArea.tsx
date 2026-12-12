import { useTranslation } from 'react-i18next'
import { AreaPicker, CropSelect } from '@/components/market/HubBits'
import { Label } from '@/components/ui/label'
import { useMarket } from '@/context/MarketContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useSharedArea, useSharedCrop } from '@/hooks/useShared'
import { api } from '@/lib/api'
import { loadPreferences } from '@/lib/preferences'
import type { PriceRow } from '@/types/market'

/**
 * Crop and area shared by every page (see useShared) + the latest prices for them.
 * Shared by Best Market, Price Prediction, What-if and Reports so they all work on every crop and mandi.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useCropArea() {
  const { dataVersion } = useMarket()
  const [cropId, setCrop] = useSharedCrop(loadPreferences().crops[0] ?? null)
  const [area, setArea] = useSharedArea(false)
  const prices = useApiQuery(
    cropId ? () => api.marketPrices({ crop_id: cropId, state_code: area.state_code, district: area.district, limit: 500 }) : null,
    [cropId, area.state_code, area.district, dataVersion],
  )
  return { cropId, setCrop, area, setArea, prices }
}

/** One row per mandi (the latest, most-reported variety row), highest modal price first. */
// eslint-disable-next-line react-refresh/only-export-components
export function uniqueMandis(rows: PriceRow[]): PriceRow[] {
  const best = new Map<string, PriceRow>()
  for (const r of rows) {
    const cur = best.get(r.market_key)
    if (!cur || r.date > cur.date || (r.date === cur.date && r.modal_price > cur.modal_price)) best.set(r.market_key, r)
  }
  return [...best.values()].sort((a, b) => b.modal_price - a.modal_price)
}

export function CropAreaFilters({ idPrefix, cropId, setCrop, area, setArea }: ReturnType<typeof useCropArea> & { idPrefix: string }) {
  const { t } = useTranslation()
  return (
    <div className="glass grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-crop`}>{t('filters.crop')}</Label>
        <CropSelect id={`${idPrefix}-crop`} value={cropId} onChange={setCrop} />
      </div>
      <AreaPicker idPrefix={idPrefix} value={area} onChange={setArea} showMandi={false} />
    </div>
  )
}

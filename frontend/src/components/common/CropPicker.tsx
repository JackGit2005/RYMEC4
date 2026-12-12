import { useTranslation } from 'react-i18next'
import { NativeSelect } from '@/components/ui/native-select'
import { ANALYTICS_CROP_IDS, MARKET_IDS, type AnalyticsCropId, type MarketId } from '@/config/catalog'

export function CropPicker({ value, onChange }: { value: AnalyticsCropId; onChange: (c: AnalyticsCropId) => void; size?: 'sm' | 'md' }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium" htmlFor="analytics-crop">{t('pickers.crop')}</label>
      <NativeSelect id="analytics-crop" value={value} onChange={(e) => onChange(e.target.value as AnalyticsCropId)}>
        {ANALYTICS_CROP_IDS.map((c) => <option key={c} value={c}>{t(`crops.${c}`)}</option>)}
      </NativeSelect>
    </div>
  )
}

export function MarketPicker({ value, onChange }: { value: MarketId; onChange: (m: MarketId) => void; size?: 'sm' | 'md' }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium" htmlFor="analytics-market">{t('pickers.market')}</label>
      <NativeSelect id="analytics-market" value={value} onChange={(e) => onChange(e.target.value as MarketId)}>
        {MARKET_IDS.map((m) => <option key={m} value={m}>{t(`markets.${m}`)}</option>)}
      </NativeSelect>
    </div>
  )
}

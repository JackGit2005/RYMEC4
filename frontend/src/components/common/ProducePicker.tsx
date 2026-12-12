import { useTranslation } from 'react-i18next'
import { NativeSelect } from '@/components/ui/native-select'
import { FRUIT_IDS, VEGETABLE_IDS, type CropId } from '@/config/catalog'

export function ProducePicker({ value, onChange }: { value: CropId; onChange: (value: CropId) => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-w-52 flex-col gap-1">
      <label className="text-sm font-semibold" htmlFor="produce-picker">{t('produce.crop')}</label>
      <NativeSelect id="produce-picker" value={value} onChange={(event) => onChange(event.target.value as CropId)}>
        <optgroup label={t('produce.vegetables')}>
          {VEGETABLE_IDS.map((crop) => <option key={crop} value={crop}>{t(`crops.${crop}`)}</option>)}
        </optgroup>
        <optgroup label={t('produce.fruits')}>
          {FRUIT_IDS.map((crop) => <option key={crop} value={crop}>{t(`crops.${crop}`)}</option>)}
        </optgroup>
      </NativeSelect>
    </div>
  )
}

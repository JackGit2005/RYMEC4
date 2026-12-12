import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ExternalLink, MapPin, Store } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ProducePicker } from '@/components/common/ProducePicker'
import { NativeSelect } from '@/components/ui/native-select'
import { Input } from '@/components/ui/input'
import { Section } from '@/components/common/Section'
import { QueryView } from '@/components/common/QueryView'
import { Table, Td, Th, num } from '@/components/ui/table'
import { useApiQuery } from '@/hooks/useApiQuery'
import { fetchProducePrices } from '@/lib/produceApi'
import { formatCurrency, formatDate } from '@/lib/format'
import type { CropId } from '@/config/catalog'
import type { Language } from '@/i18n'

const STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman & Nicobar Islands','Chandigarh',
  'Dadra & Nagar Haveli','Daman & Diu','Delhi','Jammu & Kashmir','Ladakh','Lakshadweep','Puducherry',
]

export function ProduceMarketBoard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const [crop, setCrop] = useState<CropId>('tomato')
  const [state, setState] = useState('Karnataka')
  const [district, setDistrict] = useState('')
  const [market, setMarket] = useState('')
  const [appliedDistrict, setAppliedDistrict] = useState('')
  const [appliedMarket, setAppliedMarket] = useState('')
  const q = useApiQuery(
    () => fetchProducePrices(crop, state, { district: appliedDistrict, market: appliedMarket }),
    [crop, state, appliedDistrict, appliedMarket],
  )

  return (
    <Section
      icon={<Store className="size-5" />}
      title={t('produce.title')}
      subtitle={t('produce.subtitle')}
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <ProducePicker value={crop} onChange={setCrop} />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="produce-state">{t('produce.state')}</label>
          <NativeSelect id="produce-state" value={state} onChange={(event) => setState(event.target.value)}>
            {STATES.map((name) => <option key={name} value={name}>{name}</option>)}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="produce-district">{t('produce.district')} · optional</label>
          <Input id="produce-district" value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="e.g. Dharwad" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="produce-market">{t('produce.market')} · optional</label>
          <Input id="produce-market" value={market} onChange={(event) => setMarket(event.target.value)} placeholder="e.g. Hubballi APMC" />
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button type="button" onClick={() => {
          setAppliedDistrict(district.trim())
          setAppliedMarket(market.trim())
        }}>
          {t('produce.applyFilters')}
        </Button>
      </div>
      <div className="mt-5">
        <QueryView q={q}>
          {(result) => result.data.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center">
              <MapPin className="mx-auto mb-2 size-7 text-muted-foreground" />
              <p className="font-semibold">{t('produce.empty')}</p>
              <p className="mt-1 text-sm text-muted-foreground">{result.state} · {result.commodity_name}</p>
              <p className="mt-2 text-sm text-muted-foreground">{result.note}</p>
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4" href={result.source.url} target="_blank" rel="noreferrer">
                {t('produce.source')} <ExternalLink className="size-3.5" />
              </a>
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>{result.total} market report(s) · {result.state}</span>
                <span>{t('produce.recordDate')}: {formatDate(result.data[0].date, lang)}</span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <thead>
                    <tr>
                      <Th>{t('produce.market')}</Th>
                      <Th>{t('produce.district')}</Th>
                      <Th>{t('produce.variety')}</Th>
                      <Th className={num}>{t('produce.min')}</Th>
                      <Th className={num}>{t('produce.max')}</Th>
                      <Th className={num}>{t('produce.modal')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.slice(0, 50).map((row, index) => (
                      <tr key={`${row.market}-${row.variety ?? ''}-${row.date}-${index}`}>
                        <Td className="font-semibold">{row.market}</Td>
                        <Td>{row.district || '—'}</Td>
                        <Td>{[row.variety, row.grade].filter(Boolean).join(' · ') || '—'}</Td>
                        <Td className={num}>{row.min_price == null ? '—' : formatCurrency(row.min_price)}</Td>
                        <Td className={num}>{row.max_price == null ? '—' : formatCurrency(row.max_price)}</Td>
                        <Td className={num + ' font-semibold'}>{row.modal_price == null ? '—' : formatCurrency(row.modal_price)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
              {result.total > 50 && <p className="mt-2 text-xs text-muted-foreground">Showing the first 50 of {result.total} returned reports.</p>}
              <p className="mt-3 text-sm text-muted-foreground">{result.note}</p>
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4" href={result.source.url} target="_blank" rel="noreferrer">
                {t('produce.source')} <ExternalLink className="size-3.5" />
              </a>
            </>
          )}
        </QueryView>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{t('produce.analyticsNote')}</p>
    </Section>
  )
}

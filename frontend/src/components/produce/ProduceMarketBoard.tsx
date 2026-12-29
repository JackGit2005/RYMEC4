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
          <label className="text-sm font-semibold" htmlFor="produce-district">{t('produce.district')} · {t('produce.optional')}</label>
          <Input id="produce-district" value={district} onChange={(event) => setDistrict(event.target.value)} placeholder={t('produce.districtExample')} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="produce-market">{t('produce.market')} · {t('produce.optional')}</label>
          <Input id="produce-market" value={market} onChange={(event) => setMarket(event.target.value)} placeholder={t('produce.marketExample')} />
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
              <p className="mt-2 text-sm text-muted-foreground">{t('produce.note')}</p>
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4" href={result.source.url} target="_blank" rel="noreferrer">
                {t('produce.source')} <ExternalLink className="size-3.5" />
              </a>
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>{t('produce.reportCount', { shown: Math.min(result.data.length, 50), total: result.total })} · {result.state}</span>
              </div>
              <p className="mb-3 text-sm text-muted-foreground">{t('produce.note')}</p>
              <div className="@container">
                <Table className="@max-[46rem]:block @max-[46rem]:[&_td]:flex @max-[46rem]:[&_td]:flex-wrap @max-[46rem]:[&_td]:justify-between @max-[46rem]:[&_td]:gap-x-2">
                  <thead className="@max-[46rem]:sr-only">
                    <tr>
                      <Th>{t('produce.market')}</Th>
                      <Th>{t('produce.district')}</Th>
                      <Th>{t('produce.variety')}</Th>
                      <Th className={num}>{t('produce.min')}</Th>
                      <Th className={num}>{t('produce.max')}</Th>
                      <Th className={num}>{t('produce.modal')}</Th>
                    </tr>
                  </thead>
                  <tbody className="@max-[46rem]:grid @max-[46rem]:gap-3">
                    {result.data.slice(0, 50).map((row, index) => (
                      <tr className="@max-[46rem]:block @max-[46rem]:rounded-xl @max-[46rem]:bg-white/80" key={`${row.market}-${row.variety ?? ''}-${row.date}-${index}`}>
                        <Td className="font-semibold">
                          {row.market}
                          <div className="text-sm font-normal">
                            {t('produce.recordDate')}: <time dateTime={row.date}>{formatDate(row.date, lang)}</time>
                          </div>
                        </Td>
                        <Td>
                          <span aria-hidden className="@min-[46rem]:hidden">{t('produce.district')}</span>
                          {row.district || '—'}
                        </Td>
                        <Td>
                          <span aria-hidden className="@min-[46rem]:hidden">{t('produce.variety')}</span>
                          {[row.variety, row.grade].filter(Boolean).join(' · ') || '—'}
                        </Td>
                        {(['min', 'max', 'modal'] as const).map((kind) => {
                          const price = row[`${kind}_price`]
                          return (
                            <Td key={kind} className={kind === 'modal' ? num + ' font-semibold' : num}>
                              <span aria-hidden className="@min-[46rem]:hidden">{t(`produce.${kind}`)}</span>
                              {price == null ? '—' : formatCurrency(price)}
                            </Td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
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

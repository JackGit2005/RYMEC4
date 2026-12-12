import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calculator, History, LineChart, Table2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { MultiSeriesChart, PriceForecastChart } from '@/components/charts/Charts'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { EmptyState } from '@/components/common/StateViews'
import { AreaPicker, CropSelect, DataKindBadge, FreshnessBadge, SourceLine, type AreaValue } from '@/components/market/HubBits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Segmented } from '@/components/ui/segmented'
import { num, Table, Td, Th } from '@/components/ui/table'
import { useMarket } from '@/context/MarketContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import type { Language } from '@/i18n'
import type { CompareResult, PriceRow } from '@/types/market'

const MAX_SELECTED = 6

function HistoryPanel({ cropId, keys, names }: { cropId: string; keys: string[]; names: Record<string, string> }) {
  const { t } = useTranslation()
  const { dataVersion } = useMarket()
  const [measure, setMeasure] = useState<'price' | 'arrivals'>('price')
  const [days, setDays] = useState(90)
  const q = useApiQuery(() => api.marketHistory(cropId, keys, days), [cropId, keys.join('|'), days, dataVersion])
  return (
    <Section
      icon={<History className="size-5" />}
      title={t('mandi.history.title')}
      subtitle={t('mandi.history.subtitle')}
      actions={
        <>
          <Segmented
            size="sm"
            label={t('mandi.history.measure')}
            value={measure}
            onChange={(v) => setMeasure(v as 'price' | 'arrivals')}
            options={[
              { value: 'price', label: t('mandi.history.price') },
              { value: 'arrivals', label: t('mandi.history.arrivals') },
            ]}
          />
          <NativeSelect aria-label={t('mandi.history.period')} value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-10 w-32">
            {[30, 90, 180, 365].map((d) => (
              <option key={d} value={d}>
                {t('mandi.history.days', { count: d })}
              </option>
            ))}
          </NativeSelect>
        </>
      }
    >
      <QueryView q={q}>
        {(d) => {
          const byDate = new Map<string, Record<string, number | string | null>>()
          for (const s of d.series)
            for (const p of s.points) {
              const row = byDate.get(p.date) ?? { date: p.date }
              row[s.market_key] = measure === 'price' ? p.modal_price : p.arrival_qtl
              byDate.set(p.date, row)
            }
          const points = [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)))
          const shown = d.series.filter((s) => s.available && s.points.some((p) => (measure === 'price' ? p.modal_price : p.arrival_qtl) !== null))
          if (!shown.length)
            return <p className="text-muted-foreground text-sm">{measure === 'arrivals' ? t('mandi.history.noArrivals') : t('mandi.history.none')}</p>
          return (
            <>
              <MultiSeriesChart
                points={points}
                series={shown.map((s) => ({ key: s.market_key, name: names[s.market_key] ?? s.market ?? s.market_key }))}
                format={measure === 'price' ? 'rupees' : 'qtl'}
                label={t('mandi.history.title')}
              />
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {shown.map((s) => (
                  <span key={s.market_key} className="text-muted-foreground">
                    {names[s.market_key] ?? s.market}: {s.variety} <DataKindBadge kinds={s.data_kinds} />
                  </span>
                ))}
              </div>
            </>
          )
        }}
      </QueryView>
    </Section>
  )
}

function ForecastPanel({ cropId, rows }: { cropId: string; rows: PriceRow[] }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { dataVersion } = useMarket()
  const options = useMemo(() => [...new Map(rows.map((r) => [r.market_key, r])).values()], [rows])
  const [key, setKey] = useState(options[0]?.market_key ?? '')
  const active = options.some((o) => o.market_key === key) ? key : (options[0]?.market_key ?? '')
  const q = useApiQuery(active ? () => api.marketForecast(cropId, active, 7) : null, [cropId, active, dataVersion])
  if (!options.length) return null
  return (
    <Section
      icon={<LineChart className="size-5" />}
      title={t('mandi.forecast.title')}
      subtitle={t('mandi.forecast.subtitle')}
      actions={
        <NativeSelect aria-label={t('location.mandi')} value={active} onChange={(e) => setKey(e.target.value)} className="h-10 min-w-48">
          {options.map((o) => (
            <option key={o.market_key} value={o.market_key}>
              {o.market}, {o.state}
            </option>
          ))}
        </NativeSelect>
      }
    >
      {q.error ? (
        <ApiErrorView error={q.error} onRetry={q.refetch} />
      ) : (
        <QueryView q={q} slow>
          {(f) => (
            <div className="flex flex-col gap-3">
              <PriceForecastChart history={f.history.slice(-60).map((h) => ({ date: h.date, price: h.price }))} forecast={f.forecast} height={260} />
              <p className="text-muted-foreground text-xs">
                {t('mandi.forecast.basis', {
                  variety: f.variety,
                  days: f.data_quality.days_used,
                  filled: f.data_quality.filled_days,
                  date: formatDate(f.last_observed_date, lang),
                })}
              </p>
              <DataKindBadge kinds={f.data_kinds} className="self-start" />
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{t('common.forecastDisclaimer')}</p>
            </div>
          )}
        </QueryView>
      )}
    </Section>
  )
}

function NetRevenuePanel({ cropId, rows }: { cropId: string; rows: PriceRow[] }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const markets = useMemo(() => [...new Map(rows.map((r) => [r.market_key, r])).values()], [rows])
  const [qty, setQty] = useState('10')
  const [rate, setRate] = useState('0.45')
  const [other, setOther] = useState('0')
  const [maxAge, setMaxAge] = useState('7')
  const [distances, setDistances] = useState<Record<string, string>>({})
  const [result, setResult] = useState<CompareResult | null>(null)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [busy, setBusy] = useState(false)

  const quantity = Number(qty)
  const valid = quantity > 0 && Number(rate) >= 0 && Number(other) >= 0 && Number(maxAge) >= 0

  async function run() {
    setBusy(true)
    setError(null)
    try {
      const res = await api.marketCompare({
        crop_id: cropId,
        quantity_qtl: quantity,
        transport_rate_per_qtl_per_km: Number(rate),
        other_expenses_per_qtl: Number(other),
        max_price_age_days: Number(maxAge),
        markets: markets.map((m) => ({
          market_key: m.market_key,
          distance_km: distances[m.market_key] === undefined || distances[m.market_key] === '' ? null : Number(distances[m.market_key]),
        })),
      })
      setResult(res)
    } catch (e) {
      setError(describeError(e))
      setResult(null)
    } finally {
      setBusy(false)
    }
  }

  const name = (key: string) => result?.rows.find((r) => r.market_key === key)?.market ?? key
  return (
    <Section icon={<Calculator className="size-5" />} title={t('mandi.net.title')} subtitle={t('mandi.net.subtitle')}>
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="net-qty">{t('mandi.net.quantity')}</Label>
          <Input id="net-qty" type="number" inputMode="decimal" min={0} value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="net-rate">{t('mandi.net.rate')}</Label>
          <Input id="net-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="net-other">{t('mandi.net.other')}</Label>
          <Input id="net-other" type="number" inputMode="decimal" min={0} value={other} onChange={(e) => setOther(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="net-age">{t('mandi.net.maxAge')}</Label>
          <Input id="net-age" type="number" inputMode="numeric" min={0} value={maxAge} onChange={(e) => setMaxAge(e.target.value)} />
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <Table>
          <thead>
            <tr>
              <Th>{t('location.mandi')}</Th>
              <Th className={num}>{t('mandi.net.distance')}</Th>
              <Th className={num}>{t('mandi.net.price')}</Th>
              <Th className={num}>{t('mandi.net.transport')}</Th>
              <Th className={num}>{t('mandi.net.net')}</Th>
            </tr>
          </thead>
          <tbody>
            {markets.map((m) => {
              const r = result?.rows.find((x) => x.market_key === m.market_key)
              return (
                <tr key={m.market_key} className={r?.rank === 1 ? 'bg-emerald-50' : undefined}>
                  <Td>
                    <div className="font-medium">
                      {r?.rank ? `${r.rank}. ` : ''}
                      {m.market}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {m.district}, {m.state}
                    </div>
                  </Td>
                  <Td className={num}>
                    <Input
                      aria-label={t('mandi.net.distanceFor', { market: m.market })}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      className="h-9 w-24 text-right"
                      value={distances[m.market_key] ?? ''}
                      onChange={(e) => setDistances((d) => ({ ...d, [m.market_key]: e.target.value }))}
                    />
                  </Td>
                  <Td className={num}>
                    {r?.price !== undefined ? (
                      <>
                        {formatCurrency(r.price)}
                        <div className="text-muted-foreground text-xs">{r.price_date ? formatDate(r.price_date, lang) : ''}</div>
                      </>
                    ) : r && !r.available ? (
                      <span className="text-muted-foreground text-xs">{t(`mandi.net.reasons.${r.reason ?? 'no_recent_price'}` as 'mandi.net.reasons.no_recent_price')}</span>
                    ) : (
                      '—'
                    )}
                  </Td>
                  <Td className={num}>{r?.transport_total !== undefined && r?.transport_total !== null ? formatCurrency(r.transport_total) : r?.available ? t('mandi.net.noDistance') : '—'}</Td>
                  <Td className={num}>
                    {r?.net !== undefined && r?.net !== null ? (
                      <>
                        <span className="font-bold">{formatCurrency(r.net)}</span>
                        {r.stale && <div className="text-xs text-amber-700">{t('mandi.net.stale')}</div>}
                      </>
                    ) : (
                      '—'
                    )}
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={run} disabled={!valid || busy}>
          <Calculator /> {busy ? t('common.calculating') : t('mandi.net.run')}
        </Button>
        <span className="text-muted-foreground text-xs">{t('mandi.net.hint')}</span>
      </div>
      {error && <ApiErrorView error={error} onRetry={run} />}
      {result && (
        <div className="mt-3 rounded-xl bg-white/70 p-3 text-sm">
          {result.explanation.best ? (
            <p>
              {t('mandi.net.best', { market: name(result.explanation.best) })}
              {result.explanation.next && result.explanation.margin_over_next !== undefined
                ? ` ${t('mandi.net.margin', { amount: formatCurrency(result.explanation.margin_over_next), next: name(result.explanation.next) })}`
                : ''}
            </p>
          ) : (
            <p>{t('mandi.net.noBest')}</p>
          )}
          {result.explanation.highest_price_market &&
            result.explanation.highest_price_market !== result.explanation.best &&
            result.explanation.highest_price_net_loss !== null &&
            result.explanation.highest_price_net_loss !== undefined && (
              <p className="mt-1">
                {t('mandi.net.highestNotBest', {
                  market: name(result.explanation.highest_price_market),
                  amount: formatCurrency(result.explanation.highest_price_net_loss),
                })}
              </p>
            )}
          {result.missing_transport.length > 0 && (
            <p className="mt-1 text-amber-800">{t('mandi.net.missing', { markets: result.missing_transport.map(name).join(', ') })}</p>
          )}
          <p className="text-muted-foreground mt-2 text-xs">{t('mandi.net.formula')}</p>
        </div>
      )}
    </Section>
  )
}

export function MandiPricesPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { location, dataVersion, cropName } = useMarket()
  const [params, setParams] = useSearchParams()
  const cropId = params.get('crop')
  const [area, setArea] = useState<AreaValue>({ state_code: location.state_code, district: location.district, market_key: location.market_key })
  const [variety, setVariety] = useState<string>('')
  const [on, setOn] = useState<string>('')
  const [selected, setSelected] = useState<string[]>([])

  // Follow the location chosen in the header (or via search).
  useEffect(() => {
    setArea({ state_code: location.state_code, district: location.district, market_key: location.market_key })
  }, [location.state_code, location.district, location.market_key])

  // A mandi linked from the map (?market=…&state=…&district=…) narrows the table to that mandi.
  const linkedMarket = params.get('market')
  const linkedState = params.get('state')
  const linkedDistrict = params.get('district')
  useEffect(() => {
    if (linkedMarket) setArea({ state_code: linkedState, district: linkedDistrict, market_key: linkedMarket })
  }, [linkedMarket, linkedState, linkedDistrict])

  const setCrop = (c: string | null) => {
    const next = new URLSearchParams(params)
    if (c) next.set('crop', c)
    else next.delete('crop')
    setParams(next, { replace: true })
    setVariety('')
    setSelected([])
  }

  const crop = useApiQuery(cropId ? () => api.crop(cropId) : null, [cropId, dataVersion])
  const prices = useApiQuery(
    () => api.marketPrices({ crop_id: cropId, ...area, variety: variety || null, on: on || null, limit: 300 }),
    [cropId, area.state_code, area.district, area.market_key, variety, on, dataVersion],
  )
  const rows = prices.data?.rows ?? []
  const names = Object.fromEntries(rows.map((r) => [r.market_key, r.market]))
  const selectedRows = rows.filter((r) => selected.includes(r.market_key))
  // Linked from the dashboard's "Compare net returns": preselect the top 3 markets once.
  const wantCompare = params.get('compare') === '1'
  const topKeys = [...new Set(rows.map((r) => r.market_key))].slice(0, 3).join('|')
  useEffect(() => {
    if (wantCompare && topKeys) {
      setSelected(topKeys.split('|'))
      const next = new URLSearchParams(params)
      next.delete('compare')
      setParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantCompare, topKeys])
  const toggle = (key: string) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : s.length >= MAX_SELECTED ? s : [...s, key]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="mandiPrices" />
      <div className="glass grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mp-crop">{t('filters.crop')}</Label>
          <CropSelect id="mp-crop" value={cropId} onChange={setCrop} allowAll />
        </div>
        <AreaPicker idPrefix="mp" value={area} onChange={(v) => (setArea(v), setSelected([]))} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mp-variety">{t('filters.variety')}</Label>
          <NativeSelect id="mp-variety" value={variety} disabled={!cropId} onChange={(e) => setVariety(e.target.value)}>
            <option value="">{t('filters.allVarieties')}</option>
            {(crop.data?.varieties ?? []).map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mp-date">{t('filters.date')}</Label>
          <Input id="mp-date" type="date" value={on} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setOn(e.target.value)} />
        </div>
      </div>

      <Section
        icon={<Table2 className="size-5" />}
        title={cropId ? t('mandi.table.titleCrop', { crop: cropName(cropId) }) : t('mandi.table.title')}
        subtitle={on ? t('mandi.table.onDate', { date: formatDate(on, lang) }) : t('mandi.table.subtitle')}
        actions={prices.data ? <FreshnessBadge f={prices.data.summary.freshness} /> : null}
      >
        <QueryView q={prices}>
          {(d) =>
            d.rows.length === 0 ? (
              <EmptyState title={t('mandi.table.emptyTitle')} description={t('mandi.table.emptyDescription')} />
            ) : (
              <>
                {cropId && <p className="text-muted-foreground mb-2 text-sm">{t('mandi.table.selectHint', { max: MAX_SELECTED })}</p>}
                <div className="max-h-[32rem] overflow-auto">
                  <Table>
                    <thead className="sticky top-0 bg-white">
                      <tr>
                        {cropId && <Th className="w-10"><span className="sr-only">{t('mandi.table.select')}</span></Th>}
                        <Th>{t('location.mandi')}</Th>
                        {!cropId && <Th>{t('filters.crop')}</Th>}
                        <Th>{t('filters.variety')}</Th>
                        <Th className={num}>{t('mandi.table.min')}</Th>
                        <Th className={num}>{t('mandi.table.max')}</Th>
                        <Th className={num}>{t('mandi.table.modal')}</Th>
                        <Th className={num}>{t('mandi.table.arrivals')}</Th>
                        <Th>{t('mandi.table.date')}</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.rows.map((r) => (
                        <tr key={`${r.market_key}-${r.commodity}-${r.variety}-${r.grade}`}>
                          {cropId && (
                            <Td>
                              <input
                                type="checkbox"
                                className="size-5 accent-[#0f9d6b]"
                                aria-label={t('mandi.table.selectMarket', { market: r.market })}
                                checked={selected.includes(r.market_key)}
                                disabled={!selected.includes(r.market_key) && selected.length >= MAX_SELECTED}
                                onChange={() => toggle(r.market_key)}
                              />
                            </Td>
                          )}
                          <Td>
                            <div className="font-medium">{r.market}</div>
                            <div className="text-muted-foreground text-xs">
                              {r.district}, {r.state}
                            </div>
                          </Td>
                          {!cropId && <Td>{r.crop_id ? cropName(r.crop_id) : r.commodity}</Td>}
                          <Td>
                            {r.variety}
                            {r.grade && r.grade !== 'FAQ' ? <span className="text-muted-foreground text-xs"> · {r.grade}</span> : null}
                          </Td>
                          <Td className={num}>{r.min_price !== null ? formatCurrency(r.min_price) : '—'}</Td>
                          <Td className={num}>{r.max_price !== null ? formatCurrency(r.max_price) : '—'}</Td>
                          <Td className={`${num} font-bold`}>{formatCurrency(r.modal_price)}</Td>
                          <Td className={num}>{r.arrival_qtl !== null ? `${formatNumber(r.arrival_qtl, 1)} ${t('units.qtl')}` : '—'}</Td>
                          <Td>
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-sm whitespace-nowrap">{formatDate(r.date, lang)}</span>
                              <FreshnessBadge f={r.freshness} />
                              {r.data_kind === 'synthetic' && <DataKindBadge kinds={['synthetic']} />}
                            </div>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
                <p className="text-muted-foreground mt-2 text-xs">
                  {t('mandi.table.units')} {d.total > d.rows.length ? t('mandi.table.truncated', { shown: d.rows.length, total: d.total }) : ''}
                </p>
                <SourceLine sources={d.summary.sources} latest={d.summary.latest_date} />
              </>
            )
          }
        </QueryView>
      </Section>

      {cropId && selected.length > 0 && <HistoryPanel cropId={cropId} keys={selected} names={names} />}
      {cropId && selectedRows.length > 0 && <NetRevenuePanel key={selected.join('|')} cropId={cropId} rows={selectedRows} />}
      {cropId && rows.length > 0 && <ForecastPanel cropId={cropId} rows={selectedRows.length ? selectedRows : rows.slice(0, 20)} />}
      {cropId && rows.length > 0 && selected.length === 0 && (
        <Button variant="outline" className="self-start" onClick={() => setSelected([...new Set(rows.map((r) => r.market_key))].slice(0, 3))}>
          {t('mandi.table.compareTop')}
        </Button>
      )}
    </div>
  )
}

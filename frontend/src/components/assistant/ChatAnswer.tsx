import type { ReactNode } from 'react'
import i18n from '@/i18n'
import { FreshnessBadge } from '@/components/market/HubBits'
import { useMarket } from '@/context/MarketContext'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import type { Language } from '@/i18n'
import type { ChatResponse } from '@/types/market'

/**
 * Grounded answer from the typed chatbot (POST /assistant/chat), shown in the AgriSense assistant panel.
 * Every number comes from stored mandi records; the source and date are always shown.
 */


type Row = Record<string, unknown>
/** Keys here are built from server response kinds, so a loosely typed `t` is used. */
type LooseT = (key: string, opts?: Record<string, unknown>) => string
const n = (v: unknown) => (typeof v === 'number' ? v : null)
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))

function Rows({ children }: { children: ReactNode }) {
  return <ul className="mt-2 flex flex-col gap-1.5">{children}</ul>
}
function RowItem({ title, sub, value }: { title: ReactNode; sub?: ReactNode; value?: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{title}</div>
        {sub && <div className="text-muted-foreground text-xs">{sub}</div>}
      </div>
      {value && <div className="text-right text-sm font-bold whitespace-nowrap tabular-nums">{value}</div>}
    </li>
  )
}

/** Renders the grounded answer for each response kind, in the language the question was asked in. */
function Answer({ r, t, lang, cropName }: { r: ChatResponse; t: LooseT; lang: Language; cropName: (id: string) => string }) {
  const d = r.data
  const crop = cropName(s(d.crop_id))
  const date = (v: unknown) => (v ? formatDate(String(v), lang) : '—')
  const rows = (d.rows ?? []) as Row[]
  const qtl = t('units.qtl')
  switch (r.kind) {
    case 'price':
      return (
        <>
          <p>{t(`assistant.answers.price.${s(d.scope) || 'india'}`, { crop })}</p>
          <Rows>
            {rows.map((x, i) => (
              <RowItem
                key={i}
                title={`${s(x.market)}, ${s(x.state)}`}
                sub={`${s(x.variety)} · ${date(x.date)} · ${t('assistant.answers.range', { min: n(x.min_price) !== null ? formatCurrency(n(x.min_price)!) : '—', max: n(x.max_price) !== null ? formatCurrency(n(x.max_price)!) : '—' })}`}
                value={`${formatCurrency(n(x.modal_price) ?? 0)}/${qtl}`}
              />
            ))}
          </Rows>
        </>
      )
    case 'best_market':
    case 'compare': {
      const ex = d.explanation as { best: string | null; margin_over_next?: number; next?: string; highest_price_market?: string; highest_price_net_loss?: number | null }
      const name = (k: string | null | undefined) => s(rows.find((x) => x.market_key === k)?.market ?? k)
      return (
        <>
          <p>
            {ex.best
              ? t('assistant.answers.best.net', { market: name(ex.best), qty: formatNumber(n(d.quantity_qtl) ?? 10), crop })
              : t('assistant.answers.best.gross', { market: s(rows[0]?.market), crop })}
          </p>
          {ex.best && ex.highest_price_market && ex.highest_price_market !== ex.best && n(ex.highest_price_net_loss) !== null && (
            <p className="mt-1 text-sm">{t('assistant.answers.best.notHighest', { market: name(ex.highest_price_market), amount: formatCurrency(ex.highest_price_net_loss!) })}</p>
          )}
          <Rows>
            {rows.map((x, i) => (
              <RowItem
                key={i}
                title={`${s(x.market)}, ${s(x.state)}`}
                sub={`${date(x.price_date)}${n(x.net) !== null ? ` · ${t('assistant.answers.best.netValue', { amount: formatCurrency(n(x.net)!) })}` : ''}`}
                value={`${formatCurrency(n(x.price) ?? 0)}/${qtl}`}
              />
            ))}
          </Rows>
          {!ex.best && <p className="mt-2 text-xs text-amber-800">{t('assistant.answers.best.needDistance')}</p>}
          {Boolean(d.quantity_assumed) && <p className="text-muted-foreground mt-1 text-xs">{t('assistant.answers.qtyAssumed', { qty: 10 })}</p>}
        </>
      )
    }
    case 'forecast': {
      const end = d.end as { date: string; price: number; lower: number; upper: number }
      return (
        <>
          <p>
            {t(`assistant.answers.forecast.${s(d.direction)}`, {
              crop,
              market: s(d.market),
              date: date(end.date),
              price: formatCurrency(end.price),
              low: formatCurrency(end.lower),
              high: formatCurrency(end.upper),
            })}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {t('assistant.answers.forecast.basis', { last: formatCurrency(n(d.last_price) ?? 0), date: date(d.last_date) })}{' '}
            {d.beats_baseline ? t('assistant.answers.forecast.beats') : t('assistant.answers.forecast.noBeat')}
          </p>
        </>
      )
    }
    case 'forecast_unavailable':
      return <p>{t('assistant.answers.forecastUnavailable', { crop })}</p>
    case 'arrivals':
      return (
        <>
          <p>{t('assistant.answers.arrivals.title', { crop: crop || t('assistant.answers.allCrops') })}</p>
          <Rows>
            {rows.map((x, i) => (
              <RowItem
                key={i}
                title={`${s(x.market)} · ${cropName(s(x.crop_id))}`}
                sub={t('assistant.answers.arrivals.row', {
                  normal: n(x.normal_arrivals_qtl_per_day) !== null ? formatNumber(n(x.normal_arrivals_qtl_per_day)!, 0) : '—',
                  ratio: n(x.arrival_ratio) !== null ? formatNumber(n(x.arrival_ratio)!, 2) : '—',
                  date: date(x.last_date),
                })}
                value={`${formatNumber(n(x.supply_qtl_per_day) ?? 0, 0)} ${t('units.qtlPerDay')}`}
              />
            ))}
          </Rows>
        </>
      )
    case 'excess_supply':
      return (
        <>
          <p>{t('assistant.answers.excess.title')}</p>
          <Rows>
            {rows.map((x, i) => (
              <RowItem
                key={i}
                title={`${s(x.market)} · ${cropName(s(x.crop_id))}`}
                sub={`${s(x.district)}, ${s(x.state)} · ${date(x.date)} · ${t(`basis.${s(x.basis) || 'observed'}`)}`}
                value={t('assistant.answers.excess.value', { pct: formatNumber(n(x.value) ?? 0, 0) })}
              />
            ))}
          </Rows>
        </>
      )
    case 'explain_alert': {
      const a = d.alert as Row & { freshness: ChatResponse['data'] }
      const m = d.metrics as Row
      return (
        <>
          <p>
            {t(`signals.farmer.${s(a.type)}`, {
              crop: cropName(s(a.crop_id)),
              market: s(a.market),
              pct: n(a.value) !== null ? Math.abs(Math.round(n(a.value)!)).toString() : '—',
            })}
          </p>
          <p className="mt-1 text-sm">{t(`signals.method.${s(a.type)}`)}</p>
          <Rows>
            {(['recent_price', 'baseline_price', 'price_change_pct', 'supply_qtl_per_day', 'normal_arrivals_qtl_per_day', 'estimated_demand_qtl_per_day'] as const)
              .filter((k) => n(m[k]) !== null)
              .map((k) => (
                <RowItem
                  key={k}
                  title={t(`metrics.${k}`)}
                  value={k.endsWith('price') ? formatCurrency(n(m[k])!) : k.endsWith('_pct') ? `${formatNumber(n(m[k])!, 1)}%` : `${formatNumber(n(m[k])!, 0)} ${t('units.qtlPerDay')}`}
                />
              ))}
          </Rows>
          <p className="text-muted-foreground mt-1 text-xs">{t(`basis.${s(a.basis)}Help`)}</p>
        </>
      )
    }
    case 'report': {
      const best = (d.best_prices ?? []) as Row[]
      const counts = (d.alert_counts ?? {}) as Record<string, number>
      return (
        <>
          <p>
            {t('assistant.answers.report.summary', {
              date: date(d.latest_date),
              markets: formatNumber(n(d.markets_reporting) ?? 0),
              crops: formatNumber(n(d.commodities_reporting) ?? 0),
            })}
          </p>
          {best.length > 0 && (
            <>
              <p className="mt-2 text-sm font-semibold">{t('assistant.answers.report.best', { crop: cropName(s(d.crop_id)) })}</p>
              <Rows>
                {best.map((x, i) => (
                  <RowItem key={i} title={`${s(x.market)}, ${s(x.state)}`} sub={date(x.date)} value={`${formatCurrency(n(x.modal_price) ?? 0)}/${qtl}`} />
                ))}
              </Rows>
            </>
          )}
          {Object.keys(counts).length > 0 && (
            <p className="mt-2 text-sm">
              {t('assistant.answers.report.alerts')}: {Object.entries(counts).map(([k, v]) => `${t(`signals.types.${k}`)} ${v}`).join(' · ')}
            </p>
          )}
        </>
      )
    }
    case 'transport':
      return (
        <>
          <p>
            {t('assistant.answers.transport.result', {
              km: formatNumber(n(d.distance_km) ?? 0),
              qty: formatNumber(n(d.quantity_qtl) ?? 0),
              total: formatCurrency(n(d.total) ?? 0),
              perQtl: formatCurrency(n(d.per_qtl) ?? 0),
            })}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {t('assistant.answers.transport.basis', { rate: formatNumber(n(d.rate) ?? 0), handling: formatCurrency(n(d.handling) ?? 0) })}
          </p>
          {Boolean(d.quantity_assumed) && <p className="text-muted-foreground mt-1 text-xs">{t('assistant.answers.qtyAssumed', { qty: 10 })}</p>}
        </>
      )
    case 'need_distance':
      return <p>{t('assistant.answers.needDistance', { rate: formatNumber(n(d.rate) ?? 0) })}</p>
    case 'need_crop':
      return <p>{t('assistant.answers.needCrop')}</p>
    case 'no_data':
      return <p>{t('assistant.answers.noData')}</p>
    case 'no_crop_data':
      return <p>{t('assistant.answers.noCropData', { crop })}</p>
    case 'no_arrivals':
      return <p>{t(d.has_prices ? 'assistant.answers.noArrivalsPrices' : 'assistant.answers.noArrivals', { crop })}</p>
    case 'no_excess':
      return <p>{t('assistant.answers.noExcess')}</p>
    case 'no_alerts':
      return <p>{t('assistant.answers.noAlerts')}</p>
    case 'unavailable':
      return <p>{t('assistant.answers.unavailable')}</p>
    default:
      return <p>{t('assistant.answers.help')}</p>
  }
}

export function AssistantBubble({ r }: { r: ChatResponse }) {
  const { cropName } = useMarket()
  // Answer in the language the farmer asked in (detected by the server), not only the UI language.
  const t = i18n.getFixedT(r.lang) as unknown as LooseT
  const lang = r.lang as Language
  const synthetic = r.sources.some((x) => x.data_kind === 'synthetic')
  const body = <Answer r={r} t={t} lang={lang} cropName={cropName} />
  return (
    <div className="flex flex-col gap-1">
      {r.text ? (
        <>
          <p className="whitespace-pre-line">{r.text}</p>
          <details className="mt-1">
            <summary className="text-primary cursor-pointer text-xs font-semibold">{t('assistant.dataUsed')}</summary>
            <div className="mt-1 text-sm">{body}</div>
          </details>
        </>
      ) : (
        body
      )}
      {r.sources.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
          <span>{t('assistant.sourceLabel')}:</span>
          {r.sources.slice(0, 3).map((x, i) => (
            <span key={i}>
              {x.source ? t(`sources.names.${x.source}` as 'sources.names.ogd_current', { defaultValue: x.source }) : t('assistant.storedRecords')}
              {x.latest_date ? ` · ${formatDate(x.latest_date, lang)}` : ''}
            </span>
          ))}
          {r.sources[0]?.latest_date && (
            <FreshnessBadge f={{ status: freshnessOf(r.sources[0].latest_date), reported_date: r.sources[0].latest_date, age_days: null, retrieved_at: null }} />
          )}
        </div>
      )}
      {synthetic && <p className="rounded-md bg-fuchsia-50 px-2 py-1 text-xs text-fuchsia-900">{t('assistant.syntheticNote')}</p>}
      {r.disclaimer === 'forecast' && <p className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900">{t('common.forecastDisclaimer')}</p>}
      {r.ai.error && <p className="text-muted-foreground text-[11px]">{t('assistant.aiFallback')}</p>}
    </div>
  )
}

/** Approximate freshness for a source date (client side; the exact label comes from the server on data pages). */
function freshnessOf(iso: string): 'today' | 'recent' | 'historical' {
  const ist = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10)
  if (iso === ist) return 'today'
  const days = (Date.parse(ist) - Date.parse(iso)) / 86_400_000
  return days <= 7 ? 'recent' : 'historical'
}


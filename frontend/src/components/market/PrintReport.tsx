import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useMarket } from '@/context/MarketContext'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { farmerParams } from '@/lib/signals'
import type { Language } from '@/i18n'
import type { Overview, PriceRow, PricesResult, SignalAlert } from '@/types/market'

type StateRow = NonNullable<PricesResult['by_state']>[number]
type TrendPoint = { date: string; value: number }

const ACCENT = '#0f7a55'
const RANK_LIMIT = 25

/**
 * The document that is printed / saved as PDF from the Reports page. It is a separate, quiet layout
 * (white page, hairlines, one accent colour) rather than a print of the screen. Hidden on screen;
 * while it is on the page, printing hides the app and shows only this.
 *
 * Every figure here is computed from the reported mandi records the page already loaded; nothing
 * is estimated or forecast.
 */
export function PrintReport({
  cropId,
  areaName,
  data,
  mandis,
  stats,
  alerts,
  overview,
}: {
  cropId: string
  areaName: string
  data: PricesResult
  mandis: PriceRow[]
  stats: { avg: number; hi: PriceRow; lo: PriceRow }
  alerts: SignalAlert[] | null
  overview: Overview | null
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { cropName } = useMarket()
  const crop = cropName(cropId)
  const [now] = useState(() => new Date())
  const today = formatDate(now.toISOString().slice(0, 10), lang)
  const generated = `${today}, ${now.toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: '2-digit', minute: '2-digit' })}`
  const sources = (data.summary.sources ?? []).map((s) => t(`sources.names.${s}` as 'sources.names.ogd', { defaultValue: s })).join(', ')
  const synthetic = (data.summary.data_kinds ?? []).includes('synthetic')

  // Summary figures leave out prices flagged as unusual, the same rule as the Reports page.
  const usual = mandis.filter((m) => !m.price_flag)
  const basis = usual.length ? usual : mandis
  const flagged = mandis.length - usual.length
  const median = medianOf(basis.map((m) => m.modal_price))
  const gap = stats.hi.modal_price - stats.lo.modal_price
  const pct = (v: number) => (stats.avg ? (v / stats.avg) * 100 : 0)
  const states = new Set(mandis.map((m) => m.state)).size
  const districts = new Set(mandis.map((m) => `${m.state}|${m.district}`)).size
  const withArrivals = mandis.filter((m) => m.arrival_qtl !== null)
  const totalArrivals = withArrivals.reduce((a, m) => a + (m.arrival_qtl ?? 0), 0)

  const priceTrend: TrendPoint[] = (overview?.price_trend ?? []).map((p) => ({ date: p.date, value: p.median_price }))
  const arrivalTrend: TrendPoint[] = (overview?.arrival_trend ?? []).map((p) => ({ date: p.date, value: p.arrival_qtl }))
  const first = priceTrend[0]
  const last = priceTrend[priceTrend.length - 1]
  const trendPct = priceTrend.length > 1 && first.value ? ((last.value - first.value) / first.value) * 100 : null

  const ranked = [...basis].sort((a, b) => b.modal_price - a.modal_price)
  const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatNumber(Math.abs(v), 1)}%`

  return createPortal(
    <div className="print-report" aria-hidden>
      <header className="pr-head">
        <div className="pr-brand">
          <span className="pr-mark" />
          Agri Intelligence
        </div>
        <div className="pr-meta">{today}</div>
      </header>

      <p className="pr-kicker">{t('reports.printDoc.kicker')}</p>
      <h1 className="pr-title">{crop}</h1>
      <p className="pr-sub">
        {areaName}
        {data.summary.latest_date ? ` · ${t('common.reportedOn', { date: formatDate(data.summary.latest_date, lang) })}` : ''}
      </p>
      {synthetic && <p className="pr-warn">{t('reports.printDoc.synthetic')}</p>}

      <dl className="pr-details">
        <Detail label={t('filters.crop')} value={crop} />
        <Detail label={t('reports.printDoc.details.area')} value={areaName} />
        <Detail label={t('reports.printDoc.details.latest')} value={data.summary.latest_date ? formatDate(data.summary.latest_date, lang) : '—'} />
        <Detail label={t('reports.printDoc.details.generated')} value={generated} />
        <Detail label={t('common.source')} value={sources || '—'} />
        <Detail label={t('reports.printDoc.details.records')} value={formatNumber(data.summary.records ?? data.rows.length, 0)} />
      </dl>

      <div className="pr-kpis">
        <Kpi label={t('reports.mandis')} value={formatNumber(mandis.length, 0)} note={t('reports.printDoc.coverage', { states, districts })} />
        <Kpi label={t('reports.average')} value={formatCurrency(stats.avg)} note={t('reports.printDoc.perQtl')} />
        <Kpi label={t('reports.highest')} value={formatCurrency(stats.hi.modal_price)} note={`${stats.hi.market}, ${stats.hi.state}`} accent />
        <Kpi label={t('reports.lowest')} value={formatCurrency(stats.lo.modal_price)} note={`${stats.lo.market}, ${stats.lo.state}`} />
        <Kpi label={t('reports.printDoc.median')} value={formatCurrency(median)} note={t('reports.printDoc.perQtl')} />
        <Kpi label={t('reports.printDoc.gap')} value={formatCurrency(gap)} note={t('reports.printDoc.gapNote', { pct: formatNumber(pct(gap), 1) })} />
        <Kpi
          label={t('reports.printDoc.arrivals')}
          value={withArrivals.length ? `${formatNumber(totalArrivals, 1)}` : '—'}
          note={withArrivals.length ? t('reports.printDoc.arrivalsNote', { mandis: withArrivals.length }) : t('reports.printDoc.noArrivals')}
        />
        <Kpi
          label={t('reports.printDoc.change')}
          value={trendPct !== null ? signed(trendPct) : '—'}
          note={trendPct !== null ? `${shortDate(first.date, lang)} → ${shortDate(last.date, lang)}` : t('reports.printDoc.oneDay')}
        />
      </div>

      <section className="pr-block">
        <h2 className="pr-h2">{t('reports.printDoc.findings')}</h2>
        <ul className="pr-findings">
          <li>{t('reports.printDoc.f.mandis', { mandis: mandis.length, districts, states, crop })}</li>
          <li>{t('reports.printDoc.f.avg', { avg: formatCurrency(stats.avg), median: formatCurrency(median) })}</li>
          <li>
            {t('reports.printDoc.f.hi', {
              market: stats.hi.market,
              place: `${stats.hi.district}, ${stats.hi.state}`,
              price: formatCurrency(stats.hi.modal_price),
              pct: formatNumber(Math.abs(pct(stats.hi.modal_price - stats.avg)), 1),
            })}
          </li>
          <li>
            {t('reports.printDoc.f.lo', {
              market: stats.lo.market,
              place: `${stats.lo.district}, ${stats.lo.state}`,
              price: formatCurrency(stats.lo.modal_price),
              pct: formatNumber(Math.abs(pct(stats.lo.modal_price - stats.avg)), 1),
            })}
          </li>
          <li>{t('reports.printDoc.f.gap', { gap: formatCurrency(gap), pct: formatNumber(pct(gap), 1) })}</li>
          {trendPct !== null && (
            <li>
              {t('reports.printDoc.f.trend', {
                from: formatCurrency(first.value),
                d1: formatDate(first.date, lang),
                to: formatCurrency(last.value),
                d2: formatDate(last.date, lang),
                pct: signed(trendPct),
              })}
            </li>
          )}
          {withArrivals.length > 0 && <li>{t('reports.printDoc.f.arrivals', { qtl: formatNumber(totalArrivals, 1), mandis: withArrivals.length })}</li>}
          {flagged > 0 && <li>{t('reports.printDoc.f.flagged', { count: flagged })}</li>}
          {alerts && <li>{t('reports.printDoc.f.alerts', { count: alerts.length })}</li>}
        </ul>
      </section>

      {priceTrend.length > 1 && (
        <section className="pr-block">
          <h2 className="pr-h2">{t('reports.printDoc.trendTitle')}</h2>
          <TrendLine points={priceTrend} fmt={(v) => formatCurrency(v)} lang={lang} />
          <p className="pr-note">{t('reports.printDoc.trendNote')}</p>
        </section>
      )}

      {arrivalTrend.length > 1 && (
        <section className="pr-block">
          <h2 className="pr-h2">{t('reports.printDoc.arrivalTitle')}</h2>
          <TrendBars points={arrivalTrend} lang={lang} />
          <p className="pr-note">{t('reports.printDoc.arrivalNote')}</p>
        </section>
      )}

      {ranked.length > 1 && (
        <section className="pr-block">
          <h2 className="pr-h2">{t('reports.printDoc.rankTitle')}</h2>
          <RankBars rows={ranked.slice(0, RANK_LIMIT)} avg={stats.avg} avgLabel={t('reports.average')} />
          <p className="pr-note">
            {t('reports.printDoc.rankNote')}
            {ranked.length > RANK_LIMIT ? ` ${t('mandi.table.truncated', { shown: RANK_LIMIT, total: ranked.length })}` : ''}
          </p>
        </section>
      )}

      {data.by_state && data.by_state.length > 1 && (
        <section className="pr-block">
          <h2 className="pr-h2">{t('mandi.byState.title', { crop })}</h2>
          <DotRange rows={data.by_state.slice(0, 18)} />
          <p className="pr-note">{t('reports.printDoc.chartNote')}</p>
          <table className="pr-table pr-table-tight">
            <thead>
              <tr>
                <th>{t('location.stateOne')}</th>
                <th className="n">{t('reports.mandis')}</th>
                <th className="n">{t('mandi.table.min')}</th>
                <th className="n">{t('reports.printDoc.median')}</th>
                <th className="n">{t('mandi.table.max')}</th>
              </tr>
            </thead>
            <tbody>
              {data.by_state.map((s) => (
                <tr key={s.state_code ?? s.state}>
                  <td>{s.state}</td>
                  <td className="n">{formatNumber(s.mandis, 0)}</td>
                  <td className="n">{s.min_price !== null ? formatCurrency(s.min_price) : '—'}</td>
                  <td className="n strong">{s.median_price !== null ? formatCurrency(s.median_price) : '—'}</td>
                  <td className="n">{s.max_price !== null ? formatCurrency(s.max_price) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="pr-block">
        <h2 className="pr-h2">{t('reports.printDoc.table')}</h2>
        <table className="pr-table">
          <thead>
            <tr>
              <th className="n">#</th>
              <th>{t('location.mandi')}</th>
              <th>{t('filters.variety')}</th>
              <th className="n">{t('mandi.table.min')}</th>
              <th className="n">{t('mandi.table.max')}</th>
              <th className="n">{t('mandi.table.modal')}</th>
              <th className="n">{t('reports.printDoc.vsAvg')}</th>
              <th className="n">{t('mandi.table.arrivals')}</th>
              <th className="n">{t('mandi.table.date')}</th>
            </tr>
          </thead>
          <tbody>
            {mandis.slice(0, 200).map((r, i) => {
              const diff = stats.avg ? ((r.modal_price - stats.avg) / stats.avg) * 100 : 0
              return (
                <tr key={r.market_key}>
                  <td className="n pr-muted">{i + 1}</td>
                  <td>
                    <strong>{r.market}</strong>
                    <span className="pr-muted">
                      {' '}
                      · {r.district}, {r.state}
                    </span>
                  </td>
                  <td>
                    {r.variety}
                    {r.grade ? <span className="pr-muted"> · {r.grade}</span> : null}
                  </td>
                  <td className="n">{r.min_price !== null ? formatCurrency(r.min_price) : '—'}</td>
                  <td className="n">{r.max_price !== null ? formatCurrency(r.max_price) : '—'}</td>
                  <td className="n strong">
                    {formatCurrency(r.modal_price)}
                    {r.price_flag && <span className="pr-flag"> *</span>}
                  </td>
                  <td className={`n ${r.price_flag ? 'pr-muted' : diff >= 0 ? 'pr-up' : 'pr-down'}`}>{r.price_flag ? '—' : signed(diff)}</td>
                  <td className="n">{r.arrival_qtl !== null ? formatNumber(r.arrival_qtl, 1) : '—'}</td>
                  <td className="n">{formatDate(r.date, lang)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="pr-note">
          {t('mandi.table.units')} {t('reports.printDoc.arrivalUnit')} {mandis.some((m) => m.price_flag) ? t('reports.printDoc.flagNote') : ''}
          {mandis.length > 200 ? ` ${t('mandi.table.truncated', { shown: 200, total: mandis.length })}` : ''}
        </p>
      </section>

      {alerts && (
        <section className="pr-block">
          <h2 className="pr-h2">{t('reports.alerts')}</h2>
          {alerts.length ? (
            <ul className="pr-alerts">
              {alerts.slice(0, 12).map((a) => (
                <li key={a.id}>
                  <span className={`pr-sev pr-sev-${a.severity}`}>{t(`severity.${a.severity}`)}</span>
                  <span>
                    <strong>{t(`signals.types.${a.type}`)}</strong> — {t(`signals.farmer.${a.type}`, farmerParams(a, cropName))}
                    <span className="pr-muted">
                      {' '}
                      ({a.market}, {a.state})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pr-note">{t('reports.noAlerts')}</p>
          )}
        </section>
      )}

      <section className="pr-block pr-about">
        <h2 className="pr-h2">{t('reports.printDoc.about')}</h2>
        <dl className="pr-defs">
          <dt>{t('mandi.table.min')}</dt>
          <dd>{t('reports.printDoc.def.min')}</dd>
          <dt>{t('mandi.table.max')}</dt>
          <dd>{t('reports.printDoc.def.max')}</dd>
          <dt>{t('mandi.table.modal')}</dt>
          <dd>{t('reports.printDoc.def.modal')}</dd>
          <dt>{t('reports.printDoc.median')}</dt>
          <dd>{t('reports.printDoc.def.median')}</dd>
          <dt>{t('reports.printDoc.vsAvg')}</dt>
          <dd>{t('reports.printDoc.def.vsAvg')}</dd>
          <dt>{t('reports.printDoc.details.latest')}</dt>
          <dd>{t('reports.printDoc.def.latest')}</dd>
        </dl>
      </section>

      <footer className="pr-foot">
        {sources ? `${t('common.source')}: ${sources}. ` : ''}
        {t('reports.printDoc.footer')}
      </footer>
    </div>,
    document.body,
  )
}

function medianOf(values: number[]): number {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Kpi({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    <div className={accent ? 'pr-kpi pr-kpi-accent' : 'pr-kpi'}>
      <div className="pr-kpi-label">{label}</div>
      <div className="pr-kpi-value">{value}</div>
      {note && <div className="pr-kpi-note">{note}</div>}
    </div>
  )
}

function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)))
  const f = raw / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
}

/** Evenly spaced axis ticks covering [lo, hi]. */
function ticksFor(lo: number, hi: number, count = 4) {
  const step = niceStep(Math.max(hi - lo, 1) / count)
  const start = Math.floor(lo / step) * step
  const end = Math.ceil(hi / step) * step
  const ticks: number[] = []
  for (let v = start; v <= end + step / 2; v += step) ticks.push(v)
  return { ticks, start, end }
}

/** Up to five evenly spread date labels, always including the first and last. */
function dateLabelIdx(n: number) {
  const k = Math.min(n, 5)
  return [...new Set(Array.from({ length: k }, (_, i) => Math.round((i * (n - 1)) / Math.max(k - 1, 1))))]
}

const shortDate = (iso: string, lang: Language) => formatDate(iso, lang).replace(/\s\d{4}$/, '')

/** Median price per day: a 2px line with small dots, a recessive grid and the first/last values labelled. */
function TrendLine({ points, fmt, lang }: { points: TrendPoint[]; fmt: (v: number) => string; lang: Language }) {
  const W = 680
  const H = 190
  const L = 64
  const R = 70
  const T = 12
  const B = 22
  const vals = points.map((p) => p.value)
  const pad = (Math.max(...vals) - Math.min(...vals)) * 0.15 || Math.max(...vals) * 0.05
  const { ticks, start, end } = ticksFor(Math.min(...vals) - pad, Math.max(...vals) + pad)
  const x = (i: number) => L + (points.length === 1 ? 0 : (i / (points.length - 1)) * (W - L - R))
  const y = (v: number) => T + (1 - (v - start) / (end - start || 1)) * (H - T - B)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const lastI = points.length - 1
  return (
    <svg className="pr-chart" viewBox={`0 0 ${W} ${H}`} role="img">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#eef2f0" />
          <text x={L - 6} y={y(v) + 3} textAnchor="end" className="pr-axis">
            {fmt(v)}
          </text>
        </g>
      ))}
      {dateLabelIdx(points.length).map((i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === lastI ? 'end' : 'middle'} className="pr-axis">
          {shortDate(points[i].date, lang)}
        </text>
      ))}
      <path d={path} fill="none" stroke={ACCENT} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.length <= 60 && points.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.value)} r={2.2} fill={ACCENT} />)}
      <circle cx={x(lastI)} cy={y(points[lastI].value)} r={4} fill={ACCENT} stroke="#fff" strokeWidth={1.5} />
      <text x={x(lastI) + 8} y={y(points[lastI].value) + 3} className="pr-value">
        {fmt(points[lastI].value)}
      </text>
    </svg>
  )
}

/** Arrivals per day as thin bars from zero. */
function TrendBars({ points, lang }: { points: TrendPoint[]; lang: Language }) {
  const W = 680
  const H = 150
  const L = 64
  const R = 16
  const T = 10
  const B = 22
  const { ticks, end } = ticksFor(0, Math.max(...points.map((p) => p.value), 1), 3)
  const slot = (W - L - R) / points.length
  const bw = Math.max(1.5, Math.min(18, slot - 2))
  const x = (i: number) => L + i * slot + (slot - bw) / 2
  const y = (v: number) => T + (1 - v / (end || 1)) * (H - T - B)
  const lastI = points.length - 1
  return (
    <svg className="pr-chart" viewBox={`0 0 ${W} ${H}`} role="img">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#eef2f0" />
          <text x={L - 6} y={y(v) + 3} textAnchor="end" className="pr-axis">
            {formatNumber(v, 0)}
          </text>
        </g>
      ))}
      {points.map((p, i) => (
        <rect key={p.date} x={x(i)} y={y(p.value)} width={bw} height={Math.max(0, y(0) - y(p.value))} rx={Math.min(2, bw / 2)} fill="#8fbfa9" />
      ))}
      {dateLabelIdx(points.length).map((i) => (
        <text key={i} x={x(i) + bw / 2} y={H - 6} textAnchor={i === 0 ? 'start' : i === lastI ? 'end' : 'middle'} className="pr-axis">
          {shortDate(points[i].date, lang)}
        </text>
      ))}
    </svg>
  )
}

/** Modal price per mandi, highest first, with a dashed line at the average. */
function RankBars({ rows, avg, avgLabel }: { rows: PriceRow[]; avg: number; avgLabel: string }) {
  const W = 680
  const LABEL = 200
  const VALUE = 64
  const ROW = 16
  const T = 16
  const plotW = W - LABEL - VALUE
  const { ticks, end } = ticksFor(0, Math.max(...rows.map((r) => r.modal_price), 1), 4)
  const x = (v: number) => LABEL + (v / (end || 1)) * plotW
  const H = T + rows.length * ROW + 18
  return (
    <svg className="pr-chart" viewBox={`0 0 ${W} ${H}`} role="img">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={T - 4} y2={H - 16} stroke="#eef2f0" />
          <text x={x(v)} y={H - 4} textAnchor="middle" className="pr-axis">
            {formatCurrency(v)}
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const y = T + i * ROW
        const label = `${r.market} · ${r.district}`
        return (
          <g key={r.market_key}>
            <text x={LABEL - 8} y={y + ROW / 2 + 3} textAnchor="end" className="pr-label">
              {label.length > 38 ? `${label.slice(0, 37)}…` : label}
            </text>
            <rect x={LABEL} y={y + 3} width={Math.max(1, x(r.modal_price) - LABEL)} height={ROW - 6} rx={2} fill={i === 0 ? ACCENT : '#a7cdbb'} />
            <text x={x(r.modal_price) + 5} y={y + ROW / 2 + 3} className="pr-value">
              {formatCurrency(r.modal_price)}
            </text>
          </g>
        )
      })}
      <line x1={x(avg)} x2={x(avg)} y1={T - 6} y2={T + rows.length * ROW} stroke="#475569" strokeWidth={1} strokeDasharray="3 3" />
      <text x={x(avg)} y={T - 8} textAnchor="middle" className="pr-axis" style={{ fill: '#1e293b' }}>
        {avgLabel} {formatCurrency(avg)}
      </text>
    </svg>
  )
}

/** Minimal state chart for paper: a hairline from lowest to highest mandi price and a dot at the median. */
function DotRange({ rows }: { rows: StateRow[] }) {
  const { t } = useTranslation()
  const W = 680
  const LABEL = 150
  const VALUE = 70
  const ROW = 20
  const plotW = W - LABEL - VALUE
  const max = Math.max(1, ...rows.map((r) => r.max_price ?? r.median_price ?? 0))
  const step = niceStep(max / 4)
  const top = Math.ceil(max / step) * step
  const x = (v: number) => LABEL + (v / top) * plotW
  const H = rows.length * ROW + 24
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  return (
    <svg className="pr-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('mandi.byState.subtitle')}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={4} y2={H - 18} stroke="#eef2f0" />
          <text x={x(v)} y={H - 4} textAnchor="middle" className="pr-axis">
            {formatCurrency(v)}
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const y = 14 + i * ROW
        const med = r.median_price ?? 0
        return (
          <g key={r.state_code ?? r.state}>
            <text x={LABEL - 10} y={y + 4} textAnchor="end" className="pr-label">
              {r.state}
            </text>
            {r.min_price !== null && r.max_price !== null && (
              <line x1={x(r.min_price)} x2={x(r.max_price)} y1={y} y2={y} stroke="#b7c9bf" strokeWidth={2} strokeLinecap="round" />
            )}
            <circle cx={x(med)} cy={y} r={4.5} fill={ACCENT} stroke="#fff" strokeWidth={1.5} />
            <text x={W - 4} y={y + 4} textAnchor="end" className="pr-value">
              {formatCurrency(med)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

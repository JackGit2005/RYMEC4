import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n'
import { FreshnessBadge } from '@/components/market/HubBits'
import { Button } from '@/components/ui/button'
import { useMarket } from '@/context/MarketContext'
import { api, describeError } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import type { Language } from '@/i18n'
import type { ChatContext, ChatResponse, ChatTurn } from '@/types/market'

const STORAGE_KEY = 'agri-intelligence.assistant'
const MAX_HISTORY = 10

interface Msg {
  id: number
  role: 'user' | 'assistant'
  text?: string
  resp?: ChatResponse
  error?: string
}

interface Saved {
  msgs: Msg[]
  context: ChatContext
}

function loadSaved(): Saved {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Saved
  } catch {
    // start fresh
  }
  return { msgs: [], context: {} }
}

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

function AssistantBubble({ r }: { r: ChatResponse }) {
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

/** Floating Agri AI Assistant: answers from stored market records; an optional AI provider only rephrases. */
export function AssistantWidget() {
  const { t, i18n: inst } = useTranslation()
  const { location } = useMarket()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState<Saved>(loadSaved)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const nextId = useRef(saved.msgs.reduce((m, x) => Math.max(m, x.id), 0) + 1)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ msgs: saved.msgs.slice(-30), context: saved.context }))
    } catch {
      // history is not kept if storage is unavailable
    }
  }, [saved])

  useEffect(() => {
    listRef.current?.scrollTo?.({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [saved.msgs.length, busy, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  async function ask(text: string) {
    const message = text.trim().slice(0, 1000)
    if (!message || busy) return
    const userMsg: Msg = { id: nextId.current++, role: 'user', text: message }
    const history: ChatTurn[] = saved.msgs.slice(-MAX_HISTORY).map((m) => ({
      role: m.role,
      content: (m.text ?? m.resp?.text ?? m.resp?.kind ?? m.error ?? '').slice(0, 1000),
    }))
    // The header location fills in the area when the conversation has none yet.
    const context: ChatContext = {
      ...saved.context,
      state_code: saved.context.state_code ?? location.state_code,
      district: saved.context.district ?? location.district,
    }
    setSaved((sv) => ({ ...sv, msgs: [...sv.msgs, userMsg] }))
    setInput('')
    setBusy(true)
    try {
      const resp = await api.chat({ message, language: inst.language, history, context })
      setSaved((sv) => ({ msgs: [...sv.msgs, { id: nextId.current++, role: 'assistant', resp }], context: resp.context }))
    } catch (e) {
      const info = describeError(e)
      setSaved((sv) => ({ ...sv, msgs: [...sv.msgs, { id: nextId.current++, role: 'assistant', error: info.code === 'rate_limited' ? (t as unknown as LooseT)(info.key, info.params) : t('assistant.error') }] }))
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void ask(input)
  }

  const chips = ['price', 'best', 'forecast', 'excess', 'arrivals', 'explain', 'report', 'transport'] as const

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('assistant.open')}
          className="bg-sun text-sun-foreground animate-in fade-in zoom-in-75 fixed right-4 bottom-24 z-40 flex items-center gap-2 rounded-full py-3 pr-5 pl-3 font-semibold shadow-xl ring-4 ring-white/40 transition-transform hover:scale-105 focus-visible:ring-white lg:bottom-6 print:hidden"
        >
          <span className="relative flex size-9 items-center justify-center rounded-full bg-white/90 text-emerald-700">
            <Sparkles className="size-5" aria-hidden />
            <span className="absolute -top-0.5 -right-0.5 size-3 animate-ping rounded-full bg-emerald-400/70" aria-hidden />
          </span>
          <span className="hidden sm:inline">{t('assistant.title')}</span>
          <MessageCircle className="size-5 sm:hidden" aria-hidden />
        </button>
      )}
      {open && (
        <section
          role="dialog"
          aria-label={t('assistant.title')}
          className="animate-in fade-in slide-in-from-bottom-6 fixed inset-x-2 bottom-2 z-50 flex max-h-[85svh] flex-col overflow-hidden rounded-3xl border border-white/30 bg-[oklch(0.97_0.015_120)] text-slate-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[26rem] print:hidden"
        >
          <header className="flex items-center gap-3 bg-[linear-gradient(135deg,oklch(0.32_0.08_155),oklch(0.42_0.11_150))] px-4 py-3 text-white">
            <span className="flex size-10 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/30">
              <Sparkles className="size-5 text-yellow-200" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold">{t('assistant.title')}</h2>
              <p className="truncate text-xs text-white/75">{t('assistant.subtitle')}</p>
            </div>
            {saved.msgs.length > 0 && (
              <button type="button" onClick={() => setSaved({ msgs: [], context: {} })} className="rounded-full p-2 hover:bg-white/10" aria-label={t('assistant.reset')} title={t('assistant.reset')}>
                <RotateCcw className="size-4" aria-hidden />
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-white/10" aria-label={t('assistant.close')}>
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3" aria-live="polite">
            {saved.msgs.length === 0 && (
              <div className="rounded-2xl bg-white p-3 text-sm">
                <p>{t('assistant.welcome')}</p>
                <p className="text-muted-foreground mt-1 text-xs">{t('assistant.grounded')}</p>
              </div>
            )}
            <div className="flex flex-col gap-3">
              {saved.msgs.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="animate-in fade-in slide-in-from-right-2 self-end rounded-2xl rounded-br-md bg-emerald-700 px-3 py-2 text-sm text-white">
                    {m.text}
                  </div>
                ) : (
                  <div key={m.id} className="animate-in fade-in slide-in-from-left-2 max-w-[95%] self-start rounded-2xl rounded-bl-md bg-white px-3 py-2 text-sm shadow-sm">
                    {m.resp ? <AssistantBubble r={m.resp} /> : <p className="text-red-800">{m.error}</p>}
                  </div>
                ),
              )}
              {busy && (
                <div className="flex items-center gap-1 self-start rounded-2xl bg-white px-3 py-3 shadow-sm" role="status" aria-label={t('assistant.typing')}>
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="size-2 animate-bounce rounded-full bg-emerald-600" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="border-t border-black/5 bg-white/70 px-3 pt-2">
            <div className="flex gap-1.5 overflow-x-auto pb-2">
              {chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={busy}
                  onClick={() => void ask(t(`assistant.chips.${c}`))}
                  className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {t(`assistant.chips.${c}`)}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2 pb-3">
              <label htmlFor="assistant-input" className="sr-only">
                {t('assistant.inputLabel')}
              </label>
              <input
                id="assistant-input"
                ref={inputRef}
                value={input}
                maxLength={1000}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('assistant.placeholder')}
                className="h-11 flex-1 rounded-full border border-slate-300 bg-white px-4 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-emerald-500/40"
              />
              <Button type="submit" size="icon" className="size-11 rounded-full" disabled={busy || !input.trim()} aria-label={t('assistant.send')}>
                <Send />
              </Button>
            </form>
          </div>
        </section>
      )}
    </>
  )
}

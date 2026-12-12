import { CalendarDays, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CropId, MarketId } from '@/config/catalog'
import type { Language } from '@/i18n'
import { formatCurrency, formatDate, formatPercent } from '@/lib/format'
import { computeTrend } from '@/lib/trend'
import { cn } from '@/lib/utils'
import { CropIcon } from './CropIcon'
import { DataProvenanceBadge } from './DataProvenanceBadge'

export interface MarketPrice {
  crop: CropId
  market: MarketId
  /** Latest OBSERVED modal price, ₹ per quintal. */
  price: number
  /** Previous observed price for the same crop+market, if one exists. */
  previousPrice?: number | null
  observedOn: string
  isSynthetic?: boolean
}

const TREND_STYLE = {
  up: { icon: TrendingUp, cls: 'bg-emerald-100 text-emerald-800' },
  down: { icon: TrendingDown, cls: 'bg-red-100 text-red-800' },
  flat: { icon: Minus, cls: 'bg-slate-100 text-slate-700' },
} as const

/**
 * Glass card for one observed market price. Renders only real observations passed
 * in by the caller; the trend appears only when a previous observation exists.
 */
export function MarketPriceCard({ data }: { data: MarketPrice }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const trend = computeTrend(data.previousPrice, data.price)
  const style = trend ? TREND_STYLE[trend.trend] : null

  return (
    <article className="glass flex flex-col gap-3 rounded-2xl p-4" aria-label={`${t(`crops.${data.crop}`)} — ${t(`markets.${data.market}`)}`}>
      <header className="flex items-center gap-3">
        <CropIcon crop={data.crop} className="size-11" />
        <div className="min-w-0 flex-1">
          <div className="text-lg leading-tight font-semibold">{t(`crops.${data.crop}`)}</div>
          <div className="text-muted-foreground text-sm">{t(`markets.${data.market}`)}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <DataProvenanceBadge kind="observed" />
          {data.isSynthetic && <DataProvenanceBadge kind="synthetic" />}
        </div>
      </header>
      <div>
        <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t('priceCard.latestPrice')}</div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums">{formatCurrency(data.price)}</span>
          <span className="text-muted-foreground text-sm">{t('units.perQuintalShort')}</span>
        </div>
      </div>
      {trend && style ? (
        <div className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium', style.cls)}>
          <style.icon className="size-4" aria-hidden />
          {t(`priceCard.${trend.trend}`)}
          <span className="opacity-75">· {t('priceCard.change', { percent: formatPercent(trend.change) })}</span>
        </div>
      ) : (
        <div className="text-muted-foreground text-sm">{t('priceCard.noTrend')}</div>
      )}
      <footer className="text-muted-foreground flex items-center gap-1.5 border-t pt-2 text-sm">
        <CalendarDays className="size-4" aria-hidden />
        {t('priceCard.observedOn', { date: formatDate(data.observedOn, lang) })}
      </footer>
    </article>
  )
}

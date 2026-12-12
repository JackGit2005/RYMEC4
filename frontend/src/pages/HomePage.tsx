import { Link } from 'react-router-dom'
import { ArrowRight, Bell, LineChart, Store, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { AssistantPanel } from '@/components/common/AssistantPanel'
import { FarmerAvatar, FarmerFigure } from '@/components/common/Illustrations'
import { ILLUSTRATIONS } from '@/lib/assets'
import { MarketPriceCard, type MarketPrice } from '@/components/common/MarketPriceCard'
import { SellForm } from '@/components/common/SellForm'
import { EmptyState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { findNavItem } from '@/config/navigation'
import { formatNumber } from '@/lib/format'
import { loadLastSellRequest } from '@/lib/preferences'
import { sellRequestToParams } from '@/lib/validation'

/**
 * Observed prices shown on the dashboard. Empty until real market data is ingested
 * (CSV ingestion arrives in Phase 3, the prices API in Phase 4). Never filled with
 * invented numbers.
 */
const OBSERVED_PRICES: MarketPrice[] = []

function SectionCard({ icon, title, subtitle, children, className }: { icon: ReactNode; title: string; subtitle: string; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start gap-3">
        <span className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">{icon}</span>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1 text-sm">{subtitle}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{children}</CardContent>
    </Card>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const lastSearch = loadLastSellRequest()

  return (
    <div className="flex flex-col gap-6">
      {/* ---------- Hero: illustrated scene + greeting + main action ---------- */}
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/15 shadow-2xl" aria-labelledby="hero-title">
        <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-[70%_center]" style={{ backgroundImage: `url(${ILLUSTRATIONS.landscape})` }} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,oklch(0.2_0.06_155/0.82)_0%,oklch(0.22_0.06_155/0.65)_60%,oklch(0.2_0.06_155/0.55)_100%)] md:bg-[linear-gradient(90deg,oklch(0.18_0.06_155/0.9)_0%,oklch(0.2_0.06_155/0.72)_42%,oklch(0.2_0.06_155/0.08)_72%)]" />
        <FarmerFigure className="absolute right-[3%] bottom-0 -z-10 hidden h-[86%] max-h-[470px] md:block" />
        <img aria-hidden alt="" src={ILLUSTRATIONS.cropsForeground} className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 w-full select-none" />

        <div className="grid gap-6 p-5 pb-16 sm:p-8 sm:pb-20 md:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] lg:p-10 lg:pb-24">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <FarmerAvatar decorative className="size-16 md:hidden" />
              <div>
                <h1 id="hero-title" className="text-3xl font-extrabold tracking-tight text-white drop-shadow sm:text-4xl lg:text-5xl">
                  {t('home.hero.greeting')}
                </h1>
                <p className="text-sidebar-primary mt-2 text-xl font-semibold sm:text-2xl">{t('home.hero.subtitle')}</p>
              </div>
            </div>
            <p className="max-w-xl text-base text-white/85 sm:text-lg">{t('home.hero.helper')}</p>
            <div className="max-w-xl">
              <SellForm />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Today's prices + assistant ---------- */}
      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" icon={<Tag className="size-5" />} title={t('home.prices.title')} subtitle={t('home.prices.subtitle')}>
          {OBSERVED_PRICES.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {OBSERVED_PRICES.map((p) => (
                <MarketPriceCard key={`${p.crop}-${p.market}`} data={p} />
              ))}
            </div>
          ) : (
            <EmptyState farmer className="flex-1" title={t('home.prices.emptyTitle')} description={t('home.prices.emptyDescription')} />
          )}
        </SectionCard>
        <AssistantPanel />
      </div>

      {/* ---------- Best market · next 7 days · alerts ---------- */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <SectionCard icon={<Store className="size-5" />} title={t('home.best.title')} subtitle={t('home.best.subtitle')}>
          {lastSearch ? (
            <div className="flex flex-col gap-3">
              <div className="text-muted-foreground text-sm font-medium">{t('home.best.lastSearch')}</div>
              <p className="text-base font-semibold">
                {t('bestMarket.requestSummary', {
                  quantity: formatNumber(lastSearch.quantity),
                  crop: t(`crops.${lastSearch.crop}`),
                  market: t(`markets.${lastSearch.market}`),
                })}
              </p>
              <Button asChild variant="outline" size="lg" className="self-start">
                <Link to={`${findNavItem('bestMarket').path}?${sellRequestToParams(lastSearch)}`}>
                  {t('home.best.view')} <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground text-base">{t('home.best.empty')}</p>
          )}
        </SectionCard>
        <SectionCard icon={<LineChart className="size-5" />} title={t('home.trend.title')} subtitle={t('home.trend.subtitle')}>
          <p className="text-muted-foreground text-base">{t('home.trend.empty')}</p>
        </SectionCard>
        <SectionCard icon={<Bell className="size-5" />} title={t('home.alerts.title')} subtitle={t('home.alerts.subtitle')} className="md:col-span-2 xl:col-span-1">
          <p className="text-muted-foreground text-base">{t('home.alerts.empty')}</p>
        </SectionCard>
      </div>
    </div>
  )
}

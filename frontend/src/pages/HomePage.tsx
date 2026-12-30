import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Bell, LineChart, Store, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertCard } from '@/components/common/AlertCard'
import { AssistantPanel, useInsights } from '@/components/common/AssistantPanel'
import { ChangeText } from '@/components/common/Badges'
import { MarketLinesChart } from '@/components/charts/Charts'
import { useDatasets } from '@/context/DatasetContext'
import { MandiReport } from './MandiReport'
import { DataGate, NoDataPanel } from '@/components/common/DataGate'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'
import { MobileMenu } from '@/components/layout/MobileBottomNav'
import { AgriVoiceWidget } from '@/components/layout/AgriVoiceWidget'
import { MarketPriceCard, toMarketPrice } from '@/components/common/MarketPriceCard'
import { QueryView } from '@/components/common/QueryView'
import { SellForm } from '@/components/common/SellForm'
import { Section } from '@/components/common/Section'
import { Button } from '@/components/ui/button'
import { type CropId } from '@/config/catalog'
import { findNavItem, type NavKey } from '@/config/navigation'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import './HomePage.css'
import './Workspace.css'
import { formatCurrency, formatNumber } from '@/lib/format'
import { loadLastSellRequest, loadPreferences } from '@/lib/preferences'
import { sellRequestToParams } from '@/lib/validation'

function MoreLink({ to, children }: { to: NavKey; children: ReactNode }) {
  return (
    <Button asChild variant="outline" size="sm">
      <Link to={findNavItem(to).path}>
        {children} <ArrowRight />
      </Link>
    </Button>
  )
}

function Hero() {
  const { t } = useTranslation()
  return (
    <section className="agri-hero" aria-labelledby="hero-title">
      <picture aria-hidden="true">
        <source media="(max-width: 768px)" srcSet="/brand/farmland-small.webp" />
        <img src="/brand/farmland.webp" alt="" fetchPriority="high" />
      </picture>
      <a className="sr-only focus:not-sr-only focus:absolute focus:z-10" href="#actions">{t('app.skipToContent')}</a>
      <header>
        <Link className="agri-logo" to="/">
          <svg viewBox="0 0 44 32" fill="currentColor" aria-hidden="true">
            <path d="M17 27C12 12 28 4 42 2c-1 14-8 25-22 26l11-14zM14 29C6 30 2 24 1 17c8 0 14 3 13 12Z" />
          </svg>
          {t('app.name')}
        </Link>
        <LanguageSwitcher className="agri-languages" />
        <MobileMenu />
      </header>
      <div className="agri-intro">
        <h1 id="hero-title" lang="en">{t('app.name')}</h1>
        <p>{t('home.hero.worth')}</p>
        <div id="actions" tabIndex={-1}>
          <Link to={findNavItem('marketPrices').path}>
            {t('home.hero.checkPrices')} <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to={findNavItem('bestMarket').path}>{t('home.hero.findMarket')}</Link>
        </div>
      </div>
      <div className="agri-voice"><AgriVoiceWidget /></div>
    </section>
  )
}

function Dashboard({ version, synthetic, crop }: { version: number; synthetic: boolean; crop: CropId }) {
  const { t } = useTranslation()
  const history = useApiQuery(() => api.history(crop, 30), [crop, version])
  const prices = useApiQuery(() => api.prices(crop), [crop, version])
  const intel = useApiQuery(() => api.intelligence(), [version])
  const compare = useApiQuery(() => api.compare(crop, 7), [crop, version])
  const insights = useInsights(intel.data?.rows, crop)
  const lastSearch = loadLastSellRequest()
  const alerts = (intel.data?.alerts ?? []).filter((a) => a.commodity === crop)

  return (
    <>
      <div className="workspace-row">
        <section>
          <h3>{t('home.workspace.pastPrices')}</h3>
          <QueryView q={history}>
            {(d) => d.markets.some(m => d.points.filter(p => p[m] != null).length > 1) ? (
              <>
                <p>{t('marketPrices.historySubtitle')}</p>
                <MarketLinesChart points={d.points} markets={d.markets} label={t('marketPrices.historyTitle')} height={230} />
                <details>
                  <summary>{t('marketPrices.tableTitle')}</summary>
                  {d.points.map(p => <p key={p.date}>{p.date} · {d.markets.map(m =>
                    t(`markets.${m}`) + ' ' + (p[m] == null ? '—' : formatCurrency(p[m]))
                  ).join(' · ')}</p>)}
                </details>
              </>
            ) : <p>{t('home.workspace.noHistory', { crop: t(`crops.${crop}`) })}</p>}
          </QueryView>
        </section>
        <Section icon={<Bell className="size-5" />} title={t('home.alerts.title')} subtitle={t('home.alerts.subtitle')} actions={<MoreLink to="alerts">{t('home.alerts.viewAll')}</MoreLink>}>
          <QueryView q={intel} slow>
            {() =>
              alerts.length ? (
                <div className="flex flex-col gap-2">
                  {alerts.slice(0, 3).map((a) => (
                    <AlertCard key={a.id} alert={a} compact />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-base">{intel.data?.rows.some(r => r.commodity === crop) ? t('home.alerts.none') : t('home.workspace.noAlerts')}</p>
              )
            }
          </QueryView>
        </Section>
      </div>
      <div className="grid gap-4">
        <Section className="@container" icon={<Tag className="size-5" />} title={t('home.prices.title')} subtitle={t('home.prices.subtitle')} actions={<MoreLink to="marketPrices">{t('home.prices.viewAll')}</MoreLink>}>
          <QueryView q={prices}>
            {(d) => d.prices.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('produce.noHistoricalPrices')}</p>
            ) : (
              <div className="grid gap-3 @min-[31rem]:grid-cols-2 @min-[42rem]:grid-cols-3">
                {d.prices.map((p) => (
                  <MarketPriceCard key={`${p.commodity}-${p.market}`} data={toMarketPrice(p, synthetic)} />
                ))}
              </div>
            )}
          </QueryView>
        </Section>
        <details>
          <summary>{t('assistant.title')}</summary>
          <AssistantPanel insights={insights} loading={intel.loading} />
        </details>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Section icon={<Store className="size-5" />} title={t('home.best.title')} subtitle={t('home.best.subtitle')}>
          {lastSearch ? (
            <div className="flex flex-col gap-3">
              <div className="text-muted-foreground text-sm font-medium">{t('home.best.lastSearch')}</div>
              <p className="text-base font-semibold">
                {t('bestMarket.requestSummary', {
                  quantity: formatNumber(lastSearch.quantity),
                  crop: t(`crops.${lastSearch.crop}`),
                  market: t(`locations.${lastSearch.market}`),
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
        </Section>
        <Section icon={<LineChart className="size-5" />} title={t('home.trend.title')} subtitle={t('home.trend.subtitle')} actions={<MoreLink to="pricePrediction">{t('home.trend.viewAll')}</MoreLink>}>
          <QueryView q={compare} slow>
            {(d) => (
              <ul className="flex flex-col gap-2">
                {d.markets.map((m) => (
                  <li key={m.market} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-2">
                    <span className="font-medium">{t(`markets.${m.market}`)}</span>
                    {m.available && m.end ? (
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{formatCurrency(m.end.price)}</span>
                        <ChangeText pct={m.change_pct} className="text-sm" />
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">{t('prediction.compare.unavailable')}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Section>
      </div>
    </>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const { active, loading, error } = useDatasets()
  const [crop, setCrop] = useState<CropId>(() => loadPreferences().crops[0] ?? 'tomato')
  const name = t(`crops.${crop}`)
  return (
    <main id="main">
      <Hero />
      <div className="agri-dashboard">
        <div className="workspace-wrap">
          <SellForm onCropChange={id => setCrop(id ?? 'tomato')} />
          <p className="workspace-note">{t('home.workspace.scope')}</p>
          <MandiReport crop={crop} />
          <div className="workspace-history">
            {active && <p className="workspace-note">{t('home.workspace.historyScope', { crop: name })}</p>}
            {!active && !loading && !error && (
              <div className="workspace-row">
                <section>
                  <h3><LineChart aria-hidden="true" />{t('home.workspace.pastPrices')}</h3>
                  <p>{t('home.workspace.noHistory', { crop: name })}</p>
                </section>
                <section>
                  <h3><Bell aria-hidden="true" />{t('home.alerts.title')}</h3>
                  <p>{t('home.workspace.noAlerts')}</p>
                </section>
              </div>
            )}
            {(active || loading || error) && <DataGate>{(dataset, version) => <Dashboard key={crop + version} crop={crop} version={version} synthetic={dataset.source_type === 'synthetic'} />}</DataGate>}
          </div>
          <details className="workspace-tools">
            <summary>{t('home.workspace.tools')}</summary>
            <div className="workspace-mode"><ModeSwitcher /><ApiStatusIndicator /></div>
            {!active && !loading && !error && <NoDataPanel />}
          </details>
        </div>
      </div>
    </main>
  )
}

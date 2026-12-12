import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { AppRoutes, Providers } from '@/App'
import { MarketPriceCard } from '@/components/common/MarketPriceCard'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS } from '@/config/navigation'
import i18n, { LANGUAGE_STORAGE_KEY, detectInitialLanguage } from '@/i18n'
import { api } from '@/lib/api'
import en from '@/locales/en.json'
import kn from '@/locales/kn.json'
import hi from '@/locales/hi.json'
// Real responses captured from the backend running on SYNTHETIC demo data (see README → Testing).
import datasetsFx from '@/test/fixtures/datasets.json'
import intelligenceFx from '@/test/fixtures/intelligence.json'
import pricesFx from '@/test/fixtures/prices.json'
import recommendFx from '@/test/fixtures/recommend.json'
import hubChatFx from '@/test/fixtures/hub_chat.json'
import hubCropsFx from '@/test/fixtures/hub_crops.json'
import hubOverviewFx from '@/test/fixtures/hub_overview.json'
import hubRegionsFx from '@/test/fixtures/hub_regions.json'
import hubSignalsFx from '@/test/fixtures/hub_signals.json'
import type { DatasetList, IntelligenceResponse, PricesResponse, RecommendationResponse } from '@/types/analytics'
import type { ChatResponse, CropList, Overview, Region, SignalsResult } from '@/types/market'

const LOCALES = { en, kn } as const

const healthy = {
  status: 'ok' as const,
  service: 'agri-intelligence-api',
  version: '0.2.0',
  environment: 'test',
  timestamp: new Date().toISOString(),
  uptime_seconds: 5,
  dependencies: [
    { name: 'analytics_stack', status: 'ok' as const, detail: 'pandas 3' },
    { name: 'database', status: 'ok' as const, detail: 'Local SQLite file connected' },
  ],
}

const never = <T,>() => new Promise<T>(() => {})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Providers>
        <AppRoutes />
      </Providers>
    </MemoryRouter>,
  )
}

/** Simulate a backend that has the synthetic demo dataset loaded. */
function withData() {
  vi.mocked(api.datasets).mockResolvedValue(datasetsFx as DatasetList)
  vi.spyOn(api, 'prices').mockResolvedValue(pricesFx as PricesResponse)
  vi.spyOn(api, 'intelligence').mockResolvedValue(intelligenceFx as unknown as IntelligenceResponse)
  vi.spyOn(api, 'recommend').mockResolvedValue(recommendFx as RecommendationResponse)
  vi.spyOn(api, 'compare').mockImplementation(never)
}

/** Simulate a market hub holding (SYNTHETIC) mandi records. */
function withHubData() {
  vi.mocked(api.overview).mockResolvedValue(hubOverviewFx as unknown as Overview)
  vi.mocked(api.marketSignals).mockResolvedValue(hubSignalsFx as unknown as SignalsResult)
}

const switchTo = (lang: 'en' | 'kn' | 'hi') =>
  fireEvent.change(screen.getAllByRole('combobox', { name: en.language.switcherLabel })[0], { target: { value: lang } })

beforeEach(() => {
  vi.spyOn(api, 'health').mockResolvedValue(healthy)
  vi.spyOn(api, 'datasets').mockResolvedValue({ datasets: [], active_id: null })
  vi.spyOn(api, 'settings').mockImplementation(never)
  vi.spyOn(api, 'catalog').mockImplementation(never)
  vi.spyOn(api, 'crops').mockResolvedValue(hubCropsFx as unknown as CropList)
  vi.spyOn(api, 'regions').mockResolvedValue(hubRegionsFx as unknown as { regions: Region[] })
  vi.spyOn(api, 'overview').mockResolvedValue({ has_data: false, records_total: 0 })
  vi.spyOn(api, 'marketSignals').mockImplementation(never)
  vi.spyOn(api, 'marketPrices').mockImplementation(never)
  vi.spyOn(api, 'marketForecast').mockImplementation(never)
  vi.spyOn(api, 'mandis').mockImplementation(never)
  vi.spyOn(api, 'sources').mockImplementation(never)
  vi.spyOn(api, 'syncRuns').mockImplementation(never)
  vi.spyOn(api, 'signalRules').mockImplementation(never)
  vi.spyOn(api, 'districts').mockImplementation(never)
})
afterEach(() => vi.restoreAllMocks())

describe('navigation', () => {
  it('lists all 16 sections with working links', async () => {
    renderAt('/')
    const nav = screen.getAllByRole('navigation', { name: en.nav.groups.main })[0]
    expect(NAV_ITEMS).toHaveLength(16)
    for (const item of NAV_ITEMS) {
      expect(within(nav).getByRole('link', { name: en.nav.items[item.key].label })).toHaveAttribute('href', item.path)
    }
    expect(await screen.findAllByText(en.status.apiOnline)).not.toHaveLength(0)
  })

  it('has no Farmer / Advanced mode switch any more', () => {
    renderAt('/')
    expect(screen.queryByRole('button', { name: 'Advanced' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: /view/i })).not.toBeInTheDocument()
  })

  it.each(['en', 'kn'] as const)('every page renders its heading in %s', async (lang) => {
    await act(() => i18n.changeLanguage(lang))
    for (const item of NAV_ITEMS) {
      const { unmount } = renderAt(item.path)
      const expected = item.key === 'home' ? LOCALES[lang].dashboard.title : LOCALES[lang].nav.items[item.key].label
      expect(await screen.findByRole('heading', { level: 1, name: expected })).toBeInTheDocument()
      unmount()
    }
  }, 30000)

  it('redirects old Phase 1 addresses to the new pages', async () => {
    renderAt('/recommendations')
    expect(await screen.findByRole('heading', { level: 1, name: en.nav.items.bestMarket.label })).toBeInTheDocument()
  })

  it('shows a 404 page for unknown routes', () => {
    renderAt('/does-not-exist')
    expect(screen.getByRole('heading', { name: en.notFound.title })).toBeInTheDocument()
  })
})

describe('language switcher', () => {
  it('offers all seven languages, switches instantly and persists the choice', async () => {
    renderAt('/')
    const select = screen.getAllByRole('combobox', { name: en.language.switcherLabel })[0]
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['English', 'ಕನ್ನಡ', 'हिन्दी', 'मराठी', 'తెలుగు', 'தமிழ்', 'മലയാളം'])
    expect(screen.getByRole('heading', { level: 1, name: en.dashboard.title })).toBeInTheDocument()
    await act(async () => switchTo('kn'))
    expect(screen.getByRole('heading', { level: 1, name: kn.dashboard.title })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: kn.nav.items.alerts.label }).length).toBeGreaterThan(0)
    expect(document.documentElement.lang).toBe('kn')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('kn')
    expect(detectInitialLanguage()).toBe('kn')
    await act(async () => switchTo('hi'))
    expect(screen.getByRole('heading', { level: 1, name: hi.dashboard.title })).toBeInTheDocument()
    await act(async () => switchTo('en'))
    expect(screen.getByRole('heading', { level: 1, name: en.dashboard.title })).toBeInTheDocument()
  })
})

describe('Find Best Market form', () => {
  it('shows validation errors that follow the selected language', async () => {
    renderAt('/best-market')
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(en.sellForm.submit) }))
    expect(screen.getByText(en.validation.cropRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.quantityRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.marketRequired)).toBeInTheDocument()
    expect(screen.getByLabelText(en.sellForm.crop)).toHaveAttribute('aria-invalid', 'true')

    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.validation.cropRequired)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(kn.sellForm.quantity), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(kn.sellForm.submit) }))
    expect(screen.getByText(kn.validation.quantityPositive)).toBeInTheDocument()
  })

  it('sends the request to the backend and shows the net-revenue ranking', async () => {
    withData()
    renderAt('/best-market')
    fireEvent.change(await screen.findByLabelText(en.sellForm.crop), { target: { value: 'tomato' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.quantity), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.market), { target: { value: 'hubballi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.sellForm.submit) }))

    const best = (recommendFx as RecommendationResponse).markets[0]
    expect(await screen.findByText(`Sell in ${en.markets[best.market]}`)).toBeInTheDocument()
    expect(api.recommend).toHaveBeenCalledWith({ commodity: 'tomato', quantity_qtl: 20, origin: 'hubballi', sell_in_days: 0 })
    expect(screen.getByText(en.bestMarket.formula)).toBeInTheDocument()
    expect(screen.getAllByText(en.dataSource.synthetic).length).toBeGreaterThan(0)
  })

  it('Best Market without a valid request asks what to sell', async () => {
    withData()
    renderAt('/best-market?crop=tomato&qty=abc&market=hubballi')
    expect(await screen.findByText(en.bestMarket.noRequestTitle)).toBeInTheDocument()
    expect(api.recommend).not.toHaveBeenCalled()
  })
})

describe('market dashboard', () => {
  it('without records it explains how to add real data and shows no prices', async () => {
    renderAt('/')
    expect(await screen.findByText(en.dashboard.empty.title)).toBeInTheDocument()
    expect(screen.queryByText(/₹\s?\d/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(en.dashboard.empty.cta) })).toHaveAttribute('href', '/data-sources')
  })

  it('shows reported prices, freshness, alerts and the demo-data label', async () => {
    withHubData()
    renderAt('/')
    const o = hubOverviewFx as unknown as Overview
    expect(await screen.findByText(en.dashboard.kpi.markets)).toBeInTheDocument()
    expect(screen.getAllByText(en.dataKind.synthetic).length).toBeGreaterThan(0)
    expect(screen.getAllByText(o.best_prices![0].market).length).toBeGreaterThan(0)
    const alerts = (hubSignalsFx as unknown as SignalsResult).alerts
    expect(alerts.length).toBeGreaterThan(0)
    expect((await screen.findAllByText(en.signals.types[alerts[0].type])).length).toBeGreaterThan(0)
    expect(screen.getAllByText(en.signals.why).length).toBeGreaterThan(0)
    expect(api.overview).toHaveBeenCalled()
  })
})

describe('Agri AI Assistant', () => {
  it('opens, sends the question with context and shows a sourced answer', async () => {
    const chat = vi.spyOn(api, 'chat').mockResolvedValue(hubChatFx as unknown as ChatResponse)
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: en.assistant.open }))
    const input = screen.getByLabelText(en.assistant.inputLabel)
    fireEvent.change(input, { target: { value: 'tomato price in Kolar' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: en.assistant.send })))
    expect(chat).toHaveBeenCalledWith(expect.objectContaining({ message: 'tomato price in Kolar', language: 'en' }))
    expect(await screen.findByText(/Latest Tomato prices/)).toBeInTheDocument()
    expect(screen.getByText(en.assistant.syntheticNote)).toBeInTheDocument()
    expect(screen.getAllByText(new RegExp(en.assistant.sourceLabel)).length).toBeGreaterThan(0)
  })
})

describe('honest data display', () => {
  it('with synthetic data the dataset pages carry the SYNTHETIC label', async () => {
    withData()
    renderAt('/market-prices')
    expect(await screen.findAllByText(en.dataSource.synthetic)).not.toHaveLength(0)
  })

  it('alerts come from the backend rules with a severity and an explanation', async () => {
    withData()
    renderAt('/alerts')
    const alerts = (intelligenceFx as unknown as IntelligenceResponse).alerts
    expect(alerts.length).toBeGreaterThan(0)
    const title = en.alerts.types[alerts[0].type].title
    expect((await screen.findAllByText(title)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(en.alerts.severity[alerts[0].severity]).length).toBeGreaterThan(0)
  })

  it('price card shows observed price, trend only from real history, in both languages', async () => {
    const { rerender } = render(
      <TooltipProvider>
        <MarketPriceCard data={{ crop: 'tomato', market: 'hubballi', price: 2100, previousPrice: 2000, observedOn: '2026-12-10' }} />
      </TooltipProvider>,
    )
    expect(screen.getByText('₹2,100')).toBeInTheDocument()
    expect(screen.getByText(en.priceCard.up)).toBeInTheDocument()
    expect(screen.getByText(en.provenance.observed.label)).toBeInTheDocument()
    await act(() => i18n.changeLanguage('kn'))
    expect(screen.getByText(kn.priceCard.up)).toBeInTheDocument()
    expect(screen.getByText(kn.crops.tomato)).toBeInTheDocument()
    rerender(
      <TooltipProvider>
        <MarketPriceCard data={{ crop: 'onion', market: 'belagavi', price: 1800, observedOn: '2026-12-10', isSynthetic: true }} />
      </TooltipProvider>,
    )
    expect(screen.getByText(kn.priceCard.noTrend)).toBeInTheDocument()
    expect(screen.getByText(kn.provenance.synthetic.label)).toBeInTheDocument()
  })
})

describe('My Crops', () => {
  it('requires a crop, saves on the device and pre-fills the Best Market form', async () => {
    const { unmount } = renderAt('/my-crops')
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.validation.atLeastOneCrop)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Onion/ }))
    fireEvent.change(screen.getByLabelText(/Usual selling quantity/), { target: { value: '15' } })
    fireEvent.change(screen.getByLabelText(en.myCrops.homeMarket), { target: { value: 'belagavi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.myCrops.saved)).toBeInTheDocument()
    unmount()

    renderAt('/best-market')
    expect(await screen.findByLabelText(en.sellForm.crop)).toHaveValue('onion')
    expect(screen.getByLabelText(en.sellForm.quantity)).toHaveValue('15')
    expect(screen.getByLabelText(en.sellForm.market)).toHaveValue('belagavi')
  })
})

describe('backend health', () => {
  it('shows live health details, translated', async () => {
    renderAt('/settings')
    expect(await screen.findByText('0.2.0', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText(en.health.deps.database)).toBeInTheDocument()
    expect(screen.getByText('Local SQLite file connected')).toBeInTheDocument()
    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.health.deps.database)).toBeInTheDocument()
  })

  it('keeps retrying while the server is starting and reloads data once it is online', async () => {
    vi.mocked(api.health).mockRejectedValueOnce(new Error('Network down'))
    renderAt('/')
    expect(await screen.findAllByText(en.status.apiOffline)).not.toHaveLength(0)
    expect(await screen.findAllByText(en.status.apiOnline, {}, { timeout: 6000 })).not.toHaveLength(0)
    await vi.waitFor(() => expect(api.datasets).toHaveBeenCalledTimes(2))
  }, 10000)

  it('shows a translated error state when the backend is unreachable', async () => {
    vi.mocked(api.health).mockRejectedValue(new Error('Network down'))
    renderAt('/settings')
    expect(await screen.findByText(en.health.unreachable)).toBeInTheDocument()
    expect(screen.getAllByText(en.status.apiOffline).length).toBeGreaterThan(0)
    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.health.unreachable)).toBeInTheDocument()
  })
})

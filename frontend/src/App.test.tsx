import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { AppRoutes } from '@/App'
import { MarketPriceCard } from '@/components/common/MarketPriceCard'
import { HealthProvider } from '@/components/layout/HealthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS } from '@/config/navigation'
import i18n, { LANGUAGE_STORAGE_KEY, detectInitialLanguage } from '@/i18n'
import { api } from '@/lib/api'
import en from '@/locales/en.json'
import kn from '@/locales/kn.json'

const LOCALES = { en, kn } as const

const healthy = {
  status: 'ok' as const,
  service: 'agri-intelligence-api',
  version: '0.1.0',
  environment: 'test',
  timestamp: new Date().toISOString(),
  uptime_seconds: 5,
  dependencies: [
    { name: 'analytics_stack', status: 'ok' as const, detail: 'pandas 3' },
    { name: 'database', status: 'not_configured' as const, detail: 'Supabase not configured' },
  ],
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TooltipProvider>
        <HealthProvider>
          <AppRoutes />
        </HealthProvider>
      </TooltipProvider>
    </MemoryRouter>,
  )
}

const switchTo = (label: 'English' | 'ಕನ್ನಡ') => fireEvent.click(screen.getAllByRole('button', { name: label })[0])

beforeEach(() => {
  vi.spyOn(api, 'health').mockResolvedValue(healthy)
})
afterEach(() => vi.restoreAllMocks())

describe('navigation', () => {
  it('shows the 8 farmer items and the advanced tools, keeping every Phase 1 route', async () => {
    renderAt('/')
    const nav = screen.getAllByRole('navigation', { name: 'Menu' })[0]
    for (const item of NAV_ITEMS) {
      expect(within(nav).getByRole('link', { name: en.nav.items[item.key].label })).toHaveAttribute('href', item.path)
    }
    const paths = NAV_ITEMS.map((i) => i.path)
    for (const p of ['/', '/market-intelligence', '/data-management', '/forecasting', '/supply-demand', '/recommendations', '/simulator', '/reports', '/settings']) {
      expect(paths).toContain(p)
    }
    expect(await screen.findAllByText(en.status.apiOnline)).not.toHaveLength(0)
  })

  it.each(['en', 'kn'] as const)('every page renders its heading in %s', async (lang) => {
    await act(() => i18n.changeLanguage(lang))
    for (const item of NAV_ITEMS) {
      const { unmount } = renderAt(item.path)
      const expected = item.key === 'home' ? LOCALES[lang].home.hero.greeting : LOCALES[lang].nav.items[item.key].label
      expect(screen.getByRole('heading', { level: 1, name: expected })).toBeInTheDocument()
      unmount()
    }
  })

  it('shows a 404 page for unknown routes', () => {
    renderAt('/does-not-exist')
    expect(screen.getByRole('heading', { name: en.notFound.title })).toBeInTheDocument()
  })
})

describe('language switcher', () => {
  it('switches the whole interface instantly and persists the choice', async () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: en.home.hero.greeting })).toBeInTheDocument()
    await act(async () => switchTo('ಕನ್ನಡ'))
    expect(screen.getByRole('heading', { level: 1, name: kn.home.hero.greeting })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: kn.nav.items.alerts.label }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: new RegExp(kn.sellForm.submit) })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'ಕನ್ನಡ' })[0]).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('kn')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('kn')

    // "Refresh": the app re-reads the stored language on start-up.
    expect(detectInitialLanguage()).toBe('kn')
    await act(async () => switchTo('English'))
    expect(screen.getByRole('heading', { level: 1, name: en.home.hero.greeting })).toBeInTheDocument()
  })
})

describe('Find Best Market form', () => {
  it('shows validation errors that follow the selected language', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.sellForm.submit) }))
    expect(screen.getByText(en.validation.cropRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.quantityRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.marketRequired)).toBeInTheDocument()
    expect(screen.getByLabelText(en.sellForm.crop)).toHaveAttribute('aria-invalid', 'true')

    await act(async () => switchTo('ಕನ್ನಡ'))
    expect(screen.getByText(kn.validation.cropRequired)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(kn.sellForm.quantity), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(kn.sellForm.submit) }))
    expect(screen.getByText(kn.validation.quantityPositive)).toBeInTheDocument()
  })

  it('opens Best Market with the request when valid', () => {
    renderAt('/')
    fireEvent.change(screen.getByLabelText(en.sellForm.crop), { target: { value: 'tomato' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.quantity), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.market), { target: { value: 'hubballi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.sellForm.submit) }))
    expect(screen.getByRole('heading', { level: 1, name: en.nav.items.bestMarket.label })).toBeInTheDocument()
    expect(screen.getByText('Sell 20 quintals of Tomato, starting near Hubballi')).toBeInTheDocument()
    expect(screen.getByText(en.bestMarket.notReadyTitle)).toBeInTheDocument()
  })

  it('Best Market without a request asks the farmer to start from Home', () => {
    renderAt('/recommendations?crop=tomato&qty=abc&market=hubballi')
    expect(screen.getByText(en.bestMarket.noRequestTitle)).toBeInTheDocument()
  })
})

describe('My Crops', () => {
  it('requires a crop, saves on the device and pre-fills the Home form', () => {
    const { unmount } = renderAt('/my-crops')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.validation.atLeastOneCrop)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Onion/ }))
    fireEvent.change(screen.getByLabelText(/Usual selling quantity/), { target: { value: '15' } })
    fireEvent.change(screen.getByLabelText(en.myCrops.homeMarket), { target: { value: 'belagavi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.myCrops.saved)).toBeInTheDocument()
    unmount()

    renderAt('/')
    expect(screen.getByLabelText(en.sellForm.crop)).toHaveValue('onion')
    expect(screen.getByLabelText(en.sellForm.quantity)).toHaveValue('15')
    expect(screen.getByLabelText(en.sellForm.market)).toHaveValue('belagavi')
  })
})

describe('backend health (Phase 1 behaviour preserved)', () => {
  it('shows live health details, translated', async () => {
    renderAt('/settings')
    expect(await screen.findByText('0.1.0')).toBeInTheDocument()
    expect(screen.getByText(en.health.deps.database)).toBeInTheDocument()
    expect(screen.getByText('Supabase not configured')).toBeInTheDocument()
    await act(async () => switchTo('ಕನ್ನಡ'))
    expect(screen.getByText(kn.health.deps.database)).toBeInTheDocument()
    expect(screen.getByText(kn.health.values.not_configured)).toBeInTheDocument()
  })

  it('shows a translated error state when the backend is unreachable', async () => {
    vi.mocked(api.health).mockRejectedValue(new Error('Network down'))
    renderAt('/advanced')
    expect(await screen.findByText(en.health.unreachable)).toBeInTheDocument()
    expect(screen.getAllByText(en.status.apiOffline).length).toBeGreaterThan(0)
    await act(async () => switchTo('ಕನ್ನಡ'))
    expect(screen.getByText(kn.health.unreachable)).toBeInTheDocument()
    expect(screen.getByText(kn.errors.unknown)).toBeInTheDocument()
  })
})

describe('honest data display', () => {
  it('home shows an empty state instead of invented prices', () => {
    renderAt('/')
    expect(screen.getByText(en.home.prices.emptyTitle)).toBeInTheDocument()
    expect(screen.queryByText(/₹\s?\d/)).not.toBeInTheDocument()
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

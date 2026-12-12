import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { AppRoutes } from '@/App'
import { HealthProvider } from '@/components/layout/HealthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS } from '@/config/navigation'
import { api } from '@/lib/api'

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

const healthy = {
  status: 'ok' as const,
  service: 'agri-intelligence-api',
  version: '0.1.0',
  environment: 'test',
  timestamp: new Date().toISOString(),
  uptime_seconds: 5,
  dependencies: [{ name: 'database', status: 'not_configured' as const, detail: 'Supabase not configured' }],
}

describe('App shell', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders all nine navigation entries', async () => {
    vi.spyOn(api, 'health').mockResolvedValue(healthy)
    renderAt('/')
    const nav = screen.getAllByRole('navigation', { name: 'Main navigation' })[0]
    for (const item of NAV_ITEMS) {
      expect(within(nav).getByRole('link', { name: item.label })).toBeInTheDocument()
    }
    expect(NAV_ITEMS).toHaveLength(9)
    expect(await screen.findAllByText('API online')).not.toHaveLength(0)
  })

  it('shows backend health details from the API', async () => {
    vi.spyOn(api, 'health').mockResolvedValue(healthy)
    renderAt('/settings')
    expect(await screen.findByText('0.1.0')).toBeInTheDocument()
    expect(screen.getByText('Supabase not configured')).toBeInTheDocument()
  })

  it('shows an error state when the backend is unreachable', async () => {
    vi.spyOn(api, 'health').mockRejectedValue(new Error('Network down'))
    renderAt('/')
    expect(await screen.findByText('Backend unreachable')).toBeInTheDocument()
    expect(screen.getAllByText('API offline').length).toBeGreaterThan(0)
  })

  it('renders an honest placeholder for unbuilt modules and a 404 for unknown routes', async () => {
    vi.spyOn(api, 'health').mockResolvedValue(healthy)
    renderAt('/forecasting')
    expect(screen.getByText('Scheduled for Phase 5')).toBeInTheDocument()
    renderAt('/does-not-exist')
    expect(screen.getAllByText('Page not found').length).toBeGreaterThan(0)
  })
})

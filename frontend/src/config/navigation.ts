import {
  BarChart3,
  Bell,
  Database,
  FileText,
  FlaskConical,
  Home,
  IndianRupee,
  Map as MapIcon,
  RadioTower,
  Siren,
  LineChart,
  Microscope,
  Scale,
  Settings,
  Sprout,
  Store,
  type LucideIcon,
} from 'lucide-react'

/**
 * Single source of truth for the app's pages: drives the sidebar, mobile nav,
 * router and page headers. Text comes from `nav.items.<key>` in the locale files.
 */
export type NavKey =
  | 'home'
  | 'mandiPrices'
  | 'marketSignals'
  | 'marketMap'
  | 'dataSources'
  | 'myCrops'
  | 'marketPrices'
  | 'pricePrediction'
  | 'bestMarket'
  | 'supplyDemand'
  | 'simulation'
  | 'alerts'
  | 'reports'
  | 'dataManagement'
  | 'advanced'
  | 'settings'

export interface NavItem {
  key: NavKey
  path: string
  icon: LucideIcon
  group: 'main' | 'workspace' | 'tools'
  /** Shown in the phone's bottom bar (keep to 4). */
  mobilePrimary?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  // Pan-India market hub (official / imported mandi records)
  { key: 'home', path: '/', icon: Home, group: 'main', mobilePrimary: true },
  { key: 'mandiPrices', path: '/mandi-prices', icon: IndianRupee, group: 'main', mobilePrimary: true },
  { key: 'marketSignals', path: '/market-signals', icon: Siren, group: 'main', mobilePrimary: true },
  { key: 'marketMap', path: '/market-map', icon: MapIcon, group: 'main' },
  { key: 'myCrops', path: '/my-crops', icon: Sprout, group: 'main' },
  // Dataset workspace (the uploaded / selected dataset from Phase 1)
  { key: 'bestMarket', path: '/best-market', icon: Store, group: 'workspace', mobilePrimary: true },
  { key: 'marketPrices', path: '/market-prices', icon: BarChart3, group: 'workspace' },
  { key: 'pricePrediction', path: '/price-prediction', icon: LineChart, group: 'workspace' },
  { key: 'supplyDemand', path: '/supply-demand', icon: Scale, group: 'workspace' },
  { key: 'simulation', path: '/what-if', icon: FlaskConical, group: 'workspace' },
  { key: 'alerts', path: '/alerts', icon: Bell, group: 'workspace' },
  { key: 'reports', path: '/reports', icon: FileText, group: 'workspace' },
  // Data and settings
  { key: 'dataSources', path: '/data-sources', icon: RadioTower, group: 'tools' },
  { key: 'dataManagement', path: '/data', icon: Database, group: 'tools' },
  { key: 'advanced', path: '/advanced', icon: Microscope, group: 'tools' },
  { key: 'settings', path: '/settings', icon: Settings, group: 'tools' },
]

/** Older URLs (Phase 1 / 1.5) keep working. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  '/market-intelligence': '/market-prices',
  '/forecasting': '/price-prediction',
  '/recommendations': '/best-market',
  '/simulator': '/what-if',
  '/data-management': '/data',
}

export const NAV_GROUPS: NavItem['group'][] = ['main', 'workspace', 'tools']

export function findNavItem(key: NavKey): NavItem {
  const item = NAV_ITEMS.find((n) => n.key === key)
  if (!item) throw new Error(`Unknown nav item: ${key}`)
  return item
}

export function matchNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((i) => (i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)))
}

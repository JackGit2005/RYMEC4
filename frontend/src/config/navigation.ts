import {
  BarChart3,
  Bell,
  Database,
  FileText,
  FlaskConical,
  Home,
  LineChart,
  Microscope,
  Settings,
  Sprout,
  Store,
  type LucideIcon,
} from 'lucide-react'

/**
 * Single source of truth for the app's pages: drives the sidebar, mobile nav,
 * router and page headers. Text comes from `nav.items.<key>` in the locale files.
 *
 * Farmer-facing items use simple labels; the original Phase 1 module routes are
 * all preserved (e.g. "Alerts" is the Supply-Demand module at /supply-demand).
 */
export type NavKey =
  | 'home'
  | 'myCrops'
  | 'marketPrices'
  | 'pricePrediction'
  | 'bestMarket'
  | 'alerts'
  | 'reports'
  | 'settings'
  | 'advanced'
  | 'dataManagement'
  | 'simulator'

export interface NavItem {
  key: NavKey
  path: string
  icon: LucideIcon
  /** Build phase that delivers this page's real functionality. */
  phase: number
  group: 'main' | 'advanced'
  /** Shown in the phone's bottom bar (keep to 4). */
  mobilePrimary?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', path: '/', icon: Home, phase: 9, group: 'main', mobilePrimary: true },
  { key: 'myCrops', path: '/my-crops', icon: Sprout, phase: 1, group: 'main' },
  { key: 'marketPrices', path: '/market-intelligence', icon: BarChart3, phase: 4, group: 'main', mobilePrimary: true },
  { key: 'pricePrediction', path: '/forecasting', icon: LineChart, phase: 5, group: 'main' },
  { key: 'bestMarket', path: '/recommendations', icon: Store, phase: 7, group: 'main', mobilePrimary: true },
  { key: 'alerts', path: '/supply-demand', icon: Bell, phase: 6, group: 'main', mobilePrimary: true },
  { key: 'reports', path: '/reports', icon: FileText, phase: 8, group: 'main' },
  { key: 'settings', path: '/settings', icon: Settings, phase: 1, group: 'main' },
  { key: 'advanced', path: '/advanced', icon: Microscope, phase: 1, group: 'advanced' },
  { key: 'dataManagement', path: '/data-management', icon: Database, phase: 3, group: 'advanced' },
  { key: 'simulator', path: '/simulator', icon: FlaskConical, phase: 8, group: 'advanced' },
]

export const NAV_GROUPS: NavItem['group'][] = ['main', 'advanced']

export function findNavItem(key: NavKey): NavItem {
  const item = NAV_ITEMS.find((n) => n.key === key)
  if (!item) throw new Error(`Unknown nav item: ${key}`)
  return item
}

export function matchNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((i) => (i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)))
}

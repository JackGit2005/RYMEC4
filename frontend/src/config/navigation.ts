import {
  BarChart3,
  Database,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LineChart,
  Scale,
  Settings,
  Truck,
  type LucideIcon,
} from 'lucide-react'

/**
 * Single source of truth for the app's modules: drives the sidebar, the router
 * and each page header. Adding a module = adding one entry here + one page.
 */
export interface NavItem {
  key: string
  path: string
  label: string
  icon: LucideIcon
  description: string
  /** Build phase in which the module's functionality is delivered. */
  phase: number
  group: 'monitor' | 'analyse' | 'decide' | 'system'
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: 'overview',
    path: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'Prices, forecast trends, surplus/shortage alerts and the best market at a glance.',
    phase: 9,
    group: 'monitor',
  },
  {
    key: 'market-intelligence',
    path: '/market-intelligence',
    label: 'Market Intelligence',
    icon: BarChart3,
    description: 'Observed historical prices and arrivals by market and crop, with daily, weekly and monthly summaries.',
    phase: 4,
    group: 'monitor',
  },
  {
    key: 'data-management',
    path: '/data-management',
    label: 'Data Management',
    icon: Database,
    description: 'Upload, validate and normalise mandi CSV datasets with full source provenance.',
    phase: 3,
    group: 'monitor',
  },
  {
    key: 'forecasting',
    path: '/forecasting',
    label: 'Price Forecasting',
    icon: LineChart,
    description: '7-day price forecasts benchmarked against a naive baseline on held-out dates (MAE, RMSE).',
    phase: 5,
    group: 'analyse',
  },
  {
    key: 'supply-demand',
    path: '/supply-demand',
    label: 'Supply-Demand Analysis',
    icon: Scale,
    description: 'Detect potential surplus and shortage using arrivals, demand and storage capacity with explicit thresholds.',
    phase: 6,
    group: 'analyse',
  },
  {
    key: 'recommendations',
    path: '/recommendations',
    label: 'Market Recommendations',
    icon: Truck,
    description: 'Rank markets by expected net revenue after transport and handling costs.',
    phase: 7,
    group: 'decide',
  },
  {
    key: 'simulator',
    path: '/simulator',
    label: 'What-if Simulator',
    icon: FlaskConical,
    description: 'Simulate arrival shocks, demand changes and cost changes, computed by the backend.',
    phase: 8,
    group: 'decide',
  },
  {
    key: 'reports',
    path: '/reports',
    label: 'Reports',
    icon: FileText,
    description: 'Explainable, downloadable reports: market comparison, forecasts, accuracy, imbalance and scenarios.',
    phase: 8,
    group: 'decide',
  },
  {
    key: 'settings',
    path: '/settings',
    label: 'Settings',
    icon: Settings,
    description: 'System status, API connectivity and platform configuration.',
    phase: 1,
    group: 'system',
  },
]

export const NAV_GROUP_LABELS: Record<NavItem['group'], string> = {
  monitor: 'Monitor',
  analyse: 'Analyse',
  decide: 'Decide',
  system: 'System',
}

export function findNavItem(key: string): NavItem {
  const item = NAV_ITEMS.find((n) => n.key === key)
  if (!item) throw new Error(`Unknown nav item: ${key}`)
  return item
}

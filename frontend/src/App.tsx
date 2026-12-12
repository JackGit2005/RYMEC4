import type { JSX } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { HealthProvider } from '@/components/layout/HealthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS, type NavKey } from '@/config/navigation'
import { AdvancedPage } from '@/pages/AdvancedPage'
import { BestMarketPage } from '@/pages/BestMarketPage'
import { HomePage } from '@/pages/HomePage'
import { ModulePage } from '@/pages/ModulePage'
import { MyCropsPage } from '@/pages/MyCropsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SettingsPage } from '@/pages/SettingsPage'
import '@/i18n'

/** One page component per navigation entry. */
const PAGES: Record<NavKey, () => JSX.Element> = {
  home: HomePage,
  myCrops: MyCropsPage,
  marketPrices: () => <ModulePage navKey="marketPrices" />,
  pricePrediction: () => <ModulePage navKey="pricePrediction" />,
  bestMarket: BestMarketPage,
  alerts: () => <ModulePage navKey="alerts" />,
  reports: () => <ModulePage navKey="reports" />,
  settings: SettingsPage,
  advanced: AdvancedPage,
  dataManagement: () => <ModulePage navKey="dataManagement" />,
  simulator: () => <ModulePage navKey="simulator" />,
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {NAV_ITEMS.map((item) => {
          const Page = PAGES[item.key]
          return item.path === '/' ? (
            <Route key={item.key} index element={<Page />} />
          ) : (
            <Route key={item.key} path={item.path} element={<Page />} />
          )
        })}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <HealthProvider>
          <AppRoutes />
        </HealthProvider>
      </TooltipProvider>
    </BrowserRouter>
  )
}

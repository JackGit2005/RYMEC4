import type { JSX } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { HealthProvider } from '@/components/layout/HealthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS } from '@/config/navigation'
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SettingsPage } from '@/pages/SettingsPage'

/** Pages that are implemented. Every other nav item renders an honest placeholder. */
const IMPLEMENTED: Record<string, () => JSX.Element> = {
  overview: OverviewPage,
  settings: SettingsPage,
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {NAV_ITEMS.map((item) => {
          const Page = IMPLEMENTED[item.key]
          const element = Page ? <Page /> : <ModulePlaceholderPage navKey={item.key} />
          return item.path === '/' ? (
            <Route key={item.key} index element={element} />
          ) : (
            <Route key={item.key} path={item.path} element={element} />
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

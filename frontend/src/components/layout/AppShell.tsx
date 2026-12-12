import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LoadingState } from '@/components/common/StateViews'
import { MobileBottomNav } from './MobileBottomNav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/**
 * Application frame: a white page with a few soft, blurred colour fields fixed behind
 * everything, so the frosted-glass panels have something to frost.
 */
export function AppShell() {
  const { t } = useTranslation()
  return (
    <div className="relative min-h-svh">
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-white print:hidden">
        <div className="absolute -top-40 -left-24 size-[36rem] rounded-full bg-[oklch(0.9_0.09_155/0.55)] blur-3xl" />
        <div className="absolute top-[18%] -right-32 size-[34rem] rounded-full bg-[oklch(0.93_0.07_210/0.5)] blur-3xl" />
        <div className="absolute bottom-[-18%] left-[28%] size-[38rem] rounded-full bg-[oklch(0.95_0.08_95/0.5)] blur-3xl" />
      </div>
      <a
        href="#main"
        className="focus:bg-sun focus:text-sun-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2"
      >
        {t('app.skipToContent')}
      </a>
      <Sidebar />
      <div className="lg:pl-68 print:pl-0">
        <Topbar />
        <main id="main" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:py-8">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  )
}

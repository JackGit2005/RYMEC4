import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'
import { BrandLogoMark } from '@/components/common/Illustrations'
import { APP_VERSION } from '@/config/version'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'
import { useSidebar } from './SidebarContext'
import { SidebarNav } from './SidebarNav'

/**
 * Persistent sidebar from tablet width up. Tablets (md) get the icon rail; desktops (lg+) get the
 * full menu, which the farmer can collapse to the rail (remembered on this device).
 * Below md the Topbar's menu button opens the same menu in a drawer.
 */
export function Sidebar() {
  const { t } = useTranslation()
  const { collapsed, toggle } = useSidebar()
  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        'glass-dark fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r transition-[width] duration-200 ease-out md:flex print:hidden',
        !collapsed && 'lg:w-68',
      )}
    >
      {/* Full menu: desktop, expanded */}
      <div className={cn('hidden min-h-0 flex-1 flex-col', !collapsed && 'lg:flex')}>
        <div className="flex h-18 items-center px-5">
          <BrandMark />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <SidebarNav />
        </div>
      </div>
      {/* Icon rail: tablets, or desktop collapsed */}
      <div className={cn('flex min-h-0 flex-1 flex-col', !collapsed && 'lg:hidden')}>
        <div className="flex h-18 items-center justify-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm ring-1 ring-slate-200/70">
            <BrandLogoMark className="size-full" />
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-2">
          <SidebarNav rail />
        </div>
      </div>
      <div className={cn('border-sidebar-border flex flex-col gap-2 border-t px-3 py-3', !collapsed && 'lg:px-5')}>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          title={collapsed ? t('nav.expand') : t('nav.collapse')}
          className={cn(
            'text-sidebar-foreground hidden min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm outline-none hover:bg-emerald-600/10 focus-visible:ring-[3px] focus-visible:ring-emerald-600/50 lg:flex',
            collapsed && 'justify-center',
          )}
        >
          {collapsed ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
          {!collapsed && <span>{t('nav.collapse')}</span>}
        </button>
        <div className={cn('hidden', !collapsed && 'lg:block')}>
          <ApiStatusIndicator />
          <p className="text-sidebar-foreground/70 mt-1.5 text-xs" data-testid="app-version">
            v{APP_VERSION}
          </p>
        </div>
        <div className={cn('flex justify-center', !collapsed && 'lg:hidden')}>
          <ApiStatusIndicator compact />
        </div>
      </div>
    </aside>
  )
}

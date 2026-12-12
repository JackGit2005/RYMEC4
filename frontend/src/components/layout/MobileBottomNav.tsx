import { NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NAV_ITEMS } from '@/config/navigation'
import { cn } from '@/lib/utils'
import { useSidebar } from './SidebarContext'

const itemCls = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight font-medium transition-colors'

/** Phone shortcuts: the 4 most-used pages + "More", which opens the same menu drawer as the top menu button. */
export function MobileBottomNav() {
  const { t } = useTranslation()
  const { setDrawerOpen } = useSidebar()
  return (
    <nav
      aria-label={t('nav.shortcuts')}
      className="glass-dark fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      {NAV_ITEMS.filter((i) => i.mobilePrimary).map((item) => (
        <NavLink
          key={item.key}
          to={item.path}
          end={item.path === '/'}
          className={({ isActive }) => cn(itemCls, isActive ? 'text-emerald-700' : 'text-slate-800 hover:text-slate-900')}
        >
          {({ isActive }) => (
            <>
              <span className={cn('flex h-8 w-12 items-center justify-center rounded-full', isActive && 'bg-emerald-600/15')}>
                <item.icon className="size-5" aria-hidden />
              </span>
              <span className="line-clamp-2 text-center">{t(`nav.items.${item.key}.label`)}</span>
            </>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={() => setDrawerOpen(true)} className={cn(itemCls, 'text-slate-800 hover:text-slate-900')} aria-label={t('nav.openMenu')}>
        <span className="flex h-8 w-12 items-center justify-center">
          <Menu className="size-5" aria-hidden />
        </span>
        {t('nav.more')}
      </button>
    </nav>
  )
}

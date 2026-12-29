import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { NAV_ITEMS } from '@/config/navigation'
import { cn } from '@/lib/utils'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'

const itemCls = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight font-medium transition-colors'

/** Phone/tablet navigation: 4 most-used pages. Big touch targets. */
export function MobileBottomNav() {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('nav.menuTitle')}
      className="glass-dark fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] min-[72rem]:hidden print:hidden"
    >
      {NAV_ITEMS.filter((i) => i.mobilePrimary).map((item) => (
        <NavLink
          key={item.key}
          to={item.path}
          end={item.path === '/'}
          className={({ isActive }) => cn(itemCls, isActive ? 'text-sidebar-primary' : 'text-white/75 hover:text-white')}
        >
          {({ isActive }) => (
            <>
              <span className={cn('flex h-8 w-12 items-center justify-center rounded-full', isActive && 'bg-white/12')}>
                <item.icon className="size-5" aria-hidden />
              </span>
              <span className="line-clamp-2 text-center">{t(`nav.items.${item.key}.label`)}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export function MobileMenu() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white hover:bg-white/10" aria-label={t('nav.openMenu')}>
          <span className="flex h-8 w-12 items-center justify-center">
            <Menu className="size-6" aria-hidden />
          </span>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="glass-dark w-80 max-w-[94vw] border-r p-0 text-white">
        <SheetTitle className="sr-only">{t('nav.menuTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('app.tagline')}</SheetDescription>
        <div className="flex min-h-20 items-center pl-4 pr-14">
          <BrandMark />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6">
          <ModeSwitcher className="mb-4 min-[56rem]:hidden" />
          <SidebarNav onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

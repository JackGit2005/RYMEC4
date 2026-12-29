import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { matchNavItem } from '@/config/navigation'
import { MobileMenu } from './MobileBottomNav'
import { AgriVoiceWidget } from './AgriVoiceWidget'
import { BrandMark } from './BrandMark'

export function Topbar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const current = matchNavItem(pathname)

  return (
    <header className="glass-dark sticky top-0 z-20 print:hidden flex h-16 items-center gap-1 border-b px-2 sm:gap-3 sm:px-5 min-[72rem]:h-20">
      <div className="min-[72rem]:hidden"><MobileMenu /></div>
      <div className="hidden sm:block min-[72rem]:hidden">
        <BrandMark showTagline={false} />
      </div>
      <div className="hidden min-w-0 flex-1 min-[72rem]:block">
        <div className="text-sidebar-muted text-xs">{t('app.name')}</div>
        <div className="truncate text-base font-semibold text-white">
          {current ? t(`nav.items.${current.key}.label`) : t('notFound.title')}
        </div>
      </div>
      <div className="flex-1 min-[72rem]:hidden" />
      <ModeSwitcher className="hidden min-[56rem]:inline-flex" />
      <AgriVoiceWidget />
      <LanguageSwitcher />
      <ApiStatusIndicator compact className="hidden min-[360px]:inline-flex sm:hidden" />
      <ApiStatusIndicator className="hidden border-l border-white/15 pl-4 min-[68rem]:inline-flex min-[72rem]:hidden" />
    </header>
  )
}

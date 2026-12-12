import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { NAV_GROUPS, NAV_ITEMS, type NavItem } from '@/config/navigation'
import { cn } from '@/lib/utils'

/**
 * The grouped menu used by the desktop sidebar, the tablet icon rail and the mobile drawer.
 * `rail` shows icons only (labels move into tooltips and the accessible name).
 */
export function SidebarNav({ onNavigate, rail = false }: { onNavigate?: () => void; rail?: boolean }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('nav.groups.main')} className={cn('flex flex-col', rail ? 'gap-3' : 'gap-5')}>
      {NAV_GROUPS.map((group, gi) => (
        <div key={group} role="group" aria-label={t(`nav.groups.${group}`)}>
          {rail ? (
            gi > 0 && <div aria-hidden className="bg-sidebar-border mx-3 mb-3 h-px" />
          ) : (
            <div className="text-sidebar-muted mb-1.5 px-3 text-[11px] font-semibold tracking-wider uppercase">{t(`nav.groups.${group}`)}</div>
          )}
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => (
              <li key={item.key}>{rail ? <RailLink item={item} onNavigate={onNavigate} /> : <MenuLink item={item} onNavigate={onNavigate} />}</li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

const base =
  'group relative flex min-h-11 items-center rounded-lg text-[15px] transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-emerald-600/50'
const active = 'bg-emerald-700 text-white font-semibold shadow-sm'
const idle = 'text-sidebar-foreground hover:bg-emerald-600/10 hover:text-emerald-900'

function MenuLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { t } = useTranslation()
  return (
    <NavLink to={item.path} end={item.path === '/'} onClick={onNavigate} className={({ isActive }) => cn(base, 'gap-3 px-3 py-2', isActive ? active : idle)}>
      {({ isActive }) => (
        <>
          <span aria-hidden className={cn('absolute inset-y-2 left-0 w-1 rounded-r bg-emerald-300 transition-opacity', isActive ? 'opacity-100' : 'opacity-0')} />
          <item.icon className="size-5 shrink-0" aria-hidden />
          <span className="truncate">{t(`nav.items.${item.key}.label`)}</span>
        </>
      )}
    </NavLink>
  )
}

function RailLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { t } = useTranslation()
  const label = t(`nav.items.${item.key}.label`)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <NavLink
          to={item.path}
          end={item.path === '/'}
          onClick={onNavigate}
          aria-label={label}
          className={({ isActive }) => cn(base, 'mx-auto size-11 justify-center', isActive ? active : idle)}
        >
          <item.icon className="size-5" aria-hidden />
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

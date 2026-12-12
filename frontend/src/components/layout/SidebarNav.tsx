import { NavLink } from 'react-router-dom'
import { NAV_GROUP_LABELS, NAV_ITEMS, type NavItem } from '@/config/navigation'
import { cn } from '@/lib/utils'

const GROUPS = Object.keys(NAV_GROUP_LABELS) as NavItem['group'][]

/** Grouped module navigation. `onNavigate` lets the mobile drawer close itself. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-5">
      {GROUPS.map((group) => (
        <div key={group}>
          <div className="text-sidebar-muted mb-1.5 px-3 text-[11px] font-semibold tracking-wider uppercase">
            {NAV_GROUP_LABELS[group]}
          </div>
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => (
              <li key={item.key}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-[inset_2px_0_0_var(--sidebar-primary)]'
                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )
                  }
                >
                  <item.icon className="size-4 shrink-0" aria-hidden />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

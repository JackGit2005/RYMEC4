import type { ReactNode } from 'react'
import type { NavItem } from '@/config/navigation'

interface PageHeaderProps {
  item: Pick<NavItem, 'label' | 'description' | 'icon'>
  /** Right-aligned slot for real, working actions only. */
  actions?: ReactNode
}

export function PageHeader({ item, actions }: PageHeaderProps) {
  const Icon = item.icon
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg">
          <Icon className="size-5" aria-hidden />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{item.label}</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm">{item.description}</p>
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

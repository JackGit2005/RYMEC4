import { Sprout } from 'lucide-react'

export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="bg-sidebar-primary text-sidebar-primary-foreground flex size-8 items-center justify-center rounded-lg">
        <Sprout className="size-4.5" aria-hidden />
      </div>
      <div className="leading-tight">
        <div className="text-sidebar-accent-foreground text-sm font-bold tracking-wider">AGRI INTELLIGENCE</div>
        <div className="text-sidebar-muted text-[11px]">Market decision support</div>
      </div>
    </div>
  )
}

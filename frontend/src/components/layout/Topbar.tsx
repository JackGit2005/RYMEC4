import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'
import { NAV_ITEMS } from '@/config/navigation'
import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'

export function Topbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const current = NAV_ITEMS.find((i) => (i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)))

  return (
    <header className="bg-background/85 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 backdrop-blur sm:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="bg-sidebar text-sidebar-foreground border-sidebar-border w-72 border-r p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">AGRI INTELLIGENCE modules</SheetDescription>
          <div className="flex h-16 items-center px-5">
            <BrandMark />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <div className="text-muted-foreground text-xs">AGRI INTELLIGENCE</div>
        <div className="truncate text-sm font-medium">{current?.label ?? 'Page not found'}</div>
      </div>

      <div className="hidden text-right text-xs sm:block">
        <div className="text-muted-foreground">Units</div>
        <div className="font-medium">₹ / quintal</div>
      </div>
      <ApiStatusIndicator className="border-l pl-4" />
    </header>
  )
}

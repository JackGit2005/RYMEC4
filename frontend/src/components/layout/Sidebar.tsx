import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'

/** Fixed desktop sidebar in dark glass (below 72rem the bottom bar + drawer take over). */
export function Sidebar() {
  return (
    <aside className="glass-dark fixed inset-y-0 left-0 z-30 hidden w-76 flex-col border-r min-[72rem]:flex print:hidden">
      <div className="flex h-20 shrink-0 items-center px-5">
        <BrandMark />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <SidebarNav />
      </div>
      <div className="border-sidebar-border border-t px-5 py-4">
        <ApiStatusIndicator />
      </div>
    </aside>
  )
}

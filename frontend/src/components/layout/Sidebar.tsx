import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'

/** Fixed desktop sidebar (hidden below the lg breakpoint; the Topbar drawer takes over). */
export function Sidebar() {
  return (
    <aside className="bg-sidebar border-sidebar-border fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r lg:flex">
      <div className="flex h-16 items-center px-5">
        <BrandMark />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav />
      </div>
      <div className="border-sidebar-border border-t px-5 py-3">
        <ApiStatusIndicator tone="dark" />
      </div>
    </aside>
  )
}

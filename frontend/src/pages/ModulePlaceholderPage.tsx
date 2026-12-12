import { CheckCircle2, Hammer } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { findNavItem } from '@/config/navigation'
import { MODULE_SCOPE } from '@/config/moduleScope'

/**
 * Honest placeholder for a module whose phase has not shipped yet.
 * It intentionally contains no buttons or inputs — nothing here pretends to work.
 */
export function ModulePlaceholderPage({ navKey }: { navKey: string }) {
  const item = findNavItem(navKey)
  const scope = MODULE_SCOPE[navKey] ?? []
  return (
    <div className="flex flex-col gap-6">
      <PageHeader item={item} />
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Hammer className="text-muted-foreground size-4" aria-hidden />
            <CardTitle>Module not built yet</CardTitle>
            <Badge variant="secondary">Scheduled for Phase {item.phase}</Badge>
          </div>
          <CardDescription>
            This page has no functionality yet. No data on this platform is shown until the backend can compute it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">Planned scope</div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {scope.map((s) => (
              <li key={s} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="text-primary/70 mt-0.5 size-4 shrink-0" aria-hidden />
                {s}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

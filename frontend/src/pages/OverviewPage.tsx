import { Link } from 'react-router-dom'
import { ArrowRight, Database } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/StateViews'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { ProvenanceLegend } from '@/components/common/ProvenanceLegend'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NAV_ITEMS, findNavItem } from '@/config/navigation'

export function OverviewPage() {
  const item = findNavItem('overview')
  const modules = NAV_ITEMS.filter((n) => n.key !== 'overview' && n.key !== 'settings')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader item={item} />

      {/* No KPIs are shown until real observations exist — nothing is invented. */}
      <Card>
        <CardContent>
          <EmptyState
            icon={<Database className="size-5" aria-hidden />}
            title="No market data loaded yet"
            description="Dashboard KPIs (latest prices, forecast trends, surplus/shortage alerts, best market) appear once a dataset is ingested. CSV ingestion arrives in Phase 3."
            className="border-0 py-8"
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <SystemStatusCard />
        </div>
        <div className="lg:col-span-2">
          <ProvenanceLegend />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform modules</CardTitle>
          <CardDescription>Each module is delivered in its own build phase and verified before the next begins.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {modules.map((m) => (
              <li key={m.key} className="hover:border-primary/40 group flex flex-col rounded-lg border p-4 transition-colors">
                <div className="flex items-center justify-between">
                  <m.icon className="text-primary size-5" aria-hidden />
                  <Badge variant="secondary">Phase {m.phase}</Badge>
                </div>
                <div className="mt-3 font-medium">{m.label}</div>
                <p className="text-muted-foreground mt-1 line-clamp-3 flex-1 text-xs">{m.description}</p>
                <Button asChild variant="link" size="sm" className="mt-2 h-auto self-start px-0">
                  <Link to={m.path}>
                    Open <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

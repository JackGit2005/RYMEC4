import { PageHeader } from '@/components/common/PageHeader'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { ProvenanceLegend } from '@/components/common/ProvenanceLegend'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { env } from '@/config/env'
import { findNavItem } from '@/config/navigation'

export function SettingsPage() {
  const item = findNavItem('settings')
  return (
    <div className="flex flex-col gap-6">
      <PageHeader item={item} />
      <Card>
        <CardHeader>
          <CardTitle>Frontend configuration</CardTitle>
          <CardDescription>Read from build-time environment variables (frontend/.env.local).</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground text-xs">API base URL</dt>
              <dd className="mt-1 font-mono text-xs break-all">{env.apiBaseUrl}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Currency</dt>
              <dd className="mt-1 font-medium">Indian Rupee (₹)</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Standard unit</dt>
              <dd className="mt-1 font-medium">Quintal (100 kg)</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <SystemStatusCard />
        <ProvenanceLegend />
      </div>
    </div>
  )
}

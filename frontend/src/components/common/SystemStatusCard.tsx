import { RotateCw, Server } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, LoadingState } from '@/components/common/StateViews'
import { useHealthContext } from '@/components/layout/HealthContext'
import type { ComponentStatus } from '@/types/api'

const STATUS_VARIANT: Record<ComponentStatus | 'degraded', 'success' | 'warning' | 'destructive' | 'secondary'> = {
  ok: 'success',
  degraded: 'warning',
  not_configured: 'secondary',
  error: 'destructive',
}

const fmtUptime = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h ? `${h}h ${m}m` : m ? `${m}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`
}

/** Live backend status from GET /api/v1/health. */
export function SystemStatusCard() {
  const { data, error, loading, refetch } = useHealthContext()
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Server className="text-muted-foreground size-4" aria-hidden /> Backend status
          </CardTitle>
          <CardDescription className="mt-1.5">Live result of the FastAPI health check.</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={refetch} disabled={loading}>
          <RotateCw className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <LoadingState title="Contacting backend…" className="py-6" />
        ) : error ? (
          <ErrorState title="Backend unreachable" description={error} onRetry={refetch} className="py-6" />
        ) : data ? (
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground text-xs">Status</dt>
                <dd className="mt-1">
                  <Badge variant={STATUS_VARIANT[data.status]}>{data.status}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Version</dt>
                <dd className="mt-1 font-medium">{data.version}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Environment</dt>
                <dd className="mt-1 font-medium">{data.environment}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Uptime</dt>
                <dd className="mt-1 font-medium tabular-nums">{fmtUptime(data.uptime_seconds)}</dd>
              </div>
            </dl>
            <ul className="divide-y rounded-lg border">
              {data.dependencies.map((d) => (
                <li key={d.name} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                  <div>
                    <div className="font-medium">{d.name}</div>
                    <div className="text-muted-foreground text-xs">{d.detail}</div>
                  </div>
                  <Badge variant={STATUS_VARIANT[d.status]}>{d.status.replace('_', ' ')}</Badge>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground text-xs">Checked at {new Date(data.timestamp).toLocaleString('en-IN')}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

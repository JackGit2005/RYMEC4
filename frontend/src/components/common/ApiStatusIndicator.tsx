import { cn } from '@/lib/utils'
import { useHealthContext } from '@/components/layout/HealthContext'

/** Compact live indicator of backend connectivity (driven by the real /health call). */
export function ApiStatusIndicator({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const { data, error, loading } = useHealthContext()
  const state = loading ? 'checking' : error ? 'offline' : data?.status === 'ok' ? 'online' : 'degraded'
  const label = { checking: 'Checking API…', offline: 'API offline', online: 'API online', degraded: 'API degraded' }[state]
  const dot = {
    checking: 'bg-muted-foreground animate-pulse',
    offline: 'bg-destructive',
    online: 'bg-success',
    degraded: 'bg-warning',
  }[state]
  return (
    <span
      className={cn('inline-flex items-center gap-2 text-xs font-medium', tone === 'dark' ? 'text-sidebar-muted' : 'text-muted-foreground', className)}
      title={error ?? undefined}
    >
      <span className={cn('size-2 rounded-full', dot)} aria-hidden />
      {label}
    </span>
  )
}

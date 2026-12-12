import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface BaseProps {
  title: string
  description?: ReactNode
  className?: string
}

/** Shown while data is being fetched. */
export function LoadingState({ title = 'Loading…', className }: Partial<BaseProps>) {
  return (
    <div role="status" className={cn('text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm', className)}>
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {title}
    </div>
  )
}

/** Shown when a request succeeded but there is nothing to display. */
export function EmptyState({ title, description, className, icon, children }: BaseProps & { icon?: ReactNode; children?: ReactNode }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 text-center', className)}>
      <div className="bg-muted text-muted-foreground mb-3 flex size-11 items-center justify-center rounded-full">
        {icon ?? <Inbox className="size-5" aria-hidden />}
      </div>
      <h3 className="font-medium">{title}</h3>
      {description && <div className="text-muted-foreground mt-1 max-w-md text-sm">{description}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}

/** Shown when a request failed. `onRetry` re-runs the real request. */
export function ErrorState({ title, description, className, onRetry }: BaseProps & { onRetry?: () => void }) {
  return (
    <div role="alert" className={cn('border-destructive/30 bg-destructive/5 flex flex-col items-center rounded-lg border px-6 py-10 text-center', className)}>
      <AlertTriangle className="text-destructive mb-2 size-6" aria-hidden />
      <h3 className="font-medium">{title}</h3>
      {description && <p className="text-muted-foreground mt-1 max-w-md text-sm">{description}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RotateCw /> Retry
        </Button>
      )}
    </div>
  )
}

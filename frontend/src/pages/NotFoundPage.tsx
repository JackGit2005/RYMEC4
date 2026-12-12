import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <EmptyState icon={<Compass className="size-5" aria-hidden />} title="Page not found" description="The page you requested does not exist.">
      <Button asChild size="sm">
        <Link to="/">Back to Overview</Link>
      </Button>
    </EmptyState>
  )
}

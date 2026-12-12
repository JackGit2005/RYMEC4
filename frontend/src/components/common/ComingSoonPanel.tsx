import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { findNavItem, type NavKey } from '@/config/navigation'
import { FarmerAvatar } from './Illustrations'

type ModuleKey = 'marketPrices' | 'pricePrediction' | 'bestMarket' | 'alerts' | 'reports' | 'dataManagement' | 'simulator'

/**
 * Honest placeholder for a page whose build phase has not shipped yet.
 * Contains no inputs or action buttons — nothing here pretends to work.
 */
export function ComingSoonPanel({ navKey }: { navKey: ModuleKey & NavKey }) {
  const { t } = useTranslation()
  const item = findNavItem(navKey)
  const features = t(`modules.${navKey}`, { returnObjects: true }) as string[]
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <FarmerAvatar decorative className="size-24 self-center sm:self-start" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sun">{t('comingSoon.badge')}</Badge>
            <Badge variant="outline">{t('comingSoon.phase', { phase: item.phase })}</Badge>
          </div>
          <h2 className="mt-2 text-xl font-bold">{t('comingSoon.title')}</h2>
          <div className="text-muted-foreground mt-4 mb-2 text-sm font-semibold tracking-wide uppercase">{t('comingSoon.whatYouWillSee')}</div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f} className="flex items-start gap-2 rounded-xl bg-white/70 p-3 text-base">
                <CheckCircle2 className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground mt-4 flex items-start gap-2 text-sm">
            <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
            {t('comingSoon.honest')}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

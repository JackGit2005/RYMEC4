import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/common/PageHeader'
import { ProvenanceLegend } from '@/components/common/ProvenanceLegend'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NAV_ITEMS } from '@/config/navigation'

/** Technical hub: system status, provenance labels, every analysis module by its technical name. */
export function AdvancedPage() {
  const { t } = useTranslation()
  const modules = NAV_ITEMS.filter((n) => !['home', 'settings', 'advanced', 'myCrops'].includes(n.key))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="advanced" />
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
          <CardTitle>{t('advanced.modulesTitle')}</CardTitle>
          <CardDescription>{t('advanced.modulesDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {modules.map((m) => (
              <li key={m.key} className="group flex flex-col rounded-xl border bg-white/60 p-4 transition-colors hover:border-primary/40">
                <div className="flex items-center justify-between">
                  <m.icon className="text-primary size-5" aria-hidden />
                  <Badge variant="secondary">{t('comingSoon.phase', { phase: m.phase })}</Badge>
                </div>
                <div className="mt-3 font-semibold">{t(`nav.items.${m.key}.technical`)}</div>
                <p className="text-muted-foreground mt-1 line-clamp-3 flex-1 text-sm">{t(`nav.items.${m.key}.description`)}</p>
                <Button asChild variant="link" className="mt-2 h-auto self-start px-0">
                  <Link to={m.path}>
                    {t('advanced.open')} <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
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

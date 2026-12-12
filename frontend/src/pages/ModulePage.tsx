import { TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ComingSoonPanel } from '@/components/common/ComingSoonPanel'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type ModuleKey = 'marketPrices' | 'pricePrediction' | 'alerts' | 'reports' | 'dataManagement' | 'simulator'

/** Simple explainer of what alerts mean — educational text, not data. */
function AlertsExplainer() {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('alertsInfo.title')}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="flex gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4">
          <TrendingDown className="mt-0.5 size-7 shrink-0 text-red-700" aria-hidden />
          <div>
            <div className="text-lg font-semibold text-red-900">{t('alertsInfo.surplusTitle')}</div>
            <p className="text-base text-red-900/80">{t('alertsInfo.surplusText')}</p>
          </div>
        </div>
        <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
          <TrendingUp className="mt-0.5 size-7 shrink-0 text-emerald-700" aria-hidden />
          <div>
            <div className="text-lg font-semibold text-emerald-900">{t('alertsInfo.shortageTitle')}</div>
            <p className="text-base text-emerald-900/80">{t('alertsInfo.shortageText')}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/** Page for a module whose functionality arrives in a later build phase. */
export function ModulePage({ navKey }: { navKey: ModuleKey }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey={navKey} />
      {navKey === 'alerts' && <AlertsExplainer />}
      <ComingSoonPanel navKey={navKey} />
    </div>
  )
}

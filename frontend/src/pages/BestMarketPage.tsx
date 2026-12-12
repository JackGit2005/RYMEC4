import { Link, useSearchParams } from 'react-router-dom'
import { Hourglass, Pencil, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ComingSoonPanel } from '@/components/common/ComingSoonPanel'
import { CropIcon } from '@/components/common/CropIcon'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/StateViews'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import { sellRequestFromParams } from '@/lib/validation'

/**
 * Receives the farmer's request from the Home form (via the URL). The net-revenue
 * comparison itself is calculated by the backend in Phase 7 — until then this page
 * shows the request and explains exactly how the decision will be made.
 */
export function BestMarketPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const request = sellRequestFromParams(params)
  const steps = t('bestMarket.howSteps', { returnObjects: true }) as string[]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="bestMarket" />
      {request ? (
        <>
          <Card>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <CropIcon crop={request.crop} className="size-14" />
              <div className="flex-1">
                <div className="text-muted-foreground text-sm font-medium">{t('bestMarket.yourRequest')}</div>
                <p className="text-xl font-bold">
                  {t('bestMarket.requestSummary', {
                    quantity: formatNumber(request.quantity),
                    crop: t(`crops.${request.crop}`),
                    market: t(`markets.${request.market}`),
                  })}
                </p>
              </div>
              <Button asChild variant="outline" size="lg">
                <Link to="/">
                  <Pencil /> {t('bestMarket.change')}
                </Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-start gap-4">
              <span className="bg-sun/25 text-sun-foreground flex size-12 shrink-0 items-center justify-center rounded-2xl">
                <Hourglass className="size-6" aria-hidden />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{t('bestMarket.notReadyTitle')}</h2>
                  <Badge variant="sun">{t('comingSoon.badge')}</Badge>
                </div>
                <p className="text-muted-foreground mt-1 text-base">{t('bestMarket.notReadyDescription')}</p>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent>
            <EmptyState farmer title={t('bestMarket.noRequestTitle')} description={t('bestMarket.noRequestDescription')}>
              <Button asChild size="xl">
                <Link to="/">{t('bestMarket.goHome')}</Link>
              </Button>
            </EmptyState>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="text-primary size-5" aria-hidden /> {t('bestMarket.howTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => (
              <li key={s} className="flex items-start gap-3 rounded-xl bg-white/70 p-3 text-base">
                <span className="bg-primary flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      <ComingSoonPanel navKey="bestMarket" />
    </div>
  )
}

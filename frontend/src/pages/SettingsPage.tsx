import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { PageHeader } from '@/components/common/PageHeader'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { env } from '@/config/env'

export function SettingsPage() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.languageTitle')}</CardTitle>
            <CardDescription>{t('settings.languageDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <LanguageSwitcher tone="light" size="lg" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.unitsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 text-base sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground text-sm">{t('settings.currencyLabel')}</dt>
                <dd className="mt-1 font-semibold">{t('units.currency')}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">{t('settings.unitLabel')}</dt>
                <dd className="mt-1 font-semibold">
                  {t('units.quintal')} ({t('units.quintalExplained')})
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <SystemStatusCard />
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.configTitle')}</CardTitle>
            <CardDescription>{t('settings.configDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl>
              <dt className="text-muted-foreground text-sm">{t('settings.apiBaseUrl')}</dt>
              <dd className="mt-1 font-mono text-sm break-all">{env.apiBaseUrl}</dd>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

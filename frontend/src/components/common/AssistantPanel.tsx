import { Lightbulb } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { FarmerAvatar } from './Illustrations'

/**
 * "Your Farm Intelligence Assistant". Data-based insights will come from backend
 * calculations in later phases; until then it shows honest, general selling tips.
 * It does NOT use or claim to use any external generative-AI service.
 */
export function AssistantPanel() {
  const { t } = useTranslation()
  const tips = t('assistant.tips', { returnObjects: true }) as string[]
  return (
    <Card className="h-full overflow-hidden">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-center gap-3">
          <FarmerAvatar decorative className="size-16" />
          <div>
            <h2 className="text-lg leading-tight font-semibold">{t('assistant.title')}</h2>
            <p className="text-muted-foreground text-sm">{t('assistant.subtitle')}</p>
          </div>
        </div>
        <div className="bg-secondary text-secondary-foreground relative rounded-2xl rounded-tl-sm p-4 text-base">
          {t('assistant.noData')}
        </div>
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Lightbulb className="text-sun-foreground size-4" aria-hidden /> {t('assistant.tipsTitle')}
          </h3>
          <ul className="flex flex-col gap-2">
            {tips.map((tip) => (
              <li key={tip} className="flex gap-2 rounded-xl bg-white/70 p-3 text-sm">
                <span className="bg-sun mt-1.5 size-2 shrink-0 rounded-full" aria-hidden />
                {tip}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-muted-foreground mt-auto text-xs">{t('assistant.disclaimer')}</p>
      </CardContent>
    </Card>
  )
}

import { ExternalLink, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Popover } from '@/components/ui/popover'

/**
 * Official, toll-free Government of India helplines. These are not run by this website.
 * eNAM number as shown on enam.gov.in; Kisan Call Centre is the Ministry of Agriculture's farmer helpline.
 */
const HELPLINES = [
  { key: 'kcc', number: '1800-180-1551', tel: '18001801551', site: null },
  { key: 'enam', number: '1800-270-0224', tel: '18002700224', site: 'https://enam.gov.in' },
] as const

export function HelplineButton() {
  const { t } = useTranslation()
  return (
    <Popover
      label={t('header.helpline.title')}
      // Solid white so the numbers stay readable over the photo; full width on phones.
      panelClassName="bg-white max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto"
      trigger={
        <>
          <Phone className="size-5" aria-hidden />
          <span className="hidden text-sm font-semibold xl:inline">{HELPLINES[0].number}</span>
        </>
      }
    >
      {() => (
        <div>
          <h2 className="text-sm font-semibold">{t('header.helpline.title')}</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">{t('header.helpline.note')}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {HELPLINES.map((h) => (
              <li key={h.key} className="rounded-xl border p-3">
                <p className="text-sm font-semibold">{t(`header.helpline.${h.key}.name`)}</p>
                <p className="text-muted-foreground mt-0.5 text-xs">{t(`header.helpline.${h.key}.text`)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={`tel:${h.tel}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <Phone className="size-4" aria-hidden />
                    {h.number}
                  </a>
                  <span className="text-xs font-medium text-emerald-700">{t('header.helpline.tollFree')}</span>
                  {h.site && (
                    <a
                      href={h.site}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                    >
                      {h.site.replace('https://', '')}
                      <ExternalLink className="size-3" aria-hidden />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Popover>
  )
}

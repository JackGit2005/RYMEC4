import { createElement, useEffect, useState } from 'react'
import { Mic } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const AGRIVOICE_AGENT_ID = 'agent_2701m9n965kqe8nvw0f2safa4yfk'
const WIDGET_SCRIPT_URL = 'https://unpkg.com/@elevenlabs/convai-widget-embed'

/**
 * Browser voice entry point for AgriVoice. This uses the visitor's microphone
 * and speaker; it does not place a telephone call to a mobile number.
 */
export function AgriVoiceWidget() {
  const { t } = useTranslation()
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" aria-label={t('nav.voice')} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white/10 px-2 text-sm font-semibold hover:bg-white/20 sm:px-3">
          <Mic aria-hidden className="size-5 text-sidebar-primary" />
          <span className="hidden min-[390px]:inline">AgriVoice</span>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="glass-dark top-auto h-auto min-h-64 w-[26rem] max-w-full rounded-tl-2xl border p-5 pb-28 text-white">
        <SheetTitle className="pr-12 text-xl">AgriVoice</SheetTitle>
        <SheetDescription className="mt-4 text-sm">{t('nav.voiceInfo')}</SheetDescription>
        <VoiceClient />
      </SheetContent>
    </Sheet>
  )
}

// Mount the third-party client only when requested, outside the dashboard's reading area.
function VoiceClient() {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (customElements.get('elevenlabs-convai')) return
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${WIDGET_SCRIPT_URL}"]`)
    const script = existing ?? document.createElement('script')
    const onError = () => {
      script.remove()
      setFailed(true)
    }
    script.addEventListener('error', onError)
    if (!existing) {
      script.src = WIDGET_SCRIPT_URL
      script.async = true
      document.body.appendChild(script)
    }
    return () => script.removeEventListener('error', onError)
  }, [])

  if (failed) return <p role="alert">{t('nav.voiceError')}</p>
  return createElement('elevenlabs-convai', {
    'agent-id': AGRIVOICE_AGENT_ID,
    'action-text': t('nav.voice'),
    'start-call-text': t('nav.voiceStart'),
    'end-call-text': t('nav.voiceEnd'),
    'expand-text': t('nav.voice'),
    'collapse-text': t('nav.voiceMin'),
    'avatar-orb-color-1': '#245b3a',
    'avatar-orb-color-2': '#b7d9a8',
    variant: 'compact',
  })
}

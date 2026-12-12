import { useState } from 'react'
import { History } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { Button } from '@/components/ui/button'
import { useMarket } from '@/context/MarketContext'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatNumber } from '@/lib/format'

/**
 * Loads past official prices for one crop in one state (data.gov.in variety-wise dataset),
 * so forecasts and trend charts have history. Real records only; nothing is generated.
 */
export function LoadHistoryButton({ cropId, stateCode, stateName }: { cropId: string; stateCode: string | null; stateName: string }) {
  const { t } = useTranslation()
  const { cropName, bumpData } = useMarket()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [done, setDone] = useState<{ fetched: number; inserted: number } | null>(null)
  if (!stateCode) return null

  async function load() {
    setBusy(true)
    setError(null)
    setDone(null)
    try {
      const run = await api.syncNow({ source: 'ogd_variety', crop_id: cropId, state_code: stateCode })
      setDone({ fetched: run.fetched, inserted: run.inserted })
      bumpData()
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={load} disabled={busy}>
        <History className={busy ? 'animate-pulse' : undefined} /> {t('prediction.needsHistory.load', { crop: cropName(cropId), state: stateName })}
      </Button>
      {busy && <p className="text-muted-foreground text-xs">{t('prediction.needsHistory.loading')}</p>}
      {done && (
        <p className="text-xs text-emerald-800">
          {t('prediction.needsHistory.done', { fetched: formatNumber(done.fetched), inserted: formatNumber(done.inserted) })}
        </p>
      )}
      {error && <ApiErrorView error={error} />}
    </div>
  )
}

/** Shown instead of an error when a forecast is impossible only because history is short. */
export function NeedsHistory({ error, cropId, row }: { error: ApiErrorInfo; cropId: string; row: { state_code: string | null; state: string } }) {
  const { t } = useTranslation()
  const d = (error.details ?? {}) as { days_available?: number; days_needed?: number }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-white/70 p-4 text-slate-900">
      <h3 className="font-semibold">{t('prediction.needsHistory.title')}</h3>
      {d.days_needed !== undefined && (
        <p className="text-sm">{t('prediction.needsHistory.body', { needed: d.days_needed, available: d.days_available ?? 0 })}</p>
      )}
      <LoadHistoryButton cropId={cropId} stateCode={row.state_code} stateName={row.state} />
    </div>
  )
}

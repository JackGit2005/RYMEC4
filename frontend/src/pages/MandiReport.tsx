import { useState } from 'react'
import { ArrowUpDown, ArrowUpRight, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { NativeSelect } from '@/components/ui/native-select'
import type { CropId } from '@/config/catalog'
import { STATES } from '@/config/reportStates'
import { findNavItem } from '@/config/navigation'
import { useApiQuery } from '@/hooks/useApiQuery'
import type { Language } from '@/i18n'
import { formatCurrency, formatDate } from '@/lib/format'
import { fetchProducePrices } from '@/lib/produceApi'
import type { MandiPriceRecord } from '@/types/produce'
import archive from './tomato-karnataka-2026-12-29.json'

export function MandiReport({ crop }: { crop: CropId }) {
  const { t } = useTranslation()
  return (
    <section className="mandi-report" aria-labelledby="mandi-title">
      <div className="mandi-heading">
        <h2 id="mandi-title">{t('home.workspace.reports')} <span> / {t(`crops.${crop}`)}</span></h2>
        <Link to={findNavItem('marketPrices').path}>{t('home.prices.viewAll')} <ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <Reports key={crop} crop={crop} />
    </section>
  )
}

function Reports({ crop }: { crop: CropId }) {
  const [state, setState] = useState('Karnataka')
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const query = useApiQuery(() => fetchProducePrices(crop, state), [crop, state])
  const [saved, setSaved] = useState(false)
  const [district, setDistrict] = useState('')
  const [market, setMarket] = useState('')
  const [grade, setGrade] = useState('')
  const [ascending, setAscending] = useState(false)
  const [limit, setLimit] = useState(10)

  const canUseArchive = crop === archive.commodity && state === archive.state && !query.data?.data.length && !query.loading
  const current = query.data?.state === state && query.data.commodity === crop ? query.data : null
  const report = saved && canUseArchive ? archive : current
  const rows = report?.data ?? []
  const local = rows.filter(row => !district || row.district === district)
  const selected = local.filter(row => !market || row.market === market)
  const grades = Array.from(new Set(selected.flatMap(r => r.grade ? [r.grade] : []))).sort()
  const matches = selected.filter(row => !grade || row.grade === grade).sort((a,b) => {
    if (a.modal_price == null) return b.modal_price == null ? 0 : 1
    if (b.modal_price == null) return -1
    return (ascending ? 1 : -1) * (a.modal_price - b.modal_price)
  })
  const max = Math.max(1, ...matches.map(r => r.modal_price ?? 0))
  const choices = (list: MandiPriceRecord[], key: 'market' | 'district') =>
    Array.from(new Set(list.map(row => row[key]))).sort().map(name => <option key={name}>{name}</option>)
  const date = formatDate(archive.data[0].date, lang)
  const currency = (value: number | null) => value == null ? '—' : formatCurrency(value)
  return (
    <>
      <div className="mandi-controls">
        <label>{t('produce.state')}
          <NativeSelect value={state} onChange={e => {
            setSaved(false)
            setDistrict('')
            setMarket('')
            setGrade('')
            setLimit(10)
            setState(e.target.value)
          }}>
            {STATES.map(name => <option key={name}>{name}</option>)}
          </NativeSelect>
        </label>
        <label>{t('produce.district')}
          <NativeSelect disabled={!rows.length} value={district} onChange={e => {
            setDistrict(e.target.value)
            setGrade('')
            setMarket('')
            setLimit(10)
          }}>
            <option value="">{t('home.workspace.allDistricts')}</option>
            {choices(rows, 'district')}
          </NativeSelect>
        </label>
        <label>{t('home.workspace.mandi')}
          <NativeSelect disabled={!local.length} value={market} onChange={e => {
            setMarket(e.target.value)
            setGrade('')
            setLimit(10)
          }}>
            <option value="">{t('home.workspace.allMarkets')}</option>
            {choices(local, 'market')}
          </NativeSelect>
        </label>
        {grades.length > 0 && <label>{t('home.workspace.grade')}
          <NativeSelect value={grade} onChange={e => {
            setGrade(e.target.value)
            setLimit(10)
          }}>
            <option value="">{t('home.workspace.grades')}</option>
            {grades.map(g => <option key={g}>{g}</option>)}
          </NativeSelect>
        </label>}
      </div>
      {!rows.length ? (
        <div className="mandi-status" role="status">
          <MapPin aria-hidden="true" />
          <p>{query.loading ? t('common.loading') : query.error ? t('home.workspace.failed') :
            t('home.workspace.empty', { crop: t(`crops.${crop}`), state })}</p>
          {query.error && <button onClick={query.refetch}>{t('home.workspace.retry')}</button>}
          {canUseArchive && <button onClick={() => setSaved(true)}>{t('home.workspace.archive', { date })}</button>}
        </div>
      ) : (
        <>
          {saved && <div className="archive-label" role="status">
            <strong>{t('home.workspace.past', { date })}</strong>
            <button onClick={() => {
              setGrade('')
              setDistrict('')
              setMarket('')
              setSaved(false)
              query.refetch()
            }}>{t('home.workspace.return')}</button>
          </div>}
          <div className="mandi-heading">
            <p>{t('home.workspace.per')}</p>
            <button onClick={() => setAscending(!ascending)}>
              {t(ascending ? 'home.workspace.low' : 'home.workspace.sort')} <ArrowUpDown aria-hidden="true" />
            </button>
          </div>
          <ol aria-label={t('home.workspace.reports')}>
            {matches.slice(0, limit).map(r => (
              <li key={[r.date,r.market,r.district,r.variety,r.grade].join(':')}>
                <div><strong>{r.market}</strong><small>{[r.district,r.variety,r.grade].filter(Boolean).join(' · ')}</small></div>
                <span className="price-track" aria-hidden="true"><span style={{ width: ((r.modal_price ?? 0) / max) * 100 + '%' }} /></span>
                <div className="price-figure"><strong>{currency(r.modal_price)}</strong>
                  <small><span className="sr-only">{t('home.workspace.range')} </span>{currency(r.min_price)} – {currency(r.max_price)}</small>
                </div>
                <time dateTime={r.date}>{formatDate(r.date,lang)}</time>
              </li>
            ))}
          </ol>
          {limit < matches.length && <button onClick={() => setLimit(limit + 10)}>{t('home.workspace.more')}</button>}
          {report && report.total > rows.length && <p>{t('home.workspace.partial')}</p>}
        </>
      )}
      <footer>
        <p>{t('produce.note')}</p>
        {report && <a href={report.source.url} target="_blank" rel="noreferrer">{t('produce.source')} <ArrowUpRight aria-hidden="true" /></a>}
      </footer>
    </>
  )
}

import { useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { AreaValue } from '@/components/market/HubBits'
import { useMarket } from '@/context/MarketContext'

/**
 * The crop chosen on any page, shared by every page and remembered on this device.
 * A `?crop=` link (search, map, voice assistant) wins and becomes the shared crop.
 */
export function useSharedCrop(fallback: string | null = null): [string | null, (c: string | null) => void] {
  const { crop, setCrop } = useMarket()
  const [params, setParams] = useSearchParams()
  const urlCrop = params.get('crop')
  useEffect(() => {
    if (urlCrop && urlCrop !== crop) setCrop(urlCrop)
  }, [urlCrop, crop, setCrop])

  const change = useCallback(
    (c: string | null) => {
      setCrop(c)
      const next = new URLSearchParams(params)
      if (c) next.set('crop', c)
      else next.delete('crop')
      setParams(next, { replace: true })
    },
    [params, setParams, setCrop],
  )
  return [urlCrop ?? crop ?? fallback, change]
}

/**
 * State / district / mandi shared by every page: it is the header location, so choosing a place on one
 * page keeps it on all pages. Pages without a mandi picker keep the header mandi while the area is the same.
 */
export function useSharedArea(withMandi: boolean): [AreaValue, (a: AreaValue & { market_name?: string | null }) => void] {
  const { location, setLocation } = useMarket()
  const area: AreaValue = {
    state_code: location.state_code,
    district: location.district,
    market_key: withMandi ? location.market_key : null,
  }
  const change = useCallback(
    (a: AreaValue & { market_name?: string | null }) => {
      const sameArea = a.state_code === location.state_code && a.district === location.district
      const market_key = withMandi ? a.market_key : sameArea ? location.market_key : null
      const market_name =
        market_key === null ? null : (a.market_name ?? (market_key === location.market_key ? location.market_name : null))
      setLocation({ state_code: a.state_code, district: a.district, market_key, market_name })
    },
    [withMandi, location, setLocation],
  )
  return [area, change]
}

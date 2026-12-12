export type Provenance = 'observed' | 'forecast' | 'simulated' | 'synthetic'

export const PROVENANCE_META: Record<Provenance, { label: string; help: string }> = {
  observed: { label: 'Observed', help: 'Historical values recorded in an uploaded market dataset.' },
  forecast: { label: 'Forecast', help: 'Model predictions — not actual mandi prices.' },
  simulated: { label: 'Simulated', help: 'Output of a what-if scenario using user-supplied assumptions.' },
  synthetic: { label: 'Synthetic demo data', help: 'Synthetic demonstration data — not real government observations.' },
}

export const PROVENANCE_KINDS = Object.keys(PROVENANCE_META) as Provenance[]

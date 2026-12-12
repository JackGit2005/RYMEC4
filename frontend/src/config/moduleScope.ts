/**
 * Planned capabilities per module, shown on modules that are not built yet so the
 * UI is honest about what exists. Remove a module's entry when its phase ships.
 */
export const MODULE_SCOPE: Record<string, string[]> = {
  'market-intelligence': [
    'Historical modal-price and arrival trends (observed data only)',
    'Market-wise and crop-wise comparisons',
    'Date-range filters with daily, weekly and monthly summaries',
  ],
  'data-management': [
    'CSV upload with file-type and column validation, alternative column mapping',
    'Date parsing, missing-value and duplicate detection, negative-value rejection',
    'Crop/market name normalisation; prices to ₹/quintal, arrivals to quintals',
    'Accepted/rejected counts, error report, provenance and Supabase Storage archive',
  ],
  forecasting: [
    'Naive (last value) baseline, moving average and lag-feature Random Forest',
    'Chronological train/test split — no shuffling, no future leakage',
    'MAE and RMSE on held-out dates, compared against the baseline',
    '7-day forecasts with uncertainty bands and stored run metadata',
  ],
  'supply-demand': [
    'User-supplied arrivals, demand and storage capacity (quintals/day)',
    'Surplus/shortage quantity, storage utilisation and risk level',
    'Explicit configurable thresholds and a plain-language reason for every flag',
  ],
  recommendations: [
    'Net revenue = forecast price × qty − transport × qty − other costs',
    'Gross value, expenses, net revenue and net ₹/quintal for every market',
    'Best eligible market, accounting for capacity and imbalance alerts',
  ],
  simulator: [
    'Arrival %, demand %, transport cost, quantity and storage adjustments',
    'Preset scenarios: +30% arrivals, ±20% demand, higher transport cost',
    'Baseline vs simulated side by side — all computed by the backend',
  ],
  reports: [
    'Market comparison, forecast, model accuracy, imbalance and scenario reports',
    'Explains data used, model used, observed vs predicted, assumptions and limitations',
    'CSV download for each report',
  ],
}

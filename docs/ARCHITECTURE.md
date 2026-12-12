# AgriSense Initial Architecture

## Goals and boundaries

Build a farmer-first onion market decision tool for Hubballi, Bengaluru, and Belagavi. The farmer portal and administrator portal share one API, persistence layer, and agricultural intelligence engine. Phase 0 specifies the architecture only; it does not create application behavior.

## System shape

```mermaid
flowchart LR
  Farmer[Farmer portal] --> UI[React + Vite + TypeScript]
  Admin[Administrator portal] --> UI
  UI --> API[FastAPI API]
  API --> Ingest[Ingestion and validation]
  API --> Intel[Shared intelligence services]
  Ingest --> Normalize[Normalization and provenance]
  Normalize --> Store[(SQLite via SQLAlchemy)]
  Store --> History[Historical price and arrival queries]
  History --> Forecast[Forecasting and chronological evaluation]
  History --> Balance[Supply-demand and volatility analysis]
  Forecast --> Recommend[Capacity-aware net-revenue recommendations]
  Balance --> Recommend
  Recommend --> Sim[What-if simulation]
  Sim --> API
```

## Frontend

Use React, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios, and React Router. Provide farmer and administrator route groups in one application. The farmer workflow focuses on market comparisons, forecasts, mismatch warnings, recommendations, and what-if controls. The administrator workflow manages imports and explicit configuration. Recharts displays observed history and forecasts distinctly, includes uncertainty notes, and supports market comparison. Every data workflow needs loading, empty, invalid-input, and error states.

## Backend modules

- `ingestion`: CSV parsing and later source adapters; capture source and retrieval metadata.
- `validation`: required columns, data types, valid dates, nonnegative arrival, positive usable modal price, duplicate handling, and rejection report.
- `normalization`: canonical commodity/market identities and documented unit conversions while retaining raw unit/value.
- `history`: queryable observations and data coverage summaries.
- `forecasting`: naive baseline, moving average, Holt's damped trend, and ARIMA behind a consistent interface.
- `evaluation`: time-ordered train/held-out split and MAE/RMSE; guard against look-ahead leakage and insufficient history.
- `supply_demand`: explicit demand and storage-capacity inputs, with surplus/shortage classification and volatility summaries.
- `recommendations`: compare expected price/revenue after transport cost per quintal and flag capacity constraints.
- `simulation`: independently apply +30% arrivals and +20% demand scenarios to the same documented base state.
- `api`: versionable FastAPI routes and response contracts shared by both portals.

## Persistence and data contracts

Start with SQLite behind SQLAlchemy models/repositories. Candidate entities include market, commodity/variety, source batch, historical observation, forecast run/point/metric, market operating parameters, and scenario result. Persist original source value/unit and normalized value/unit plus provenance and validation status. Internal prices use INR per quintal. Select a canonical arrival unit after Phase 2's coverage audit, and keep all transformations reproducible.

Demand and storage capacity are explicit inputs. Each value must be marked as user-configured, sourced, or derived, with applicable date/market and units. Never imply that demand was directly observed if only price and arrivals were available. Transport charges are INR per quintal and must be applied consistently to net-revenue comparisons.

## Evaluation and uncertainty

For each market/model, define a chronological holdout period before fitting; calculate MAE and RMSE against observed modal prices. Compare every model to the naive baseline. Clearly state history length, excluded/missing rows, holdout dates, model limitations, and the fact that forecasts are decision support rather than guaranteed outcomes. Do not tune against the held-out period.

## Deployment and dependencies

Keep the initial development local and SQLite-backed. Do not add paid infrastructure or introduce cloud services in this phase. Holt's damped trend and ARIMA may require a dedicated time-series package; decide and pin the minimal package during implementation after checking compatibility. No frontend or backend dependencies are installed yet.

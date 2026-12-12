# AgriSense Development Plan

## Product and technical baseline

HackIgnite 1.0, PS02 — Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine. The owner-supplied official PS02 brief is the source of truth. Frontend: React, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios, React Router. Backend: Python, FastAPI, Uvicorn, Pandas, NumPy, SQLAlchemy. Database: SQLite initially. Forecast candidates: naive baseline, moving average, Holt's damped trend, and ARIMA. Use scikit-learn MAE/RMSE metrics and chronological evaluation. No paid service is planned.

## Phases and dependencies

| Phase | Scope | Depends on | Exit criteria |
|---|---|---|---|
| 0. Initialization and planning | Audit local tools, skills, Git/GitHub; establish repo instructions, architecture, data plan, and phase plan. No product features. | None | Audit evidence and planning docs committed; repository branch state verified or blocker documented. |
| 1. Application foundation | Create frontend/backend skeleton, local development instructions, lint/type/test tooling, API health route, SQLite/SQLAlchemy setup, shared contracts, and basic farmer/admin route shells. | 0 | Fresh setup instructions work; health route and both portal shells load; checks are reproducible; no secrets committed. |
| 2. Onion data acquisition and coverage audit | Retrieve actual permitted source records for Hubballi, Bengaluru, and Belagavi; map official identifiers/varieties; preserve source metadata; audit coverage and gaps. | 0; preferably 1 for importer tooling | No fabricated data; source and license/access documented; coverage audit includes all required dimensions; unresolved coverage gaps are explicit. |
| 3. Ingestion, validation, normalization, persistence | CSV import path and source adapters; schema validation, missing-value policy, duplicate handling, unit normalization, provenance, historical query API. | 1, 2 | Valid and invalid CSV cases covered; normalized data persisted/queryable; raw-source traceability and error reports available. |
| 4. Forecasting and evaluation | Naive baseline, moving average, Holt damped trend, and ARIMA; chronological held-out evaluation per market; MAE/RMSE and uncertainty notes. | 2, 3 | Each supported model is evaluated without leakage; baseline comparison and metrics are exposed; insufficient-history behavior is explained and tested. |
| 5. Mismatch, volatility, recommendations, and simulation | Explicit demand/storage inputs; surplus/shortage thresholds; volatility summaries; transport cost per quintal; net revenue and capacity checks; +30% arrival and +20% demand scenarios. | 3, 4 | Calculations are unit-safe, parameterized, reproducible, and tested; recommendations state assumptions and limitations. |
| 6. Interactive farmer and administrator portals | Historical-versus-forecast charts, market comparison, mismatch/recommendation views, scenario controls, admin data/parameter management, loading/error/empty states. | 1, 3, 4, 5 | Both portals use the same backend and intelligence engine; critical workflows are responsive and accessible; charts show uncertainty. |
| 7. Integration, quality, and competition acceptance | End-to-end workflows, edge cases, accessibility/security review, docs, clean-install build, demo dataset provenance, and PS02 acceptance walkthrough. | 2–6 | All mandatory requirements have demonstrated evidence; tests and build pass; known limitations are recorded. |
| 8. Submission and release readiness | Freeze demo scope, verify runbook and repository, prepare screenshots/demo narrative/submission artifacts, final branch and release checks. | 7 | Submission checklist is complete; main contains only reviewed stable work; no unverified claims or secrets. |

## Mandatory PS02 feature mapping

| Mandatory group | Planned delivery |
|---|---|
| 1. Historical Data Ingestion and Normalization | Phase 3 imports CSV and source data with commodity, market, date, modal price, and arrival quantity; handles missing values; standardizes units and retains provenance. |
| 2. Crop Price Forecasting across at least three regional markets | Phases 2 and 4 target onion at Hubballi, Bengaluru, and Belagavi, subject to verified official market identifiers and adequate data. Expose forecasts per market. |
| 3. Supply-Demand Mismatch Detection | Phase 5 compares explicit demand estimates against arrivals and configured storage capacity, identifying surplus and shortage. |
| 4. Net-Revenue Market Recommendation and What-If Simulation | Phase 5 calculates expected net revenue after transport cost per quintal, rejects/flags capacity-infeasible alternatives, and supports +30% arrival and +20% demand scenarios. This entire group, including simulation, is mandatory. |
| 5. Interactive Visualization | Phase 6 shows historical versus forecast series, market comparisons, mismatch and recommendation information, scenario effects, and uncertainty notes. |

## Mandatory technical acceptance checks

- CSV ingestion requires commodity, market, date, modal price, and arrival quantity fields, with clear validation and rejection reporting.
- Missing values have documented field-specific handling; do not silently fabricate target values.
- Price and arrival units are normalized with conversions traceable to source units.
- A naive forecast baseline is always available when history permits.
- Evaluation uses a chronological held-out window; report MAE and RMSE and prevent look-ahead leakage.
- Demand and storage-capacity parameters are explicit and their provenance (user-configured or observed) is visible.
- Surplus and shortage detection uses documented thresholds and reports the inputs used.
- Transport cost is represented per quintal; net revenue and market ranking are computed with clear assumptions.
- The +30% arrival scenario and +20% demand scenario are mandatory and independently inspectable.
- Charts compare history and forecast, compare markets, and state model/data uncertainty.

## Technical decisions and open questions

- Start with SQLite and a modular monolith. Keep database access behind SQLAlchemy repositories so a later database change is localized if required.
- Use one backend API and shared engine for both portals.
- Treat prices as INR per quintal internally. Select and document a canonical arrival quantity unit during Phase 2 after source unit audit.
- Candidate source is CEDA's Agmarknet API for historical prices and quantities, cross-checked against AGMARKNET/data.gov.in availability and terms. Confirm current market identifiers, source access, data license/redistribution terms, and date coverage before collection.
- Demand is not guaranteed to be present in market-price/arrival records. Initial demand and storage values must be explicit configurable assumptions unless a reliable source is approved.
- Validate whether requested city names correspond to distinct official market records and whether onion varieties can be normalized consistently.
- Holt's damped trend and ARIMA implementation dependencies will be selected in Phase 1/4; add only the necessary time-series package after the environment is established.

## Testing requirements by layer

- Backend unit tests: schema validation, missing values, duplicate handling, unit conversion, split chronology, forecast metrics, mismatch thresholds, volatility calculations, capacity checks, net revenue, and both what-if scenarios.
- API tests: valid/invalid CSV imports, historical queries, forecasts, recommendations, authorization if introduced, and meaningful error responses.
- Frontend tests: portal navigation, data filters, accessible charts/controls, loading/empty/error states, scenario edits, and visible assumptions.
- Integration/e2e: import verified data, inspect forecasts and evaluation, compare markets, configure demand/capacity/transport, and run both required scenarios.
- Run lint, type checks, test suites, and production builds applicable to each phase; record actual outcomes in `PROGRESS.md`.

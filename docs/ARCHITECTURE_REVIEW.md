# Architecture Review Record

## Review status

The local environment does not contain the Elephant-Goldfish Model (EGM) plugin or its skills. The official EGM repository documents Codex integration and fresh-context reviewer requirements, but installation was not requested and global configuration was left untouched. Independent Goldfish architecture reviews were **not run**. No reviewer findings are claimed.

EGM references checked: [official repository](https://github.com/google/elephant-goldfish-model) and [Codex integration guidance](https://github.com/google/elephant-goldfish-model/blob/main/docs/codex.md). The integration guidance distinguishes same-context critique from independent fresh-context reviewers and requires the latter to be capability-checked.

## Initial architecture

One React/Vite/TypeScript application serves farmer and administrator routes. One FastAPI service and one shared agricultural intelligence engine handle ingestion, normalization, historical data, forecasts/evaluation, mismatch and volatility analysis, capacity-aware market recommendations, and scenario simulation. SQLAlchemy with SQLite is the initial persistence layer. See [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries and flow.

## Risks identified during planning

1. The three target city names may map to multiple or differently named official markets. Resolve official market IDs and variety names before acquisition.
2. Historical availability, reporting gaps, and unit coverage may differ by market. Do not assume the three-market series are complete or comparable.
3. Demand and storage capacity are not guaranteed fields in price/arrival datasets. They must be explicit sourced/configured inputs, not implied observations.
4. Arrival units may vary across sources or commodities. Preserve original values and conversion provenance; choose the canonical internal unit only after the coverage audit.
5. Forecast quality may be poor with short, sparse, or regime-shifting series. Compare against the naive baseline and expose error metrics and uncertainty.
6. Market recommendation quality depends on transport cost, market prices, and capacity being current and comparable. Display assumptions and reject infeasible choices.
7. Source access terms and redistribution permissions must be checked before data is committed or submitted.

## Resolved design decisions

- Both portals share the same backend and intelligence engine.
- SQLite is the initial database; no paid services are planned.
- Initial crop is onion and target markets are Hubballi, Bengaluru, and Belagavi, pending official identifier and coverage checks.
- Forecast candidates include naive, moving average, Holt's damped trend, and ARIMA, evaluated chronologically with MAE and RMSE.
- Modal price is normalized to INR/quintal. Arrival normalization target is selected only after source-unit audit.
- Both +30% arrivals and +20% demand scenarios are mandatory requirements.
- Real historical dataset collection is deferred to Phase 2; no records are fabricated for planning.

## Outstanding questions

- Which exact market IDs and onion varieties represent each target location in each selected source?
- What shared date range and minimum number of valid observations are available for all three markets?
- What canonical arrival unit and conversion rules best fit the official source records?
- What permissible data license/access conditions apply to the downloaded records and competition submission?
- What initial source and documented method will supply demand, transport rates, and storage capacity?
- What time-series library/version will be selected for Holt damped trend and ARIMA?

## Independent reviewer findings

Not available in this environment: EGM not installed; no independently initialized Goldfish reviewer was dispatched. This section remains intentionally empty of reviewer conclusions.

# Onion Data Acquisition Plan

## Scope and current state

Phase 0 records a retrieval strategy only. No real historical records were downloaded or imported. Phase 2 will target onion in Hubballi, Bengaluru, and Belagavi, Karnataka, and will verify that each maps to a distinct source market with useful historical coverage.

## Candidate sources

1. **CEDA Agmarknet API** — [API documentation](https://api.ceda.ashoka.edu.in/documentation/). The current API documentation describes commodity/geography discovery, market lookup, historical price retrieval, and quantity retrieval. Evaluate it as the first programmatic candidate because both prices and arrivals are needed.
2. **AGMARKNET** — [official portal](https://agmarknet.gov.in/) and [NIC user manual](https://agmarknet.gov.in/DailyDataEntry/UserManual.pdf). Use for source validation, field definitions, and current portal downloads where available. Confirm the permitted access path before collection.
3. **data.gov.in** — [Open Government Data platform](https://data.gov.in/). Check the official daily commodity/market price resource and its current API key and terms requirements; verify whether the selected resource includes arrivals and the needed history.

Candidate endpoints and schemas can change. Recheck current docs and response fields during Phase 2. Do not embed API keys in source or commit them.

## Acquisition sequence

1. Enumerate commodities, geography, districts, markets, varieties/grades, and source identifiers from the chosen source.
2. Match Hubballi, Bengaluru, and Belagavi to exact official market IDs. Record spelling variants and district/state relationship; do not infer IDs from display names.
3. Request onion modal price and arrival quantity for the longest permitted common date range. Retain the raw response/CSV plus retrieval timestamp, source URL, query filters, and terms/license notes.
4. Map source fields into commodity, market ID/name, date, modal price, price unit, arrival quantity, arrival unit, variety, source, and retrieval metadata.
5. Inspect missing values and reported/non-reported days. Do not fill target values with fabricated data. Document any imputation policy separately and keep imputed values distinguishable.
6. Normalize price to INR/quintal; determine and document a common arrival unit after observing source units. Retain original value/unit and conversion factor.
7. Deduplicate only with an explicit key and conflict rule. Preserve rejected records and exclusion reasons in the audit output.
8. Record license/redistribution constraints and decide which source extracts, if any, can be included in the repository or demo.

## Required coverage audit

Produce a per-source, per-market, per-variety report containing:

- Market identifiers, display names, state, district, and mapping evidence.
- Commodity and variety/grade identifiers and names; variety inclusion rule.
- Earliest/latest observation dates and requested date range.
- Total raw rows, valid rows, distinct observation dates, and valid observation counts by market.
- Missing modal price and arrival counts/rates; zero, negative, malformed, and duplicate counts.
- Reporting gaps by day/week/month, including non-reporting spans and longest gap.
- Price-unit completeness and all price units encountered.
- Arrival-unit completeness and all arrival units encountered.
- Conversion rules, normalized units, and rows excluded or imputed with reasons.
- Provenance, retrieval timestamp, source URL/query, data license/access notes, and file checksum.

Set minimum history and completeness thresholds only after seeing the data. If any requested market lacks sufficient coverage, report the gap and propose a source or target-market adjustment before forecasting against incomparable data.

## Forecasting and downstream data needs

Price and arrivals support forecasting and supply signals, but they do not necessarily provide demand, transport cost, or storage capacity. Phase 5 must use explicit market-level parameters with source, owner, units, effective dates, and assumptions. Recommendations need transport cost in INR/quintal and must validate the proposed quantity against storage capacity.

## No-fabrication rule

Never describe generated demo data as actual historical market data. If synthetic observations are useful for interface or test development before Phase 2, label them synthetic in code and UI, isolate them from real-data stores, and do not use them as competition evidence.

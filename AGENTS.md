# AgriSense Development Instructions

## Project scope

AgriSense is a farmer-first agricultural market intelligence platform for HackIgnite 1.0, PS02: Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine. The official PS02 brief supplied by the project owner is authoritative. Phase 0 is planning and environment setup; do not claim model or product behavior until it is implemented and validated.

## Architecture standards

- Keep the farmer portal and administrator portal on one React application, one FastAPI backend, and one shared agricultural intelligence engine.
- Use the agreed baseline: React, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios, React Router; Python, FastAPI, Uvicorn, Pandas, NumPy, SQLAlchemy; SQLite initially.
- Keep ingestion, validation, normalization, historical prices, forecasting, forecast evaluation, supply-demand analysis, volatility, recommendations, capacity validation, and scenario simulation as clear modules with explicit inputs and outputs.
- Keep source units and provenance alongside normalized values. Normalize price to INR/quintal; normalize arrivals to a documented common unit while retaining the source unit and conversion.
- Keep the initial model set to a naive baseline, moving average, Holt's damped trend, and ARIMA. Use a chronological holdout and report MAE and RMSE. Do not use future observations in training or tuning.
- Avoid paid services, unrequested dependencies, and unnecessary infrastructure. SQLite is the initial database.

## Competition requirements

Treat all five groups as mandatory: historical CSV ingestion and normalization; forecasts for at least three regional markets; surplus/shortage mismatch detection; net-revenue recommendation with capacity validation and what-if simulation; and interactive visualization. Required simulations include +30% arrivals and +20% demand. Show historical and forecast values, market comparison, model evaluation, and uncertainty notes. Weather analysis, advanced models beyond the agreed initial set, and redistribution optimization are optional.

## Data integrity

- Never fabricate or present synthetic records as real market history. Clearly label synthetic fixtures used only in tests.
- Record source, retrieval time, market/commodity identifiers, date range, units, transformations, exclusions, and missingness for imported data.
- Validate CSV headers, types, dates, positive/nonnegative constraints, duplicates, market and commodity identity, and unit conversions. Preserve raw inputs for traceability where practical.
- Explicitly configure demand and storage capacity; do not imply they are observed when they are user-supplied assumptions.
- Make uncertainty, gaps, and assumptions visible in farmer-facing recommendations.

## Security and privacy

- Never commit credentials, access tokens, private farmer data, or `.env` files. Keep secrets in environment variables and commit only a safe `.env.example` if needed.
- Validate and bound all user input and uploaded files. Avoid logging secrets or sensitive personal data.
- Keep the initial application local-first; introduce authentication or external services only when required by an approved phase.

## Quality and testing

- Add tests with each implemented behavior. Cover CSV validation and normalization, forecast split correctness and metrics, mismatch thresholds, revenue/capacity math, scenario arithmetic, and API error paths.
- Run focused tests first, then relevant full test suites, type checks, lint, and production build. Record actual commands and outcomes in `PROGRESS.md`.
- Never claim a feature works without fresh verification. Keep tests deterministic and use clearly labeled fixtures.
- Keep accessibility, responsive behavior, loading/empty/error states, and explicit uncertainty in scope for frontend work.

## Git workflow

- `main` is the stable baseline; `develop` is the integration branch. Make feature branches from `develop` and merge through review.
- Never force-push, delete existing branches, reset user work, or automatically merge into `main`.
- Preserve existing history and working-tree changes. Do not commit secrets, local databases, virtual environments, dependency directories, or raw datasets unless a phase explicitly approves a small redistributable sample and its license is documented.
- Before pushing, inspect status and diff. Report the commit SHA and verify the remote ref after the push.
- The repository owner is `JackGit2005/RYMEC4`; do not publish elsewhere.

## Phase boundaries

- Phase 2 is the planned real-data collection phase. Do not download or import real historical market records during Phase 0 or Phase 1.
- Do not treat planning notes, external skill availability, or unverified data-source access as implemented application functionality.

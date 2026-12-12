# AgriSense

Farmer-first agricultural market intelligence and price-volatility prediction platform for HackIgnite 1.0, PS02 — Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine.

## Phase 0 status

This repository is in initialization and planning. No application features, dependencies, or historical market records have been added yet. The local environment audit, architecture plan, competition mapping, and onion data-source strategy are documented here:

- [Development plan](DEVELOPMENT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Architecture review and limitations](docs/ARCHITECTURE_REVIEW.md)
- [Data-source plan](docs/DATA_SOURCE_PLAN.md)
- [Environment audit](docs/EXISTING_ENVIRONMENT_AUDIT.md)
- [Progress and next task](PROGRESS.md)

## Planned product

The first crop is onion, targeting Hubballi, Bengaluru, and Belagavi, subject to verification of official market identifiers and data coverage. The product will ingest and normalize historical market data, compare forecasts across three markets, detect supply-demand surpluses and shortages, estimate net revenue after transport costs, validate storage capacity, and visualize historical, forecast, and scenario results. Both farmer and administrator portals will use the same backend and intelligence engine.

## Planned stack

- Frontend: React, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios, React Router.
- Backend: Python, FastAPI, Uvicorn, Pandas, NumPy, SQLAlchemy.
- Database: SQLite initially.
- Forecasts: naive baseline, moving average, Holt's damped trend, and ARIMA; chronological holdout evaluation with MAE and RMSE.

No run commands are available yet because the application has not been scaffolded. See [PROGRESS.md](PROGRESS.md) for the next task.

# AGRI INTELLIGENCE

**Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine**
HackIgnite 1.0 · PS02

A decision-support platform that helps farmers, traders and FPOs choose the market with the best
**net** selling revenue, forecast 7-day crop prices, and flag potential surplus or shortage —
while always separating **observed** data from **forecast** and **simulated** values.

Initial scope: **Tomato, Onion** × **Hubballi, Bengaluru, Belagavi** (Karnataka). Units: **₹ / quintal**, **quintals**.

---

## Build status

| Phase | Scope | Status |
|------:|-------|--------|
| 1 | Architecture, frontend/backend setup, layout, health check | ✅ Done |
| 1.5 | Farmer-friendly redesign: illustrations, glass UI, English/ಕನ್ನಡ | ✅ Done |
| 2 | Supabase schema + migrations, connection, seed data (crops, markets) | ⏳ Next |
| 3 | CSV upload, validation, normalisation, provenance | — |
| 4 | Historical market analysis | — |
| 5 | Forecasting engine (naive, moving average, Random Forest) + evaluation | — |
| 6 | Supply-demand mismatch detection | — |
| 7 | Net-revenue market recommendation | — |
| 8 | What-if simulator + reports | — |
| 9 | Integration, testing, deployment | — |

Modules that are not built yet render an explicit "coming soon" panel that names the phase,
with no fake buttons or inputs. Nothing in the UI pretends to work before it does.

The interface is available in **English and ಕನ್ನಡ** (switch in the top bar; the choice is remembered).
See [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for colours, components, illustrations and translations.

---

## Architecture

```
React (Vite, TS)  ──Axios──▶  FastAPI  ──▶  service modules (pandas / sklearn / statsmodels)
  Vercel                        Render         │
                                               ▼
                                   Supabase Postgres + Storage (Phase 2)
```

* **Frontend** never talks to Supabase with privileged keys; all business logic runs in the backend.
* **Backend** routes are thin: validation via Pydantic → call a service → return a schema.
  Calculations live in `app/services/` (and `app/ml/` from Phase 5) so they are unit-testable.
* **Errors** always use one envelope: `{"error": {"code", "message", "details?"}}`.

### Repository layout

```
agri-intelligence/
├── README.md
├── render.yaml                    # Render blueprint (backend)
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── requirements.txt           # pinned runtime deps
│   ├── requirements-dev.txt       # + pytest, httpx, ruff
│   ├── pyproject.toml             # pytest + ruff config
│   ├── app/
│   │   ├── main.py                # app factory, CORS, error handlers, router mount
│   │   ├── core/
│   │   │   ├── config.py          # pydantic-settings (env vars)
│   │   │   ├── errors.py          # AppError hierarchy + JSON error envelope
│   │   │   └── logging.py
│   │   ├── api/
│   │   │   ├── router.py          # aggregates versioned routers (/api/v1)
│   │   │   └── routes/health.py
│   │   ├── schemas/               # Pydantic request/response models
│   │   └── services/              # business logic (health_service.py)
│   └── tests/                     # pytest: health, CORS, error handling
└── frontend/
    ├── .env.example
    ├── vercel.json                # SPA rewrite
    ├── components.json            # shadcn/ui config
    └── src/
        ├── App.tsx                # router: nav config → pages
        ├── index.css              # Tailwind v4 + design tokens (incl. provenance colours)
        ├── config/                # env.ts, navigation.ts (single source for modules), moduleScope.ts
        ├── lib/                   # api.ts (Axios client), utils.ts, provenance.ts
        ├── hooks/                 # useApiQuery (loading/error/refetch), useHealth
        ├── types/                 # API response types (mirror backend schemas)
        ├── components/
        │   ├── ui/                # shadcn/ui primitives: button, card, badge, sheet, tooltip…
        │   ├── layout/            # AppShell, Sidebar, Topbar (mobile drawer), HealthContext
        │   └── common/            # PageHeader, StatCard, Loading/Empty/ErrorState,
        │                          # DataProvenanceBadge, ProvenanceLegend, SystemStatusCard
        └── pages/                 # Overview, Settings, ModulePlaceholder, NotFound
```

Planned additions (later phases): `backend/app/db/` (Supabase client + repositories),
`backend/app/ml/` (forecasting models), `backend/app/services/{ingestion,analysis,imbalance,recommendation,simulation,reports}.py`,
`supabase/migrations/*.sql`, `data/` (sample datasets with provenance).

---

## Running locally

Prerequisites: **Node 20+**, **Python 3.11+** (tested with Node 22 and Python 3.13).

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

* API root: http://localhost:8000
* Health: http://localhost:8000/api/v1/health
* Swagger UI: http://localhost:8000/docs · ReDoc: http://localhost:8000/redoc

Tests and lint:

```bash
pytest
ruff check . && ruff format --check .
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

* App: http://localhost:5173

Other scripts: `npm test` (Vitest), `npm run build` (type-check + production build), `npm run lint` (oxlint).

---

## Environment variables

| Where | Variable | Purpose |
|-------|----------|---------|
| backend | `APP_ENV` | `development` / `staging` / `production` / `test` |
| backend | `LOG_LEVEL` | Python log level |
| backend | `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API |
| backend | `SUPABASE_URL` | Supabase project URL (Phase 2) |
| backend | `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret** (Phase 2). Never in frontend code or git. |
| backend | `SUPABASE_STORAGE_BUCKET` | Bucket for raw uploaded CSVs (default `datasets`) |
| backend | `FORECAST_HORIZON_DAYS`, `MIN_HISTORY_DAYS` | Forecast defaults (Phase 5) |
| frontend | `VITE_API_BASE_URL` | Backend base URL including `/api/v1` |
| frontend | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Public values, only if auth is added |

Everything prefixed `VITE_` is bundled into the browser — only public values belong there.

---

## Deployment

* **Backend → Render:** create a Blueprint from `render.yaml` (or a Web Service with root `backend`,
  build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
  Set `CORS_ORIGINS` to your Vercel URL and the Supabase secrets in the dashboard.
* **Frontend → Vercel:** import the repo, set **Root Directory** to `frontend` (Vite preset is auto-detected),
  and set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`.

---

## Data-integrity rules

1. Historical records are labelled **Observed**; model outputs **Forecast**; what-if outputs **Simulated**.
2. Synthetic data is always labelled **SYNTHETIC DEMONSTRATION DATA**, keeps provenance and is never mixed silently with real observations.
3. Missing values are never replaced with invented observations.
4. Forecasts with insufficient history return a warning (`insufficient_data`) instead of a confident-looking number.
5. Time-series models use chronological splits only — no shuffling, no future leakage.

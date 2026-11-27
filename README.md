# InsightAI — SME Financial Co-Pilot

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/SQLAlchemy-D71000?style=for-the-badge&logo=sqlalchemy&logoColor=white" alt="SQLAlchemy" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=JSON%20web%20tokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/OpenRouter-8A2BE2?style=for-the-badge&logo=google-gemini&logoColor=white" alt="OpenRouter" />
</p>

A focused, honest financial co-pilot for small and medium-sized businesses (SMEs) to track monthly revenue, expenses, cash balance, and product margins, import spreadsheets with real column mapping, and test pricing or cost decisions with a 3-lever what-if simulator.

Built with **FastAPI** (Python), **PostgreSQL**, and **React** (Vite) in a clean **Paper & Ink** editorial workspace supporting **English (default)** and **Turkish (`EN | TR`)**, **Light & Dark themes**, and **USD / TRY / EUR** currencies.

---

## Core Principles

- **Zero Fabricated Numbers:** Missing expense breakdowns remain `0` and are reported honestly as uncategorized remainder — never split by synthetic percentages. Missing product unit costs stay uncosted (`Cost not set`) instead of guessing margins.
- **Canonical Chronological Periods:** All periods normalize to `YYYY-MM` (supporting English and Turkish month names) and sort chronologically everywhere.
- **Works Offline / Without LLM Keys:** Runway, monthly break-even, 3-month projections, key takeaways, scenario calculations, and chat include deterministic fallbacks when no OpenRouter or Gemini API key is configured.

---

## Features

- **Overview (`/app/overview`):**
  - 3 core KPIs: **Latest Period Revenue** (with period-over-period change), **Net Profit** (with margin %), and **Cash Balance**.
  - **Cash Flow & 3-Month Projection** chart with an optional dashed 3-month forecast toggle.
  - **Expense Structure** breakdown showing only declared categories and uncategorized remainder.
  - **Key Takeaways** (runway, break-even coverage, cost spikes, product margin alerts) and **Products & Costs** table, plus 1-click **Export CSV**.
- **Ledger & Import (`/app/ledger`):**
  - **2-Step Spreadsheet Import (CSV / Excel):** Upload preview, sample rows, interactive column mapping, and `merge` (upsert by `YYYY-MM` / product name) or `replace` mode.
  - **Manual Ledger Editor:** Add, inline-edit, delete, and export monthly financial records and products.
- **What-If Simulator (`/app/simulator`):**
  - 3 everyday SME levers: **Price Change** (with configurable demand elasticity & optional product target), **Expense Adjustment** (percentage cut/increase or fixed monthly amount), and **Sales Volume Change**.
  - Clear **Before vs. After** impact table (`Revenue`, `Expenses`, `Net Profit`, `Margin`) with localized commentary.
- **AI Financial Advisor Drawer:** Context-aware chat backed by your actual ledger and product data, answering in English or Turkish to match your active language.
- **Settings (`/app/settings`):** Business name, industry type, reporting currency (`USD`, `TRY`, `EUR`), cash balance, language (`EN` / `TR`), and login credentials.

---

## Security

| Measure | Implementation |
|---------|----------------|
| Session protection | JWT tokens stored in `HttpOnly`, `SameSite=Lax` cookies (`credentials: 'include'`) |
| Tenant isolation | All SQL queries and CRUD checks are scoped by `user_id` |
| Brute-force defense | Sliding-window IP rate limiting on `POST /api/auth/login` |
| SQL injection defense | Parameterized SQLAlchemy queries — no string concatenation |

---

## Architecture

```text
├── backend/
│   ├── config.py             # Environment settings (DB, JWT cookies, CORS, AI keys)
│   ├── database.py           # PostgreSQL connection wrapper, schema & safe migrations
│   ├── security.py           # Password hashing (bcrypt) & HttpOnly JWT cookie auth
│   ├── utils/dates.py        # Canonical YYYY-MM date normalization & chronological sorting
│   ├── schemas/              # Pydantic request/response models
│   ├── repositories/         # Parameterized PostgreSQL queries (user, financials, analytics, chat, scenarios)
│   ├── services/             # Analytics intelligence, 3-lever scenarios, AI connectors & fallbacks
│   └── routers/              # FastAPI HTTP routers (auth, profiles, financials, analytics, scenarios)
│
├── frontend/
│   └── src/
│       ├── i18n/             # EN (default) & TR translation dictionary
│       ├── context/          # Auth, Theme (Light/Dark), and Language (EN/TR) providers
│       ├── services/         # Cookie-authenticated API client (api.js)
│       ├── utils/            # Currency, percent, and localized YYYY-MM formatters
│       ├── components/       # SidebarLayout, AuthModal, ChatBot, ExpenseBreakdown, ProductMatrix, ManualDataEntry, ScenarioAnalysis
│       └── pages/            # LandingPage, Dashboard (Overview), UploadCenter (Ledger & Import), ScenariosPage, ProfileSettings
│
├── tests/
│   └── test_api.py           # FastAPI integration suite
└── docs/compass/             # Living codebase map & architectural decision log
```

---

## Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 20+**
- **PostgreSQL** running locally (e.g., `insightai_db`)

### 1. Backend
```bash
python3 -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt
```

Create `backend/.env`:
```env
JWT_SECRET=generate_your_random_secret_key
DATABASE_URL=postgresql://localhost/insightai_db
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
# Optional AI providers (deterministic fallbacks work if omitted):
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=google/gemma-4-26b-a4b-it
# GEMINI_API_KEY=your_gemini_api_key
```

Run the API server from the project root:
```bash
PYTHONPATH=. backend/venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Seed Demo Data
```bash
PYTHONPATH=. backend/venv/bin/python backend/seed_db.py
```
- **Demo login:** `demo@insightai.com` / `demo123` (or click **Load Demo Data** inside the app)

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open the local URL printed by Vite (default `http://localhost:5173`).

---

## Tests & Quality Checks

Run the backend integration test suite:
```bash
PYTHONPATH=. backend/venv/bin/python -m pytest -v tests/test_api.py
```

Run frontend lint and production build checks:
```bash
cd frontend
npm run lint
npm run build
```

---

## License

MIT

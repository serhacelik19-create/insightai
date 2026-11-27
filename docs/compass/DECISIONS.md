# Architectural & Technical Decisions

Record key stack, security, schema, and library decisions here so future sessions stay consistent.

## Template
- **Date / Title:** YYYY-MM-DD — Short decision title
- **Choice:** What was chosen
- **Why:** Reasoning and rejected alternatives

## 2026-11-27 — Honest Zero-Fabrication Financial Model
- **Choice:** Missing expense breakdowns remain `0.0` with a computed `uncategorized_expense`, and missing `cost_per_unit` remains `NULL` (`is_costed: false`).
- **Why:** Rejected the previous synthetic 15/30/10/35% expense splits and 40%/ASCII-hash unit cost fabrication because inventing financial numbers breaks SME trust.

## 2026-11-27 — Canonical `YYYY-MM` Period Model & Merge-First Upload
- **Choice:** Normalize English/Turkish period labels to `YYYY-MM` (`backend/utils/dates.py`), sort chronologically, and use 2-step preview + interactive column mapping (`merge` upsert vs `replace`).
- **Why:** Rejected free-text alphabetical sorting (which misordered months) and blind full-table wipes on spreadsheet upload.

## 2026-11-27 — Cookie-Only Auth & Single API Client
- **Choice:** Use `HttpOnly` cookie sessions (`credentials: 'include'`) exclusively via `frontend/src/services/api.js`, removing stale `Bearer` header/`localStorage` token patterns.
- **Why:** Rejected mixed `Bearer` + cookie calls that silently broke `UploadCenter`, `ActionTracker`, and `ChatBot` after `AuthContext` switched to cookie auth.

## 2026-11-27 — Deterministic SME Intelligence & AI Fallbacks
- **Choice:** Compute Cash Runway, Monthly Break-Even Revenue, 3-month projections, sector benchmarks, and all 6 scenario models deterministically in Python (`services/analytics.py`, `services/scenario.py`), with `analysis_cache` auto-invalidation on mutations.
- **Why:** Ensures every core SME workflow and scenario works reliably even when LLM API keys (`OPENROUTER_API_KEY` / `GEMINI_API_KEY`) are unset, without stale 7-day cached insights.

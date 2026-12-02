# Stage 1 — Foundation Decision Record

**Project:** Agentic Placement Intelligence Platform (EdTech)  
**Stage:** Stage 1 — Project Foundation  
**Date:** 2026-12-02  
**Status:** Finalized

---

## 1. Finalized Stage 1 Technical Decisions

### Frontend (`frontend/`)
- **Framework:** Next.js (App Router) with TypeScript (`strict: true`).
- **Styling & UI:** Tailwind CSS + shadcn/ui conventions (light theme only: warm off-white background `#FAF9F6`/`#F8F9FA`, white surfaces `#FFFFFF`, dark charcoal text, restrained blue primary accent, subtle borders, minimal corner rounding).
- **Route Scaffolding:** Separate route groups/areas for `/(auth)` (sign-in/register placeholders), `/student`, `/college`, and `/company`, plus a landing `/` page with navigation and live backend health status indicator.
- **Shared Shell & Primitives:** Reusable responsive `DashboardShell` (desktop sidebar, mobile drawer, compact topbar), plus `LoadingState`, `EmptyState`, and `ErrorState` components.
- **Testing:** Vitest + React Testing Library + ESLint + TypeScript typecheck.

### Backend (`backend/`)
- **Framework:** FastAPI (Python) structured as a modular monolith (`app/main.py`, `core/`, `api/`, `models/`, `schemas/`, `services/`, `repositories/`, `student/`, `college/`, `company/`, `integrations/`, `agents/`, `tasks/`, `utils/`).
- **Validation & Settings:** Pydantic v2 + `pydantic-settings` reading from `.env` with safe defaults for local development.
- **ORM & Database:** SQLAlchemy 2.x + SQLite (`placement_platform.db` locally), with `PRAGMA foreign_keys=ON` enforced on every SQLite connection via SQLAlchemy `connect` event listener.
- **Migrations:** Alembic initialized with an initial baseline migration (`0001_initial_baseline`) and safe, idempotent startup verification.
- **API Conventions:** `/api/v1` prefix, standardized `SuccessResponse` and `ErrorResponse` JSON envelopes, centralized exception handlers, structured JSON/key-value logging with `X-Request-ID` correlation, and `GET /api/v1/health/` checking app + SQLite connectivity.
- **CORS:** Environment-configured allowed origins (`CORS_ORIGINS`), `allow_credentials=True` to support Stage 2 HTTP-only cookie auth.
- **Testing:** Pytest + `httpx` / FastAPI `TestClient` against a temporary file-backed SQLite database (not `:memory:` only).

### Repository & CI
- **Environment Templates:** `backend/.env.example` and `frontend/.env.example` with safe placeholders; `.gitignore` excluding `.env`, `.env.local`, `*.db`, `node_modules/`, `.venv/`, `.next/`.
- **CI Pipeline:** `.github/workflows/ci.yml` running backend lint/tests/migration check and frontend lint/typecheck/tests/build on push and pull requests.

---

## 2. Deferred Decisions (Out of Scope for Stage 1)

| Decision | Target Stage | Owner | Resolution Trigger |
|---|---|---|---|
| Detailed FastAPI HTTP-only cookie auth, Argon2id hashing, CSRF token flow, and RBAC middleware | Stage 2 | Backend / Auth | Start of Stage 2 |
| External OAuth provider credentials (GitHub read-only OAuth, LeetCode/CodeChef connectors) | Stage 3 | Integrations | Start of Stage 3 |
| Specific isolated coding-assessment sandbox runtime/provider (e.g., containerized worker / judge service) | Stage 3 / Stage 6 | Architecture / Assessments | Before implementing coding test runner |
| Gemini API key provisioning, LangGraph workflow graphs, and AI evaluation datasets | Stage 7 | AI Services | Start of Stage 7 |
| Production email provider (SMTP / Resend / SES) for bulk company invitations & notifications | Stage 4 / Stage 9 | Platform / DevOps | Before bulk mailing / production |
| Production fairness model calibration & external DPDP legal compliance review | Stage 8 / Stage 9 | Governance / Legal | Before production release |
| Vercel & Render production secrets, persistent disk mount paths, and encrypted backup schedule | Stage 9 | DevOps | Start of Stage 9 |

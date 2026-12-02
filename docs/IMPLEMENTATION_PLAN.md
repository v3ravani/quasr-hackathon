# Implementation Plan

**Project:** Agentic Placement Intelligence Platform (EdTech)  
**Source of Truth:** `docs/platform/stages.md`  
**Last Updated:** 2026-12-02

---

| Task ID | Stage | Description | Related Documentation | Dependencies | Priority | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|
| `T0-01` | Stage 0 | Inspect repository and review all 25 documentation files | `README.md`, `docs/**/*.md` | None | Critical | All 25 files read and inventoried | Done |
| `T0-02` | Stage 0 | Validate cross-document consistency and create Conflict & Gap Register | `docs/STAGE_0_VALIDATION_REPORT.md` | `T0-01` | Critical | Report created with exact file/section refs | Done |
| `T0-03` | Stage 0 | Fix unambiguous broken links and initialize tracking docs | `README.md`, `docs/IMPLEMENTATION_*.md`, `docs/CHANGELOG.md` | `T0-02` | High | Tracking docs created; links resolve | Done |
| `T0-04` | Stage 0 | Obtain user approval on Conflict & Gap Register and Stage 1 start | `docs/STAGE_0_VALIDATION_REPORT.md` | `T0-03` | Critical | Explicit approval received | Done |
| `T1-01` | Stage 1 | Initialize Next.js + TypeScript + Tailwind + shadcn/ui + Recharts in `frontend/` | `docs/platform/system-architecture.md` | `T0-04` | Critical | Frontend builds and runs locally | Done |
| `T1-02` | Stage 1 | Initialize FastAPI + Pydantic + SQLAlchemy + SQLite + Alembic in `backend/` | `docs/platform/system-architecture.md`, `docs/platform/database-schema.md` | `T0-04` | Critical | Backend runs, `/api/v1/health` responds, migrations run | Done |
| `T1-03` | Stage 1 | Configure `.env.example`, light-theme shell, API client, and GitHub Actions CI | `docs/platform/testing-and-deployment.md` | `T1-01`, `T1-02` | High | CI baseline passes; frontend talks to backend | Done |
| `T2-01` | Stage 2 | Implement auth, Argon2id hashing, session management, RBAC, and tenant isolation | `docs/platform/authentication-and-multi-tenancy.md` | `T1-02`, `S0-003`, `S0-004` | Critical | Cross-tenant isolation tests pass | Done |
| `T3-01` | Stage 3 | Implement Student profile, GitHub/coding integrations, skill verification, mock drives & learning paths | `docs/student/*.md` | `T2-01`, `S0-001`, `S0-006`, `S0-009` | High | Student E2E workflow functional | Pending |
| `T4-01` | Stage 4 | Implement College management, cohort analytics, placement drives, versioned eligibility & industry intelligence | `docs/college/*.md` | `T2-01`, `S0-002`, `S0-007` | High | College E2E workflow functional | Pending |
| `T5-01` | Stage 5 | Implement Company onboarding, job management, candidate discovery & shortlists | `docs/company/*.md` | `T2-01`, `S0-010` | High | Company E2E workflow functional | Pending |
| `T6-01` | Stage 6 | Connect Student, College, and Company recruitment workflows end-to-end | `docs/platform/stages.md` | `T3-01`, `T4-01`, `T5-01` | High | Full hiring lifecycle with TPO human review | Pending |
| `T7-01` | Stage 7 | Integrate 8 LangGraph + Gemini AI agents with structured validation & human review | `docs/platform/ai-agents-and-intelligence.md` | `T6-01`, `S0-005` | High | AI evals pass; human review enforced | Pending |
| `T8-01` | Stage 8 | Execute security, multi-tenancy, E2E Playwright, audit integrity & backup tests | `docs/platform/testing-and-deployment.md` | `T7-01` | Critical | All test suites and security checks pass | Pending |
| `T9-01` | Stage 9 | Deploy frontend (Vercel), backend (Render) with persistent SQLite & monitoring | `docs/platform/testing-and-deployment.md` | `T8-01` | High | Production smoke tests pass | Pending |

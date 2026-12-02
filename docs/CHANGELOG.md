# Changelog

All notable changes to the **Agentic Placement Intelligence Platform** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- **Stage 2 Authentication & Multi-Tenancy**:
  - **Database & Migration**: Added ORM models (`users`, `roles`, `user_roles`, `sessions`, `auth_tokens`, `colleges`, `departments`, `programs`, `batches`, `student_profiles`, `companies`, `company_members`, `audit_logs`) and Alembic migration `85e5a3e44f35_stage2_auth_and_tenancy`.
  - **Auth & Security**: Implemented Argon2id password hashing, HTTP-only cookie sessions, server-validated CSRF protection (`X-CSRF-Token`), login rate limiting, email verification, session rotation (`/auth/refresh`), logout revocation, and password reset (`/auth/forgot-password`, `/auth/reset-password`).
  - **RBAC & Multi-Tenancy**: Implemented 12 canonical roles with aliases, deny-by-default permission checks, and tenant-scoped repository helpers enforcing college, department, batch, company, and student boundaries (`/api/v1/college/*`, `/api/v1/company/*`, `/api/v1/student/profile`).
  - **Frontend Auth**: Added `AuthProvider` (in-memory state, no `localStorage`), CSRF-aware `apiFetch`, `ProtectedRoute`, working `/login` and `/register` forms, and `DashboardShell` logout.
  - **Security Tests**: Added `backend/tests/test_stage2_auth_tenancy.py` and `frontend/tests/auth.test.tsx`.
- **Stage 1 Project Foundation**:
  - **Backend (`backend/`)**: FastAPI modular monolith (`app/main.py`, `core/`, `api/v1/`, `schemas/`, and domain package scaffolds), Pydantic `Settings`, SQLAlchemy + SQLite (`PRAGMA foreign_keys=ON`), Alembic baseline migration (`0001_initial_baseline`), structured JSON logging with `X-Request-ID`, centralized exception handlers, `GET /api/v1/health/`, CORS, `.env.example`, `pyproject.toml`, and Pytest suite (`tests/test_health.py`).
  - **Frontend (`frontend/`)**: Next.js 15 App Router + TypeScript + Tailwind CSS light-theme shell (`DashboardShell`, `LoadingState`, `EmptyState`, `ErrorState`, `Button`, `Card`), typed `api-client.ts`, `BackendHealthPanel`, route scaffolds (`/`, `/login`, `/register`, `/student`, `/college`, `/company`), `.env.example`, ESLint config, and Vitest + React Testing Library suite (`tests/foundation.test.tsx`).
  - **CI & Repo Hygiene**: `.gitignore` and `.github/workflows/ci.yml` baseline checks.
  - **Foundation Decisions**: [docs/STAGE_1_FOUNDATION_DECISIONS.md](STAGE_1_FOUNDATION_DECISIONS.md).
- **Stage 0 Resolutions (`S0-001`–`S0-016`)**:
  - Updated [docs/platform/database-schema.md](platform/database-schema.md) with `consent_records`, `placement_drives`, `drive_eligibility_rules`, `eligibility_appeals`, `achievements`, `professional_links`, `resume_configurations`, `job_versions`, `job_colleges`, `recruitment_stages`, `application_events`, `user_roles` department/batch scoping, `agent_runs`/`recommendations` review metadata, and `audit_logs` `outcome`/`correlation_id` fields.
  - Updated [docs/platform/authentication-and-multi-tenancy.md](platform/authentication-and-multi-tenancy.md), [docs/platform/system-architecture.md](platform/system-architecture.md), and [docs/platform/product-requirements.md](platform/product-requirements.md) to establish FastAPI HTTP-only cookies as the single session authority, canonical RBAC roles, isolated coding sandbox contract, and 3 canonical skill states (`Claimed`, `Verified`, `Expired`).
  - Updated [docs/platform/api-specification.md](platform/api-specification.md), [docs/platform/privacy-security-and-audit.md](platform/privacy-security-and-audit.md), [docs/student/skill-verification.md](student/skill-verification.md), [docs/college/cohort-analytics.md](college/cohort-analytics.md), and [docs/college/placement-management.md](college/placement-management.md) with missing `/api/v1` endpoints, fairness four-fifths monitoring, NAAC/NIRF reporting, drive clash detection, bulk company invitations, and under-18 parental consent rules.
- **Stage 0 Validation Report** ([docs/STAGE_0_VALIDATION_REPORT.md](STAGE_0_VALIDATION_REPORT.md)): Complete inventory of all 25 documentation files, cross-document consistency audit, 16-item Conflict and Gap Register (`S0-001`–`S0-016`), and implementation readiness assessment.
- **Progress Tracking Files**:
  - [docs/IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)
  - [docs/IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
  - [docs/CHANGELOG.md](CHANGELOG.md)
- **Developer Documentation** ([README.md](../README.md)): Added project overview, architecture summary, documentation index, and Stage 1+ setup/run commands for frontend and backend.

### Fixed
- Fixed broken progress-tracking path reference in [docs/platform/stages.md](platform/stages.md) (`docs/stages.md` → `docs/platform/stages.md`).
- Fixed broken cross-reference in [docs/student/skill-verification.md](student/skill-verification.md) (`student-profile.md` → `student-profle.md`, pending approval to rename file).
- Fixed broken cross-reference in [docs/student/learning-and-assessments.md](student/learning-and-assessments.md) (`../platform` placement engine specification → `../college/placement-management.md`).

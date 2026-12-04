# Changelog

All notable changes to the **Agentic Placement Intelligence Platform** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- **Stage 6 End-to-End Recruitment Pipeline**:
  - Added `DriveRound`, `InterviewSlot`, `RecruitmentOffer`, and `PlatformNotification` (`backend/app/models/stage6_recruitment.py`, migration `364c99655e45_stage6_recruitment_pipeline.py`).
  - Implemented `stage6_recruitment_service.py` and `/api/v1/recruitment/*` endpoints enforcing College TPO gates on both student applications and company-proposed offers, interview scheduling/decisions, shortlist-to-drive submission, and student offer response.
  - Enabled `/company/pipeline` and `/company/offers` in `nav-config.ts` and wired Student (`/student/drives`) and College (`/college/drives`) recruitment gates.
- **Stage 7 AI Agent Orchestration & Evaluation**:
  - Implemented `ai_agent_orchestrator.py` and `/api/v1/ai/*` endpoints (Gemini 2.0 Flash JSON mode with deterministic fallback, `sanitize_untrusted_text` prompt-injection defense, `AgentRun` audit persistence, and `/api/v1/ai/evaluate`).
  - Enabled `/company/insights` with JD Skill Extractor, Candidate Match Explanation, Safety Eval Suite runner, and recorded AI runs ledger.
  - Added `backend/tests/test_stage6_7_pipeline_ai.py`.
- **Stage 5 Company Platform & Design System v2 ("Proof weight")**:
  - **Design System v2 (`DESIGN_BRIEF_V2.md`, `MIGRATION_V2.md`, `CRITIQUE_LOG.md`, `tokens.v2.css`, `components/v2/*`)**: Marked `DESIGN_SYSTEM_GUIDELINES.md` as `LEGACY (Stages 1-4 UI)`. Implemented `--v2-*` Chalk/Sheet/Ink/Viridian/Ochre/Stamp/Fog tokens, `CoverageStrip`/`ProofGlyph`, `EvidenceDrawer`, `WorkbenchShell`, and v2 primitives (`V2Button`, `V2Tag`, `V2Banner`, `V2Skeleton`, `V2EmptyState`, `V2Input`, `V2Select`).
  - **Backend (`f37cff8026bb_stage5_company_platform`)**: Extended `Company` and added `CompanyInvitation`, `JobVersion`, `JobCollege`, `Shortlist`, `ShortlistEntry`, `CompanyNotification`, and `SavedDiscoverFilter` (`stage5_company.py`, `stage5_company_service.py`, `api/v1/stage5_company.py`). Added RBAC permissions in `rbac.py` and dev seed script `backend/scripts/seed_dev.py`.
  - **Frontend (`/company/**`)**: Built `company-api.ts` and Stage 5 pages: `/company` (Today), `/company/discover`, `/company/discover/[studentId]`, `/company/shortlists`, `/company/jobs`, `/company/colleges`, `/company/team`, `/company/activity`, and `/company/settings`, plus `frontend/tests/company_v2.test.tsx`.
- **Stage 4 College Platform Backend (`T4-01`)**:
  - **Database & Migration (`3e2a6ca8c176_stage4_college_platform`)**: Added `agent_runs`, `recommendations`, `candidate_access`, `cohort_interventions`, `intervention_participants`, `industry_jd_sources`, `industry_job_descriptions`, `placement_predictions`, `email_templates`, `outreach_campaigns`, `outreach_recipients`, `calendar_events`, and `report_snapshots`, plus `college_id`/`review_status`/`version` on `assessment_questions`.
  - **Services & APIs (`college_service.py`, `college_ai_service.py`, `college.py`, `audit.py`)**: Implemented departments/programs/batches, CSV student import, SQL-backed cohort analytics & heatmaps, four-fifths fairness report, closed-loop interventions, PDF/CSV report exports, calendar clash detection, immutable eligibility rule preview & versioning, appeal review, mock-drive question generation + approval, bulk outreach deduplication, recruiter access grants, industry skill-gap profiler, predictive baseline analytics, AI approval queue, and `GET /api/v1/audit/logs`.
  - **Tests**: Added `backend/tests/test_stage4_college_platform.py`.
- **Stage 4 College Dashboard UI/UX & Frontend Workspaces**:
  - Created `frontend/services/college-api.ts` and `frontend/components/college/college-shell.tsx` with 13-item RBAC-protected institutional navigation, global search, and AI Insights sidebar card.
  - Redesigned `/college` (`frontend/app/college/page.tsx`) and implemented all 12 module workspaces: `/college/students`, `/college/analytics`, `/college/reports`, `/college/intelligence`, `/college/predictions`, `/college/mock-drives`, `/college/outreach`, `/college/drives`, `/college/eligibility`, `/college/recruiters`, `/college/ai-queue`, and `/college/audit`.
  - Added `frontend/tests/college.test.tsx`.
- **Stage 4 College Platform Planning Deliverables (Pending Approval — No Stage 4 Code Implemented)**:
  - Created [college-platform-workflows.md](college/college-platform-workflows.md), [predictive-placement-analytics.md](college/predictive-placement-analytics.md), [mock-drive-management.md](college/mock-drive-management.md), [company-outreach.md](college/company-outreach.md), [eligibility-management.md](college/eligibility-management.md), [recruiter-candidate-discovery.md](college/recruiter-candidate-discovery.md), [ai-approval-and-governance.md](college/ai-approval-and-governance.md), and [college-dashboard-ui-specification.md](college/college-dashboard-ui-specification.md).
  - Extended [cohort-analytics.md](college/cohort-analytics.md), [industry-intelligence.md](college/industry-intelligence.md), [placement-management.md](college/placement-management.md), [database-schema.md](platform/database-schema.md) (Section 20), and [api-specification.md](platform/api-specification.md) (Section 6) with Stage 4 workflows, tables, and endpoints.
- **Student Dashboard Enterprise UI/UX Redesign & Real-Data Intelligence**:
  - Enriched `GET /api/v1/student/overview` (`backend/app/services/student_profile_service.py`) with real composite `readiness` (weighted `skills_match_pct`, `profile_complete_pct`, `assessments_pct`, `eligibility_label`), dynamic `skill_gaps`, `learning.activities` + `progress_pct`, `assessment_summary` (`aptitude`, `coding`, `interview`, and `trend`), and real `notifications` from `AuditLog`/`SyncLog`.
  - Enhanced `GET /api/v1/student/skills` (`backend/app/api/v1/student.py`) with `confidence_score`, `evidence_source`, `supporting_reference`, and `missing_or_insufficient_evidence`.
  - Expanded `seed_stage3_catalog` (`backend/app/services/student_seed.py`) with 3 verified sample companies/jobs (`CloudScale Systems`, `FinPulse Technologies`, `DataPulse AI`) and 2 published campus drives.
  - Redesigned `DashboardShell` (`frontend/components/shared/dashboard-shell.tsx`), `StudentShell` (`frontend/components/student/student-shell.tsx`), `ProgressRing` (`frontend/components/ui/progress-ring.tsx`), `StudentOverviewPage` (`frontend/app/student/page.tsx`), and `StudentSkillsPage` (`frontend/app/student/skills/page.tsx`) with icon navigation, global search, real notifications popover, circular SVG progress rings, skill-gap progress bars, and Recharts assessment trend chart.
- **OnlineCompiler.io Judge0-Compatible Sandbox Support**:
  - Updated `backend/app/services/assessment_service.py` to support Judge0-compatible endpoints including `https://api.onlinecompiler.io/api/judge0` (`?base64_encoded=false&wait=true`, `X-Auth-Token` + `Authorization` headers, `raise_for_status()`, and `stdout`/`stderr`/`time` output).
  - Updated `backend/.env.example` with `JUDGE0_API_URL=https://api.onlinecompiler.io/api/judge0`.
- **Prototype Demo Credentials & One-Click Dashboard Login**:
  - Added idempotent development seeding (`backend/app/services/demo_seed.py`) hooked into FastAPI startup (`backend/app/main.py` in `development` mode) creating 3 active accounts (`student.demo@techu.edu`, `college.demo@techu.edu`, `company.demo@cloudscale.io`, password `DemoPassword123!`) plus starter student profile/project/verified skill and Stage 3 catalog.
  - Added one-click demo login buttons for Student (`/student`), College / T&P (`/college`), and Company (`/company`) on `/login` (`frontend/app/(auth)/login/page.tsx`) and `/` (`frontend/app/page.tsx`, `frontend/components/shared/demo-login-button.tsx`).
- **Stage 3 Student Platform (`T3-01`–`T3-04`)**:
  - **Database & Migration (`428b1c97154c_stage3_student_platform`)**: Added Stage 3 ORM models (`academic_records`, `skills`, `student_skills`, `projects`, `certificates`, `experiences`, `achievements`, `professional_links`, `coding_profiles`, `resume_configurations`, `consent_records`, `platform_accounts`, `imported_records`, `sync_logs`, `skill_evidence`, `verification_records`, `learning_paths`, `learning_activities`, `assessments`, `assessment_questions`, `assessment_attempts`, `assessment_responses`, `jobs`, `placement_drives`, `drive_eligibility_rules`, `drive_applications`, `eligibility_appeals`) and deterministic catalog seeding (`app/services/student_seed.py`).
  - **Backend APIs & Services**: Implemented full Student Platform REST endpoints in `app/api/v1/student.py` and `app/api/v1/integrations.py`, including 10-section student profile CRUD & completeness calculation, Fernet-encrypted token storage (`app/core/security.py`), GitHub read-only OAuth + LeetCode/HackerRank/Codeforces/CodeChef/GFG connectors (`app/integrations/connectors.py`), evidence-gated skill verification (`Claimed`, `Verified`, `Expired`) & expiry refresh (`app/services/student_profile_service.py`), PyMuPDF PDF resume generator + template configuration, target company skill matching, 3-round mock placement drives (30 randomized aptitude MCQs, 2x10 coding with isolated Judge0 boundary, structured interview), personal learning paths with project-evidence feedback loop, published campus drives + deterministic eligibility + appeals, and DPDP privacy/consent controls with under-18 guardian consent checks (`app/services/assessment_service.py`).
  - **Frontend Student Dashboard**: Built `StudentShell` (`frontend/components/student/student-shell.tsx`), typed API service (`frontend/services/student-api.ts`), and all 10 functional pages: `/student`, `/student/profile`, `/student/skills`, `/student/integrations`, `/student/resume`, `/student/companies`, `/student/mock-drives`, `/student/learning`, `/student/drives`, and `/student/privacy`.
  - **Tests**: Added `backend/tests/test_stage3_student_platform.py` and `frontend/tests/student.test.tsx`.
- **UI/UX Design System & Route Polish (`T2-02`)**:
  - Created [docs/design/UI_UX_DESIGN_BRIEF.md](design/UI_UX_DESIGN_BRIEF.md) and [docs/design/DESIGN_SYSTEM_GUIDELINES.md](design/DESIGN_SYSTEM_GUIDELINES.md) synthesizing the Student, College, Company, and Executive reference designs into a cohesive light-theme enterprise design system.
  - Added centralized CSS variables in `frontend/styles/globals.css` and Tailwind token mappings in `frontend/tailwind.config.ts`.
  - Added reusable UI primitives (`Badge`, `Input`, `Select`, `CardDescription`, `PageHeader`, `MetricSummaryCard`, `SuccessBanner`) and polished `DashboardShell`, `/`, `/login`, `/register`, `/student`, `/college`, and `/company`.
  - Added Stage 3 Student Platform implementation breakdown in [docs/IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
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
- **GitHub Multi-Repo Sync & Automated Project Verification**:
  - Fixed `UNIQUE constraint failed: student_skills.student_id, student_skills.skill_id` in `GitHubConnector.sync()` (`backend/app/integrations/connectors.py`) when multiple public repositories share the same primary language or topics, added topic extraction, and triggered initial sync automatically on OAuth callback.
  - Added `GET /api/v1/integrations/accounts/{account_id}/records` (`backend/app/api/v1/integrations.py`) and updated `/student/integrations` (`frontend/app/student/integrations/page.tsx`) to display imported GitHub repositories and sync history automatically.
  - Upgraded `evaluate_skill_verification` (`backend/app/services/student_profile_service.py`) to analyze matching synced GitHub repositories and detailed student projects when verifying submitted skill claims.
- Fixed broken progress-tracking path reference in [docs/platform/stages.md](platform/stages.md) (`docs/stages.md` → `docs/platform/stages.md`).
- Fixed broken cross-reference in [docs/student/skill-verification.md](student/skill-verification.md) (`student-profile.md` → `student-profle.md`, pending approval to rename file).
- Fixed broken cross-reference in [docs/student/learning-and-assessments.md](student/learning-and-assessments.md) (`../platform` placement engine specification → `../college/placement-management.md`).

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
| `T2-02` | Stage 2+ | Establish UI/UX design system (`UI_UX_DESIGN_BRIEF.md`, `DESIGN_SYSTEM_GUIDELINES.md`), tokens, shared components, and polish existing routes | `docs/design/UI_UX_DESIGN_BRIEF.md`, `docs/design/DESIGN_SYSTEM_GUIDELINES.md` | `T2-01` | High | Tokens, components, and all 6 routes validated visually and by tests/build | Done |
| `T3-01` | Stage 3 | Student Profile & Resume Generator (`/student/profile`, academic records, projects, experiences, certificates, achievements, links, PDF export) | `docs/student/student-profle.md`, `docs/platform/database-schema.md` | `T2-02` | High | Profile sections persist; completeness & PDF resume work | Done |
| `T3-02` | Stage 3 | Platform Integrations (GitHub read-only OAuth, LeetCode/CodeChef/Codeforces connectors, sync status, disconnect) | `docs/student/platform-integrations.md` | `T3-01` | High | Read-only import, duplicate prevention, and disconnect work | Done |
| `T3-03` | Stage 3 | Skill Verification Engine (`Claimed`, `Verified`, `Expired`, `skill_evidence`, `verification_records`, expiry & review requests) | `docs/student/skill-verification.md` | `T3-01`, `T3-02` | High | Skills never marked verified without evidence; history preserved | Done |
| `T3-04` | Stage 3 | Learning Paths, Mock Drives (30 aptitude + 2x10 coding + tech + interview) & Privacy/Consent controls | `docs/student/learning-and-assessments.md`, `docs/platform/privacy-security-and-audit.md` | `T3-03` | High | Assessments, gap paths, consent toggles, and data export work | Done |
| `T4-01` | Stage 4 | Implement College management, cohort analytics, placement drives, versioned eligibility & industry intelligence | `docs/college/*.md` | `T2-01`, `S0-002`, `S0-007` | High | College E2E workflow functional | Pending |
| `T5-01` | Stage 5 | Implement Company onboarding, job management, candidate discovery & shortlists | `docs/company/*.md` | `T2-01`, `S0-010` | High | Company E2E workflow functional | Pending |
| `T6-01` | Stage 6 | Connect Student, College, and Company recruitment workflows end-to-end | `docs/platform/stages.md` | `T3-01`, `T4-01`, `T5-01` | High | Full hiring lifecycle with TPO human review | Pending |
| `T7-01` | Stage 7 | Integrate 8 LangGraph + Gemini AI agents with structured validation & human review | `docs/platform/ai-agents-and-intelligence.md` | `T6-01`, `S0-005` | High | AI evals pass; human review enforced | Pending |
| `T8-01` | Stage 8 | Execute security, multi-tenancy, E2E Playwright, audit integrity & backup tests | `docs/platform/testing-and-deployment.md` | `T7-01` | Critical | All test suites and security checks pass | Pending |
| `T9-01` | Stage 9 | Deploy frontend (Vercel), backend (Render) with persistent SQLite & monitoring | `docs/platform/testing-and-deployment.md` | `T8-01` | High | Production smoke tests pass | Pending |

---

## Stage 3 Implementation Breakdown (Student Platform — Ready Upon Approval)

### 1. Required Pages & Features
- `/student` (Overview: profile completeness vs placement readiness, verified skills summary, learning progress, upcoming drives)
- `/student/profile` (10-section structured profile: Personal, Academic, Skills, Projects, Experiences, Certificates, Achievements, Coding Profiles, Professional Links, On-demand PDF Resume)
- `/student/accounts` (GitHub read-only OAuth + LeetCode, CodeChef, Codeforces, HackerRank, GeeksforGeeks connectors, sync status, disconnect)
- `/student/skills` (Searchable skill table with `Claimed`, `Verified`, `Expired` states, evidence drawer, verification history, review request)
- `/student/learning` (Target role/company skill-gap comparison + personalized learning path milestones)
- `/student/assessments` (Mock placement drive: 30 aptitude + 2 coding problems of 10 marks each + technical/interview rounds, attempt history, score breakdown)
- `/student/drives` & `/student/applications` (Drive discovery, eligibility reason codes, appeals, application status timeline)
- `/student/privacy` (Granular `consent_records` toggles, under-18 guardian consent status, data export, deletion request)

### 2. Reusable Components (Following `DESIGN_SYSTEM_GUIDELINES.md`)
- `DashboardShell`, `PageHeader`, `MetricSummaryCard`, `Badge`, `Input`, `Select`, `Button`, `Card`, `LoadingState`, `EmptyState`, `ErrorState`, `SuccessBanner`
- Stage 3 additions: `DataTable`, `SkillStatusBadge`, `EvidenceDrawer`, `SectionEditCard`, `ProgressBar`

### 3. API & Backend Dependencies
- **Database Migration (`0003_stage3_student_platform`):** `academic_records`, `skills`, `student_skills`, `projects`, `certificates`, `experiences`, `achievements`, `professional_links`, `resume_configurations`, `consent_records`, `platform_accounts`, `imported_records`, `sync_logs`, `skill_evidence`, `verification_records`, `learning_paths`, `learning_activities`, `assessments`, `assessment_questions`, `assessment_attempts`, `assessment_responses`, `files`.
- **Backend Endpoints (`/api/v1/student/*` & `/api/v1/integrations/*` & `/api/v1/files/*`):** Profile CRUD, resume generation, platform OAuth/sync/disconnect, skill evidence/history/review, learning paths, assessments, consents/export.
- **Outstanding Stage 2 / External Dependencies:** GitHub OAuth app credentials (for live repo import), encrypted token storage key, isolated coding-assessment sandbox runtime (`S0-009` — deferred provider choice), and dev-safe student profile auto-provisioning on email verification or college import.

### 4. Implementation Sequence & Acceptance Criteria
1. **Sequence:** Schema & Migration (`0003`) -> Student Profile & File Upload APIs -> Platform Integrations -> Skill Verification Engine -> Learning & Mock Assessments -> Privacy & Consent -> Student Frontend Pages -> Pytest + Vitest + E2E verification.
2. **Acceptance Criteria:** Matches `docs/platform/stages.md` Stage 3 criteria (profiles persist, GitHub read-only & revocable, skills never verified without evidence, mock drive baseline 30+2x10 works, students only access own private data).

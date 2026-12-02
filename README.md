# Agentic Placement Intelligence Platform

An AI-powered, multi-tenant EdTech placement intelligence platform connecting **Students**, **Colleges (T&P Departments)**, and **Companies (Recruiters)** through three role-specific dashboards backed by one shared FastAPI backend and SQLite database.

> **Current Project Stage:** Stage 2 — Authentication & Multi-Tenancy (Complete).  
> Both `frontend/` (Next.js + TypeScript + Tailwind CSS) and `backend/` (FastAPI + SQLAlchemy + SQLite + Alembic + Argon2id HTTP-only cookie auth & tenant isolation) are implemented and verified. See [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) and [`docs/platform/authentication-and-multi-tenancy.md`](docs/platform/authentication-and-multi-tenancy.md).

---

## Overview

Traditional campus placements rely on static PDF resumes, manual spreadsheet eligibility filters, and disconnected tools. This platform provides:

- **Evidence-Based Student Competency Profiles:** Dynamic profiles populated from GitHub (read-only OAuth), coding platforms (LeetCode, CodeChef, Codeforces, HackerRank, GeeksforGeeks), projects, internships, and certificates, with `Claimed`, `Verified`, and `Expired` skill states and one-click PDF resume generation.
- **AI-Curated Skill-Gap Bridging & Mock Drives:** Personalized learning paths and simulated placement drives (30 aptitude questions, 2 coding problems of 10 marks each, technical and interview rounds).
- **Automated College Placement & Cohort Intelligence:** Tenant-isolated college management, cohort skill heatmaps, versioned eligibility rules with reason codes, Industry Skill-Gap Profiler (ESCO/O*NET/NSQF), and Predictive Placement Analytics.
- **Explainable Company Recruitment:** Job opening management, authorized candidate discovery with explainable match reasons, shortlisting, interviews, and offer/joining tracking.
- **Governance & Human-in-the-Loop:** LangGraph + Gemini AI agents assist with analysis and drafting, while human approval (TPO/recruiter) is enforced for candidacy-affecting decisions, backed by append-only audit logs and DPDP-aligned consent controls.

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts |
| **Backend** | Python, FastAPI, Pydantic, SQLAlchemy, Alembic |
| **Database** | SQLite (with `PRAGMA foreign_keys=ON` and application-enforced tenant isolation) |
| **AI & Agents** | LangGraph, Gemini API |
| **Document Processing** | PyMuPDF, OCR |
| **Testing** | Pytest (backend), Vitest + React Testing Library (frontend), Playwright (E2E) |
| **Deployment & CI/CD** | Vercel (frontend), Render (backend + persistent SQLite disk), GitHub Actions |

---

## Planned Repository Structure (Stage 1+)

```text
quasr-hackathon/
├── frontend/                 # Next.js + TypeScript + Tailwind + shadcn/ui
│   ├── app/                  # (auth)/, student/, college/, company/, api/
│   ├── components/           # ui/, shared/, student/, college/, company/
│   ├── lib/, hooks/, services/, types/, styles/
│   ├── .env.example
│   └── package.json
├── backend/                  # FastAPI modular monolith
│   ├── app/                  # main.py, core/, api/, models/, schemas/, services/,
│   │                         # repositories/, student/, college/, company/,
│   │                         # integrations/, agents/, tasks/, utils/
│   ├── migrations/           # Alembic migrations
│   ├── tests/                # unit/, integration/, api/, security/, ai/, e2e/
│   ├── .env.example
│   └── requirements.txt
└── docs/                     # Architecture, PRD, schemas, API specs, module docs
```

---

## Getting Started (Developer Setup)

### Prerequisites

- **Node.js** 20+ and **npm** (or **pnpm**)
- **Python** 3.11+
- **Git**
- A **Gemini API key** (`GEMINI_API_KEY`) for Stage 7 AI workflows

### 1. Clone the Repository

```bash
git clone https://github.com/v3ravani/quasr-hackathon.git
cd quasr-hackathon
```

### 2. Backend Setup (FastAPI + SQLite)

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and set DATABASE_URL, GEMINI_API_KEY, AUTH_SECRET, FRONTEND_URL, BACKEND_URL

# Run database migrations
alembic upgrade head

# Start the FastAPI development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Backend API base URL: `http://localhost:8000/api/v1`
- OpenAPI / Swagger docs: `http://localhost:8000/docs`

### 3. Frontend Setup (Next.js)

```bash
cd frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local
# Edit .env.local to point to the backend API (e.g., NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1)

# Start the Next.js development server
npm run dev
```

- Frontend URL: `http://localhost:3000`

### 4. Running Tests (Stage 1+ / Stage 8)

```bash
# Backend tests (from backend/)
pytest

# Frontend unit/component tests (from frontend/)
npm test

# End-to-end browser tests (from frontend/)
npx playwright test
```

---

## Documentation Index

### Project Tracking & Validation
- [Stage 0 Validation Report](docs/STAGE_0_VALIDATION_REPORT.md)
- [Stage 1 Foundation Decisions](docs/STAGE_1_FOUNDATION_DECISIONS.md)
- [UI/UX Design Brief](docs/design/UI_UX_DESIGN_BRIEF.md)
- [Design System Guidelines](docs/design/DESIGN_SYSTEM_GUIDELINES.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [Changelog](docs/CHANGELOG.md)

### Platform Specifications (`docs/platform/`)
- [Product Requirements](docs/platform/product-requirements.md)
- [System Architecture](docs/platform/system-architecture.md)
- [Database Schema](docs/platform/database-schema.md)
- [API Specification](docs/platform/api-specification.md)
- [Authentication & Multi-Tenancy](docs/platform/authentication-and-multi-tenancy.md)
- [AI Agents & Intelligence](docs/platform/ai-agents-and-intelligence.md)
- [Privacy, Security & Audit](docs/platform/privacy-security-and-audit.md)
- [Testing & Deployment](docs/platform/testing-and-deployment.md)
- [Implementation Stages](docs/platform/stages.md)

### Student Module (`docs/student/`)
- [Student Dashboard](docs/student/student-dashboard.md)
- [Student Profile](docs/student/student-profle.md)
- [Skill Verification](docs/student/skill-verification.md)
- [Platform Integrations](docs/student/platform-integrations.md)
- [Learning & Assessments](docs/student/learning-and-assessments.md)

### College Module (`docs/college/`)
- [College Dashboard](docs/college/college-dashboard.md)
- [College Management](docs/college/college-management.md)
- [Cohort Analytics](docs/college/cohort-analytics.md)
- [Placement Management](docs/college/placement-management.md)
- [Industry Intelligence](docs/college/industry-intelligence.md)

### Company Module (`docs/company/`)
- [Company Dashboard](docs/company/company-dashboard.md)
- [Company Onboarding](docs/company/company-onboarding.md)
- [Job & Role Management](docs/company/job-and-role-management.md)
- [Candidate Discovery](docs/company/candidate-discovery.md)
- [Recruitment Workflow](docs/company/recruitment-workflow.md)

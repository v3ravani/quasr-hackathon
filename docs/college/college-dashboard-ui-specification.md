# College Dashboard — UI/UX & Wireframe Specification

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Design System:** Light-theme enterprise SaaS following `docs/design/DESIGN_SYSTEM_GUIDELINES.md` and the Student Dashboard visual standard (`DashboardShell`, `PageHeader`, `MetricSummaryCard`, `Badge`, `ProgressRing`, Recharts visualizations, accessible tables).  
**Constraint:** Planning specification only — do **not** implement UI routes until Stage 4 is approved.

---

## 1. Navigation & Role-Aware Information Architecture

| Section | Route | Allowed Roles | Primary Purpose |
|---|---|---|---|
| **College Overview** | `/college` | All college roles | Institutional KPIs, readiness, active drives, alerts |
| **Cohort Skill Dashboard** | `/college/analytics` | `college_admin`, `tpo`, `faculty`, `college_viewer` | Dept/batch skill coverage, claimed vs verified, heatmaps |
| **Institutional Reports** | `/college/reports` | `college_admin`, `tpo`, `college_viewer` | NAAC/NIRF, placement, before/after intervention PDF/CSV exports |
| **Student Interventions** | `/college/interventions` | `college_admin`, `tpo`, `faculty` | Create/track cohort training initiatives & before/after impact |
| **Industry Intelligence** | `/college/intelligence` | `college_admin`, `tpo`, `faculty` | JD demand trends, emerging skills, gap recommendations |
| **Predictive Analytics** | `/college/predictions` | `college_admin`, `tpo` | Batch forecast, confidence/insufficient-data state, support queue |
| **Mock Drive Mgmt** | `/college/mock-drives` | `tpo`, `placement_coordinator` | Configure institutional mock drives & view round-wise scores |
| **Question Bank** | `/college/question-bank` | `tpo`, `placement_coordinator`, `faculty` | Aptitude/coding/interview banks + AI question approval |
| **Company Outreach** | `/college/outreach` | `tpo`, `placement_coordinator` | Company directory filters, email templates, bulk campaigns |
| **Placement Calendar** | `/college/calendar` | `tpo`, `placement_coordinator`, `faculty` | Unified calendar, slot proposals, clash detection |
| **Drive Management** | `/college/drives` | `tpo`, `placement_coordinator` | Create/publish drives, applications, shortlists, offers |
| **Eligibility Rules** | `/college/eligibility` | `tpo` | Versioned rule builder, cohort preview, student appeals |
| **Recruiter Discovery** | `/college/recruiters` | `tpo`, `college_admin` | Grant/revoke `candidate_access` & audit recruiter searches |
| **AI Approval Centre** | `/college/ai-queue` | `tpo`, `college_admin` | Unified review queue for all pending AI recommendations |
| **Audit & Settings** | `/college/audit` | `college_admin`, `tpo` | Dept/batch/staff setup & immutable audit activity log |

---

## 2. Page-Level Wireframe & Component Specifications

### 2.1 College Overview (`/college`)
- **Layout:** Topbar (global student/drive search, pending approvals bell, staff role badge) → 4 KPI cards (`Managed Students`, `Verified Skill Coverage %`, `Active Drives`, `Pending Reviews/Appeals`) → 2-column middle row (`Cohort Readiness & Skill Verification Donut/Bar` + `Upcoming Calendar & Deadlines`) → Bottom row (`Institutional Alerts & AI Queue Shortcuts` + `Recent Drive Outcomes`).
- **States:** `LoadingState` skeleton, `ErrorState` with retry, `EmptyState` for newly onboarded colleges prompting Department/Batch & CSV import.

### 2.2 Cohort Skill Dashboard (`/college/analytics`) & Interventions (`/college/interventions`)
- **Filters:** Department, Program, Batch, Graduation Year, Date Range.
- **Visualizations:**
  - Stacked bar chart: `Verified` vs `Claimed` vs `Expired` per skill category.
  - Skill weakness heatmap (Batch/Department × Top Required Skills).
  - Before/After intervention comparison bar chart.
- **Actions:** Click any weak skill cell (e.g., SQL 60% gap) → inspect affected student list → click **Create Improvement Initiative** → assign to batch/students → track participation & generate subsequent comparison report.

### 2.3 Industry Intelligence (`/college/intelligence`) & Predictive Analytics (`/college/predictions`)
- **Industry Intelligence:** Source coverage banner (source count, last collected date), Demand vs Verified Cohort Coverage horizontal bar chart, emerging skill cards with **Approve Training Initiative** / **Dismiss** buttons.
- **Predictive Analytics:** Explicit **Forecast vs Confirmed Outcomes** split header; `Insufficient Data (<20 outcomes)` alert banner when applicable; feature attribution bars per student in the **Officer Support Queue** (never auto-labeling without approval).

### 2.4 Outreach (`/college/outreach`), Calendar (`/college/calendar`), Drives (`/college/drives`) & Eligibility (`/college/eligibility`)
- **Outreach:** Filterable company table → Template picker with variable preview → Duplicate/invalid email summary → **Confirm & Send** → Delivery/bounce/reply status table.
- **Calendar:** Month/Week timeline with color-coded `confirmed` vs `proposed` events + clash warning banner on overlap.
- **Eligibility Rules:** Version selector (`v1`, `v2` immutable), rule builder (`CGPA`, `backlogs`, `dept`, `verified_skills`), **Preview Cohort Impact** modal, **Publish New Version**, and **Appeals Review Drawer**.

### 2.5 AI Approval Centre (`/college/ai-queue`) & Audit Log (`/college/audit`)
- **AI Approval Centre:** Filter by `agent_type` (`industry_gap`, `predictive_analytics`, `interview_questions`, `schedule_proposal`), inspect `sources[]`, `confidence_score`, and `limitations`, then **Approve**, **Edit**, or **Reject** with mandatory audit notes.
- **Audit Log:** Read-only paginated table (`timestamp`, `actor`, `action`, `entity_type`, `outcome`, `correlation_id`) scoped to `college_id`.

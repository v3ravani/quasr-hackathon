# College Platform — Complete Operational Workflows

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Scope:** Institutional Management, Cohort Intelligence, Outreach, Placement Drives & AI Governance  
**Tenant Boundary:** Every workflow is strictly scoped to `college_id` (and `department_id` / `batch_id` where staff roles are restricted) via FastAPI session cookies and `app/repositories/tenant_repository.py`.

---

## 1. End-to-End Institutional Placement Lifecycle

```mermaid
flowchart TD
    W1["1. College Onboarding & Config"] --> W2["2. Dept, Program, Batch & Student Import"]
    W2 --> W3["3. Student Profile & Verified Skill Aggregation"]
    W3 --> W4["4. Cohort Skill Analysis & Reporting"]
    W4 --> W5["5. Industry Skill-Gap Intelligence"]
    W4 --> W6["6. Predictive Placement Analytics"]
    W5 --> W7["7. Mock Drive & Question Bank Mgmt"]
    W6 --> W7
    W2 --> W8["8. Company Outreach & Bulk Invitations"]
    W8 --> W9["9. Company Responses & Slot Proposals"]
    W9 --> W10["10. Drive Creation, Clash Check & Calendar"]
    W10 --> W11["11. Versioned Eligibility Evaluation & Appeals"]
    W11 --> W12["12. Shortlisting & Recruiter Discovery"]
    W12 --> W13["13. Interviews, Offers & Outcomes"]
    W13 --> W14["14. Institutional Reports (NAAC/NIRF/PDF/CSV)"]
    W5 --> W15["15. AI Approval Centre & Audit Trail"]
    W6 --> W15
    W7 --> W15
    W9 --> W15
```

---

## 2. Detailed 15-Workflow Specification Matrix

| # | Workflow | Responsible Role(s) | Trigger | Inputs | Deterministic / AI Processing | Outputs & State Changes | Next Action |
|---|---|---|---|---|---|---|---|
| **1** | **College Onboarding & Config** | `college_admin` | Initial admin registration + email verification | Institution metadata, official domain, admin user | Verify email token; activate `colleges.status` (`verification_pending` → `active`); seed canonical roles | Active college tenant + `audit_logs` entry | Create departments, programs, batches |
| **2** | **Dept, Program, Batch & Student Mgmt** | `college_admin`, `tpo` | Admin UI action or CSV upload | Dept/program/batch forms; CSV (`name, email, roll_no, dept_code, batch`) | Validate duplicates (`uq_student_college_number`, unique email); create `users` (`pending_verification`), `user_roles` (`student`), `student_profiles` | Persisted academic hierarchy + student accounts + import summary | Students complete profiles; staff assigned scopes |
| **3** | **Student Profile & Verified Skill Aggregation** | `student` (owner), `tpo`/`faculty` (read) | Student updates profile, syncs GitHub, or submits evidence | `student_profiles`, `student_skills`, `skill_evidence`, `verification_records` | Aggregate only within caller's `college_id`/`department_id`/`batch_id`; separate `verified`, `claimed`, `expired` counts | Live cohort skill & completeness readiness view | Feed Cohort Analytics & Eligibility |
| **4** | **Cohort Skill Analysis & Reporting** | `tpo`, `faculty`, `college_viewer` | Dashboard load or report generation | Filters (`dept_id`, `batch_id`, `graduation_year`, `date_range`) | SQL aggregation over `student_skills`, `assessment_attempts`, `learning_paths`; compute heatmaps & before/after deltas | Cohort KPIs, weakness heatmap, `cohort_interventions`, `report_snapshots` | Create training intervention or export PDF/CSV |
| **5** | **Industry Skill-Gap Intelligence** | `tpo`, `faculty` (review) | Scheduled refresh or officer click | Approved JDs (`job_openings` + `industry_jd_sources`) | AI extracts & normalizes skills to taxonomy; deterministic frequency vs verified cohort coverage gap calculation | `agent_runs` + `recommendations` (`pending_review`) | Officer approves/dismisses training initiative |
| **6** | **Predictive Placement Analytics** | `tpo`, `college_admin` | Batch forecast request or weekly job | Verified skills, academics, mock scores, learning progress, historical outcomes | Validate minimum data threshold; compute transparent baseline features + risk factors; queue interventions | `placement_predictions` + `recommendations` (`pending_review`) | Officer reviews evidence and assigns mentor/training |
| **7** | **Mock Drive & Assessment Mgmt** | `tpo`, `placement_coordinator` | Officer configures test or requests AI interview questions | Role, target skills, bank filters, duration, marks | Reuse Stage 3 `assessments` & `assessment_questions`; AI-generated questions enter `draft` (`pending_approval`) | Versioned question bank + scheduled mock assessments | Assign to batch; analyze round-wise weak topics |
| **8** | **Company Outreach & Bulk Invitations** | `tpo`, `placement_coordinator` | Officer launches outreach campaign | Selected companies, `email_templates`, variables | Deduplicate contacts, validate emails, rate-limit queue, send via configured Email Provider | `outreach_campaigns` + `outreach_recipients` (`queued`→`sent`/`bounced`) | Track responses and convert interest to drives |
| **9** | **Company Responses & Comm Tracking** | `tpo`, `placement_coordinator` | Webhook delivery/reply event or officer-logged email | Provider webhook or pasted company availability email | Update recipient delivery/reply status; AI optionally extracts proposed dates/slots with uncertainty flags | Updated engagement status + `calendar_events` (`proposed`) | Officer reviews slot proposal against calendar |
| **10** | **Placement Drive Creation & Scheduling** | `tpo` | Officer creates drive or approves proposed slot | Company, `job_id`, `drive_date`, `application_deadline`, room/staff | Deterministic clash detection (`calendar_events` overlap check); link optional `job_openings` | `placement_drives` (`draft`→`published`), `calendar_events` (`confirmed`) | Configure versioned eligibility rules |
| **11** | **Student Eligibility Evaluation & Appeals** | `tpo` (rules/review), `student` (appeal) | Drive publish, rule update, or student appeal | `drive_eligibility_rules` (`rule_version`), student academics & verified skills | Deterministic rule engine evaluates cohort; records `rule_version` + reason codes; processes appeals | `eligibility_status` + `eligibility_appeals` (`pending`→`approved`/`rejected`) | Eligible students apply; TPO coordinates shortlist |
| **12** | **Shortlisting & Recruiter Discovery** | `tpo` (approver), `recruiter` (consumer) | Recruiter search or drive application close | Search criteria, `candidate_access` grants, `profile_visibility`, `consent_records` | Filter strictly by approved access + consent; distinguish `verified` vs `claimed` skills; audit every view | `candidate_access` + `shortlists` + `audit_logs` | Schedule interviews and assessment rounds |
| **13** | **Interviews, Offers & Outcomes** | `tpo`, `recruiter`, `hiring_manager` | Shortlist advancement | `applications`, `recruitment_stages`, `interviews`, `offers` | Track stage transitions (`applied`→`shortlisted`→`interview`→`offered`→`accepted`/`declined`) | Confirmed placement outcomes + `application_events` | Feed historical analytics & NAAC/NIRF reports |
| **14** | **Performance Monitoring & Institutional Reports** | `college_admin`, `tpo`, `college_viewer` | Report request or scheduled snapshot | Date range, cohort filters, report type (`skill_gap`, `placement`, `naac_nirf`, `fairness`) | Deterministic SQL aggregation; four-fifths fairness check; render CSV/PDF export | Immutable `report_snapshots` + downloadable PDF/CSV | Institutional review & accreditation submission |
| **15** | **AI Recommendations, Approval & Audit** | `tpo`, `college_admin` | Any Stage 4 AI agent output requiring review | `agent_runs`, `recommendations` | Officer inspects sources, confidence, and limitations; approves, edits, or rejects; only approved actions execute | `review_status` (`approved`/`edited`/`rejected`) + `audit_logs` | Closed-loop execution & outcome tracking |

---

## 3. Cross-Module Data Flow

```mermaid
flowchart LR
    S["Student Platform (Stage 3)<br/>Profiles, Verified Skills, Mock Scores, Consents"] -->|Read-only scoped aggregation| CA["Cohort Analytics & Interventions"]
    S -->|Academic + Verified Skills| EL["Versioned Eligibility Engine"]
    S -->|Consent + profile_visibility| RD["Recruiter Discovery & Shortlists"]
    C["Company Platform (Stage 5)<br/>Verified Companies, Job Openings"] -->|Approved job_openings| II["Industry Skill-Gap Profiler"]
    C -->|Drive link + Outreach| PM["Placement Drives & Calendar"]
    AI["AI Governance Layer<br/>LangGraph + Gemini + Review Queue"] -->|Pending Approval| II
    AI -->|Pending Approval| PA["Predictive Analytics"]
    AI -->|Pending Approval| QB["Interview Question Gen"]
    AI -->|Pending Approval| PM
```

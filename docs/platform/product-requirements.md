# Product Requirements Document

## 1. Product Overview

The Agentic Placement Intelligence Platform is an AI-powered placement management and intelligence system connecting students, colleges, and companies through a unified platform.

It aims to improve placement preparation, student skill verification, institutional placement management, and company recruitment through structured data, evidence-based intelligence, and controlled AI automation.

The platform consists of exactly three dashboards:

1. Student Dashboard
2. College Dashboard
3. Company Dashboard

All three dashboards use a shared backend, database, authentication system, and intelligence layer.

## 2. Problem Statement

Traditional placement processes are fragmented across spreadsheets, resumes, coding platforms, emails, and disconnected college systems.

This creates several problems:

- Student profiles are incomplete or outdated.
- Skills are often self-reported without supporting evidence.
- Colleges struggle to identify skill gaps across student cohorts.
- Placement preparation is not sufficiently personalized.
- Recruiters spend significant time manually filtering candidates.
- Eligibility decisions may lack clear explanations.
- Recruitment coordination requires repetitive manual work.
- Placement data is difficult to consolidate and analyze.

The platform addresses these challenges through a unified, evidence-based placement intelligence system.

## 3. Product Objectives

### Student Objectives

- Maintain one structured and reusable student profile.
- Import relevant information from coding platforms.
- Upload certificates and other supporting evidence.
- Distinguish claimed skills from verified skills.
- Identify skill gaps against target job roles.
- Receive personalized learning recommendations.
- Practice through placement-oriented mock assessments.
- Discover relevant opportunities and understand eligibility.

### College Objectives

- Manage students, departments, batches, and placement activities.
- Understand cohort-level skill distribution.
- Identify gaps between student capabilities and industry requirements.
- Generate placement readiness insights.
- Manage company drives and eligibility rules.
- Coordinate recruitment activities.
- Generate placement and accreditation reports.

### Company Objectives

- Create job openings and define role requirements.
- Discover suitable candidates.
- Review verified skills and supporting evidence.
- Understand candidate-job relevance.
- Manage assessments and interviews.
- Track selection, offers, and joining outcomes.

## 4. Target Users

### Students

Students who want to build a credible technical profile, improve employability, and participate in campus recruitment.

### College Placement Teams

Training and placement officers, placement coordinators, department heads, and authorized faculty members.

### Company Users

Recruiters, hiring managers, interviewers, and company administrators.

Each user must receive access based on their role and organizational permissions.

## 5. Platform Modules

### A. Student Platform

| Module | Responsibility |
|---|---|
| Student Profile | Structured academic and professional profile |
| Platform Integrations | GitHub, LeetCode, CodeChef, and other supported platforms |
| Skill Verification | Evidence-based skill status |
| Learning and Assessments | Skill-gap learning paths and mock drives |
| Student Dashboard | Unified student workspace |

### B. College Platform

| Module | Responsibility |
|---|---|
| College Management | Institution, departments, batches, students, and staff |
| Cohort Analytics | Skill distribution and placement readiness |
| Placement Management | Drives, eligibility, applications, and offers |
| Industry Intelligence | Industry skill gaps and placement predictions |
| College Dashboard | Central placement management workspace |

### C. Company Platform

| Module | Responsibility |
|---|---|
| Company Onboarding | Company profile and recruiter management |
| Job and Role Management | Job openings and role requirements |
| Candidate Discovery | Candidate search and matching |
| Recruitment Workflow | Assessments, interviews, offers, and joining |
| Company Dashboard | Central recruitment workspace |

## 6. Core Product Workflows

### Workflow 1: Student Profile Creation

1. Student registers.
2. Student completes basic academic information.
3. Student connects supported coding platforms.
4. Platform imports available information.
5. Student uploads certificates and supporting documents.
6. Student reviews and corrects imported information.
7. Structured profile is generated.
8. Resume can be generated from the profile.

The platform must not require students to upload an existing resume as the primary source of profile information.

### Workflow 2: Skill Verification

1. Student adds or imports a skill.
2. Platform associates available evidence.
3. Verification rules evaluate the evidence.
4. System assigns an appropriate status.
5. Student can inspect the status and supporting information.
6. Authorized reviewers can review cases requiring manual verification.

Skill states:

- Claimed
- Verified
- Expired

(`Observed` and `Evidence-linked` represent intermediate evidence/processing states in the ingestion and verification pipeline, not canonical skill statuses.)

AI may assist evaluation but cannot independently declare a skill verified without the required verification process.

### Workflow 3: Personalized Learning

1. Student selects a target company or job role.
2. Platform compares the student's profile with role requirements.
3. Missing or weak skills are identified.
4. A personalized learning path is generated.
5. Student completes recommended activities.
6. Assessments and submitted evidence update progress.
7. Readiness indicators are recalculated.

### Workflow 4: College Placement Management

1. College administrator configures the institution.
2. Students and academic records are added.
3. College reviews cohort analytics.
4. Industry intelligence identifies skill gaps.
5. Placement team creates a recruitment drive.
6. Eligibility rules are configured and versioned.
7. Eligible students are identified.
8. Students receive drive notifications.
9. Recruitment progress is tracked.
10. Placement outcomes are recorded.

### Workflow 5: Company Recruitment

1. Company registers and completes onboarding.
2. Recruiter creates a job opening.
3. Job requirements are defined.
4. Participating colleges or authorized student pools are selected.
5. Recruiter discovers relevant candidates.
6. Candidates are shortlisted.
7. Assessments and interviews are conducted.
8. Selection decisions are recorded.
9. Offers are released.
10. Joining outcomes are tracked.

## 7. AI and Agentic Capabilities

The platform should use specialized AI agents for well-defined tasks.

### Student Intelligence

- Profile information extraction.
- Skill-gap analysis.
- Learning path generation.
- Assessment feedback.
- Job-role recommendations.

### College Intelligence

- Industry Skill-Gap Profiler Agent.
- Predictive Placement Analytics Agent.
- Cohort skill analysis.
- Training recommendations.
- Placement readiness insights.

### Company Intelligence

- Job description analysis.
- Skill requirement extraction.
- Candidate-job matching.
- Candidate relevance explanations.
- Recruitment insights.

### Agentic Automation

Agents may perform approved repetitive tasks such as:

- Generating reports.
- Preparing training recommendations.
- Drafting recruitment communications.
- Summarizing candidate information.
- Identifying students who meet configured criteria.

Any action affecting student eligibility, selection, rejection, or other significant placement outcomes must follow defined authorization and human-review requirements.

## 8. Multi-Tenancy

Each college must operate as a separate tenant.

Requirements:

- Separate college data boundaries.
- College-specific users and roles.
- College-specific student records.
- Controlled company access to participating colleges.
- Institution-level reporting.
- Backend-enforced tenant validation.

The initial implementation uses SQLite. Tenant isolation must be enforced through application-level authorization, scoped database queries, and automated tests.

Companies must also have organization-level data isolation.

## 9. Privacy and Consent

- Students control applicable profile-sharing permissions.
- Platform integrations use limited permissions.
- GitHub access must be read-only.
- Students can disconnect integrations.
- Recruiters only access authorized profile information.
- Colleges only access records belonging to their institution.
- Sensitive information must not be exposed through search or analytics.
- Important access and modification events must be auditable.

The system should follow applicable data protection requirements, including India's Digital Personal Data Protection Act.

## 10. Non-Functional Requirements

### Performance

- Common dashboard operations should respond quickly.
- Search and filtering should remain usable with growing datasets.
- Long-running AI and document-processing tasks should execute asynchronously where needed.

### Reliability

- Prevent duplicate records during imports.
- Handle integration failures safely.
- Preserve important historical records.
- Use database transactions for related updates.

### Security

- Secure authentication.
- Role-based authorization.
- Tenant-level data isolation.
- Input validation.
- Protected file access.
- Secure handling of API credentials.
- Audit logging.

### Maintainability

- Modular backend architecture.
- Reusable frontend components.
- Clear API contracts.
- Centralized configuration.
- Automated tests.
- Documented database models.

### Usability

- Consistent experience across all three dashboards.
- Responsive layouts.
- Accessible controls.
- Clear error and success messages.
- Simple navigation and understandable workflows.

## 11. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Charts | Recharts |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| ORM | SQLAlchemy |
| Database | SQLite |
| AI Agent Framework | LangGraph |
| LLM | Gemini API |
| Document Processing | PyMuPDF, OCR |
| Authentication | FastAPI authentication (HTTP-only cookies) |
| Deployment | Vercel, Render |
| CI/CD | GitHub Actions |

The architecture should keep database access behind SQLAlchemy to make future database migration easier.

## 12. UI and Design Direction

The platform must use a consistent, professional light theme across all three dashboards.

### Visual Standards

- White and warm-neutral backgrounds.
- Dark readable typography.
- Restrained accent colours.
- Consistent spacing and typography.
- Clear information hierarchy.
- Practical data visualizations.
- Responsive layouts.

### Design Principles

- Prioritize functionality over decoration.
- Use tables for structured information.
- Use charts only when they provide meaningful insight.
- Avoid unnecessary nested cards.
- Keep forms simple and organized.
- Provide useful empty, loading, and error states.

### Avoid

- Excessive gradients.
- Glassmorphism.
- Unnecessary animations.
- Too many colours.
- Excessive badges and pills.
- Generic AI-generated dashboard layouts.

The three dashboards should feel like parts of one product, not three unrelated applications.

## 13. Scope and Boundaries

### Included in Initial Product

- Three role-specific dashboards.
- Student profile creation.
- Supported platform integrations.
- Certificate uploads.
- Skill verification workflow.
- Resume generation.
- Learning paths and mock assessments.
- College management.
- Cohort analytics.
- Placement drive management.
- Industry intelligence.
- Company onboarding.
- Job management.
- Candidate discovery.
- Recruitment workflow.
- AI-assisted intelligence and automation.
- Consent, access control, and audit history.

### Not Assumed for Initial Release

- Native Android or iOS applications.
- Unrestricted access to private coding platform data.
- Automated final hiring decisions.
- Unreviewed AI-based student rejection.
- Guaranteed placement predictions.
- Unverified claims of skill proficiency.
- Fully automated external recruitment actions without authorization.

## 14. Success Metrics

### Student Metrics

- Profile completion rate.
- Percentage of profiles with verified skills.
- Number of completed learning activities.
- Mock assessment participation.
- Improvement in assessment performance.
- Student engagement with relevant opportunities.

### College Metrics

- Student profile completion.
- Verified skill coverage.
- Cohort skill-gap reduction.
- Drive participation.
- Placement conversion rate.
- Time required to coordinate drives.

### Company Metrics

- Time to discover relevant candidates.
- Candidate shortlist conversion.
- Assessment completion rate.
- Interview progression rate.
- Offer acceptance rate.
- Joining rate.

Metrics must be calculated using actual recorded data. Predictions must be clearly distinguished from confirmed outcomes.

## 15. Acceptance Criteria

The initial product is considered complete when:

1. All three dashboards are functional.
2. Students can create and maintain structured profiles.
3. Supported integrations can import available platform information safely.
4. Skills have distinct claimed, verified, and expired states.
5. Students can access personalized learning and mock assessments.
6. Colleges can manage students and placement activities.
7. Cohort analytics provide meaningful skill insights.
8. Industry intelligence can identify skill gaps.
9. Companies can create job openings and discover authorized candidates.
10. Recruitment workflows support assessments, interviews, offers, and joining.
11. AI outputs are explainable and subject to appropriate review.
12. College and company data boundaries are enforced.
13. Student consent and privacy controls are functional.
14. Important actions are recorded in an audit history.
15. The platform follows consistent light-theme UI standards.
# Implementation Stages

## 1. Purpose

Build the Agentic Placement Intelligence Platform in controlled, testable stages.

The platform consists of three dashboards:

1. Student.
2. College.
3. Company.

Development must prioritize a working end-to-end product over disconnected features or unfinished UI screens.

Each stage must be completed, tested, and reviewed before moving to the next.

## 2. Development Principles

- Follow the approved documentation.
- Use SQLite with SQLAlchemy.
- Build one shared backend.
- Maintain three separate dashboard experiences.
- Implement authentication and tenant isolation early.
- Keep business logic separate from API routes.
- Use real data and functional workflows.
- Do not use mock data as a substitute for implemented features.
- Integrate AI only after the underlying data and business logic work.
- Maintain a clean, light, professional UI following `docs/design/DESIGN_SYSTEM_GUIDELINES.md`.
- Do not introduce features outside the documented scope without approval.
- Update implementation status after every stage.

## 3. Stage Overview

| Stage | Name | Primary Outcome |
|---|---|---|
| 0 | Documentation and Planning | Consistent implementation specification |
| 1 | Project Foundation | Working frontend, backend and SQLite |
| 2 | Authentication and Multi-Tenancy | Secure user and organization access |
| 3 | Student Platform | Functional student dashboard |
| 4 | College Platform | Functional college dashboard |
| 5 | Company Platform | Functional company dashboard |
| 6 | Recruitment Integration | Complete cross-platform hiring workflow |
| 7 | AI Intelligence | Integrated agentic capabilities |
| 8 | Security and Quality | Tested, secure platform |
| 9 | Deployment and Release | Production-ready deployment |

---

## Stage 0: Documentation and Planning

**Objective:** Ensure all requirements are clear and consistent before implementation.

### Tasks

- Review all documentation files.
- Identify conflicting requirements.
- Verify database entities and relationships.
- Verify API route consistency.
- Identify missing workflows.
- Confirm dashboard responsibilities.
- Finalize the implementation architecture.
- Define shared UI components.
- Establish coding conventions.

### Deliverables

- Approved documentation.
- Final database schema.
- API implementation plan.
- Repository structure.
- Development conventions.

### Completion Criteria

- No major documentation conflicts.
- Every major feature has a defined owner.
- Database and API designs support all three dashboards.
- Implementation dependencies are understood.

## Stage 1: Project Foundation

**Objective:** Establish the complete development environment.

### Tasks

**Frontend**
- Initialize Next.js with TypeScript.
- Configure Tailwind CSS and shadcn/ui.
- Establish the light design system.
- Create shared layout and navigation components.
- Configure frontend API communication.

**Backend**
- Initialize FastAPI.
- Configure Pydantic.
- Configure SQLAlchemy.
- Establish modular backend structure.
- Configure SQLite.
- Implement database connection management.
- Configure migrations.

**Shared Infrastructure**
- Environment configuration.
- Error handling.
- Structured logging.
- API response conventions.
- Health-check endpoint.
- GitHub Actions baseline.

### Deliverables

- Running frontend.
- Running backend.
- Working SQLite connection.
- Initial database migrations.
- Shared design system.
- Basic CI pipeline.

### Completion Criteria

- Frontend and backend run independently.
- Frontend successfully communicates with backend.
- Database migrations execute successfully.
- Health checks work.
- CI checks pass.

## Stage 2: Authentication and Multi-Tenancy

**Objective:** Establish secure access before building business features.

### Tasks

- Implement user registration and login.
- Implement session management.
- Implement password hashing.
- Implement email verification.
- Implement role-based authorization.
- Implement college membership.
- Implement company membership.
- Implement student-college association.
- Implement tenant resolution.
- Enforce tenant-scoped database queries.
- Add protected frontend routes.
- Add organization invitation workflows.

### Deliverables

- Working authentication.
- Student, college and company account types.
- Organization membership management.
- Role-based permissions.
- Tenant isolation.

### Completion Criteria

- Users can authenticate.
- Dashboard access follows account type and role.
- College tenants cannot access each other's records.
- Company tenants cannot access each other's records.
- Cross-tenant security tests pass.

## Stage 3: Student Platform

**Objective:** Deliver a usable student dashboard with a complete profile and evidence workflow.

### Tasks

**Student Profile**
- Personal information.
- Academic information.
- Skills.
- Projects.
- Internships.
- Certifications.
- Achievements.
- Coding platform profiles.
- Profile completeness.

**Platform Integrations**
- GitHub connection and import.
- LeetCode integration where supported.
- CodeChef integration where supported.
- Other coding platform connectors where supported.
- Manual profile entry when automated access is unavailable.
- Sync status and disconnection.

**Skill Verification**
- Claimed skill status.
- Verified skill status.
- Expired skill status.
- Evidence submission.
- Verification workflow.
- Verification history.

**Learning and Assessments**
- Skill-gap interface.
- Learning paths.
- Learning progress.
- Mock placement assessments.
- Assessment history.
- Performance summaries.

**Student Dashboard**
- Profile overview.
- Skill overview.
- Learning progress.
- Placement opportunities.
- Eligibility explanations.
- Notifications.
- Privacy and consent settings.

### Mock Drive Baseline

The initial mock placement drive should support:

- Aptitude: 30 questions.
- Machine test: 2 coding questions.
- Each coding question: 10 marks.
- Configurable technical and interview stages.

### Deliverables

A student can create and maintain a profile, connect supported platforms, submit evidence, view skill status, prepare through learning paths and assessments, and access placement information.

### Completion Criteria

- Student profile persists correctly.
- External integrations work where supported.
- Uploaded documents are securely handled.
- Verification workflows are functional.
- Learning and assessment workflows work.
- Students only access their own private information.

## Stage 4: College Platform

**Objective:** Deliver institutional management and placement intelligence.

### Tasks

**College Management**
- College onboarding.
- Department management.
- Program management.
- Batch management.
- Student records.
- Bulk student import.
- Staff and role management.

**Cohort Analytics**
- Student distribution.
- Verified skill distribution.
- Claimed skill distribution.
- Skill-gap reports.
- Assessment performance.
- Learning progress.
- Placement readiness indicators.

**Placement Management**
- Placement drives.
- Eligibility rule configuration.
- Versioned eligibility rules.
- Eligibility evaluation.
- Reason codes.
- Student applications.
- Recruitment stages.
- Interview coordination.
- Offer tracking.
- Bulk communication.

**Industry Intelligence**
- Job description analysis.
- Industry skill-demand analysis.
- Taxonomy mapping.
- Cohort skill-gap analysis.
- Training recommendations.
- Placement trend analysis.

### Deliverables

A college administrator or TPO can manage students, understand cohort capabilities, configure placement drives, evaluate eligibility, coordinate recruitment and generate institutional reports.

### Completion Criteria

- College data is tenant-isolated.
- Student management works.
- Cohort analytics use actual database records.
- Eligibility rules are explainable and versioned.
- Placement workflows work.
- Reports reflect actual institutional data.

## Stage 5: Company Platform

**Objective:** Deliver recruiter onboarding, job management and candidate discovery.

### Tasks

**Company Onboarding**
- Company registration.
- Company profile.
- Verification.
- Recruiter invitations.
- Team roles.

**Job Management**
- Job creation.
- Job descriptions.
- Required and preferred skills.
- Academic requirements.
- Experience requirements.
- College selection.
- Job publishing.
- Job versioning.

**Candidate Discovery**
- Authorized candidate search.
- Academic filters.
- Skill filters.
- Project and experience filters.
- Candidate profiles.
- Match explanations.
- Shortlists.

**Company Dashboard**
- Recruitment overview.
- Job management.
- Candidate discovery.
- Recruitment activity.
- Team management.
- Notifications.

### Deliverables

Recruiters can create jobs, define requirements, discover authorized candidates, understand candidate relevance and manage shortlists.

### Completion Criteria

- Company accounts and memberships work.
- Job lifecycle works.
- Candidate discovery uses authorized records.
- Match explanations are available.
- Company data remains isolated.

## Stage 6: Recruitment Integration

**Objective:** Connect student, college and company workflows into one complete placement process.

### Tasks

- Connect published jobs with college placement opportunities.
- Implement college-company recruitment associations.
- Implement student applications.
- Evaluate eligibility using approved rules.
- Generate explainable eligibility results.
- Implement TPO review and approval.
- Share authorized candidate profiles.
- Manage shortlists.
- Coordinate assessments.
- Manage interviews.
- Record selection decisions.
- Manage offers and joining status.
- Send relevant notifications.
- Maintain recruitment timelines and audit history.

### Deliverables

A complete recruitment workflow connecting all three dashboards.

### Completion Criteria

A company can publish an opportunity, a college can coordinate it, students can view and apply, eligibility can be evaluated transparently, recruiters can review authorized candidates, and recruitment outcomes can be recorded.

Candidacy-affecting actions must follow the required human approval workflow.

## Stage 7: AI Intelligence

**Objective:** Integrate specialized AI agents into functional platform workflows.

AI must be integrated after the required data sources and deterministic business logic are available.

### Tasks

**Student Agents**
- Profile extraction.
- Skill-gap analysis.
- Personalized learning paths.
- Assessment feedback.

**College Agents**
- Industry Skill-Gap Profiler.
- Predictive Placement Analytics.
- Cohort training recommendations.
- Placement insights.

**Company Agents**
- Job Description Analysis.
- Candidate Matching.
- Recruitment summaries.

**Shared AI Infrastructure**
- LangGraph workflows.
- Gemini API integration.
- Structured output validation.
- Prompt versioning.
- Agent execution records.
- Error handling.
- Retry management.
- Evaluation datasets.
- Human review workflows.

### Deliverables

Working AI agents that operate on authorized platform data and provide useful, explainable outputs.

### Completion Criteria

- Every agent has a defined purpose.
- Outputs are validated.
- Recommendations are evidence-based.
- AI respects tenant boundaries.
- AI respects consent.
- Predictions include limitations.
- Important decisions require human approval.
- AI does not independently verify skills or make final hiring decisions.

## Stage 8: Security and Quality

**Objective:** Validate the complete platform before production release.

### Tasks

- Complete backend testing.
- Complete frontend testing.
- Run end-to-end workflows.
- Run cross-tenant security tests.
- Test role-based permissions.
- Test file upload security.
- Test integration permissions.
- Evaluate AI outputs.
- Test prompt injection resistance.
- Verify audit integrity.
- Test data export and deletion.
- Test database backup and restoration.
- Test responsive layouts.
- Resolve critical defects.

### Deliverables

- Test reports.
- Security review.
- AI evaluation report.
- Verified backup and recovery procedure.
- Resolved critical defects.

### Completion Criteria

- Critical workflows pass.
- No known critical security vulnerabilities remain.
- Tenant isolation tests pass.
- AI evaluation meets defined quality requirements.
- Backup restoration succeeds.
- All three dashboards work responsively.

## Stage 9: Deployment and Release

**Objective:** Deploy the platform and verify production operation.

### Tasks

- Configure production environment variables.
- Configure Vercel frontend deployment.
- Configure Render backend deployment.
- Configure persistent SQLite storage.
- Configure uploaded file storage.
- Configure production CORS and HTTPS.
- Configure backups.
- Configure monitoring.
- Configure logging.
- Run database migrations.
- Deploy frontend and backend.
- Perform production smoke tests.
- Verify rollback procedure.

### Deliverables

- Deployed frontend.
- Deployed backend.
- Persistent database.
- Production configuration.
- Monitoring and backup setup.
- Release documentation.

### Completion Criteria

- All three dashboards are accessible.
- Authentication works in production.
- Database persistence is verified.
- Critical workflows pass smoke tests.
- Monitoring and backups are active.
- Rollback procedure is documented.

---

## 4. Implementation Rules

### 4.1 Stage Completion

A stage is complete only when:

- All planned tasks are implemented.
- Relevant tests pass.
- Documentation is updated.
- No critical known defects remain.
- Changes are reviewed.
- Acceptance criteria are satisfied.

Do not mark a stage complete because the UI exists.

### 4.2 Development Workflow

For each implementation task:

1. Read the relevant documentation.
2. Inspect the existing codebase.
3. Identify dependencies and affected modules.
4. Plan the smallest complete implementation.
5. Implement the functionality.
6. Run relevant tests.
7. Review for regressions and security issues.
8. Update documentation and status.
9. Commit changes when the task is verified.

### 4.3 AI Coding Agent Instructions

Antigravity and Claude must:

- Read relevant documentation before implementation.
- Inspect existing code before changing it.
- Avoid duplicating existing functionality.
- Follow the approved architecture.
- Never replace real functionality with mock implementations.
- Never silently change technology choices.
- Never weaken authentication or tenant isolation to make tests pass.
- Avoid unnecessary refactoring.
- Run tests before reporting completion.
- Clearly report incomplete work and known limitations.

### 4.4 Scope Control

Do not begin advanced AI functionality before the underlying workflows work.

Do not build three independent backends.

Do not introduce unnecessary microservices.

Do not create duplicate student, job, or recruitment records when existing entities can be reused.

Do not implement UI-only features without connecting them to real backend operations.

## 5. Progress Tracking

Maintain the following files:

```text
docs/
├── platform/
│   └── stages.md
├── IMPLEMENTATION_STATUS.md
├── IMPLEMENTATION_PLAN.md
└── CHANGELOG.md
```

### IMPLEMENTATION_STATUS.md

Track:

- Current stage.
- Completed stages.
- In-progress tasks.
- Pending tasks.
- Blockers.
- Test status.
- Known limitations.

### IMPLEMENTATION_PLAN.md

Track individual implementation tasks with:

- Task ID.
- Description.
- Related documentation.
- Dependencies.
- Priority.
- Acceptance criteria.
- Status.

### CHANGELOG.md

Record meaningful changes:

- Features added.
- Bugs fixed.
- Architecture changes.
- Database changes.
- API changes.
- Security improvements.

## 6. Final Product Completion Criteria

The platform is considered complete when:

1. All three dashboards are functional.
2. Authentication and tenant isolation work.
3. Student profiles support structured information and evidence.
4. Supported external integrations work.
5. Skill verification workflows are operational.
6. Learning paths and mock assessments work.
7. College cohort analytics use real data.
8. Placement drives and eligibility rules work.
9. Companies can manage jobs and discover authorized candidates.
10. Recruitment workflows connect all three dashboards.
11. AI agents provide validated and explainable intelligence.
12. Human approval is enforced for important placement decisions.
13. Privacy, security, and audit requirements are implemented.
14. Automated tests cover critical workflows.
15. Production deployment is stable and backed up.
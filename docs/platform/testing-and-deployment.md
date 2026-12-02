# Testing and Deployment

## 1. Purpose

This document defines the testing strategy, quality standards, deployment process, and production requirements for the Agentic Placement Intelligence Platform.

The objective is to ensure that all three dashboards, backend services, AI workflows, integrations, and database operations work reliably and securely.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js + TypeScript |
| UI | Tailwind CSS + shadcn/ui |
| Charts | Recharts |
| Backend | Python + FastAPI |
| Validation | Pydantic |
| ORM | SQLAlchemy |
| Database | SQLite |
| AI orchestration | LangGraph |
| LLM | Gemini API |
| Document processing | PyMuPDF + OCR |
| Frontend testing | Vitest + React Testing Library |
| Backend testing | Pytest |
| Browser testing | Playwright |
| CI/CD | GitHub Actions |
| Frontend deployment | Vercel |
| Backend deployment | Render |

SQLite is the initial database choice. All database access must go through SQLAlchemy to keep future database migration manageable.

## 3. Testing Strategy

Testing must cover individual components, complete workflows, security boundaries, and deployment readiness.

### Testing Levels

1. Unit testing.
2. API testing.
3. Integration testing.
4. Frontend component testing.
5. End-to-end testing.
6. Security testing.
7. AI evaluation.
8. Performance testing.

Tests must use controlled test data and must never depend on production student records.

## 4. Backend Testing

Use Pytest for backend tests.

### Areas to Test

**Authentication**
- Registration.
- Login and logout.
- Email verification.
- Password reset.
- Session expiration.
- Suspended account access.

**Student**
- Profile creation and updates.
- Profile completeness.
- Certificate upload.
- Integration connection and disconnection.
- Skill status changes.
- Learning path generation.
- Assessment submission.

**College**
- College onboarding.
- Student import.
- Department and batch management.
- Cohort analytics.
- Placement drive creation.
- Eligibility evaluation.
- Rule versioning.
- Recruitment management.
- Report generation.

**Company**
- Company onboarding.
- Job creation and publishing.
- Job requirement extraction.
- Candidate discovery.
- Shortlisting.
- Assessment and interview workflows.
- Offer management.

**Shared Services**
- Database constraints.
- File authorization.
- Notifications.
- Audit logging.
- AI execution management.
- Data export and deletion.

## 5. Frontend Testing

Use Vitest and React Testing Library.

Test:

- Component rendering.
- Form validation.
- Navigation.
- Loading states.
- Empty states.
- Error states.
- API response handling.
- Role-based navigation.
- Responsive layouts.
- Dashboard-specific permissions.

Important user workflows must be tested through actual interactions rather than only checking whether components render.

## 6. End-to-End Testing

Use Playwright to test complete workflows.

### Student Workflow

1. Register and verify account.
2. Complete student profile.
3. Connect an external platform.
4. Import permitted profile information.
5. Upload a certificate.
6. Review extracted information.
7. Submit evidence for verification.
8. View skill gaps.
9. Generate a learning path.
10. Complete a mock assessment.
11. View placement opportunities.
12. Check eligibility reasons.

### College Workflow

1. Register a college.
2. Configure departments and batches.
3. Invite college staff.
4. Import students.
5. View cohort analytics.
6. Generate industry skill-gap analysis.
7. Review placement insights.
8. Create a placement drive.
9. Configure eligibility rules.
10. Review eligible students.
11. Manage recruitment stages.
12. Generate placement reports.

### Company Workflow

1. Register a company.
2. Verify company information.
3. Invite recruiters.
4. Create a job opening.
5. Analyze job requirements.
6. Select participating colleges.
7. Discover authorized candidates.
8. Review candidate match explanations.
9. Create a shortlist.
10. Conduct assessments and interviews.
11. Record selection decisions.
12. Manage offers.

## 7. Multi-Tenancy Testing

Tenant isolation is a critical testing requirement.

Create test data for at least:

- College A.
- College B.
- Company A.
- Company B.
- Students belonging to both colleges.
- Users with different roles.

Verify that:

- College A cannot access College B's students.
- College B cannot access College A's placement records.
- Company A cannot access Company B's jobs or recruitment data.
- Company users cannot access unrestricted college records.
- Students cannot access other students' private data.
- Changing a resource ID does not bypass authorization.
- Background jobs enforce tenant restrictions.
- AI agents cannot retrieve data outside their authorized scope.
- File URLs cannot bypass access checks.

These tests must cover read, create, update, delete, search, export, and background-processing operations.

## 8. AI Testing and Evaluation

AI-generated outputs must be evaluated independently from ordinary application logic.

### Agent Tests

Test every specialized agent:

- Profile Extraction Agent.
- Skill Gap Analysis Agent.
- Learning Path Agent.
- Assessment Feedback Agent.
- Industry Skill-Gap Profiler Agent.
- Predictive Placement Analytics Agent.
- Job Description Analysis Agent.
- Candidate Matching Agent.

### Evaluation Criteria

- Output structure validity.
- Factual correctness.
- Evidence grounding.
- Relevance.
- Explanation quality.
- Missing information handling.
- Consistency.
- Latency.
- API failure handling.
- Tenant isolation.
- Prompt injection resistance.

### Evaluation Dataset

Maintain a small, controlled evaluation dataset containing representative examples.

Include:

- Complete and incomplete student profiles.
- Different job descriptions.
- Verified and claimed skills.
- Missing evidence.
- Different academic cohorts.
- Insufficient historical placement data.
- Ambiguous documents.

Do not use real personal information in evaluation fixtures unless explicitly authorized and appropriately protected.

### AI Quality Rules

- Invalid JSON must be rejected or safely repaired and revalidated.
- Unsupported claims must not be stored as confirmed facts.
- Missing evidence must be reported.
- Predictions must include limitations.
- AI must not independently verify skills or decide final candidate selection.
- Changes to prompts or models must trigger relevant regression evaluations.

## 9. Security Testing

Test the following:

- Authentication bypass attempts.
- Broken access control.
- Cross-tenant data exposure.
- SQL injection.
- Cross-site scripting.
- CSRF where applicable.
- Unsafe file uploads.
- Path traversal.
- Token exposure.
- Insecure API responses.
- Rate-limit enforcement.
- Unauthorized data exports.
- Prompt injection.
- Unauthorized AI tool execution.

Run dependency vulnerability checks regularly.

## 10. Database Testing

SQLite must be tested using the same database configuration intended for deployment wherever possible.

Verify:

- Foreign key enforcement.
- Unique constraints.
- Required fields.
- Transaction rollback.
- Concurrent access behavior.
- Database migrations.
- Backup and restoration.
- Data consistency.
- Tenant-scoped relationships.

Enable SQLite foreign key enforcement for every database connection.

Use transactions for operations that modify multiple related records.

Do not use an in-memory SQLite database as the only test environment. Include tests against a temporary file-backed database.

## 11. Test Data and Fixtures

Maintain separate test data for each user type.

Example structure:

```text
tests/
├── fixtures/
│   ├── students/
│   ├── colleges/
│   ├── companies/
│   ├── jobs/
│   └── documents/
├── unit/
├── integration/
├── api/
├── security/
├── ai/
└── e2e/
```

Requirements:

- Use synthetic student and company records.
- Avoid production credentials.
- Avoid real access tokens.
- Reset test data between isolated test runs.
- Make test results reproducible.
- Keep fixtures independent of production databases.

## 12. Code Quality Standards

### Backend

- Follow consistent Python formatting.
- Use type hints.
- Keep API routes thin.
- Put business logic in service modules.
- Validate inputs and outputs.
- Avoid duplicated business rules.
- Handle exceptions consistently.
- Use structured logging.

### Frontend

- Use TypeScript.
- Prefer reusable components.
- Keep components focused.
- Separate API logic from presentation.
- Handle loading, empty, success, and error states.
- Avoid unnecessary global state.
- Maintain accessibility.

### General

- Avoid hardcoded secrets.
- Avoid unused dependencies.
- Avoid unnecessary abstractions.
- Document important architectural decisions.
- Keep database migrations version-controlled.
- Do not leave debug code or temporary test bypasses.

## 13. UI Quality and Responsiveness

All three dashboards must follow a consistent design system.

### Visual Direction

- Light theme by default.
- White and warm-neutral surfaces.
- Dark, readable typography.
- Restrained accent colours.
- Clear spacing and alignment.
- Consistent typography.
- Functional tables and forms.
- Simple, purposeful charts.

### Avoid

- Excessive gradients.
- Glassmorphism.
- Unnecessary animations.
- Excessive cards.
- Decorative badges and pills.
- Oversized headings.
- Random colour combinations.
- Unexplained AI-generated scores.
- Generic AI-generated dashboard layouts.

### Responsive Requirements

Test:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Data-heavy college and company views should prioritize desktop usability while remaining functional on smaller screens.

## 14. Environment Configuration

Maintain separate configurations for development, testing, and production.

Example:

```text
frontend/
  .env.local
  .env.example

backend/
  .env
  .env.example
```

Required configuration may include:

```env
DATABASE_URL=sqlite:///./placement_platform.db
GEMINI_API_KEY=
AUTH_SECRET=
FRONTEND_URL=
BACKEND_URL=
```

These are examples, not production secrets.

Rules:

- Never commit `.env` files.
- Commit sanitized `.env.example` files.
- Keep API keys in deployment environment variables.
- Validate required configuration during application startup.
- Use separate credentials for development and production.

## 15. Deployment Architecture

### Frontend

Deploy the Next.js application using Vercel.

Responsibilities:

- Serve the three dashboards.
- Handle frontend routing.
- Communicate with FastAPI.
- Manage frontend environment configuration.

### Backend

Deploy FastAPI using Render.

Responsibilities:

- Authentication and authorization.
- API endpoints.
- Database operations.
- Background processing.
- AI workflows.
- External integrations.
- File management.

### Database

Use SQLite on persistent storage.

Important deployment requirements:

- Store the database outside temporary application directories.
- Configure a persistent disk.
- Use a stable database path.
- Configure regular backups.
- Test restoration.
- Monitor database size and write activity.

SQLite is suitable for the initial controlled deployment, but its write-concurrency limitations must be monitored. Do not assume it will support unrestricted concurrent production workloads.

### Uploaded Files

Use persistent storage initially.

Keep file metadata in SQLite and file content in controlled storage.

For future scaling, move file storage to an S3-compatible service without changing the business logic.

## 16. CI/CD Pipeline

Use GitHub Actions.

### Pull Request Checks

Every pull request should run:

1. Dependency installation.
2. Backend linting and type checks.
3. Backend unit tests.
4. Frontend linting.
5. Frontend type checks.
6. Frontend unit tests.
7. Database migration checks.
8. Relevant security checks.
9. Build verification.

Critical end-to-end and tenant-isolation tests must run before production release.

### Deployment Flow

```text
Developer Branch
       |
   Pull Request
       |
 Automated Checks
       |
 Code Review
       |
 Merge to Main
       |
 Production Build
       |
 Deployment
       |
 Health Checks
       |
 Release Verification
```

Do not deploy failing builds.

Use a staging environment to verify important changes before production deployment.

## 17. Monitoring and Logging

Monitor:

- API availability.
- Response times.
- Error rates.
- Database availability.
- Background task failures.
- AI provider failures.
- AI usage and latency.
- Integration synchronization failures.
- Storage usage.
- Deployment health.

Logs must not contain:

- Passwords.
- Access tokens.
- API keys.
- Full sensitive documents.
- Unnecessary personal information.

Use request IDs and agent execution IDs to trace related operations.

## 18. Backup and Recovery

Define and test:

- Database backup frequency.
- Uploaded file backup frequency.
- Backup encryption.
- Backup retention.
- Recovery procedures.
- Restoration verification.

A backup is not considered reliable until restoration has been tested.

Document recovery objectives:

- Recovery Point Objective (RPO).
- Recovery Time Objective (RTO).

Set realistic values based on deployment requirements.

## 19. Release Checklist

Before every production release:

- [ ] Backend tests pass.
- [ ] Frontend tests pass.
- [ ] Type checks pass.
- [ ] Production build succeeds.
- [ ] Database migrations are reviewed.
- [ ] Tenant isolation tests pass.
- [ ] Authentication and authorization tests pass.
- [ ] File access controls are verified.
- [ ] AI workflows are evaluated.
- [ ] Environment variables are configured.
- [ ] Database backup is available.
- [ ] Deployment health checks pass.
- [ ] Critical workflows are manually verified.
- [ ] Rollback procedure is documented.

## 20. Functional Requirements

- FR-01: Backend logic is covered by automated tests.
- FR-02: Frontend components and interactions are tested.
- FR-03: Critical user workflows have end-to-end tests.
- FR-04: Tenant isolation is tested across all organization types.
- FR-05: AI agents have dedicated evaluation tests.
- FR-06: Security vulnerabilities are checked.
- FR-07: SQLite constraints and migrations are tested.
- FR-08: Development, testing, and production configurations are separated.
- FR-09: CI/CD runs automated quality checks.
- FR-10: Production deployment uses persistent database storage.
- FR-11: Monitoring covers backend, database, AI, and integrations.
- FR-12: Backup restoration is periodically verified.
- FR-13: Releases have documented verification and rollback procedures.

## 21. Acceptance Criteria

Testing and deployment are complete when:

1. All three dashboards build and run successfully.
2. Backend and frontend tests pass.
3. Critical student, college, and company workflows are verified.
4. Cross-tenant access tests pass.
5. Authentication and authorization tests pass.
6. AI outputs pass defined evaluation checks.
7. Database migrations work against SQLite.
8. File uploads and retrieval are secure.
9. GitHub Actions executes required checks.
10. Frontend and backend deploy successfully.
11. SQLite uses persistent storage.
12. Backups can be restored successfully.
13. Production monitoring is available.
14. A documented release and rollback process exists.
# System Architecture

## 1. Purpose

This document defines the technical architecture of the Agentic Placement Intelligence Platform.

The system will provide three separate dashboards through a shared application backend:

1. Student Dashboard
2. College Dashboard
3. Company Dashboard

All dashboards will use common authentication, database models, APIs, business logic, and AI services.

The architecture should be modular, secure, maintainable, and suitable for incremental development.

## 2. Architecture Overview

The platform will follow a modular monolithic architecture for the initial release.

A single backend application will contain independently organized modules for student, college, company, and shared platform functionality.

This approach avoids the operational complexity of microservices while keeping modules sufficiently separated for future expansion.

### High-Level Architecture

```text
                    FRONTEND
                        |
        +---------------+---------------+
        |               |               |
     STUDENT         COLLEGE         COMPANY
    DASHBOARD       DASHBOARD       DASHBOARD
        |               |               |
        +---------------+---------------+
                        |
                    API LAYER
                  FastAPI Backend
                        |
        +---------------+---------------+
        |               |               |
   AUTHENTICATION   BUSINESS LOGIC   VALIDATION
        |               |               |
        +---------------+---------------+
                        |
                  APPLICATION MODULES
                        |
    +-----------+-----------+-----------+-----------+
    |           |           |           |           |
 Student     College     Company      AI         Shared
 Modules     Modules     Modules     Services     Modules
    |           |           |           |           |
    +-----------+-----------+-----------+-----------+
                        |
                  DATA ACCESS LAYER
                     SQLAlchemy
                        |
                     SQLite
```

External integrations:

- GitHub
- LeetCode
- CodeChef
- Other supported coding platforms
- Gemini API
- Email service
- External document-processing services, if required

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Charts | Recharts |
| Backend | FastAPI |
| Backend Language | Python |
| Validation | Pydantic |
| ORM | SQLAlchemy |
| Database | SQLite |
| AI Orchestration | LangGraph |
| LLM | Gemini API |
| Document Processing | PyMuPDF and OCR |
| Authentication | FastAPI authentication (HTTP-only cookies) |
| Deployment | Vercel and Render |
| CI/CD | GitHub Actions |

Technology versions and compatibility should be checked during implementation and recorded in dependency files.

## 4. Frontend Architecture

The frontend should be organized around the three dashboards.

### Main Areas

```text
frontend/
├── app/
│   ├── (auth)/
│   ├── student/
│   ├── college/
│   ├── company/
│   └── api/
├── components/
│   ├── ui/
│   ├── shared/
│   ├── student/
│   ├── college/
│   └── company/
├── lib/
├── hooks/
├── services/
├── types/
└── styles/
```

### Frontend Responsibilities

- Authentication interfaces.
- Dashboard navigation.
- Forms and data entry.
- Tables and filters.
- Charts and analytics.
- File uploads.
- API communication.
- Loading and error states.
- Role-based interface visibility.

Frontend role checks improve the user experience but must never replace backend authorization.

### Shared Components

Common components should be reused across dashboards where appropriate:

- Sidebar.
- Top navigation.
- Data tables.
- Search and filter controls.
- Form fields.
- Dialogs.
- Notifications.
- Status indicators.
- Empty states.
- Pagination.

Each dashboard may have its own layout and navigation while following the same design system.

## 5. Backend Architecture

FastAPI will provide REST APIs for all three dashboards.

Backend modules should separate business logic by domain.

Suggested structure:

```text
backend/
├── app/
│   ├── main.py
│   ├── core/
│   ├── api/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── repositories/
│   ├── student/
│   ├── college/
│   ├── company/
│   ├── integrations/
│   ├── agents/
│   ├── tasks/
│   └── utils/
├── tests/
├── migrations/
├── requirements.txt
└── config/
```

### Backend Responsibilities

- Authentication and authorization.
- Request validation.
- Business rule enforcement.
- Tenant and organization isolation.
- Database operations.
- External platform integrations.
- AI agent orchestration.
- File processing.
- Notifications.
- Audit logging.

### Layer Responsibilities

**API Layer**

Receives HTTP requests, validates inputs, checks access, and returns responses.

**Service Layer**

Contains business logic such as profile updates, eligibility evaluation, candidate matching, and recruitment operations.

**Repository Layer**

Handles database queries through SQLAlchemy.

**Model Layer**

Defines database entities and relationships.

**Schema Layer**

Defines validated request and response structures using Pydantic.

Business logic should not be duplicated inside API route handlers.

## 6. Core Backend Modules

### Student Module

- Profile management.
- Academic records.
- Skills and evidence.
- Projects and certifications.
- Platform integrations.
- Learning paths.
- Assessments.
- Student preferences and consent.

### College Module

- Institution management.
- Departments and programs.
- Batches and student records.
- Staff and roles.
- Cohort analytics.
- Placement drives.
- Eligibility rules.
- Industry intelligence.

### Company Module

- Company onboarding.
- Recruiter management.
- Job openings.
- Candidate discovery.
- Shortlists.
- Recruitment campaigns.
- Assessments and interviews.
- Offers and joining records.

### Shared Platform Module

- Authentication.
- Authorization.
- Notifications.
- File management.
- Audit logging.
- Configuration.
- Reporting.
- Common taxonomies.

## 7. Database Architecture

SQLite will be the initial database.

SQLAlchemy will handle database access so business logic remains independent of direct SQL implementation.

### Database Responsibilities

- Store student profiles.
- Store college and company records.
- Maintain relationships between entities.
- Store skill evidence and verification history.
- Track placement and recruitment workflows.
- Maintain AI task records.
- Store audit events.
- Preserve important historical information.

### Database Design Principles

- Use unique identifiers for records.
- Define foreign key relationships.
- Add indexes to frequently queried fields.
- Use transactions for related updates.
- Avoid duplicate records.
- Enforce appropriate uniqueness constraints.
- Store timestamps consistently.
- Use explicit status fields.
- Apply tenant and organization filters to database queries.

SQLite does not provide PostgreSQL-style row-level security. College and company isolation must therefore be enforced in application services, repositories, and database constraints, with dedicated automated tests.

For deployment, use persistent storage for the SQLite database. Do not store the production database on an ephemeral filesystem.

## 8. Multi-Tenant Architecture

Each college is treated as a separate tenant.

### College Isolation

- Every college-owned record must be associated with a college identifier.
- Student records must belong to the appropriate institution.
- College users can access only their institution's records.
- Cross-college access requires explicit authorization.
- Queries must be scoped to the authenticated user's tenant.
- Tenant ownership must be validated during record creation and updates.

### Company Isolation

- Each company has its own organization identifier.
- Company users can access only their organization's recruitment data.
- Shortlists, jobs, campaigns, and internal notes remain company-specific.
- Student information is shared only through authorized access rules.

### Cross-Organization Access

Companies may access relevant student profiles from participating colleges only when the applicable college-sharing and student-consent requirements are satisfied.

Never rely on frontend filters to enforce organization boundaries.

## 9. Authentication and Authorization

The system should use secure authentication and role-based access control.

### Authentication

- User registration.
- Login and logout.
- Password hashing.
- Session or token management.
- Password reset.
- Account verification.
- Secure credential handling.

### Authorization

Every protected API request must validate:

1. User authentication.
2. User role.
3. Organization membership.
4. Resource ownership.
5. Specific action permission.
6. Applicable consent and sharing rules.

Suggested role groups:

- Student.
- College administrator.
- Placement officer.
- Faculty or coordinator.
- Company administrator.
- Recruiter.
- Hiring manager.
- Interviewer.

Permissions should be defined centrally rather than scattered throughout route handlers.

## 10. AI Service Architecture

AI functionality should be separated from core business logic.

LangGraph will orchestrate specialized AI workflows, while Gemini API will provide language model capabilities.

### AI Service Responsibilities

- Extract structured information from documents.
- Analyze job descriptions.
- Map skills to standard taxonomies.
- Identify student skill gaps.
- Generate learning recommendations.
- Explain candidate-job matches.
- Produce cohort intelligence reports.
- Generate placement insights.

### AI Execution Flow

```text
User Request
     |
Backend Validation
     |
Permission Check
     |
AI Workflow
     |
Specialized Agent
     |
LLM / External Data
     |
Output Validation
     |
Human Review if Required
     |
Persist Result
     |
Return Response
```

AI outputs must be validated before being stored or used in important workflows.

Agents must not bypass authorization, consent, or business rules.

## 11. Background Processing

Some operations should not block normal API requests.

Examples:

- Platform synchronization.
- Certificate extraction.
- OCR processing.
- AI-generated reports.
- Large cohort analysis.
- Bulk notifications.
- Long-running assessments.

For the initial implementation:

- Use Python background tasks for lightweight operations.
- Use a persistent task mechanism for important long-running jobs.
- Store task status in the database.
- Support retries where safe.
- Prevent duplicate processing.
- Record failures and error details.

FastAPI background tasks alone should not be treated as a durable job queue for critical operations.

### Isolated Coding Assessment Execution (Security Boundary)

Student-submitted code in coding assessments and mock drives must **never** execute inside the main FastAPI backend process.

- **Boundary:** The backend submits code, language, test cases, and strict CPU/memory/time limits to an isolated execution runner outside the main application process.
- **Integration Contract:** Accepts `{ language, source_code, test_cases, time_limit_ms, memory_limit_mb }` and returns `{ status, passed_count, total_count, execution_time_ms, stdout_summary, error_type }`.
- **Provider Deferral:** Selection of the specific sandbox runtime/provider (e.g., containerized worker or isolated judge service) is deferred until coding-assessment implementation in Stage 3/6.

## 12. External Integrations

Each external platform should have an independent integration module.

### Coding Platforms

- GitHub.
- LeetCode.
- CodeChef.
- Codeforces.
- HackerRank.
- GeeksforGeeks, where supported.

### AI Provider

Gemini API will support approved AI workflows.

### Email Provider

An email service will support:

- Account verification.
- Password reset.
- Recruitment notifications.
- Assessment reminders.
- Placement updates.

### Integration Principles

- Use official APIs or permitted access methods.
- Never assume all platforms expose the same data.
- Store credentials securely.
- Request minimum required permissions.
- Handle rate limits and failures.
- Allow users to disconnect integrations.
- Do not fabricate missing platform data.

## 13. File and Document Processing

The platform should support uploads such as:

- Certificates.
- Academic documents.
- Project evidence.
- Other approved supporting documents.

### Processing Flow

1. Receive upload.
2. Validate file type and size.
3. Store file securely.
4. Extract text using PyMuPDF or OCR.
5. Generate structured extraction output.
6. Validate extracted fields.
7. Present information for student review.
8. Save approved structured information.

Uploaded documents must not automatically become verified credentials.

## 14. API Communication

The frontend should communicate with FastAPI through REST APIs.

### API Standards

- Consistent URL naming.
- Versioned API routes.
- Pydantic request validation.
- Consistent response structures.
- Appropriate HTTP status codes.
- Pagination for large result sets.
- Filtering and sorting support.
- Centralized error handling.

Suggested route structure:

```text
/api/v1/auth/
/api/v1/student/
/api/v1/college/
/api/v1/company/
/api/v1/jobs/
/api/v1/candidates/
/api/v1/recruitment/
/api/v1/assessments/
/api/v1/analytics/
/api/v1/integrations/
/api/v1/agents/
```

Detailed request and response contracts belong in `api-specification.md`.

## 15. Deployment Architecture

### Frontend

Deploy the Next.js application on Vercel.

### Backend

Deploy FastAPI on Render.

### Database

Use SQLite on persistent storage attached to the backend deployment.

### Environment Configuration

Maintain separate development and production configurations.

Secrets must be stored in environment variables or a secure secret manager.

Never commit API keys, passwords, access tokens, or production database credentials.

### Deployment Considerations

- Persistent database storage.
- Database backup strategy.
- Database migration strategy.
- Health checks.
- Application logs.
- Error monitoring.
- Secure HTTPS communication.
- Dependency management.

SQLite is appropriate for the initial controlled deployment. If concurrent write workloads or scaling requirements exceed its limits, evaluate migration to PostgreSQL without changing application business logic.

## 16. Testing Architecture

Testing should cover individual modules and cross-module workflows.

### Backend Tests

- API tests.
- Service tests.
- Repository tests.
- Authentication tests.
- Authorization tests.
- Tenant isolation tests.
- Integration tests.

### Frontend Tests

- Component tests.
- Form validation tests.
- Navigation tests.
- Role-based interface tests.
- Dashboard workflow tests.

### Integration Tests

- Student profile creation.
- Platform data synchronization.
- Skill verification.
- Learning path generation.
- College drive creation.
- Candidate discovery.
- Recruitment workflow.
- Offer and joining updates.

### Security Tests

- Cross-college access attempts.
- Cross-company access attempts.
- Unauthorized candidate profile access.
- Invalid role permissions.
- Consent violations.
- File access restrictions.

## 17. Architecture Principles

1. Start with a modular monolith, not microservices.
2. Maintain exactly three dashboards.
3. Keep shared business logic in the backend.
4. Separate API routes from business logic.
5. Use SQLAlchemy for all database operations.
6. Enforce tenant isolation on the backend.
7. Keep AI services separate from deterministic business rules.
8. Require human review for significant placement decisions.
9. Build reusable frontend components.
10. Keep external integrations independent.
11. Make important operations auditable.
12. Design for future database and infrastructure migration.

## 18. Acceptance Criteria

The architecture is correctly implemented when:

1. All three dashboards use one shared backend.
2. Frontend and backend responsibilities are clearly separated.
3. Backend modules are organized by domain.
4. Database access uses SQLAlchemy.
5. SQLite stores the platform's initial data.
6. College and company isolation are enforced and tested.
7. Authentication and authorization are centralized.
8. AI workflows operate through controlled backend services.
9. Long-running tasks do not block normal requests.
10. External integrations are modular.
11. File processing includes validation and review.
12. APIs follow consistent standards.
13. Production deployment uses persistent database storage.
14. Automated tests cover critical workflows and access boundaries.
# API Specification

## 1. Purpose

This document defines the API standards and endpoint structure for the Agentic Placement Intelligence Platform.

The backend will use FastAPI and expose REST APIs consumed by the three dashboards:

1. Student
2. College
3. Company

All APIs must follow consistent authentication, authorization, validation, error handling, and response conventions.

## 2. API Standards

| Standard | Requirement |
|---|---|
| Architecture | REST |
| Backend | FastAPI |
| Base path | `/api/v1` |
| Data format | JSON |
| Authentication | Secure session or token |
| Validation | Pydantic |
| Database access | SQLAlchemy |
| Documentation | OpenAPI / Swagger |
| Timestamps | ISO 8601 UTC |
| Pagination | Page-based or cursor-based |

### Naming Conventions

- Use lowercase resource names.
- Use plural nouns for collections.
- Use HTTP methods according to their purpose.
- Use consistent URL structures.
- Avoid exposing internal database implementation details.
- Version APIs through the URL.

Example:

```text
GET    /api/v1/student/profile
PATCH  /api/v1/student/profile
GET    /api/v1/student/skills
POST   /api/v1/student/skills
```

## 3. Authentication APIs

Base path: `/api/v1/auth`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Register an account |
| POST | `/login` | Authenticate user |
| POST | `/logout` | End session |
| POST | `/refresh` | Refresh authentication |
| POST | `/forgot-password` | Request password reset |
| POST | `/reset-password` | Reset password |
| POST | `/verify-email` | Verify email |
| GET | `/me` | Get authenticated user |

Requirements:

- Validate all credentials.
- Store only password hashes.
- Protect authentication endpoints against abuse.
- Return appropriate authentication errors.
- Do not expose sensitive account information.

## 4. Student APIs

Base path: `/api/v1/student`

### Profile

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/profile` | Get student profile |
| PATCH | `/profile` | Update profile |
| GET | `/profile/completion` | Get completion status |
| GET | `/profile/resume` | Generate or retrieve resume data |
| GET | `/profile/resume/config` | Get resume layout and section configuration |
| PATCH | `/profile/resume/config` | Update resume layout and section configuration |

### Academic Information

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/academics` | List academic records |
| POST | `/academics` | Add academic record |
| PATCH | `/academics/{id}` | Update academic record |
| DELETE | `/academics/{id}` | Remove permitted record |

### Skills

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/skills` | List student skills |
| POST | `/skills` | Add claimed skill |
| PATCH | `/skills/{id}` | Update skill |
| DELETE | `/skills/{id}` | Remove permitted skill |
| GET | `/skills/{id}/evidence` | View skill evidence |
| POST | `/skills/{id}/evidence` | Submit supporting skill evidence |
| POST | `/skills/{id}/review-request` | Request manual skill verification review |
| GET | `/skills/{id}/history` | View verification history |

### Projects and Certificates

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/projects` | List projects |
| POST | `/projects` | Add project |
| PATCH | `/projects/{id}` | Update project |
| DELETE | `/projects/{id}` | Remove project |
| GET | `/certificates` | List certificates |
| POST | `/certificates` | Upload certificate |
| DELETE | `/certificates/{id}` | Remove permitted certificate |

### Experiences, Achievements, and Professional Links

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/experiences` | List internships and work experiences |
| POST | `/experiences` | Add experience |
| PATCH | `/experiences/{id}` | Update experience |
| DELETE | `/experiences/{id}` | Remove experience |
| GET | `/achievements` | List achievements and competitions |
| POST | `/achievements` | Add achievement |
| PATCH | `/achievements/{id}` | Update achievement |
| DELETE | `/achievements/{id}` | Remove achievement |
| GET | `/links` | List professional links |
| POST | `/links` | Add professional link |
| DELETE | `/links/{id}` | Remove professional link |

### Drives, Applications, and Eligibility Appeals

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/drives` | List available college placement drives and eligibility |
| GET | `/drives/{id}` | View drive details and eligibility reason codes |
| POST | `/drives/{id}/apply` | Apply to an eligible placement drive |
| POST | `/drives/{id}/appeal` | Submit eligibility appeal with supporting evidence |
| GET | `/applications` | List student applications and recruitment timelines |

### Privacy, Consent, and Data Rights

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/consents` | List student consent records and active permissions |
| POST | `/consents` | Grant or record consent (including guardian consent) |
| DELETE | `/consents/{id}` | Revoke optional consent |
| GET | `/export` | Export permitted personal profile data |
| POST | `/deletion-request` | Submit account/data deletion request |

### Learning and Assessments

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/learning-paths` | List learning paths |
| POST | `/learning-paths/generate` | Generate learning path |
| GET | `/learning-paths/{id}` | View learning path |
| PATCH | `/learning-activities/{id}` | Update activity progress |
| GET | `/assessments` | List available assessments |
| POST | `/assessments/{id}/start` | Start assessment |
| POST | `/assessments/{id}/submit` | Submit assessment |
| GET | `/assessment-attempts` | View assessment history |

## 5. Platform Integration APIs

Base path: `/api/v1/integrations`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/supported-platforms` | List supported integrations |
| POST | `/{platform}/connect` | Initiate connection |
| GET | `/{platform}/callback` | Handle OAuth callback |
| GET | `/accounts` | List connected accounts |
| POST | `/accounts/{id}/sync` | Start synchronization |
| GET | `/accounts/{id}/status` | Get sync status |
| DELETE | `/accounts/{id}` | Disconnect account |

Requirements:

- Validate platform identifiers.
- Use secure OAuth state validation where applicable.
- Encrypt stored credentials.
- Enforce read-only access wherever possible.
- Prevent duplicate imports.
- Handle unsupported platform capabilities.
- Record synchronization results.

## 6. College APIs

Base path: `/api/v1/college`

### Institution Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/profile` | Get college profile |
| PATCH | `/profile` | Update college profile |
| GET | `/departments` | List departments |
| POST | `/departments` | Create department |
| PATCH | `/departments/{id}` | Update department |
| GET | `/programs` | List academic programs |
| POST | `/programs` | Create program |
| GET | `/batches` | List batches |
| POST | `/batches` | Create batch |
| GET | `/staff` | List college staff and department/batch scopes |
| POST | `/staff/invite` | Invite college staff member |
| PATCH | `/staff/{id}` | Update staff role, scope, or status |
| DELETE | `/staff/{id}` | Revoke college staff access |

### Student Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/students` | List institution students |
| GET | `/students/{id}` | View permitted student details |
| POST | `/students/import` | Import student records |
| PATCH | `/students/{id}` | Update permitted student information |
| GET | `/students/{id}/placement` | View placement information |

All student queries must be scoped to the authenticated college tenant.

### Cohort Analytics

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/analytics/overview` | Get college overview |
| GET | `/analytics/skills` | Get skill distribution |
| GET | `/analytics/skill-gaps` | Get cohort skill gaps |
| GET | `/analytics/readiness` | Get placement readiness |
| GET | `/analytics/assessments` | Get assessment insights |
| GET | `/analytics/fairness` | Get cohort fairness impact-ratio analysis |
| GET | `/analytics/reports` | Get available reports (including NAAC/NIRF) |
| GET | `/analytics/reports/{type}/export` | Export authorized report in CSV or PDF |

### Placement Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/drives` | List placement drives |
| POST | `/drives` | Create drive |
| GET | `/drives/{id}` | View drive |
| PATCH | `/drives/{id}` | Update drive |
| GET | `/drives/{id}/eligibility` | View eligibility results |
| POST | `/drives/{id}/evaluate` | Evaluate eligibility |
| GET | `/drives/{id}/rules` | List versioned drive eligibility rules |
| POST | `/drives/{id}/rules` | Create new eligibility rule version |
| GET | `/drives/{id}/appeals` | List student eligibility appeals |
| POST | `/drives/{id}/appeals/{appeal_id}/review` | Review or override eligibility decision |
| GET | `/drives/{id}/applications` | View applications |
| POST | `/drives/{id}/notify` | Send drive notifications |
| GET | `/company-invitations` | List bulk company invitation templates and history |
| POST | `/company-invitations` | Send bulk company invitations from template |
| GET | `/email-templates` | List reusable company outreach email templates |
| POST | `/email-templates` | Create outreach email template |
| GET | `/calendar` | List college placement calendar events |
| POST | `/calendar` | Create or propose placement calendar event (with clash check) |
| POST | `/calendar/{id}/approve` | Approve proposed calendar slot |
| POST | `/drives/{id}/rules/preview` | Preview cohort impact of draft eligibility rules |
| GET | `/interventions` | List cohort training interventions |
| POST | `/interventions` | Create cohort training intervention with baseline snapshot |
| GET | `/interventions/{id}/impact` | Compute before/after intervention impact report |
| GET | `/mock-drives/questions` | List institutional mock-drive question bank |
| POST | `/mock-drives/questions` | Create or version mock-drive question |
| POST | `/mock-drives/questions/generate` | Generate AI interview questions (enters `pending_approval`) |
| POST | `/mock-drives/questions/{id}/approve` | Approve or reject AI-generated question |
| GET | `/recruiter-access` | List recruiter discovery access grants |
| POST | `/recruiter-access` | Grant scoped recruiter discovery access |
| DELETE | `/recruiter-access/{id}` | Revoke recruiter discovery access |

### Industry Intelligence & AI Approval Queue

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/intelligence/skill-gap` | Run skill-gap analysis |
| POST | `/intelligence/placement-prediction` | Generate placement insights |
| GET | `/intelligence/reports` | View intelligence reports |
| GET | `/intelligence/runs/{id}` | View agent execution status |
| GET | `/ai-queue` | List pending AI recommendations & agent outputs |
| POST | `/ai-queue/{id}/review` | Approve, edit, or reject AI recommendation |

## 7. Company APIs

Base path: `/api/v1/company`

### Company Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/profile` | Get company profile |
| PATCH | `/profile` | Update company profile |
| GET | `/members` | List company members |
| POST | `/members/invite` | Invite recruiter |
| PATCH | `/members/{id}` | Update member role or status |
| DELETE | `/members/{id}` | Remove member |

### Job Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/jobs` | List job openings |
| POST | `/jobs` | Create job opening |
| GET | `/jobs/{id}` | View job |
| PATCH | `/jobs/{id}` | Update job |
| POST | `/jobs/{id}/publish` | Publish job |
| POST | `/jobs/{id}/close` | Close job |
| GET | `/jobs/{id}/requirements` | View job requirements |
| POST | `/jobs/{id}/requirements` | Configure requirements |

### Candidate Discovery

Base path: `/api/v1/candidates`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/search` | Search authorized candidates |
| GET | `/{student_id}` | View permitted candidate profile |
| GET | `/{student_id}/match` | Get job-specific match explanation |
| POST | `/shortlists` | Create shortlist |
| GET | `/shortlists` | List shortlists |
| GET | `/shortlists/{id}` | View shortlist |
| POST | `/shortlists/{id}/candidates` | Add candidate |
| DELETE | `/shortlists/{id}/candidates/{student_id}` | Remove candidate |

Candidate APIs must enforce student consent, college-sharing policies, and company permissions.

### Recruitment

Base path: `/api/v1/recruitment`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/campaigns` | List campaigns |
| POST | `/campaigns` | Create campaign |
| GET | `/campaigns/{id}` | View campaign |
| PATCH | `/campaigns/{id}` | Update campaign |
| GET | `/applications` | List applications |
| GET | `/applications/{id}` | View application |
| PATCH | `/applications/{id}/status` | Update application status |
| POST | `/applications/{id}/assessments` | Assign assessment |
| POST | `/applications/{id}/interviews` | Schedule interview |
| PATCH | `/interviews/{id}` | Update interview |
| POST | `/interviews/{id}/feedback` | Submit feedback |
| POST | `/applications/{id}/offers` | Create offer |
| PATCH | `/offers/{id}` | Update offer |
| GET | `/analytics` | View recruitment analytics |

## 8. Shared Platform APIs

### Health Check

Base path: `/api/v1/health`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Verify API service and database connectivity |

### Audit Logs

Base path: `/api/v1/audit-logs`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Query tenant-scoped, role-authorized audit records |

### Notifications

Base path: `/api/v1/notifications`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | List notifications |
| PATCH | `/{id}/read` | Mark notification as read |
| POST | `/read-all` | Mark all as read |

### File Management

Base path: `/api/v1/files`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/upload` | Upload file |
| GET | `/{id}` | Access authorized file |
| DELETE | `/{id}` | Delete permitted file |

File access must be validated against ownership and permissions.

### AI Agents

Base path: `/api/v1/agents`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/profile-extraction` | Extract profile information |
| POST | `/skill-gap-analysis` | Analyze skill gaps |
| POST | `/learning-path` | Generate learning recommendations |
| POST | `/job-analysis` | Analyze job requirements |
| POST | `/candidate-matching` | Generate candidate matches |
| GET | `/runs/{id}` | Retrieve execution status |
| POST | `/runs/{id}/review` | Submit authorized human review |

Agent endpoints must validate user permissions and input references before execution. Note: `/api/v1/college/intelligence/*` exposes college-specific cohort reports and institutional triggers, whereas `/api/v1/agents/*` provides the shared execution tracking and human-review lifecycle across all agent types.

## 9. Standard Response Format

Successful responses should follow a consistent structure.

Example:

```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "student-id",
    "full_name": "Example Student"
  }
}
```

For collections:

```json
{
  "success": true,
  "message": "Students retrieved successfully",
  "data": [],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 100,
    "total_pages": 5
  }
}
```

Response fields should be consistent across modules. Do not expose password hashes, access tokens, internal secrets, or restricted personal information.

## 10. Error Handling

Use appropriate HTTP status codes.

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful request with no response body |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Resource conflict |
| 422 | Validation error |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
| 503 | External service unavailable |

Standard error response:

```json
{
  "success": false,
  "message": "The requested operation could not be completed",
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "details": {}
  }
}
```

Do not expose stack traces, database errors, or sensitive internal details to clients.

## 11. Pagination, Filtering, and Sorting

Large collection endpoints should support pagination.

Example:

```text
GET /api/v1/college/students?page=1&page_size=20
```

Search and filter parameters should be explicitly supported by each endpoint.

Example:

```text
GET /api/v1/candidates/search?skill=Python&graduation_year=2027&page=1
```

Requirements:

- Set a maximum page size.
- Validate filter values.
- Allow sorting only by approved fields.
- Enforce permissions before returning results.
- Avoid exposing unauthorized records through pagination totals.

## 12. API Security

- Require authentication for protected endpoints.
- Enforce role-based permissions.
- Validate college and company ownership.
- Validate student profile-sharing permissions.
- Validate all request data through Pydantic.
- Apply rate limits to sensitive endpoints.
- Protect OAuth callbacks.
- Store secrets securely.
- Restrict file uploads by type and size.
- Prevent unauthorized bulk data extraction.
- Log important operations.
- Never trust organization identifiers supplied by the frontend without authorization checks.

## 13. API Documentation

FastAPI should generate OpenAPI documentation.

The documentation must include:

- Endpoint description.
- HTTP method.
- Authentication requirement.
- Required permissions.
- Path and query parameters.
- Request body schema.
- Response schema.
- Possible error responses.
- Example requests and responses.

API documentation should remain synchronized with actual backend implementation.

## 14. API Testing Requirements

Tests must cover:

- Successful requests.
- Invalid request bodies.
- Missing authentication.
- Insufficient permissions.
- Invalid resource identifiers.
- Cross-college access attempts.
- Cross-company access attempts.
- Student consent restrictions.
- Pagination and filtering.
- External integration failures.
- AI execution failures.
- Duplicate submissions.
- File access restrictions.

## 15. Acceptance Criteria

The API implementation is complete when:

1. APIs are organized under `/api/v1`.
2. All three dashboards can communicate with the backend.
3. Authentication and authorization are enforced.
4. Endpoints follow consistent naming conventions.
5. Pydantic validates requests and responses.
6. APIs return standardized success and error responses.
7. Collection endpoints support pagination where needed.
8. College and company data boundaries are enforced.
9. Candidate APIs respect consent and sharing policies.
10. File and integration endpoints are secured.
11. AI endpoints support execution tracking and human review.
12. OpenAPI documentation reflects the implemented APIs.
13. Automated tests cover critical workflows and security boundaries.
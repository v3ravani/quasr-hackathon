# Authentication and Multi-Tenancy

## 1. Purpose

This document defines authentication, authorization, user roles, organization boundaries, and tenant isolation across the platform.

The platform has three separate dashboards:

1. Student Dashboard
2. College Dashboard
3. Company Dashboard

All three dashboards use one shared backend and one SQLite database.

Each user must only access information they are authorized to view or modify.

## 2. Authentication Architecture

Use a centralized authentication system with **FastAPI as the single authentication and session authority**.

**Approved implementation:**
- Frontend: Next.js (communicates with FastAPI using `credentials: 'include'` so HTTP-only cookies are forwarded; Next.js middleware/server components validate sessions via FastAPI `/api/v1/auth/me` rather than maintaining a separate Auth.js session store).
- Authentication & Session Authority: Centralized FastAPI authentication using secure HTTP-only cookies.
- Backend authorization: FastAPI dependencies.
- Password hashing: Argon2id.
- CSRF Protection: Enforce `SameSite` cookie attributes plus CSRF double-submit token or strict `Origin`/`Referer` validation on all state-changing requests.
- Database: SQLite through SQLAlchemy.

Do not introduce a competing Auth.js session authority or maintain independent authentication sessions in Next.js and FastAPI.

### Authentication Features

- User registration.
- Login and logout.
- Email verification.
- Password reset.
- Session expiration.
- Session revocation.
- Account activation and suspension.
- Optional multi-factor authentication.
- Secure password change.

Authentication must be completed before accessing protected dashboard routes or APIs.

## 3. User Account Model

Every account represents an individual platform user.

A user account should contain:

- User ID.
- Full name.
- Email address.
- Password hash.
- Account status.
- Email verification status.
- Created timestamp.
- Updated timestamp.
- Last login timestamp.

Email addresses must be unique after normalization.

Do not store plaintext passwords.

### Account Status

- Pending verification.
- Active.
- Suspended.
- Disabled.

Suspended or disabled users must not access protected resources.

## 4. User Types and Roles

The platform supports three primary user categories.

### 4.1 Student

A student belongs to one college tenant.

Permissions:

- Manage personal profile.
- Connect permitted external accounts.
- Upload certificates and evidence.
- View skill verification status.
- Access learning paths and assessments.
- View placement drives.
- View eligibility and rejection reasons.
- Manage consent and privacy settings.

Students must not access another student's private profile or records.

### 4.2 College

College users belong to a specific college tenant.

Canonical Roles (mapped in `user_roles` and `roles`):

| Canonical Role (`roles.name`) | Display / Module Aliases | Permissions |
|---|---|---|
| `college_admin` | College Admin, College Administrator | Full college-level administration |
| `tpo` | TPO, Training and Placement Officer, `placement_officer` | Placement drives, eligibility rules, and recruitment management |
| `placement_coordinator` | Placement Coordinator | Drive and candidate coordination |
| `faculty` | Faculty, Faculty / Department Coordinator | Assigned academic and student cohort insights |
| `college_viewer` | Analyst, Read-only Staff | Read-only reports and analytics |

College staff roles (`faculty`, `placement_coordinator`, `college_viewer`) may additionally be scoped to specific `department_id` or `batch_id` contexts via `user_roles`.

A college user must never access another college's private records.

### 4.3 Company

Company users belong to a specific company tenant.

Canonical Roles (mapped in `user_roles` and `company_members.role`):

| Canonical Role (`roles.name`) | Display / Module Aliases | Permissions |
|---|---|---|
| `company_admin` | Company Admin, Company Administrator | Company account and team management |
| `recruitment_manager` | Recruitment Manager | Job openings, shortlists, college coordination, and campaign oversight |
| `recruiter` | Recruiter | Job and recruitment management, candidate discovery |
| `hiring_manager` | Hiring Manager | Candidate review and interview decisions |
| `interviewer` | Interviewer | Assigned interviews and interview feedback submission |
| `company_viewer` | Viewer, Read-only Member | Read-only authorized recruitment information |

Company users must only access their organization's jobs, candidates, and recruitment records.

## 5. Multi-Tenant Architecture

The platform uses a shared-database, shared-application architecture.

```text
                  Platform
                     |
              Authentication
                     |
              Authorization
                     |
                FastAPI
                     |
             Tenant Resolution
                     |
              Service Layer
                     |
               SQLAlchemy
                     |
                SQLite DB
                     |
       ---------------------------
       |            |            |
     College      Company      Student
      Data         Data         Data
```

### Tenant Types

The system must support:

- College tenants.
- Company tenants.

Students belong to a college tenant rather than operating as independent organization tenants.

Each organization must have a unique tenant identifier.

### Tenant Identification

Every organization-scoped record must be associated with its owning tenant.

Examples:

- College students.
- College departments.
- Placement drives.
- Company job openings.
- Recruitment campaigns.
- Company shortlists.

The backend must derive tenant identity from the authenticated user's authorized membership.

Never trust a tenant ID supplied directly by the frontend without validating membership.

## 6. Database-Level Tenant Isolation

SQLite does not provide PostgreSQL-style Row-Level Security.

Therefore, tenant isolation must be enforced through application-level authorization, database constraints, and automated tests.

### Mandatory Rules

1. Every tenant-owned record must have an appropriate tenant reference.
2. Every organization-scoped query must include tenant filtering.
3. Create and update operations must validate tenant ownership.
4. Related records must belong to the same permitted tenant.
5. Cross-tenant references must be rejected.
6. Tenant context must be checked in background tasks.
7. AI agents must use the same tenant restrictions.
8. File access must validate ownership and permissions.

### Example

A college administrator from College A requests a student record.

The backend must:

1. Identify the authenticated user.
2. Resolve the user's college membership.
3. Obtain College A's tenant ID.
4. Query the student using the authorized tenant scope.
5. Return the record only if it belongs to College A.

A student ID alone must never grant access.

## 7. Authorization Model

Use Role-Based Access Control (RBAC).

Authorization must be checked on the backend for every protected operation.

### Permission Categories

- Profile management.
- Student management.
- Certificate management.
- Skill verification.
- Assessment management.
- Placement drive management.
- Eligibility rule management.
- Recruitment management.
- Candidate discovery.
- Company management.
- Cohort analytics.
- Reports.
- Organization settings.
- User and role management.

### Permission Rules

- Students can modify their own permitted information.
- College staff can access only authorized college resources.
- Company staff can access only authorized company resources.
- College Admins can manage their own college's users and settings.
- Company Admins can manage their own company's users and settings.
- Sensitive actions require explicit permissions.
- Read-only users cannot perform write operations.

Do not rely on hiding frontend buttons as an authorization mechanism.

## 8. Student Membership and College Association

Each student must be associated with a college.

The association should contain:

- Student ID.
- College ID.
- Academic program.
- Department.
- Batch.
- Enrollment identifier.
- Membership status.

A student must not be able to change their college association independently.

### Transfer and Correction

If a student changes institutions or their college association is incorrect:

- Require an authorized administrative process.
- Validate the new association.
- Preserve relevant historical records.
- Record the change in the audit history.
- Avoid exposing previous college information without authorization.

## 9. College and Company Membership

Users may be associated with an organization through a membership record.

Membership information should include:

- Membership ID.
- User ID.
- Organization ID.
- Role.
- Membership status.
- Assigned permissions where applicable.
- Created timestamp.

A user must only access organization resources through an active membership.

Organization invitations must be verified before membership activation.

## 10. Cross-Organization Access

Some workflows require controlled interaction between colleges and companies.

Examples:

- A company publishes a job for selected colleges.
- A college shares eligible student information with a company.
- A recruiter views an authorized candidate profile.
- A college coordinates interviews with a company.

These interactions must use explicit access records.

### Access Requirements

- Company must be associated with the relevant recruitment opportunity.
- College must authorize the applicable placement process.
- Student information must be shared according to consent and platform policy.
- Access must be limited to necessary information.
- Access must be revocable where applicable.
- Every important access event must be logged.

A company must not gain unrestricted access to a college's student database.

## 11. Authentication API Requirements

Suggested endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Register account |
| POST | `/api/v1/auth/login` | Authenticate user |
| POST | `/api/v1/auth/logout` | End session |
| POST | `/api/v1/auth/refresh` | Refresh session if applicable |
| POST | `/api/v1/auth/verify-email` | Verify email |
| POST | `/api/v1/auth/forgot-password` | Request password reset |
| POST | `/api/v1/auth/reset-password` | Reset password |
| GET | `/api/v1/auth/me` | Get authenticated user |

The registration flow must determine the appropriate account type and organization association.

Organization membership must not be granted merely because a user selects an organization during registration.

## 12. Session and Security Requirements

- Use secure password hashing.
- Use HTTPS in production.
- Set HTTP-only cookies.
- Set appropriate Secure and SameSite cookie attributes.
- Protect state-changing requests against CSRF where cookie authentication is used.
- Apply login rate limiting.
- Prevent session fixation.
- Revoke sessions after password changes where appropriate.
- Validate account status on protected requests.
- Avoid exposing sensitive authentication details in error responses.
- Never store access tokens in browser local storage when an HTTP-only cookie approach is used.

## 13. Background Tasks and AI Authorization

Background jobs and AI agents must not bypass normal access controls.

Every task must retain:

- Requesting user ID.
- Organization or tenant context.
- Required permission scope.
- Relevant resource references.
- Consent context where applicable.

Before processing data, the task must verify that the referenced records are still accessible.

Revoked access or consent must prevent future unauthorized processing.

## 14. User Interface Requirements

### Login and Registration

Provide:

- Clean login page.
- Registration page.
- Email verification.
- Password reset.
- Clear validation messages.
- Accessible form controls.

### Dashboard Access

After login, users should be directed to the appropriate dashboard based on their active account type and membership.

Users must not be able to access another dashboard simply by changing the URL.

### Design Standards

- Consistent light theme.
- White and warm-neutral backgrounds.
- Clear form hierarchy.
- Restrained use of colour.
- Visible validation and error states.
- No unnecessary animations or decorative elements.
- Responsive layouts for desktop and mobile.

## 15. Functional Requirements

- FR-01: Users can securely register and authenticate.
- FR-02: Users have clearly defined account types.
- FR-03: Organization memberships determine tenant access.
- FR-04: College and company roles have separate permissions.
- FR-05: Students are associated with their respective colleges.
- FR-06: Tenant-owned records include appropriate organization references.
- FR-07: All protected queries enforce tenant scope.
- FR-08: Cross-tenant access attempts are rejected.
- FR-09: Cross-organization recruitment access requires authorization.
- FR-10: Organization membership invitations are validated.
- FR-11: Background tasks enforce tenant and permission checks.
- FR-12: AI agents operate within the requesting user's access scope.
- FR-13: Account suspension and session revocation are supported.
- FR-14: Important membership and permission changes are auditable.

## 16. Acceptance Criteria

Authentication and multi-tenancy are complete when:

1. Students, colleges, and companies can authenticate securely.
2. College and company users have separate organization memberships.
3. Role-based permissions are enforced by the backend.
4. College data is isolated between tenants.
5. Company data is isolated between tenants.
6. Students cannot access other students' private information.
7. Tenant identity is resolved from authenticated membership.
8. Frontend-supplied tenant IDs cannot bypass authorization.
9. Cross-organization recruitment access is controlled.
10. Background tasks and AI agents respect tenant boundaries.
11. Suspended users cannot access protected resources.
12. Automated tests verify cross-tenant access prevention.
13. Authentication and authorization failures are handled safely.
14. Important access and membership changes are recorded.
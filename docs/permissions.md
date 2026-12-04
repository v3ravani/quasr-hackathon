# RBAC Permission Matrix

Enforced server-side via `authorize()` and `require_*_tenant()` in `backend/app/core/rbac.py` and `backend/app/repositories/tenant_repository.py`.

## Company Roles (Stage 5)
| Permission | `company_admin` | `recruiter` | `viewer` |
|---|---|---|---|
| `company:read` (Overview, Drives, Activity) | Yes | Yes | Yes |
| `company:discover:read` (Consent-filtered Discovery & Dossier) | Yes | Yes | Yes |
| `company:jobs:manage` (Create/edit/publish Job versions) | Yes | Yes | No |
| `company:shortlists:manage` (Shortlists, private notes, compare) | Yes | Yes | No |
| `company:colleges:manage` (Request college access grants) | Yes | Yes | No |
| `company:team:manage` (Invite/remove members, change roles; last owner protected) | Yes | No | No |

## Cross-Tenant Isolation
- Every company-scoped query filters by `company_id = context.company_id`.
- Requests from Company B targeting Company A's jobs, versions, shortlists, notes, invitations, or notifications return `403` or `404`.
- Candidate discovery enforces `recruiter_access_grants` (approved & unexpired) and student `consent_given = true` at query time.

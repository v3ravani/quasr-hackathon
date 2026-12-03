# Stage 4 Permission Matrix (`docs/permissions.md`)

Enforced via `authorize(ctx, permission, resource=None)` and `require_permissions(...)`.

| Permission | `university_admin` | `college_admin` | `tpo` | `placement_coordinator` | `faculty` | `mentor` | `college_viewer` |
|---|---|---|---|---|---|---|---|
| `college:read` | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `college:write` | No | Yes | No | No | No | No | No |
| `college:students:read` | Yes | Yes | Yes | Yes (dept-scoped) | Yes (dept-scoped) | Yes (assigned) | No |
| `college:students:write` | No | Yes | Yes | No | No | No | No |
| `college:staff:manage` | No | Yes | No | No | No | No | No |
| `college:analytics:read` | Yes | Yes | Yes | No | Yes (dept-scoped) | No | Yes |
| `college:drives:manage` | No | Yes | Yes | Yes (dept-scoped) | No | No | No |
| `college:outreach:manage` | No | Yes | Yes | Yes | No | No | No |
| `college:ai:review` | No | Yes | Yes | No | No | No | No |
| `college:skills:attest` | No | No | No | No | No | Yes | No |
| `college:audit:read` | Yes | Yes | Yes | No | No | No | No |
| `college:fairness:read` | No | Yes | Yes | No | No | No | No |

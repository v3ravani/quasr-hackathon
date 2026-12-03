# Versioned Eligibility Rules Engine & Appeals

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Reuse Principle:** Extends the existing Stage 3 deterministic eligibility engine (`evaluate_drive_eligibility` in `app/services/assessment_service.py`) and `drive_eligibility_rules` / `eligibility_appeals` tables. **LLMs must never make final eligibility decisions.**

---

## 1. Rule Lifecycle & Immutability

| State | Mutable? | Meaning |
|---|---|---|
| `draft` | Yes | Being configured/previewed by TPO; not visible to students or used for applications |
| `published` | **No (Immutable)** | Active version evaluating student eligibility; locked once published |
| `superseded` | **No (Immutable)** | Replaced by a newer `rule_version` (`v2`, `v3`...); retained for historical audit |
| `archived` | **No (Immutable)** | Retired drive/rule version retained for compliance |

- Editing a `published` rule set **always** creates a new `DriveEligibilityRule` row with `rule_version = previous + 1`, `updated_by`, `change_summary`, and `effective_at`.
- Existing `applications` retain the `rule_version` under which they were originally evaluated.

---

## 2. Deterministic Rule Criteria & Evaluation

Supported deterministic criteria in `criteria` JSON:
- `min_cgpa` (float) / `min_percentage` (float)
- `max_active_backlogs` (int)
- `allowed_department_ids` (`list[UUID]`), `allowed_program_ids`, `allowed_batch_ids`, `graduation_years`
- `required_verified_skills` (`list[normalized_skill_name]`) — **only** `student_skills.status == 'verified'` satisfies this (never `claimed` or `expired`)
- `min_mock_aptitude_pct` / `min_mock_coding_pct` (optional deterministic thresholds)
- `min_internships` / `required_certificates` (optional count checks)

### Cohort Impact Preview & Re-Evaluation Workflow
1. Officer configures draft rule set and clicks **Preview Impact** (`POST /api/v1/college/drives/{id}/rules/preview`) → returns eligible count, ineligible count, and breakdown by failure reason code without mutating state.
2. Officer publishes new version (`POST /api/v1/college/drives/{id}/rules`) → marks prior version `superseded`, sets new version `published`.
3. Officer runs **Evaluate Cohort** (`POST /api/v1/college/drives/{id}/evaluate`) → evaluates every active student in scope, storing per-rule pass/fail results, `reason_codes[]`, `rule_version`, and `evaluated_at`.

---

## 3. Student Appeals & Officer Resolution

1. Ineligible or `pending_review` student submits an appeal (`POST /api/v1/student/drives/{id}/appeal`) with `appeal_reason` and optional supporting evidence link.
2. Appeal enters TPO queue (`GET /api/v1/college/drives/{id}/appeals`, `status='pending'`).
3. TPO inspects student profile, academic record, and skill evidence, then approves or rejects (`POST /api/v1/college/drives/{id}/appeals/{appeal_id}/review`) with mandatory `review_notes`.
4. Approved overrides record `reviewed_by`, `reviewed_at`, `override_reason`, and an append-only `audit_logs` entry.

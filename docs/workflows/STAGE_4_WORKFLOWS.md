# Stage 4 Workflows Specification (`STAGE_4_WORKFLOWS.md`)

This specification defines the authoritative Stage 4 workflows and cross-cutting architecture, reconciled against `docs/audit/STAGE_0_4_AUDIT.md`.

## 4.0 Cross-Cutting Architecture
- **Tenant Isolation & RBAC:** Every organization-owned query passes through `tenant_repository.py` using `ctx.college_scope()` (`college_id`, `department_ids`, `batch_ids`). A test-time SQLAlchemy `do_orm_execute` / `before_flush` guard rejects unscoped tenant queries.
- **Tamper-Evident Audit Chain:** `audit_logs` stores per-tenant `seq`, `prev_hash`, and `hash = sha256(canonical_json(row_without_hash) + prev_hash)` allocated inside the same transaction, backed by SQLite `BEFORE UPDATE` / `BEFORE DELETE` triggers and `verify_audit_chain`.
- **Approval Queue ("AI helps, human decides"):** `candidacy_affecting_actions` lists actions requiring an approved `approval_requests` row matching the exact `payload_hash`. `apply_action()` in `governance_service.py` enforces this in the service layer so no route or agent can bypass approval.
- **Agent Contract:** Every agent implements `BaseAgent` (`name`, `version`, `input_schema`, `output_schema`, `run(ctx, input)`), returning `evidence_refs`, `confidence`, `limitations`, and `reason_codes`. Untrusted text is never placed in system prompts.
- **Background Jobs:** `jobs` table + worker loop (`backend/app/tasks/worker.py`) handles retries with backoff, idempotency keys, and per-tenant concurrency caps.
- **Privacy & Fairness Plumbing:** Small-cell suppression (`MIN_COHORT_SIZE=5`), verified-only academic records for eligibility, and `ExplainabilityPayload` schema.

## 4.1–4.3 Core College & Assessment Workflows
- **Staged Student Import:** `GET /college/students/import-template` -> `POST /college/students/import/stage` (dry-run validation, formula-injection sanitization) -> `POST /college/students/import/{batch_id}/confirm` (idempotent `jobs` worker execution, audited via file hash).
- **5-State Skill Lifecycle & Taxonomy:** `claimed -> observed -> evidence_linked -> verified -> expired` enforced in `transition_skill_state`, scheduled `run_skill_expiry_sweep`, `SkillAlias` resolution, and `self_reported` exclusion from verification.
- **Seeded Assessments & Hidden Tests:** Deterministic seeded `DriveBlueprint` / `AssessmentInstance` sampling and private hidden test-case grading via Judge0/OnlineCompiler.io.
- **Versioned Eligibility DSL:** Immutable `EligibilityRuleVersion` (`all`/`any`/`not` JSON DSL), `ELIGIBLE / NOT_ELIGIBLE / UNDETERMINED` evaluation from verified academics only, approval-gated publish (`eligibility_results_publish`), and appeal override rows.

## 4.4–4.12 Institutional Operations & Intelligence Workflows
- **Drives, Calendar & Offers:** Validated `DRIVE_TRANSITIONS`, venue/blackout conflict checks (`schedule_calendar_event_checked`), and `offer_record` approval gate.
- **JD Skill-Gap Profiler:** Untrusted JD sanitization, canonical + alias extraction, minimum sample-size guard, and `SkillGapAlert` creation.
- **Predictive Analytics & Fairness:** Transparent non-sensitive readiness scoring (`PREDICTION_FEATURE_NAMES`), internal `RiskSuggestion` -> `"needs support"` officer confirmation, and four-fifths `FairnessFlag` checks (`min_group_size=10`).
- **Outreach, Auto-Allocation & Recruiter Search:** Idempotent `jobs`-based mail dispatch, untrusted inbound email -> `DriveAllocationProposal` -> officer confirmation, and consent-filtered `search_authorized_candidates`.


# Stage 0–4 Audit Report (`STAGE_0_4_AUDIT.md`)

**Date:** 2026-12-03  
**Scope:** Stages 0–3 and existing Stage 4 implementation across `backend/`, `frontend/`, `docs/`, and `.github/workflows/ci.yml`.  
**Verification Method:** Direct code inspection, static query scanning, `pytest -v`, `alembic check`, and `npm run typecheck / lint / test / build`.

---

## 1. Severity-Sorted Findings Table

| ID | Stage | Severity | Evidence | Why It Matters | Fix | Tag |
|---|---|---|---|---|---|---|
| **AUD-001** | Stage 2 / 4 | **Blocker** | `backend/app/models/audit.py:20-48`, `backend/app/services/audit_service.py:9-40` | `audit_logs` lacks `seq`, `prev_hash`, `hash`, SQLite `BEFORE UPDATE` / `BEFORE DELETE` triggers, and chain verification. Audit records are not tamper-evident. | Add `seq`, `prev_hash`, `hash` columns (per-tenant hash chain allocated in-transaction), SQLite immutability triggers, and `verify_audit_chain` service/CLI/endpoint (Sub-stage 4.0). | `FIX-NOW` |
| **AUD-002** | Stage 3 / 4 | **Blocker** | `backend/app/services/assessment_service.py:573-576`, `backend/app/models/student.py:55-77` | `evaluate_drive_eligibility` falls back to any `AcademicRecord` when no current record exists and never checks `record_source` / `verified_by`. Student-typed CGPA/backlogs can drive eligibility. | Add `verified_by` / `verification_status` on `academic_records` and enforce that eligibility reads **only** college-verified academic fields; missing verified data yields `UNDETERMINED` (`MISSING_DATA`). | `FIX-NOW` |
| **AUD-003** | Stage 3 / 4 | **High** | `backend/app/services/assessment_service.py:324-345` | Coding runner posts `source_code` to Judge0/OnlineCompiler.io without evaluating hidden test cases; `Awarded = q.marks if status_id == 3 else 0.0` only checks single-run status without per-test-case assertions. | Store `hidden_test_cases` on coding questions and grade against visible + hidden test cases via the isolated sandbox runner. | `FIX-NOW` |
| **AUD-004** | Stage 1 / 4 | **High** | `backend/app/core/database.py:17-25` | `_configure_sqlite_engine` sets `PRAGMA foreign_keys=ON;`, but omits `PRAGMA journal_mode=WAL;` and `PRAGMA busy_timeout=5000;`. Concurrent background jobs + API writes risk `database is locked`. | Set `PRAGMA journal_mode=WAL;` and `PRAGMA busy_timeout=5000;` in `_configure_sqlite_engine` with a test verifying both pragmas. | `FIX-NOW` |
| **AUD-005** | Stage 2 / 4 | **High** | `backend/app/repositories/tenant_repository.py:1-134`, `backend/app/services/college_service.py` | No centralized `authorize(user, action, resource)` + no SQLAlchemy event hook rejecting unscoped tenant queries in tests; Stage 4 services query `Department`, `PlacementDrive`, `Recommendation`, etc. directly. | Add `authorize()` permission matrix, mandatory tenant-scoped repository helpers for all Stage 4 entities, and a test-time SQLAlchemy query/insert guard. | `FIX-NOW` |
| **AUD-006** | Stage 2 / 4 | **High** | `backend/app/models/college.py:24-98`, `backend/app/core/rbac.py:12-25` | `University` entity and `university_admin` / `mentor` roles do not exist; `college_admin` / `tpo` / `placement_coordinator` / `faculty` / `college_viewer` exist, but department scoping is only wired on `/college/students*` and not enforced across all Stage 4 analytics/drive/intervention endpoints. | Add optional `universities` table + `university_admin` / `mentor` roles and enforce `college_scope()` (`dept_ids`, `batch_ids`) across every Stage 4 endpoint. | `FIX-NOW` |
| **AUD-007** | Stage 4 | **High** | `backend/app/services/college_ai_service.py:29-331`, `backend/app/models/college_ops.py:37-93` | AI runs use `agent_runs` + `recommendations`, but lack a formal `candidacy_affecting_actions` policy table, payload-hash binding on `approval_requests`, and service-layer `apply_action()` enforcement blocking bypasses. | Implement `approval_requests`, `candidacy_affecting_actions`, and `apply_action()` service guard (Sub-stage 4.0) with bypass tests. | `FIX-NOW` |
| **AUD-008** | Stage 1 / 4 | **Medium** | `backend/app/tasks/__init__.py` (empty) | No DB-backed `jobs` table or worker loop exists for CSV bulk import, bulk mailing, PDF/Excel exports, JD analysis, prediction runs, expiry sweeps, or inbound email polling. | Implement `jobs` table and worker loop with retries, idempotency keys, and per-tenant concurrency cap (Sub-stage 4.0). | `FIX-NOW` |
| **AUD-009** | Stage 3 | **Medium** | `backend/app/models/student.py:92-120`, `backend/app/services/student_profile_service.py:73-100` | `StudentSkill.status` implements 3 states (`claimed`, `verified`, `expired`) while PS defines 5 (`Claimed`, `Observed`, `Evidence-linked`, `Verified`, `Expired`); `SkillEvidence.processing_state` partially tracks `evidence_linked`, but `observed` is not surfaced as a skill state and expiry is only checked on evaluation, not via a scheduled sweep job. | Support all 5 canonical states in the data model (UI groups as Claimed / Verified / Expired) and add a scheduled expiry sweep job. | `DEFER` (Sub-stage 4.0 / 4.2) |
| **AUD-010** | Stage 3 / 4 | **Medium** | `backend/app/services/assessment_service.py:133,159-172` | Aptitude sampling uses `random.sample(...)` (non-deterministic seed) and coding/interview rounds return all questions in `sequence_order` rather than seeded per-student blueprint sampling with a pool-size guard. | Implement deterministic `seed = hash(student_id, blueprint_id, attempt_no)`, persist `assessment_instances` with question versions, and enforce minimum pool-size guard. | `DEFER` (Sub-stage 4.2) |
| **AUD-011** | Stage 3 / 4 | **Medium** | `backend/app/models/student.py:80-90` | `skills` table has `taxonomy_code` (nullable, clean — no fabricated codes), but lacks a `skill_aliases` table and officer taxonomy review queue for JD extraction. | Add `skill_aliases` and `taxonomy_review_queue` in Sub-stage 4.2 / 4.6. | `DEFER` (Sub-stage 4.2 / 4.6) |
| **AUD-012** | Stage 4 | **Medium** | `backend/app/services/college_service.py`, `backend/app/models/college_ops.py` | Existing Stage 4 code covers 13 tables and 20+ endpoints, but lacks: small-cell suppression (`MIN_COHORT_SIZE`), `job_descriptions` ingestion + prompt-injection guards, `eligibility_rule_versions` DSL with `UNDETERMINED` reason codes, `inbound_emails` auto-allocation, `student_outcomes` + official NAAC/NIRF exports, and minimum group size guard on fairness checks. | Refactor and extend existing Stage 4 modules incrementally across Sub-stages 4.0–4.12. | `DEFER` (Sub-stages 4.0–4.12) |
| **AUD-013** | Stage 3 | **Low** | `backend/app/integrations/connectors.py:173-542` | GitHub OAuth is real (read-only, Fernet-encrypted token at rest, idempotent repo sync). LeetCode/Codeforces/CodeChef are handle-linked (`public_handle`), with LeetCode returning `partial` and honest manual-evidence note; however, handle-linked records must be explicitly tagged `self_reported` so they can never auto-promote a skill to `verified`. | Tag non-API coding platform records `self_reported` and exclude them from `verified` promotion. | `DEFER` (Sub-stage 4.2) |

---

## 2. Stage-by-Stage Audit Summary

### A.1 Stage 0 — Documentation Consistency
1. **Skill states:** PS specifies 5 states (`Claimed`, `Observed`, `Evidence-linked`, `Verified`, `Expired`); `stages.md` and `models/student.py` use 3 (`claimed`, `verified`, `expired`). **Resolution:** Store all 5 states in the data model; UI groups them cleanly into Claimed / Verified / Expired.
2. **Verification policy vs AI:** Implemented deterministically in `student_profile_service.py:73` (`v1.0` rules: strong evidence or ≥2 distinct evidence items). LLM never issues a `verified` verdict.
3. **SQLite vs RLS:** SQLite lacks native RLS. **Resolution:** `tenant_repository.py` + `college_id` composite indexes + test-time SQLAlchemy query guard + cross-tenant test suite (Postgres RLS migration path documented).
4. **Role hierarchy:** `College > Department > Program > Batch > StudentProfile` exists; `University` and `MENTOR` / `UNIVERSITY_ADMIN` roles are missing (`AUD-006`).
5. **PS features missing from stage mapping:** Mock-drive question bank & blueprints (4.2), Bulk mailing + reply tracking (4.8), Auto drive allocation from company email (4.9), Fairness check (4.12), NAAC/NIRF exports + PDF/Excel (4.5, 4.11), Eligibility appeals (4.3), One-click resume generation (Stage 3, verified working via PyMuPDF), Target companies + skill gap (Stage 3 + 4.6), Mentor sign-off (4.1 / 4.7), Tamper-evident audit trail (4.0), Open Badges 3.0 / W3C VC (Stage 7/8).
6. **Stage 3 -> Stage 4 dependencies:** Stage 3 `drives`, `eligibility`, and `mock-drives` currently read `PlacementDrive`, `DriveEligibilityRule`, and `AssessmentQuestion`. Sub-stages 4.2 and 4.3 will upgrade the underlying engines and rewire Stage 3 cleanly.
7. **Stage 4 vs Stage 6 / 7 overlap:** Resolved via Phase B §B.1 boundaries (Stage 4 owns authoritative tables and deterministic providers; Stage 6 wires company UI; Stage 7 swaps in Gemini/LangGraph).
8. **Source of truth for academics:** Currently unverified student `AcademicRecord` can be read by eligibility (`AUD-002`). Must restrict eligibility to college-verified records only.

### A.2 Stage 1 — Foundation
- `PRAGMA foreign_keys=ON`: **Verified** (`database.py:23`, tested in `test_sqlite_foreign_keys_enforced`). WAL mode and `busy_timeout` missing (`AUD-004`).
- Alembic: `alembic check` passes cleanly (`No new upgrade operations detected.`).
- Timestamps & IDs: UTC (`datetime.now(UTC)`) and UUIDv4 string primary keys used consistently.
- API envelope & logging: `SuccessResponse` / `AppException` uniform error envelope verified (`test_standard_error_envelope_on_404`).
- Background jobs: Missing (`AUD-008`).
- CI: `.github/workflows/ci.yml` exists.

### A.3 Stage 2 — Auth & Tenancy
- **Auth:** Argon2id (`security.py:17`), SHA-256 hashed opaque session/reset/verification tokens, sliding-window login rate limiter (`SlidingWindowRateLimiter`), timing-constant dummy password check (`verify_dummy_password`).
- **Tenancy query scan:** Static scan of `backend/app/**/*.py` confirmed zero raw SQL queries (`text("SELECT 1")` only in health check) and zero `session.query(` calls. All ORM queries use SQLAlchemy 2.0 `select(...)`. However, Stage 4 routes/services query `college_ops` models directly rather than through a mandatory tenant-scoped repository + test-time query guard (`AUD-005`), and `dept_ids` scope is not enforced across all Stage 4 analytics/drive endpoints (`AUD-006`).
- **Tests:** `test_stage2_auth_tenancy.py` passes (4 tests covering registration, session rotation, rate limiting, and multi-tenant isolation). Needs expanded cross-tenant CRUD/export matrix per Stage 4 resource.

### A.4 Stage 3 — Student Platform (14 Pipelines)
1. **Profile & completeness:** **Working** (`student_profile_service.py:32-70`, computed from 9 real sections, independent of PDF).
2. **GitHub:** **Working** (Read-only OAuth, Fernet-encrypted token, idempotent multi-repo sync, consent-gated).
3. **LeetCode/CodeChef/Codeforces:** **Partial** (Handle-linked; non-API handles need explicit `self_reported` flag per `AUD-013`).
4. **Evidence model & file uploads:** **Working** (`files` + `skill_evidence`, outside public web root).
5. **Skill lifecycle:** **Partial** (3 states implemented vs 5 in PS; no scheduled expiry job; no college-side mentor sign-off endpoint yet — `AUD-009`).
6. **Skill taxonomy:** **Partial** (Canonical `skills` table with null `taxonomy_code`, no `skill_aliases` or review queue — `AUD-011`).
7. **Skill gap:** **Working** (`compute_company_skill_matches` compares verified/claimed skills against `JobSkill` rows; will link to JD-derived demand in 4.6).
8. **Mock drive:** **Partial** (30 aptitude + 2 coding + interview exist, OnlineCompiler.io / Judge0 integration exists without in-process `exec`, **but** aptitude sampling is unseeded `random.sample`, coding/interview sets are not per-student sampled, and hidden test cases are not graded — `AUD-003`, `AUD-010`).
9. **Report & learning path:** **Working** (Round scores, weak topics, and evidence-producing tasks generated from attempts/gaps).
10. **Drives & eligibility (student side):** **Partial** (Reads `PlacementDrive` & `DriveEligibilityRule`, but falls back to unverified `AcademicRecord` — `AUD-002`).
11. **Privacy & consent:** **Working** (`consent_records` versioned & revocable; under-18 check in `student.py:88`).
12. **Resume:** **Working** (One-click PyMuPDF PDF generation from structured profile).
13. **Appeals:** **Working (data model + student submit)** (`EligibilityAppeal` exists; officer review needs approval queue integration in 4.3).
14. **Notifications:** **Working** (Derived from real DB events in `get_student_overview`).

### A.5 Stage 4 — Existing Implementation Inventory
- **Models (`models/college_ops.py`, `models/placement.py`):** 13 Stage 4 tables (`agent_runs`, `recommendations`, `candidate_access`, `cohort_interventions`, `intervention_participants`, `industry_jd_sources`, `industry_job_descriptions`, `placement_predictions`, `email_templates`, `outreach_campaigns`, `outreach_recipients`, `calendar_events`, `report_snapshots`) + `PlacementDrive`, `DriveEligibilityRule`, `EligibilityAppeal`, `Application`. **Disposition:** **Keep & Refactor** (extend with `audit_logs` hash chain, `approval_requests`, `candidacy_affecting_actions`, `jobs`, `eligibility_rule_versions`, `student_outcomes`, `fairness_flags`, `inbound_emails`).
- **API & Services (`api/v1/college.py`, `services/college_service.py`, `services/college_ai_service.py`):** **Keep & Refactor** into sub-stage 4.0–4.12 modules with `authorize()`, `apply_action()`, `jobs`, and missing acceptance criteria.
- **Frontend (`frontend/app/college/**`):** 13 Next.js App Router pages exist and build statically (HTTP 200). **Keep & Wire** to upgraded Stage 4 endpoints.
- **Tests (`tests/test_stage4_college_platform.py`, `frontend/tests/college.test.tsx`):** Passing, **Keep & Expand** with Phase D acceptance tests.

---

## 3. `FIX-NOW` Plan (Before Phase B Implementation)
1. **AUD-004:** Add `PRAGMA journal_mode=WAL;` and `PRAGMA busy_timeout=5000;` to `backend/app/core/database.py` + unit test.
2. **AUD-002:** Enforce college-verified academic records in `evaluate_drive_eligibility` (`backend/app/services/assessment_service.py`) + unit test confirming student-entered unverified CGPA yields `UNDETERMINED` (`MISSING_DATA`).
3. **AUD-001, AUD-005, AUD-006, AUD-007, AUD-008:** Implement cleanly in **Sub-stage 4.0** (cross-cutting foundation) as the first code step after Phase B spec approval.

---

## 4. Decisions Needed (Awaiting User Approval)
1. **Code-judging sandbox:** **OnlineCompiler.io (Judge0-compatible)** is already wired in `assessment_service.py`. *Recommendation:* Keep OnlineCompiler.io / Judge0-compatible HTTP runner and add hidden test-case grading on top of it.
2. **Email transport & inbound mail:** *Recommendation:* Standardize on **SMTP (outbound) + IMAP polling / pasted-email fallback (inbound)** via the `jobs` queue so no third-party webhook infrastructure is required for local/hackathon demos.
3. **College approval by platform admin:** *Recommendation:* Keep `status="active"` auto-approved by default for hackathon demo (`REQUIRE_PLATFORM_ADMIN_APPROVAL=false` env switch).
4. **Scope boundary (Stage 4 vs 5–6):** *Recommendation:* Apply §B.1 exactly — Stage 4 owns the authoritative `drives`, `applications`, `offers`, and `candidate_access` tables/services; Stage 5/6 build recruiter UIs on top of them.
5. **Placement Rate denominator & opt-out handling:** *Recommendation:* `Placement Rate = placed_students / (registered_students - opted_out_higher_studies)`, displaying both numerator and denominator in UI and exports.
6. **Skill state model & verification thresholds:** *Recommendation:* Support all 5 states in DB (`claimed`, `observed`, `evidence_linked`, `verified`, `expired`), group in UI as Claimed / Verified / Expired, and require ≥1 strong evidence item (`assessment`, `certificate`, `mentor_attestation`, `lab`) or ≥2 distinct items within 365 days for `verified`.
7. **NAAC / NIRF template versions:** *Recommendation:* Target **NIRF Engineering/Overall 2025** & **NAAC SSR Criterion 5 (5.2.1 / 5.2.2)** placement & higher-studies tables, labelling exports `"Prepared for officer verification"` with explicit source attribution.

---

## 5. Verification Commands Executed
- `wsl -d Ubuntu -- bash -lc "cd /mnt/d/Hackathon/quasr-hackathon/backend && ~/.venvs/quasr/bin/pytest -v && ~/.venvs/quasr/bin/alembic check"` -> **15 passed, 1 warning in 14.84s**; `alembic check`: **No new upgrade operations detected.**
- `cd frontend; npm run typecheck; npm run lint; npm test; npm run build` -> **typecheck passed**, **lint passed**, **4 test files / 13 tests passed**, **30/30 Next.js static routes built**.

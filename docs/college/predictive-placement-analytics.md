# Predictive Placement Analytics

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Module:** College Platform — Early Risk Identification & Cohort Forecasting  
**Primary AI Boundary:** Forecasts and support suggestions require officer inspection and approval. **An AI prediction must never automatically label a student as failing, at-risk, or unsuitable, nor block drive eligibility.**

---

## 1. Purpose & Definitions

- **Confirmed Placement Rate (Official):**  
  `count(distinct students in batch with offer.status == 'accepted') / count(eligible_participating_students_in_batch) * 100`  
  Always reported separately from forecasted placement rate.
- **Forecasted Placement Rate (Estimated):**  
  Statistical/model-based probability aggregate over active participating students in a batch at a defined prediction horizon (`30d`, `60d`, `90d`, `end_of_season`), explicitly labeled as an **estimate** with a confidence interval and data-completeness indicator.

---

## 2. Minimum Historical Data & Insufficient-Data State

- **Minimum Historical Threshold:** At least **20 confirmed historical placement outcomes** (from prior drives/batches within the institution or equivalent baseline) are required before training or calibrating predictive weights.
- **Insufficient-Data State:** When historical records `< 20`:
  - The system **must not** emit an opaque ML probability.
  - Instead, it switches to a **Transparent Readiness Baseline** (weighted deterministic indicator from academic eligibility coverage, verified skill ratio, and mock-drive performance) and displays an explicit banner:  
    `"Insufficient historical placement data (< 20 confirmed outcomes). Showing deterministic readiness baseline rather than a trained forecast."`

---

## 3. Documented Prediction Features

All features are derived strictly from authorized, tenant-scoped records:

| Feature | Source Table(s) | Deterministic Calculation |
|---|---|---|
| `verified_skill_ratio` | `student_skills`, `job_skills` | Verified skills matching active target roles / total mandatory role skills |
| `skill_gap_count` | `student_skills`, `job_skills` | Count of unverified mandatory skills across top target roles |
| `academic_eligibility_pass_rate` | `academic_records`, `drive_eligibility_rules` | % of published drives where student passes academic criteria |
| `mock_aptitude_pct` | `assessment_attempts` (`aptitude`) | Latest/mean evaluated aptitude score % |
| `mock_coding_pct` | `assessment_attempts` (`coding`) | Latest/mean evaluated coding score % |
| `mock_interview_pct` | `assessment_attempts` (`interview`) | Latest/mean evaluated interview score % |
| `learning_progress_pct` | `learning_paths`, `learning_activities` | Completed activities / total activities |
| `learning_consistency_score` | `learning_activities`, `assessment_attempts` | Activity/attempt cadence over trailing 30 days |

---

## 4. End-to-End Prediction & Officer Review Workflow

1. **Trigger:** Officer clicks **Generate Batch Forecast** (`POST /api/v1/college/intelligence/placement-prediction`) or scheduled weekly refresh runs.
2. **Data Validation:** Check missing academic records, unverified profiles, and historical sample size (`>= 20` check).
3. **Baseline / Model Execution:** Compute cohort-level estimated placement rate + per-student support priority (`high_support_recommended`, `moderate_support`, `on_track`) with top contributing factors (e.g., `mock_coding_pct = 35%`, `missing_mandatory_skills = ["SQL", "Docker"]`).
4. **Output Storage:** Persist `agent_runs` (`status='requires_review'`) and `placement_predictions` + `recommendations` (`review_status='pending_review'`).
5. **Officer Review Queue:** TPO opens **Predictive Analytics → Support Queue**, inspects student evidence, and chooses:
   - **Approve Intervention:** Assigns mentor, training initiative (`cohort_interventions`), or mock reassessment.
   - **Edit / Override:** Adjusts priority or notes.
   - **Dismiss:** Records reason; no label or intervention applied.
6. **Outcome Tracking & Calibration:** Once placement season closes, compare predicted bands vs confirmed `offers` (`accepted`), compute Brier score / calibration error, false positives, false negatives, and demographic/department parity (four-fifths rule).

---

## 5. Fairness, Drift & Guardrails

- **No Automated Rejection:** Predictions never feed `drive_eligibility_rules` or `shortlists`.
- **Fairness Monitoring:** Compare support-flag rates and forecast error across departments and batches (`GET /api/v1/college/analytics/fairness`) to detect disparate error rates.
- **Model/Rule Versioning:** Every `placement_predictions` row records `model_version`, `feature_snapshot_at`, `confidence_score`, and `data_completeness_pct`.

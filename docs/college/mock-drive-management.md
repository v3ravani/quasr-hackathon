# Mock Drive & Assessment Management

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Reuse Principle:** Reuses Stage 3 `assessments`, `assessment_questions`, `assessment_attempts`, `assessment_responses`, and the isolated Judge0/OnlineCompiler.io coding execution boundary. **Do not create a separate incompatible assessment engine.**

---

## 1. Institutional Question Bank & Versioning

TPOs and authorized faculty/coordinators can manage institutional question banks scoped to `college_id` (alongside platform baseline banks where `college_id IS NULL`):

- **Question Types:** `aptitude` (Quantitative, Logical, Verbal, CS Fundamentals), `coding` (sample + hidden test cases, starter code, 10 marks standard), `interview` (role-specific rubric prompts).
- **Versioning & Lifecycle:**
  - States: `draft` → `pending_approval` → `approved` → `archived`.
  - Editing a question used in prior `assessment_attempts` creates a new version (`version` incremented) so historical attempt scores and explanations remain immutable.

---

## 2. Assessment Configuration & Scheduling

1. Officer selects/creates an `Assessment` configuration:
   - Title, `assessment_type` (`aptitude`, `coding`, `interview`), `target_role`, `duration_minutes`, `total_marks`, `scheduled_start`, `scheduled_end`, target `batch_id`/`department_id`.
   - Question selection rule: fixed question list OR randomized draw from approved bank (e.g., 30 aptitude MCQs, 2×10 coding problems).
2. System assigns assessment to selected batch/students and emits notifications.
3. Students complete rounds via the existing Stage 3 Mock Drive runner; coding submissions execute **only** via the isolated Judge0-compatible runner.
4. Officers view round-wise cohort analytics: participation rate, mean/median score, topic-level accuracy, and recurring weak topics feeding `cohort_interventions`.

---

## 3. AI-Assisted Interview Question Generation Workflow

1. **Trigger:** Officer selects `target_role`, `required_skills[]`, `difficulty`, and `count` (`POST /api/v1/college/mock-drives/questions/generate`).
2. **AI Execution (`agent_runs`):** LangGraph + Gemini generates structured questions containing:
   - `prompt`, `topic`, `intended_skill`, `difficulty`, `marks`, and `rubric[]` (evaluation criteria).
3. **Mandatory Human Gate:** Generated questions are stored with `review_status='pending_approval'` and `is_active=False`. **They cannot be added to any student-facing assessment until approved.**
4. **Officer Review:** TPO reviews, edits wording/rubric, approves (`is_active=True`, `approved_by=ctx.user.id`), or rejects (`audit_logs` recorded).

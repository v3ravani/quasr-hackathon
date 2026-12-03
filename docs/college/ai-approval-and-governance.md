# AI-Assisted Operations, Approval & Governance Framework

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Architecture Alignment:** Implements the LangGraph + Gemini + Deterministic Validation + Human Review architecture defined in `docs/platform/ai-agents-and-intelligence.md` using `agent_runs` and `recommendations`.

---

## 1. Common Agent Execution Pipeline

Every College Platform AI workflow (Industry Skill-Gap Profiler, Predictive Placement Analytics, Interview Question Generator, Company Slot Extractor) **must** execute through this 9-step pipeline:

1. **Authorized Trigger:** User action or scheduled job passes FastAPI RBAC (`require_permissions(...)`) and tenant scope (`college_id`).
2. **Context Scoper:** Deterministic Python repository collects **only** permitted, consent-checked, tenant-scoped records (never raw credentials, never cross-college data).
3. **LangGraph Workflow:** Orchestrates structured steps (extract → normalize → deterministic compare → explain).
4. **Gemini LLM Call (with `prompt_version` & `model_name`):** Generates structured JSON matching a strict Pydantic output schema.
5. **Validation Layer:** Rejects malformed JSON, hallucinated skill IDs, or unsupported claims; enforces quantitative calculations via Python/SQL (not LLM arithmetic).
6. **Evidence & Limitations Metadata:** Attaches `sources[]`, `confidence_score`, `data_completeness_pct`, and `limitations` to output.
7. **Review Queue Routing:** Persists `agent_runs` (`status='requires_review'`) and `recommendations` (`review_status='pending_review'`).
8. **Human Officer Decision:** Authorized TPO/College Admin inspects evidence and clicks **Approve**, **Edit & Approve**, or **Reject** (`POST /api/v1/college/ai-queue/{id}/review`).
9. **Controlled Execution & Audit:** Only `approved` outputs trigger downstream actions (creating `cohort_interventions`, activating `assessment_questions`, creating `calendar_events`). Every step records `audit_logs`.

---

## 2. Hard AI Boundaries (Never Permitted Without Human Approval)

| Action | AI Role | Hard Prohibition |
|---|---|---|
| Student Eligibility | None (100% deterministic) | AI **never** evaluates or overrides drive eligibility |
| Placement Risk | Suggests support priority + factors | AI **never** labels a student "failing" or "unsuitable" automatically |
| Drive Scheduling | Extracts proposed dates from email | AI **never** confirms or publishes a drive without TPO approval |
| Bulk Outreach | Drafts template copy | AI **never** sends emails without officer preview & confirmation |
| Interview Questions | Proposes role/skill rubric questions | AI **never** activates questions without TPO approval |
| Private Disclosure | None | AI **never** discloses student PII/evidence to external companies |

---

## 3. Retry, Failure & Observability Contract

- **Timeouts & Retries:** Gemini API calls use a 20s timeout with up to 2 exponential-backoff retries on transient `429`/`5xx`.
- **Graceful Degradation:** If `GEMINI_API_KEY` is unset or the provider is unavailable, `agent_runs.status` is set to `failed` with `error_code='AI_PROVIDER_UNAVAILABLE'`; deterministic analytics, eligibility, and manual workflows continue operating normally.
- **Audit Fields:** Track `agent_type`, `prompt_version`, `model_version`, `requested_by`, `reviewer_id`, `review_status`, `reviewed_at`, `correlation_id`.

# Bulk Company Mailing & Outreach

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Module:** College Platform — Institutional Employer Outreach & Communication Tracking

---

## 1. Purpose & Honest Delivery Semantics

Allows TPOs and Placement Coordinators to invite verified/directory companies to campus placement drives using reusable templates, deduplication, rate limiting, and explicit provider-backed delivery tracking.

> **Honest Delivery Rule:** Accepting a send request into the backend queue (`queued`) must **never** be reported as `delivered`. Delivery, bounce, and failure states are updated strictly from email provider responses/webhooks. Reply tracking is supported only via configured inbound webhook/reply-to forwarding or manual officer logging — never by assuming access to arbitrary company inboxes.

---

## 2. Reusable Templates & Variables

- **`email_templates` (`college_id` scoped):**
  - Fields: `id`, `college_id`, `name`, `subject_template`, `body_template`, `variables` (e.g., `{{company_name}}`, `{{tpo_name}}`, `{{college_name}}`, `{{batch_year}}`, `{{drive_window}}`), `created_by`, `updated_at`.
- Preview renders each recipient's resolved subject & body before campaign confirmation.

---

## 3. Campaign Execution Workflow

1. **Selection & Filtering:** Officer filters institutional/platform company directory by `industry`, `location`, `verification_status`, or past engagement.
2. **Validation & Deduplication:**
   - Remove duplicate email addresses within the campaign.
   - Flag invalid syntax or opted-out/unsubscribed addresses (`unsubscribed=True`).
3. **Preview & Confirmation:** Officer reviews recipient count, excluded duplicates/invalid addresses, and sample rendered email, then clicks **Confirm & Send** (`POST /api/v1/college/company-invitations`).
4. **Queued Execution & Rate Limiting:**
   - Persist `outreach_campaigns` (`status='queued'` → `'sending'` → `'completed'`/`'partial_failure'`) and per-recipient `outreach_recipients` (`status='queued'`).
   - Background worker sends via abstract `EmailProvider` interface (SMTP/Resend/SES adapter) with per-minute rate limit and exponential-backoff retry (max 3 attempts) on transient `5xx`/network errors.
5. **Tracking & Follow-Up:**
   - Recipient states: `queued` → `sent` → `delivered` | `bounced` | `failed` | `replied`.
   - Officer can log manual replies, update company engagement status (`interested`, `declined`, `scheduled`), and convert an interested response into a `calendar_events` / `placement_drives` draft.
   - Every campaign confirmation, send failure, and status change is written to `audit_logs`.

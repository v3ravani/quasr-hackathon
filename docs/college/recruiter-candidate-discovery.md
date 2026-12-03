# Recruiter Candidate Discovery & Access Control

**Stage:** Stage 4 (Planning Specification — Awaiting Approval)  
**Reuse Principle:** Reuses `candidate_access`, `shortlists`, `shortlist_candidates`, `consent_records`, and `student_profiles.profile_visibility` across College (`college_id`) and Company (`company_id`) boundaries.

---

## 1. Access & Consent Gate (Dual-Lock)

A recruiter can discover or view a student **only when all 3 gates pass**:
1. **Institutional Gate (`candidate_access`):** TPO/College Admin has granted active access (`status == 'active'`, scoped to `company_id`, `college_id`, optional `batch_id`/`drive_id`, `expires_at > now`).
2. **Student Visibility Gate (`student_profiles.profile_visibility`):**
   - `private`: Hidden from all external recruiters.
   - `college_only`: Visible to college staff, hidden from external recruiter search.
   - `approved_companies` / `public_verified`: Discoverable by officer-approved companies.
3. **DPDP Consent Gate (`consent_records`):** Active `employer_sharing` consent (`status == 'granted'`, and for under-18 students, verified `parental_consent`).

---

## 2. Search & Explainable Matching Workflow

1. **Access Request / Grant:** Recruiter requests campus discovery access, or TPO proactively grants `candidate_access` (`POST /api/v1/college/recruiter-access`) with scope (`batch_id`, `drive_id`, `expires_at`).
2. **Filtered Search:** Recruiter searches by `required_verified_skills[]`, `branch/department`, `graduation_year`, or `target_role`.
3. **Verified-First Display:**
   - System ranks and returns only authorized students.
   - **Verified** skills (with evidence count & verification timestamp) are strictly separated from **Claimed** skills.
   - Every match displays an **explainable skill breakdown** (`matched_verified_skills`, `missing_skills`, `match_score`, `explanation`) — never secret/opaque scores.
4. **Shortlisting & Disclosure:** Recruiter adds candidates to `shortlists` or requests full contact/resume disclosure where gated; TPO approves if institutional policy requires confirmation.
5. **Revocation & Audit:** TPO can revoke `candidate_access` at any time (`DELETE /api/v1/college/recruiter-access/{id}`). Every search query, profile view, disclosure, and revocation writes to `audit_logs` (`actor_id`, `organization_id`, `correlation_id`).

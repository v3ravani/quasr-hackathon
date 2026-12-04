# Platform Metrics & Ratio Definitions

Every KPI and ratio rendered in Design System v2 has an explicit database-backed formula. No opaque or unexplainable scores are used anywhere in the platform.

---

## 1. Transparent Skill Match Ratio
- **Label:** `Skill match`
- **Formula:** `verified_required_skills / total_required_skills` (expressed as a rounded percentage `0–100%`, with numerator and denominator always inspectable in the breakdown popover).
- **Criteria:** A required skill counts toward the numerator when the candidate holds a skill proof in `verified` or `evidence_linked` state (and not expired) matching the job's canonical taxonomy skill or approved alias.

## 2. Company Overview KPIs
| KPI | Formula | History / Delta Rule |
|---|---|---|
| **Active Job Roles** | `COUNT(jobs WHERE company_id = :cid AND status = 'published')` | Delta shown only when prior 30-day period snapshot exists; otherwise `—` and `"Not enough history yet"`. |
| **Candidates in Your Access** | `COUNT(DISTINCT student_profiles)` inside active, non-expired `recruiter_access_grants` where `consent_given = true`. | Same prior-period rule; sparkline shown only when ≥ 4 data points exist. |
| **Shortlisted Candidates** | `COUNT(DISTINCT shortlist_entries.student_id)` across the company's shortlists. | Same prior-period rule. |
| **Offers Recorded** | `COUNT(offer_records)` linked to the company's Stage 4 placement drives. | Same prior-period rule. |
| **Pipeline Conversion Rate** | `offers_recorded / candidates_in_access` (formula shown in tooltip). | Shows `0%` when denominator is 0. |

## 3. College Overview KPIs
| KPI | Formula |
|---|---|
| **Placement Rate** | `placed_students / eligible_students_in_active_batches` (numerator & denominator shown on hover). |
| **Verified Skill Coverage** | `students_with_at_least_one_verified_skill / total_students`. |
| **Skill-Gap Closure Rate** | `closed_skill_gap_interventions / total_skill_gap_interventions`. |
| **Offers Recorded** | `COUNT(offer_records)` for the college's active placement drives. |

## 4. Student Overview KPIs
| KPI | Formula |
|---|---|
| **Profile Completeness** | Weighted completion across academic records, skills, projects, and resume upload (`0–100%`). |
| **Verified Skills** | `COUNT(student_skills WHERE proof_state IN ('verified', 'evidence_linked'))`. |
| **Mock Drive Readiness** | Latest composite mock drive score (`aptitude`, `coding`, `interview`) or `—` when no attempt exists. |
| **Eligible Drives** | `COUNT(placement_drives WHERE eligibility_status = 'eligible')`. |

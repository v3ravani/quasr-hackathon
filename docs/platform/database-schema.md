# Database Schema

## 1. Purpose

This document defines the initial database structure for the Agentic Placement Intelligence Platform.

The platform will use SQLite with SQLAlchemy as the ORM.

The database must support exactly three dashboards:

1. Student
2. College
3. Company

All three dashboards will use a shared database with controlled access to their respective records.

The schema should prioritize data integrity, clear relationships, tenant isolation, and maintainability.

## 2. Database Design Principles

- Use UUIDs or consistent unique identifiers for primary keys.
- Use foreign keys to maintain relationships.
- Use appropriate unique constraints.
- Add indexes to frequently searched fields.
- Store timestamps in UTC.
- Use explicit status fields.
- Avoid unnecessary duplication.
- Preserve important historical records.
- Use transactions for related database operations.
- Associate college-owned records with a college tenant.
- Associate company-owned records with a company organization.
- Enforce access restrictions in backend services and repositories.

SQLite foreign key enforcement must be enabled for database connections.

## 3. Core Entity Groups

The database is divided into the following groups:

| Group | Main Entities |
|---|---|
| Authentication | users, roles, user_roles, sessions |
| College | colleges, departments, programs, batches, college_staff (via user_roles scoping) |
| Student | student_profiles, academic_records, skills, student_skills, projects, certificates, experiences, achievements, professional_links, resume_configurations, consent_records |
| Integrations | platform_accounts, imported_records, sync_logs |
| Verification | skill_evidence, verification_records |
| Learning | learning_paths, learning_activities, assessments, assessment_questions, assessment_attempts, assessment_responses |
| Company | companies, company_members |
| Jobs | job_openings, job_versions, job_skills, job_eligibility, job_colleges |
| Discovery | candidate_access, shortlists, shortlist_candidates |
| Placement & Recruitment | placement_drives, drive_eligibility_rules, eligibility_appeals, recruitment_campaigns, campaign_colleges, recruitment_stages, applications, application_events, interviews, offers |
| Intelligence | agent_runs, recommendations |
| Platform | notifications, files, audit_logs |

## 4. Authentication Tables

### 4.1 users

Stores common account information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| email | String | Unique email |
| password_hash | String | Hashed password |
| full_name | String | User name |
| account_status | String | Active, pending, suspended |
| email_verified | Boolean | Verification status |
| created_at | DateTime | Creation time |
| updated_at | DateTime | Last update |

### 4.2 roles

Stores supported platform roles.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | String | Role name |
| description | Text | Role description |

Canonical roles (`roles.name`):

- `student`
- `college_admin`
- `tpo` (alias: `placement_officer`)
- `placement_coordinator`
- `faculty`
- `college_viewer` (alias: `analyst`, `read_only_staff`)
- `company_admin`
- `recruitment_manager`
- `recruiter`
- `hiring_manager`
- `interviewer`
- `company_viewer` (alias: `viewer`, `read_only_member`)

### 4.3 user_roles

Connects users to roles, organizational contexts, and optional college department/batch scope.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | User reference |
| role_id | UUID | Role reference |
| college_id | UUID | Optional college context |
| department_id | UUID | Optional department scope (for college staff) |
| batch_id | UUID | Optional batch scope (for college staff) |
| company_id | UUID | Optional company context |
| status | String | Active, invited, disabled |
| invited_by | UUID | Optional inviting user reference |
| created_at | DateTime | Assignment time |
| updated_at | DateTime | Last update |

A user may have different authorized roles in different organizational contexts. College staff (`faculty`, `placement_coordinator`, `college_viewer`) may be restricted to specific departments or batches via `department_id` and `batch_id`.

## 5. College Tables

### 5.1 colleges

Stores institution information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | String | College name |
| code | String | Institution code |
| email | String | Official email |
| address | Text | Address |
| website | String | Website |
| status | String | Institution status |
| created_at | DateTime | Creation time |

### 5.2 departments

Stores college departments.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| college_id | UUID | College reference |
| name | String | Department name |
| code | String | Department code |

### 5.3 programs

Stores academic programs.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| college_id | UUID | College reference |
| department_id | UUID | Department reference |
| name | String | Program name |
| degree_type | String | Degree type |
| duration_years | Integer | Program duration |

### 5.4 batches

Stores student batches.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| college_id | UUID | College reference |
| program_id | UUID | Program reference |
| admission_year | Integer | Admission year |
| graduation_year | Integer | Expected graduation year |
| batch_name | String | Batch identifier |

All college-owned records must be scoped to the correct college.

## 6. Student Tables

### 6.1 student_profiles

Stores the main student profile.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | User reference |
| college_id | UUID | College tenant |
| department_id | UUID | Department reference |
| program_id | UUID | Program reference |
| batch_id | UUID | Batch reference |
| student_number | String | Institution student ID |
| date_of_birth | Date | Optional date of birth |
| phone | String | Optional phone |
| location | String | Optional location |
| profile_visibility | String | Sharing preference |
| profile_completion | Float | Completion percentage |
| created_at | DateTime | Creation time |
| updated_at | DateTime | Last update |

A student profile must belong to the appropriate college tenant.

### 6.2 academic_records

Stores academic information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| qualification | String | Qualification |
| institution | String | Institution |
| score | Float | Score or CGPA |
| start_year | Integer | Start year |
| end_year | Integer | Completion year |
| record_source | String | Source of information |

### 6.3 skills

Stores normalized skills.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | String | Skill name |
| normalized_name | String | Standardized name |
| category | String | Skill category |
| taxonomy_code | String | Optional taxonomy reference |

### 6.4 student_skills

Connects students to skills.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| skill_id | UUID | Skill reference |
| status | String | Claimed, verified, expired |
| proficiency | String | Optional proficiency |
| source | String | Student, import, assessment |
| created_at | DateTime | Creation time |
| updated_at | DateTime | Last update |

### 6.5 projects

Stores student projects.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| title | String | Project title |
| description | Text | Project description |
| technologies | JSON | Technology list |
| repository_url | String | Optional repository |
| project_url | String | Optional live URL |
| start_date | Date | Optional start date |
| end_date | Date | Optional end date |

### 6.6 certificates

Stores uploaded certificates and credentials.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| title | String | Certificate title |
| issuer | String | Issuing organization |
| issue_date | Date | Issue date |
| expiry_date | Date | Optional expiry |
| file_id | UUID | Uploaded file reference |
| verification_status | String | Pending, verified, rejected |
| created_at | DateTime | Upload time |

### 6.7 experiences

Stores internships and work experience.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| organization | String | Organization name |
| role | String | Position |
| description | Text | Responsibilities |
| start_date | Date | Start date |
| end_date | Date | End date |
| experience_type | String | Internship or employment |

### 6.8 achievements

Stores student achievements, hackathons, awards, and competition rankings.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference (FK -> student_profiles.id) |
| title | String | Achievement title |
| category | String | Hackathon, competition, academic, scholarship, publication, leadership, other |
| description | Text | Achievement details |
| organizing_institution | String | Organizing body |
| achievement_date | Date | Date of achievement |
| rank_or_position | String | Optional rank or position (requires supporting evidence) |
| certificate_id | UUID | Optional supporting certificate (FK -> certificates.id) |
| external_url | String | Optional reference URL |
| include_in_resume | Boolean | Whether to include in generated resume |
| created_at | DateTime | Creation time |

### 6.9 professional_links

Stores student external professional links.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference (FK -> student_profiles.id) |
| platform_name | String | LinkedIn, GitHub, Portfolio, Blog, Research, Other |
| url | String | Validated URL |
| is_reachable | Boolean | Optional link check status |
| include_in_resume | Boolean | Whether to include in generated resume |
| created_at | DateTime | Creation time |

### 6.10 resume_configurations

Stores student preferences for on-demand PDF resume generation.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference (FK -> student_profiles.id, unique) |
| template_name | String | Selected resume layout |
| included_sections | JSON | Ordered list of enabled sections and entry IDs |
| updated_at | DateTime | Last configuration update |

### 6.11 consent_records

Stores granular, purpose-specific, revocable student consent records (including verifiable parental consent for under-18 students).

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference (FK -> student_profiles.id) |
| purpose | String | Profile processing, platform_connection, repo_import, document_processing, company_sharing, assessment, ai_analysis, parental_consent |
| status | String | Granted, revoked, expired |
| policy_version | String | Policy version identifier |
| source | String | UI, onboarding, guardian_verification |
| is_under_18_guardian_consent | Boolean | True when recorded as verifiable parental/guardian consent |
| guardian_reference | String | Optional guardian verification reference (no raw sensitive IDs) |
| granted_at | DateTime | Consent grant timestamp |
| revoked_at | DateTime | Optional revocation timestamp |

Revoking a consent record must prevent future processing that depends on that purpose while preserving historical auditability.

## 7. Platform Integration Tables

### 7.1 platform_accounts

Stores connected coding platform accounts.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| platform | String | Platform name |
| username | String | Platform username |
| external_id | String | External account identifier |
| access_token_encrypted | Text | Encrypted token, if required |
| connection_status | String | Connected, expired, disconnected |
| last_synced_at | DateTime | Last successful sync |
| created_at | DateTime | Connection time |

### 7.2 imported_records

Stores normalized imported information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| platform_account_id | UUID | Connected account |
| record_type | String | Profile, contest, submission, repository |
| external_record_id | String | External record identifier |
| data | JSON | Normalized record data |
| imported_at | DateTime | Import time |

### 7.3 sync_logs

Tracks integration synchronization.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| platform_account_id | UUID | Account reference |
| status | String | Success, failed, partial |
| records_imported | Integer | Number of records |
| error_message | Text | Optional error |
| started_at | DateTime | Start time |
| completed_at | DateTime | Completion time |

## 8. Skill Verification Tables

### 8.1 skill_evidence

Stores evidence supporting a claimed skill.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| skill_id | UUID | Related skill |
| evidence_type | String | Project, certificate, assessment, platform, lab, mentor_attestation |
| source_reference | String | Related source record |
| evidence_description | Text | Evidence summary |
| processing_state | String | `observed`, `evidence_linked`, `evaluated`, `rejected` (ingestion/evidence states; distinct from canonical `student_skills.status`) |
| submitted_at | DateTime | Submission time |

### 8.2 verification_records

Stores verification decisions and history.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_skill_id | UUID | Student skill reference |
| status | String | `claimed`, `verified`, `expired` (or `rejected` for decision record) |
| verification_method | String | Automated, manual, assessment |
| rule_version | String | Verification criteria/rule version used |
| review_status | String | Auto_applied, pending_review, approved, rejected |
| reviewer_id | UUID | Optional reviewer |
| reason | Text | Decision explanation |
| verified_at | DateTime | Decision time |
| expires_at | DateTime | Optional expiry |

Verification history must be preserved instead of overwriting previous decisions.

## 9. Learning and Assessment Tables

### 9.1 learning_paths

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| target_role | String | Target job role |
| target_company_id | UUID | Optional company |
| status | String | Active, completed, paused |
| generated_at | DateTime | Generation time |

### 9.2 learning_activities

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| learning_path_id | UUID | Learning path |
| title | String | Activity title |
| description | Text | Activity details |
| skill_id | UUID | Related skill |
| resource_url | String | Optional resource |
| status | String | Pending, in progress, completed |
| sequence_order | Integer | Activity order |

### 9.3 assessments

Stores assessment definitions.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| title | String | Assessment name |
| assessment_type | String | Aptitude, coding, technical, interview |
| description | Text | Assessment details |
| duration_minutes | Integer | Duration |
| total_marks | Float | Maximum marks |
| created_by | UUID | Creator |
| created_at | DateTime | Creation time |

### 9.4 assessment_questions

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| assessment_id | UUID | Assessment reference |
| question_type | String | MCQ, coding, text |
| question_data | JSON | Question content |
| marks | Float | Marks |
| sequence_order | Integer | Question order |

### 9.5 assessment_attempts

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| assessment_id | UUID | Assessment reference |
| student_id | UUID | Student reference |
| score | Float | Obtained marks |
| status | String | Pending, completed, evaluated |
| started_at | DateTime | Start time |
| submitted_at | DateTime | Submission time |

### 9.6 assessment_responses

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| attempt_id | UUID | Attempt reference |
| question_id | UUID | Question reference |
| response_data | JSON | Submitted response |
| marks_awarded | Float | Awarded marks |
| evaluation_data | JSON | Evaluation details |

## 10. Company Tables

### 10.1 companies

Stores company organization information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | String | Company name |
| industry | String | Industry |
| website | String | Website |
| description | Text | Company description |
| headquarters | String | Headquarters |
| verification_status | String | Pending, verified, rejected |
| created_at | DateTime | Creation time |

### 10.2 company_members

Connects users to companies.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| company_id | UUID | Company reference |
| user_id | UUID | User reference |
| role | String | Company role |
| status | String | Active, invited, disabled |
| created_at | DateTime | Assignment time |

## 11. Job and Candidate Discovery Tables

### 11.1 job_openings

Stores company job openings.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| company_id | UUID | Company reference |
| title | String | Job title |
| description | Text | Job description |
| employment_type | String | Employment type |
| location | String | Job location |
| salary_min | Float | Optional minimum |
| salary_max | Float | Optional maximum |
| graduation_year | Integer | Optional graduation year |
| status | String | Draft, published, closed |
| created_at | DateTime | Creation time |

### 11.2 job_skills

Connects job openings to required skills.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| job_id | UUID | Job reference |
| skill_id | UUID | Skill reference |
| requirement_type | String | Mandatory, preferred |
| minimum_proficiency | String | Optional proficiency |

### 11.3 job_eligibility

Stores job-specific eligibility criteria.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| job_id | UUID | Job reference |
| rule_type | String | CGPA, graduation, backlog, skill |
| operator | String | Comparison operator |
| expected_value | JSON | Configured value |
| rule_version | Integer | Version number |

Eligibility rule changes must create new versions.

### 11.4 job_versions

Preserves snapshots of published job requirements when criteria change.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| job_id | UUID | Job reference (FK -> job_openings.id) |
| version_number | Integer | Sequential version number |
| requirements_snapshot | JSON | Snapshot of skills, academic criteria, and job details |
| created_by | UUID | Recruiter/user reference |
| created_at | DateTime | Version timestamp |

### 11.5 job_colleges

Tracks participating colleges selected for a job opening and their approval status.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| job_id | UUID | Job reference (FK -> job_openings.id) |
| college_id | UUID | College reference (FK -> colleges.id) |
| sharing_status | String | Invited, approved, declined, paused |
| updated_at | DateTime | Last status change |

### 11.6 candidate_access

Tracks authorized company access to student profiles.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| company_id | UUID | Company reference |
| college_id | UUID | College reference |
| access_scope | JSON | Permitted information |
| access_status | String | Active, revoked, expired |
| granted_at | DateTime | Access time |
| expires_at | DateTime | Optional expiry |

Access must follow applicable student consent and college-sharing policies.

### 11.5 shortlists

Stores company candidate shortlists.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| company_id | UUID | Company reference |
| job_id | UUID | Optional job reference |
| name | String | Shortlist name |
| created_by | UUID | Recruiter reference |
| created_at | DateTime | Creation time |

### 11.6 shortlist_candidates

Connects candidates to shortlists.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| shortlist_id | UUID | Shortlist reference |
| student_id | UUID | Student reference |
| match_score | Float | Optional match score |
| recruiter_notes | Text | Internal notes |
| added_at | DateTime | Addition time |

## 12. Placement Drives and Recruitment Tables

> **Domain Distinction:** `placement_drives` are **college-owned** (tenant-scoped to `college_id`) and governed by TPOs/college rules, whereas `recruitment_campaigns` are **company-owned** (scoped to `company_id`). A company's `job_opening` or `recruitment_campaign` targeting a college can be linked to a college's `placement_drive` (`placement_drives.job_id` / `placement_drives.campaign_id`) once accepted/scheduled by the TPO.

### 12.1 placement_drives

Stores college-managed placement drives.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| college_id | UUID | College tenant (FK -> colleges.id) |
| company_id | UUID | Optional company reference (FK -> companies.id) |
| job_id | UUID | Optional linked job opening (FK -> job_openings.id) |
| campaign_id | UUID | Optional linked recruitment campaign (FK -> recruitment_campaigns.id) |
| title | String | Drive title / role |
| description | Text | Drive details |
| application_open_at | DateTime | Application window start |
| application_deadline | DateTime | Application deadline |
| drive_date | DateTime | Scheduled drive date/time (checked for calendar clashes within college) |
| status | String | Draft, pending_approval, published, applications_closed, in_progress, completed, cancelled |
| created_by | UUID | TPO/staff creator |
| created_at | DateTime | Creation time |

### 12.2 drive_eligibility_rules

Stores versioned eligibility rules for a college placement drive.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| drive_id | UUID | Placement drive reference (FK -> placement_drives.id) |
| rule_version | Integer | Sequential version number |
| criteria | JSON | Academic, department, batch, verified skill, and custom rules |
| change_summary | Text | Summary of changes from prior version |
| effective_at | DateTime | Effective timestamp |
| created_by | UUID | TPO/staff reference |
| created_at | DateTime | Creation time |

### 12.3 eligibility_appeals

Tracks student eligibility appeals and TPO review/override decisions.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| drive_id | UUID | Placement drive reference (FK -> placement_drives.id) |
| student_id | UUID | Student reference (FK -> student_profiles.id) |
| rule_version | Integer | Rule version evaluated |
| automated_status | String | Eligible, not_eligible, pending_review |
| reason_codes | JSON | Automated reason codes |
| appeal_reason | Text | Student appeal explanation |
| supporting_file_id | UUID | Optional supporting document (FK -> files.id) |
| review_status | String | Pending, approved, rejected |
| reviewer_id | UUID | TPO reviewer (FK -> users.id) |
| override_reason | Text | Mandatory reason when overriding automated result |
| reviewed_at | DateTime | Review timestamp |
| created_at | DateTime | Appeal submission time |

### 12.4 recruitment_campaigns

Stores company-owned recruitment campaigns.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| company_id | UUID | Company reference |
| job_id | UUID | Job reference |
| name | String | Campaign name |
| status | String | Draft, active, completed |
| start_date | DateTime | Start date |
| end_date | DateTime | End date |
| created_at | DateTime | Creation time |

### 12.5 campaign_colleges

Connects campaigns to participating colleges.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| campaign_id | UUID | Campaign reference |
| college_id | UUID | College reference |
| participation_status | String | Invited, accepted, declined |

### 12.6 recruitment_stages

Stores configurable stages for a placement drive or recruitment campaign.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| drive_id | UUID | Optional placement drive (FK -> placement_drives.id) |
| campaign_id | UUID | Optional recruitment campaign (FK -> recruitment_campaigns.id) |
| name | String | Stage name (Screening, Aptitude, Coding, Technical, HR, Final) |
| sequence_order | Integer | Stage order |
| scheduled_at | DateTime | Optional schedule |
| status | String | Pending, active, completed |

### 12.7 applications

Stores candidate applications.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| job_id | UUID | Job reference |
| drive_id | UUID | Optional college placement drive (FK -> placement_drives.id) |
| campaign_id | UUID | Optional campaign |
| eligibility_rule_version | Integer | Rule version used at evaluation |
| status | String | Current application status |
| eligibility_status | String | Eligible, not_eligible, pending_review |
| profile_snapshot | JSON | Application-time profile data |
| applied_at | DateTime | Application time |

### 12.8 application_events

Append-only timeline of recruitment events for an application.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| application_id | UUID | Application reference (FK -> applications.id) |
| event_type | String | Submitted, eligibility_evaluated, shortlisted, assessment_completed, interview_scheduled, decision_recorded, offer_released, offer_responded |
| actor_id | UUID | Responsible user or system actor |
| previous_status | String | Prior status |
| new_status | String | Updated status |
| reason_or_notes | Text | Explanation or reference |
| created_at | DateTime | Event timestamp |

### 12.4 interviews

Stores interview schedules and feedback.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| application_id | UUID | Application reference |
| interviewer_id | UUID | User reference |
| interview_round | String | Round name |
| scheduled_at | DateTime | Interview time |
| interview_mode | String | Online, offline |
| status | String | Scheduled, completed, cancelled |
| feedback | JSON | Restricted evaluation data |

### 12.5 offers

Stores employment offers.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| application_id | UUID | Application reference |
| offer_date | Date | Offer date |
| joining_date | Date | Expected joining |
| compensation | Float | Optional compensation |
| offer_document_id | UUID | Optional file reference |
| status | String | Released, accepted, declined, expired |

## 13. Intelligence and AI Tables

### 13.1 agent_runs

Tracks AI agent executions.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| agent_type | String | Agent identifier |
| requested_by | UUID | Requesting user |
| organization_type | String | Student, college, company |
| organization_id | UUID | Relevant organization |
| input_reference | JSON | Input references |
| output_data | JSON | Validated output |
| status | String | Pending, running, completed, requires_review, failed, cancelled |
| reviewer_id | UUID | Optional human reviewer (FK -> users.id) |
| review_status | String | Pending_review, approved, overridden, rejected |
| review_notes | Text | Optional reviewer remarks |
| reviewed_at | DateTime | Optional review timestamp |
| started_at | DateTime | Start time |
| completed_at | DateTime | Completion time |

Do not store unnecessary personal information or unrestricted model prompts and responses.

### 13.2 recommendations

Stores AI-generated recommendations.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Optional student |
| college_id | UUID | Optional college |
| company_id | UUID | Optional company |
| recommendation_type | String | Recommendation category |
| content | JSON | Recommendation data |
| explanation | Text | Reasoning summary |
| status | String | Pending, accepted, dismissed |
| reviewer_id | UUID | Optional human reviewer (FK -> users.id) |
| review_status | String | Pending_review, approved, edited, rejected |
| review_notes | Text | Optional reviewer remarks |
| reviewed_at | DateTime | Optional review timestamp |
| created_at | DateTime | Creation time |

Recommendations must remain distinguishable from verified facts and approved decisions.

## 14. Shared Platform Tables

### 14.1 files

Stores file metadata.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| owner_id | UUID | Uploading user |
| file_name | String | Original filename |
| storage_key | String | Storage reference |
| mime_type | String | File type |
| file_size | Integer | File size |
| created_at | DateTime | Upload time |

Actual file contents should be stored in controlled file storage, not directly in database rows.

### 14.2 notifications

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Recipient |
| title | String | Notification title |
| message | Text | Notification message |
| notification_type | String | Notification category |
| is_read | Boolean | Read status |
| created_at | DateTime | Creation time |

### 14.3 audit_logs

Stores important platform events.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| actor_id | UUID | User or system actor |
| organization_type | String | Organization context |
| organization_id | UUID | Organization identifier |
| action | String | Action performed |
| entity_type | String | Affected entity |
| entity_id | UUID | Affected record |
| previous_value | JSON | Optional previous state |
| new_value | JSON | Optional new state |
| outcome | String | Success, failure, denied |
| correlation_id | String | Request or correlation ID |
| timestamp | DateTime | Event time |

Audit records should be append-only through application permissions and controlled database operations.

## 15. Important Relationships

```text
College
  |
  +-- Departments
  |      |
  |      +-- Programs
  |             |
  |             +-- Batches
  |
  +-- Student Profiles
         |
         +-- Academic Records
         +-- Skills
         +-- Projects
         +-- Certificates
         +-- Platform Accounts
         +-- Learning Paths
         +-- Applications

Company
  |
  +-- Company Members
  +-- Job Openings
  |      |
  |      +-- Job Skills
  |      +-- Eligibility Rules
  |
  +-- Recruitment Campaigns
         |
         +-- Campaign Colleges
         +-- Applications
                |
                +-- Assessment Attempts
                +-- Interviews
                +-- Offers
```

This is a logical relationship overview. The actual SQLAlchemy models must define all required foreign keys and constraints.

## 16. Indexing and Constraints

Recommended indexes:

- `users.email`
- `student_profiles.college_id`
- `student_profiles.batch_id`
- `student_skills.student_id`
- `student_skills.skill_id`
- `platform_accounts.student_id`
- `job_openings.company_id`
- `job_openings.status`
- `applications.student_id`
- `applications.job_id`
- `applications.campaign_id`
- `candidate_access.student_id`
- `candidate_access.company_id`
- `audit_logs.actor_id`
- `audit_logs.timestamp`

Recommended constraints:

- Unique user email.
- Unique student number within its college.
- Unique platform account per student and platform identity.
- Unique skill association per student and skill.
- Unique company membership per company and user.
- Unique application per student and job, unless the product explicitly supports multiple applications.
- Unique candidate association per shortlist.
- Foreign key validation for all required relationships.

Use composite constraints where necessary to prevent records from being associated with the wrong organization.

## 17. Database Migration Strategy

Use Alembic for schema migrations.

Requirements:

- Every schema change must have a migration.
- Do not manually modify production database schemas.
- Keep migrations version-controlled.
- Test migrations against a clean database.
- Test upgrades from the previous supported schema.
- Back up production data before risky migrations.
- Avoid destructive changes without an explicit migration plan.

The database should be accessed through SQLAlchemy rather than direct database operations scattered throughout the application.

## 18. Data Retention and Integrity

- Preserve verification history.
- Preserve recruitment decision history.
- Preserve eligibility rule versions.
- Preserve application-time profile snapshots.
- Avoid silently overwriting audit records.
- Define deletion and retention rules for personal data.
- Remove or anonymize information when required by applicable privacy obligations.
- Keep database backups protected and access-controlled.

Append-only audit history must not prevent legally required deletion or anonymization of personal data. Design audit records to avoid storing unnecessary personal information.

## 19. Acceptance Criteria

The database implementation is complete when:

1. All major platform entities have SQLAlchemy models.
2. Relationships and foreign keys are correctly defined.
3. SQLite foreign key enforcement is enabled.
4. College-owned records are tenant-scoped.
5. Company-owned records are organization-scoped.
6. Cross-organization access is prevented by backend authorization.
7. Required indexes and uniqueness constraints exist.
8. Skill verification history is preserved.
9. Eligibility rule versions are maintained.
10. Recruitment and application records retain relevant historical information.
11. AI execution records can be tracked.
12. Audit events are recorded.
13. Alembic migrations are version-controlled and tested.
14. Database backup and retention requirements are documented.

---

## 20. Stage 4 College Platform Tables (Planned — Pending Approval)

All tables below reuse existing `colleges`, `departments`, `batches`, `student_profiles`, `skills`, `companies`, `placement_drives`, `assessments`, `assessment_questions`, `agent_runs`, `recommendations`, and `audit_logs` without duplication.

### 20.1 `cohort_interventions` & `intervention_participants`
- `cohort_interventions`: `id`, `college_id` (FK), `department_id` (nullable FK), `batch_id` (nullable FK), `skill_id` (FK → `skills`), `title`, `description`, `baseline_verified_pct`, `baseline_avg_score`, `status` (`planned`, `active`, `completed`), `created_by`, `created_at`, `completed_at`.
- `intervention_participants`: `id`, `intervention_id` (FK), `student_id` (FK → `student_profiles`), `status` (`assigned`, `in_progress`, `completed`), `post_score`, `updated_at`.

### 20.2 `industry_jd_sources` & `industry_job_descriptions`
- `industry_jd_sources`: `id`, `college_id` (nullable FK), `name`, `source_type` (`internal_job`, `partner_feed`, `officer_upload`), `is_active`, `last_collected_at`.
- `industry_job_descriptions`: `id`, `source_id` (FK), `company_name`, `title`, `role_category`, `raw_text`, `extracted_required_skills` (JSON), `extracted_preferred_skills` (JSON), `content_hash` (unique SHA-256), `collected_at`, `review_status` (`pending_review`, `approved`).

### 20.3 `placement_predictions`
- `id`, `college_id` (FK), `batch_id` (FK), `student_id` (nullable FK for cohort vs individual support item), `horizon_days`, `predicted_rate_or_score`, `confidence_score`, `data_completeness_pct`, `is_insufficient_data` (Boolean), `contributing_factors` (JSON), `model_version`, `agent_run_id` (FK → `agent_runs`), `review_status` (`pending_review`, `approved`, `dismissed`), `reviewed_by`, `reviewed_at`, `created_at`.

### 20.4 `email_templates`, `outreach_campaigns` & `outreach_recipients`
- `email_templates`: `id`, `college_id` (FK), `name`, `subject_template`, `body_template`, `variables` (JSON), `created_by`, `updated_at`.
- `outreach_campaigns`: `id`, `college_id` (FK), `template_id` (FK), `name`, `status` (`draft`, `queued`, `sending`, `completed`, `partial_failure`), `total_recipients`, `sent_count`, `failed_count`, `created_by`, `confirmed_at`.
- `outreach_recipients`: `id`, `campaign_id` (FK), `company_id` (nullable FK), `recipient_email`, `rendered_subject`, `status` (`queued`, `sent`, `delivered`, `bounced`, `failed`, `replied`), `provider_message_id`, `error_message`, `attempts`, `last_attempt_at`.

### 20.5 `calendar_events` & `report_snapshots`
- `calendar_events`: `id`, `college_id` (FK), `drive_id` (nullable FK → `placement_drives`), `batch_id` (nullable FK), `event_type` (`company_visit`, `ppt`, `deadline`, `assessment`, `interview`, `offer_release`), `title`, `location_or_room`, `coordinator_id` (nullable FK → `users`), `start_at`, `end_at`, `status` (`proposed`, `pending_approval`, `confirmed`, `rescheduled`, `cancelled`), `created_by`, `approved_by`.
- `report_snapshots`: `id`, `college_id` (FK), `report_type`, `filters` (JSON), `summary_metrics` (JSON), `generated_by`, `generated_at`.
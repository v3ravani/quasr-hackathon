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
| College | colleges, departments, programs, batches, staff |
| Student | student_profiles, academics, skills, projects, certificates |
| Integrations | platform_accounts, imported_records, sync_logs |
| Verification | skill_evidence, verification_records |
| Learning | learning_paths, learning_activities, assessments |
| Company | companies, company_members |
| Jobs | job_openings, job_skills, job_eligibility |
| Discovery | candidate_access, shortlists, shortlist_candidates |
| Recruitment | campaigns, applications, interviews, offers |
| Intelligence | agent_runs, recommendations, analytics |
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

Examples:

- student
- college_admin
- placement_officer
- faculty
- company_admin
- recruiter
- hiring_manager
- interviewer

### 4.3 user_roles

Connects users to roles and organizational contexts.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | User reference |
| role_id | UUID | Role reference |
| college_id | UUID | Optional college context |
| company_id | UUID | Optional company context |
| created_at | DateTime | Assignment time |

A user may have different authorized roles in different organizational contexts.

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
| evidence_type | String | Project, certificate, assessment, platform |
| source_reference | String | Related source record |
| evidence_description | Text | Evidence summary |
| submitted_at | DateTime | Submission time |

### 8.2 verification_records

Stores verification decisions and history.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_skill_id | UUID | Student skill reference |
| status | String | Verified, rejected, expired |
| verification_method | String | Automated, manual, assessment |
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

### 11.4 candidate_access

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

## 12. Recruitment Tables

### 12.1 recruitment_campaigns

Stores recruitment campaigns.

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

### 12.2 campaign_colleges

Connects campaigns to participating colleges.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| campaign_id | UUID | Campaign reference |
| college_id | UUID | College reference |
| participation_status | String | Invited, accepted, declined |

### 12.3 applications

Stores candidate applications.

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| student_id | UUID | Student reference |
| job_id | UUID | Job reference |
| campaign_id | UUID | Optional campaign |
| status | String | Current application status |
| eligibility_status | String | Eligible, not eligible, review |
| profile_snapshot | JSON | Application-time profile data |
| applied_at | DateTime | Application time |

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
| status | String | Pending, running, completed, failed |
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
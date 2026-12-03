# Placement Management

## 1. Purpose

The Placement Management module allows Training and Placement Officers (TPOs) to manage campus recruitment activities from drive creation to final selection.

It provides a central system for:
- Creating placement drives.
- Managing company and job details.
- Defining eligibility criteria.
- Identifying eligible students.
- Coordinating applications and assessments.
- Managing interview schedules.
- Tracking offers and placement outcomes.

All recruitment decisions must be explainable, traceable and subject to authorised human approval.

## 2. Placement Drive Management

TPOs can create, edit, publish, pause and close placement drives.

### Drive Information

Each drive must contain:

- Company name.
- Job role.
- Job description.
- Job location.
- Employment type.
- Required qualifications.
- Required skills.
- Salary or compensation details, if provided.
- Application opening date.
- Application deadline.
- Drive date.
- Recruitment stages.
- Available positions, if specified.

Each drive must have a unique identifier and belong to the relevant college.

> **Relationship to Company Campaigns:** College `placement_drives` are tenant-scoped to the college (`college_id`) and governed by TPOs. Company-owned `recruitment_campaigns` or `job_openings` targeting a college may be linked to a college's `placement_drive` once accepted by the TPO, keeping college eligibility rules and approval gates distinct from company internal shortlists.

### Calendar Clash Detection & Bulk Company Invitations

- Scheduling a `drive_date` must check for overlapping drives on the same college calendar and warn or prevent unintended clashes.
- TPOs can maintain reusable company invitation mail templates and send bulk invitations to companies in the college's company directory, tracking responses.

### Drive Status

- Draft.
- Pending Approval.
- Published.
- Applications Closed.
- In Progress.
- Completed.
- Cancelled.

Only authorised users can publish or cancel drives.

## 3. Eligibility Rule Configuration

TPOs must be able to define eligibility criteria for each drive.

### Supported Criteria

**Academic Criteria**
- Minimum CGPA or percentage.
- Minimum marks in specific academic levels.
- Active backlogs.
- Previous backlogs, if applicable.

**Department Criteria**
- Eligible departments.
- Eligible academic programs.
- Eligible graduation batches.

**Skill Criteria**
- Required skills.
- Minimum verified skill requirements.
- Relevant assessment performance.

**Other Criteria**
- Internship experience.
- Certifications.
- Additional company-specific requirements.

Each criterion must support appropriate comparison operators and values.

For example:
- CGPA greater than or equal to a specified value.
- Department belongs to a selected list.
- Required skill has verified evidence.
- Active backlog count equals zero.

## 4. Versioned Eligibility Rules

Eligibility rules must be versioned.

Every modification must create a new rule version containing:

- Version number.
- Criteria.
- Updated by.
- Update timestamp.
- Change summary.
- Effective date.

Applications already evaluated must retain the rule version used for their original evaluation.

A new rule version must not silently overwrite historical eligibility decisions.

TPOs should be able to view previous versions and compare changes.

## 5. Eligibility Evaluation

The platform evaluates student records against the published drive requirements.

### Evaluation Process

1. Retrieve relevant student information.
2. Validate academic records.
3. Retrieve applicable verified skill information.
4. Evaluate each configured criterion.
5. Generate an eligibility result.
6. Record the rule version.
7. Generate reason codes.

### Eligibility States

- Eligible.
- Not Eligible.
- Pending Review.

### Explainability

Every result must include:

- Criteria evaluated.
- Criteria satisfied.
- Criteria not satisfied.
- Missing or unavailable information.
- Rule version used.

Example reason codes:

- `CGPA_BELOW_REQUIRED`
- `DEPARTMENT_NOT_ELIGIBLE`
- `ACTIVE_BACKLOG_PRESENT`
- `REQUIRED_SKILL_NOT_VERIFIED`
- `ACADEMIC_DATA_MISSING`

Missing information must not automatically be treated as a failed criterion without an explicit rule.

## 6. Human Review and Appeals

Automated eligibility results must be reviewable by authorised TPOs.

Provide:
- Student eligibility queries.
- Student appeals.
- Supporting evidence submission.
- TPO review.
- Approval or rejection.
- Review remarks.
- Decision history.

If a TPO overrides an automated result, require a reason.

The original evaluation must remain available for auditing.

AI agents must not independently approve or reject a student's placement eligibility.

## 7. Student Applications

Students can apply to published drives when permitted by eligibility rules and college policy.

The system must:
- Record application timestamp.
- Prevent duplicate applications.
- Validate application deadlines.
- Record the applicable eligibility result.
- Track application status.
- Notify students of relevant updates.

Possible statuses:

- Applied.
- Under Review.
- Shortlisted.
- Assessment Scheduled.
- Interview Scheduled.
- Selected.
- Rejected.
- Withdrawn.

All status changes must be recorded with timestamps and authorised actor information.

## 8. Recruitment Stages

TPOs can configure recruitment stages for each drive.

Examples:
- Application Screening.
- Aptitude Assessment.
- Coding Assessment.
- Technical Interview.
- HR Interview.
- Final Selection.

For each stage, maintain:
- Stage name.
- Sequence.
- Schedule.
- Instructions.
- Participating students.
- Completion status.
- Results, where applicable.

Not every company must follow the same recruitment process.

## 9. Assessment Coordination

TPOs can schedule assessments associated with a placement drive.

Support:
- Aptitude tests.
- Coding tests.
- Technical assessments.
- Interview evaluations.

Display assessment participation and results to authorised staff.

Assessment configuration and execution must use the shared assessment module rather than implementing a separate assessment engine.

## 10. Interview Scheduling

TPOs can coordinate interviews for shortlisted students.

Maintain:
- Company.
- Job role.
- Student.
- Interview stage.
- Date and time.
- Location or meeting details.
- Interviewer information, if available.
- Interview status.

Students must receive relevant schedule updates.

Schedule changes must be recorded and communicated.

## 11. Company Coordination

TPOs can manage recruitment coordination with participating companies.

Maintain:
- Company contact.
- Recruitment requirements.
- Drive information.
- Candidate requirements.
- Recruitment schedule.
- Shortlist updates.
- Selection results.

Company-specific information must only be accessible to authorised college staff and relevant company recruiters.

## 12. Offer and Placement Tracking

Record final recruitment outcomes.

For each selected student, maintain:

- Company.
- Job role.
- Offer date.
- Compensation details, if provided.
- Offer acceptance status.
- Joining status.

Possible outcomes:
- Selected.
- Offer Received.
- Offer Accepted.
- Offer Declined.
- Joined.

Do not treat shortlisted students as placed students.

Placement reports must distinguish offers, accepted offers and confirmed joining outcomes.

## 13. Notifications

Notify relevant students and staff about:

- New placement drives.
- Application deadlines.
- Eligibility updates.
- Application status changes.
- Assessment schedules.
- Interview schedules.
- Selection results.
- Offer updates.

Notifications should be event-driven and avoid unnecessary repeated messages.

## 14. Placement Management UI

### Navigation

- Placement Overview.
- Companies.
- Placement Drives.
- Eligibility Rules.
- Applications.
- Recruitment Stages.
- Interview Schedule.
- Offers and Outcomes.

### Overview Page

Display:
- Active drives.
- Upcoming deadlines.
- Applications received.
- Students shortlisted.
- Interviews scheduled.
- Offers received.

These values must come from actual recruitment records.

### Drive Management

Use a structured table with:
- Company.
- Job role.
- Drive date.
- Application deadline.
- Number of applications.
- Drive status.
- Actions.

Provide a dedicated drive details page with tabs for Overview, Eligibility, Applications, Recruitment Stages and Outcomes.

### Visual Design

Follow the shared light-theme design system.

- Off-white or light grey page background.
- White surfaces.
- Dark readable typography.
- Restrained blue primary accent.
- Subtle borders.
- Consistent spacing.
- Minimal shadows.

Use tables for recruitment records, structured forms for drive creation and clear timelines for recruitment stages.

Eligibility results must be easy to understand without relying only on coloured badges.

Avoid excessive cards, gradients, decorative dashboards and unnecessary animations.

## 15. Functional Requirements

- **COL-PLC-01:** Create and manage placement drives.
- **COL-PLC-02:** Configure job and company requirements.
- **COL-PLC-03:** Define eligibility criteria.
- **COL-PLC-04:** Maintain versioned eligibility rules.
- **COL-PLC-05:** Evaluate student eligibility.
- **COL-PLC-06:** Generate explainable eligibility results.
- **COL-PLC-07:** Support human review and appeals.
- **COL-PLC-08:** Manage student applications.
- **COL-PLC-09:** Configure recruitment stages.
- **COL-PLC-10:** Coordinate assessments and interviews.
- **COL-PLC-11:** Manage company coordination.
- **COL-PLC-12:** Track offers and placement outcomes.
- **COL-PLC-13:** Send recruitment notifications.
- **COL-PLC-14:** Maintain an auditable recruitment history.

## 16. Security and Audit

- Enforce college tenant isolation.
- Restrict recruitment actions by role.
- Record eligibility rule changes.
- Record manual overrides.
- Record application status changes.
- Restrict company access to authorised recruitment data.
- Protect student personal information.
- Preserve historical recruitment decisions.

## 17. Acceptance Criteria

1. TPOs can create and publish placement drives.
2. Eligibility rules support academic, department and skill criteria.
3. Every rule change creates a new version.
4. Eligibility results include understandable reason codes.
5. Missing information is handled explicitly.
6. Students can view eligibility results and submit appeals.
7. TPOs can review and override decisions with recorded reasons.
8. Applications and recruitment stages can be tracked.
9. Interview schedules and notifications work correctly.
10. Offers and joining outcomes are recorded separately.
11. Historical decisions remain auditable.
12. All recruitment data respects tenant and role restrictions.

---

## 18. Stage 4 Extension: Central Calendar, Slot Proposals & Clash Detection

- **Unified Calendar (`calendar_events`):** Tracks `company_visit`, `ppt` (pre-placement talk), `application_deadline`, `assessment`, `interview`, and `offer_release` scoped to `college_id`.
- **Event States:** `proposed` → `pending_approval` → `confirmed` | `rescheduled` | `cancelled`.
- **Automated Scheduling Proposal Workflow:**
  1. Officer pastes/imports a company availability email (or uses manual entry when email integration is unavailable).
  2. AI extracts `proposed_start`, `proposed_end`, `event_type`, and `uncertainty_flags` (`agent_runs` + `recommendations`).
  3. Deterministic **Clash Detection Engine** checks existing `confirmed` `calendar_events` for overlapping `college_id` rooms/halls, coordinator staff, or target `batch_id` student cohorts.
  4. System proposes conflict-free slots; **only TPO approval** (`POST /api/v1/college/calendar/{id}/approve`) confirms and notifies students/staff/company contacts.
- **Cross-Reference:** See `docs/college/eligibility-management.md` and `docs/college/recruiter-candidate-discovery.md`.
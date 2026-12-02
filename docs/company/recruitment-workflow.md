# Recruitment Workflow

## 1. Purpose

The Recruitment Workflow module manages the hiring process between companies, colleges, and students.

It provides a structured process for moving candidates from application and shortlisting through assessments, interviews, selection, and final offers.

The module must maintain clear recruitment stages, transparent status updates, and a complete history of important actions.

## 2. Recruitment Lifecycle

The standard recruitment lifecycle is:

1. Job published
2. Candidates discovered
3. Candidates shortlisted
4. Applications or nominations received
5. Eligibility reviewed
6. Assessment scheduled
7. Assessment completed
8. Interview scheduled
9. Interview completed
10. Selected or rejected
11. Offer released
12. Offer accepted or declined
13. Joining status recorded

Companies may configure stages depending on their hiring process.

## 3. Recruitment Campaign

A recruitment campaign represents a hiring process for a particular job opening.

### Campaign Information

- Campaign name
- Associated job opening
- Participating colleges
- Application start and end dates
- Recruitment stages
- Assessment configuration
- Interview schedule
- Number of vacancies
- Recruiter and hiring team
- Campaign status

### Campaign Status

- Draft
- Published
- Active
- Paused
- Completed
- Cancelled

Recruiters should be able to update campaign details while preserving the history of important changes.

## 4. Candidate Applications

Candidates may enter a recruitment process through:

- Direct application to a published job.
- College nomination.
- Recruiter shortlisting.
- Approved bulk invitation.

### Application Information

- Student ID
- Job opening
- Application date
- Current recruitment stage
- Eligibility status
- Application status
- Relevant profile snapshot

A profile snapshot should preserve the information used during the application or eligibility review. Changes to the student's profile must not silently rewrite historical recruitment records.

### Application Status

- Submitted
- Under review
- Shortlisted
- Assessment pending
- Interview pending
- Selected
- Rejected
- Withdrawn
- Offer released
- Offer accepted
- Offer declined

## 5. Eligibility Review

The platform should evaluate candidates against the job's configured eligibility requirements.

The evaluation may include:

- Academic requirements.
- Required skills.
- Graduation year.
- CGPA criteria.
- Backlog criteria, where applicable.
- Other job-specific conditions.

### Eligibility Results

Each candidate should receive one of the following:

- Eligible
- Not eligible
- Requires review

The system must provide reason codes explaining the result.

Examples:

- Required academic criteria satisfied.
- Minimum CGPA not met.
- Required skill evidence unavailable.
- Academic information requires verification.

AI-generated recommendations must not independently change eligibility decisions.

Recruiters and authorized college placement officers should be able to review exceptions according to their permissions.

## 6. Assessment Management

Recruiters should be able to create and manage assessments for a recruitment campaign.

### Assessment Types

- Aptitude tests
- Technical multiple-choice tests
- Coding assessments
- Subject-specific assessments
- Communication assessments

### Assessment Configuration

- Assessment name
- Description
- Assessment type
- Duration
- Start and end time
- Maximum marks
- Passing criteria
- Number of attempts
- Question selection
- Candidate assignment

### Assessment Results

The system should store:

- Candidate
- Assessment
- Score
- Maximum marks
- Completion status
- Submission time
- Time taken
- Evaluation details

Coding assessments should execute code in an isolated environment with execution time and resource limits.

Recruiters should be able to review results before moving candidates to the next stage.

## 7. Interview Management

Recruiters should be able to schedule and manage interviews.

### Interview Details

- Candidate
- Job opening
- Interview round
- Interview type
- Date and time
- Interview mode
- Interview location or meeting link
- Interviewer details
- Instructions

### Interview Types

- Technical interview
- HR interview
- Managerial interview
- Final interview

### Interview Feedback

Authorized interviewers should be able to submit:

- Technical evaluation
- Communication evaluation
- Problem-solving evaluation
- Role suitability
- Overall feedback
- Recommendation

Possible recommendations:

- Strongly recommended
- Recommended
- Requires another round
- Not recommended

Feedback must be restricted to authorized recruitment team members.

## 8. Selection and Rejection

Recruiters should be able to record candidate decisions after reviewing assessments and interviews.

### Selection

The system should support:

- Selecting candidates.
- Recording selection dates.
- Recording the selected role.
- Recording compensation details where applicable.
- Moving candidates to the offer stage.

### Rejection

The system should support:

- Recording rejection decisions.
- Selecting a reason category.
- Adding internal notes.
- Updating the candidate's recruitment status.

Internal recruiter notes must not automatically become visible to students.

Important decisions should be auditable and linked to the responsible user.

## 9. Offer Management

Recruiters should be able to create and track employment offers.

### Offer Details

- Candidate
- Job opening
- Job title
- Company
- Offer date
- Compensation details
- Joining date
- Offer expiry date
- Offer document reference
- Offer status

### Offer Status

- Draft
- Released
- Accepted
- Declined
- Expired
- Withdrawn

The platform should record when an offer is released and when the candidate responds.

Offer documents must be accessible only to authorized users.

## 10. Joining and Placement Tracking

After offer acceptance, the platform should track the candidate's joining progress.

Information may include:

- Expected joining date
- Actual joining date
- Joining confirmation
- Joining status
- Final placement status

Possible joining statuses:

- Pending
- Confirmed
- Joined
- Deferred
- Did not join

The college placement team should be able to use these records for placement reports.

Only authorized users should be able to update final placement outcomes.

## 11. Notifications

The system should generate notifications for important recruitment events.

Examples:

- Application received.
- Candidate shortlisted.
- Assessment scheduled.
- Assessment deadline approaching.
- Interview scheduled.
- Interview rescheduled.
- Selection decision updated.
- Offer released.
- Offer response received.

Notifications may be delivered through:

- In-app notifications.
- Email notifications.

Notifications should contain only information appropriate for the recipient.

## 12. Recruitment Timeline and Audit History

Every candidate application should have a timeline of recruitment events.

Examples:

- Application submitted.
- Eligibility evaluated.
- Candidate shortlisted.
- Assessment completed.
- Interview feedback submitted.
- Selection decision recorded.
- Offer released.
- Offer accepted.

Each important event should record:

- Event type
- Timestamp
- Responsible user or system process
- Previous status
- New status
- Relevant reason or reference

Historical events should not be silently overwritten.

## 13. College Coordination

The module should support coordination between company recruiters and participating colleges.

Authorized college placement officers should be able to:

- View recruitment campaigns involving their institution.
- View relevant participating students.
- Track application and selection progress.
- Coordinate assessment and interview schedules.
- Receive recruitment notifications.
- Review final placement outcomes.

College users must not access another institution's recruitment records unless explicitly authorized.

## 14. User Interface Requirements

The recruitment workspace should prioritize workflow visibility and operational clarity.

### Campaign Overview

Display:

- Campaign information.
- Associated job opening.
- Participating colleges.
- Current campaign status.
- Candidate count.
- Recruitment progress.

### Candidate Pipeline

Provide a structured pipeline or table showing candidates across recruitment stages.

Recruiters should be able to:

- Filter by stage and status.
- Search candidates.
- Open candidate applications.
- Review assessment and interview results.
- Update permitted statuses.
- View candidate timelines.

### Assessment and Interview Pages

Use structured forms and tables for scheduling, evaluation, and result management.

### Design Standards

- Consistent light theme.
- White and warm-neutral surfaces.
- Clear typography and readable tables.
- Restrained status colours.
- Consistent forms and controls.
- Responsive layouts.
- Clear loading, empty, success, and error states.
- No excessive cards, gradients, glassmorphism, or decorative animations.

## 15. Functional Requirements

- FR-01: Recruiters can create and manage recruitment campaigns.
- FR-02: Recruiters can manage candidate applications.
- FR-03: The system evaluates configured eligibility criteria.
- FR-04: Eligibility results include understandable reason codes.
- FR-05: Recruiters can create and assign assessments.
- FR-06: The system records assessment results.
- FR-07: Recruiters can schedule interviews.
- FR-08: Authorized interviewers can submit feedback.
- FR-09: Recruiters can record selection and rejection decisions.
- FR-10: Recruiters can create and track offers.
- FR-11: The system records offer responses and joining status.
- FR-12: Students and colleges receive relevant notifications.
- FR-13: Candidate recruitment timelines are maintained.
- FR-14: Recruitment actions are recorded in the audit history.
- FR-15: Access follows company, college, and student permissions.

## 16. Security and Data Handling

- Enforce company-level and college-level access boundaries.
- Validate permissions on the backend.
- Restrict interview feedback and internal recruiter notes.
- Protect offer documents and compensation information.
- Prevent unauthorized modification of recruitment records.
- Record important recruitment decisions and status changes.
- Keep historical application and decision records available for audit.
- Do not expose one company's recruitment information to another company.

## 17. Acceptance Criteria

The module is complete when:

1. Recruiters can create and manage recruitment campaigns.
2. Candidates can enter the recruitment workflow through supported methods.
3. Eligibility decisions include clear reason codes.
4. Assessments can be configured, assigned, and evaluated.
5. Interviews can be scheduled and feedback recorded.
6. Selection and rejection decisions can be tracked.
7. Offers and candidate responses can be managed.
8. Joining status can be recorded.
9. Colleges can track relevant recruitment progress.
10. Students receive relevant status notifications.
11. Candidate timelines and audit histories are maintained.
12. Unauthorized users cannot access restricted recruitment information.
# Student Dashboard

## 1. Purpose

The Student Dashboard is the student's central workspace for managing their placement profile, tracking skill development, preparing for placements, and accessing campus recruitment opportunities.

The interface must feel like a polished academic and professional platform, not a generic AI-generated admin template.

Priorities:
- Clear information hierarchy.
- Fast access to important actions.
- Accurate, understandable data.
- Consistent layout across all student modules.
- Minimal visual clutter.

## 2. Visual Design System

### Theme

Use a light theme throughout the application.

- Page background: warm off-white or very light grey.
- Cards and panels: white.
- Primary text: dark charcoal.
- Secondary text: muted grey.
- Borders: subtle light grey.
- Primary accent: restrained blue.
- Success, warning and error colours: used only for meaningful status information.

Avoid dark dashboard themes and excessive gradients.

### Typography

- Use a modern, readable sans-serif font.
- Establish clear hierarchy between page titles, section headings, labels and supporting text.
- Keep body text comfortable to read.
- Avoid oversized headings and decorative typography.

### Components

- Cards should have subtle borders and minimal shadows.
- Buttons should have clear primary and secondary styles.
- Inputs should use consistent heights, spacing and focus states.
- Tables should have readable rows, restrained separators and clear column headings.
- Status indicators should be compact and meaningful.
- Use icons only where they improve navigation or understanding.

### Strict UI Guidelines

Do not use:
- Excessive rounded cards.
- Gradient backgrounds.
- Glassmorphism.
- Floating decorative shapes.
- Excessive badges and pills.
- Unnecessary animations.
- Emoji-based navigation.
- Random charts that do not communicate useful information.
- Fake statistics or placeholder activity.
- Large empty hero sections.

The design should take inspiration from clean enterprise products such as Linear and GitHub, while maintaining its own identity.

## 3. Dashboard Layout

Use a consistent application shell across all student pages.

### Sidebar

A fixed, narrow sidebar on desktop containing:

- Platform logo and name.
- Overview.
- My Profile.
- Connected Accounts.
- Skills and Verification.
- Projects and Certificates.
- Learning Path.
- Mock Assessments.
- Placement Drives.
- Applications.
- Privacy and Settings.

The active page must be clearly identifiable without using bright backgrounds everywhere.

On mobile, replace the sidebar with a compact navigation drawer.

### Topbar

Include:
- Current page title or breadcrumb.
- Notification access.
- Student profile menu.
- Account settings.

Keep the topbar compact. Avoid unnecessary search bars or decorative elements.

### Main Content

- Use consistent horizontal spacing.
- Align page titles and content to the same layout grid.
- Use a comfortable maximum content width.
- Avoid excessive card nesting.
- Prefer tables, simple lists and structured sections when they communicate information better than cards.

## 4. Overview Page

The overview should answer four questions immediately:

1. Is my profile ready?
2. What skills have been verified?
3. What should I improve?
4. What placement opportunities are available?

### Profile Summary

Show:
- Student name.
- Course, branch and academic year.
- Profile completion.
- Last profile update.

Provide a direct action to complete missing information.

### Placement Readiness

Display a concise summary of:
- Claimed skills.
- Verified skills.
- Expired skills.
- Pending verification.

Use simple numerical indicators and a small progress visualisation where useful.

Do not represent profile completion as placement readiness. They are separate measurements.

### Learning Progress

Show:
- Current learning path.
- Recommended next activity.
- Completed activities.
- Skills requiring improvement.

Use a simple progress bar or structured activity list.

### Placement Opportunities

Show:
- Recently published drives.
- Eligible opportunities.
- Upcoming deadlines.
- Active applications.

Prioritise deadlines and actions over decorative statistics.

### Recommended Actions

Display a short, prioritised list based on actual student data.

Examples:
- Complete missing academic information.
- Connect a coding platform.
- Submit evidence for a claimed skill.
- Complete a recommended assessment.
- Review an upcoming placement drive.

Every recommendation must link to the relevant action.

## 5. My Profile

Use a structured profile page with clearly separated sections:

- Personal Information.
- Academic Information.
- Skills.
- Projects.
- Internships and Experience.
- Certifications.
- Achievements.
- Coding Profiles.
- Professional Links.

Allow students to edit individual sections without navigating through a long form.

Include:
- Save and cancel actions.
- Field-level validation.
- Unsaved changes warning.
- Last updated information.
- Profile preview.

Provide a resume preview generated from structured profile data.

Do not use a PDF upload as the primary profile creation method.

## 6. Connected Accounts

Display each supported integration as a compact account row or panel.

Supported platforms:
- GitHub.
- LeetCode.
- CodeChef.
- Codeforces.
- HackerRank.
- GeeksforGeeks.

Each connection should show:
- Platform name.
- Username.
- Connection status.
- Last successful sync.
- Sync action.
- Disconnect action.

Use clear connection states rather than decorative platform cards.

Unavailable or unsupported information must never be fabricated.

## 7. Skills and Verification

Use a searchable, filterable table for the student's skills.

Suggested columns:
- Skill.
- Category.
- Verification Status.
- Evidence.
- Last Updated.
- Action.

Verification states:
- Claimed.
- Verified.
- Expired.

Selecting a skill should open its evidence and verification history.

Students should be able to add skills, submit evidence, review rejection reasons and request a review where supported.

## 8. Projects and Certificates

Use separate tabs or sections for projects and certificates.

Project entries should display:
- Project name.
- Description.
- Technologies.
- Repository link.
- Student contribution.
- Associated skills.

Certificate entries should display:
- Certificate name.
- Issuing organisation.
- Issue date.
- Expiry date, if applicable.
- Verification status.
- Evidence file.

Provide straightforward add, edit and delete actions.

## 9. Learning Path

Display learning recommendations in a structured sequence.

Each recommendation should include:
- Skill to improve.
- Reason for recommendation.
- Suggested activity.
- Expected outcome.
- Current progress.

Use a clear distinction between pending, in-progress and completed activities.

Avoid turning the learning page into a decorative timeline.

## 10. Mock Assessments

Provide a list of available and completed assessments.

Each assessment should show:
- Assessment name.
- Type.
- Duration.
- Maximum marks.
- Attempt status.
- Action.

Support aptitude, coding, technical and interview assessments.

The standard mock-drive configuration should support:
- 30 aptitude questions.
- 2 coding questions worth 10 marks each.

Colleges may configure the assessment format.

After completion, display marks, feedback, performance breakdown and areas for improvement.

## 11. Placement Drives

Use a searchable and filterable table or list.

Display:
- Company.
- Job role.
- Application deadline.
- Eligibility.
- Drive date.
- Application status.

Each drive should have a dedicated details page containing its description, skills, eligibility criteria and schedule.

Eligibility states:
- Eligible.
- Not Eligible.
- Pending Review.

For ineligible students, display the exact reason codes and relevant criteria.

Provide an appeal or query action where permitted by the college.

## 12. Applications

Display applications in a structured table.

Suggested columns:
- Company.
- Role.
- Applied Date.
- Current Stage.
- Next Action.

Possible statuses:
- Applied.
- Under Review.
- Shortlisted.
- Assessment Scheduled.
- Interview Scheduled.
- Selected.
- Rejected.
- Withdrawn.

Selecting an application should show its timeline, relevant updates and instructions.

Students cannot modify recruiter or college-controlled decisions.

## 13. Privacy and Settings

Provide a dedicated settings page for:
- Profile visibility.
- External account permissions.
- Connected account management.
- Consent information.
- Data usage information.
- Account-related requests.

Clearly explain when profile information is shared with a company.

## 14. UI States and Interaction

Every page must support:
- Loading state.
- Empty state.
- Error state.
- Successful data state.
- Pending state.
- Unavailable integration state.

Use skeletons only for actual loading operations.

Forms must provide clear validation messages and save feedback.

Destructive actions must require confirmation.

Avoid unnecessary animations. Use subtle transitions only when they improve interaction feedback.

## 15. Responsive Behaviour

Support desktop, laptop, tablet and mobile.

Desktop:
- Persistent sidebar.
- Compact topbar.
- Structured content grid.

Tablet:
- Collapsible navigation.
- Adapted content columns.

Mobile:
- Navigation drawer.
- Single-column layout.
- Stacked forms.
- Readable tables with appropriate mobile alternatives.

No horizontal overflow or clipped content.

## 16. Functional Requirements

- **STUD-DASH-01:** Display personalised student overview.
- **STUD-DASH-02:** Provide consistent navigation.
- **STUD-DASH-03:** Display accurate profile and skill status.
- **STUD-DASH-04:** Show connected account status.
- **STUD-DASH-05:** Display learning progress.
- **STUD-DASH-06:** Provide assessment access and results.
- **STUD-DASH-07:** Display placement drives.
- **STUD-DASH-08:** Explain eligibility decisions.
- **STUD-DASH-09:** Track applications.
- **STUD-DASH-10:** Provide privacy controls.
- **STUD-DASH-11:** Support responsive layouts.
- **STUD-DASH-12:** Enforce student-level data access.

## 17. Acceptance Criteria

1. All student modules are accessible through consistent navigation.
2. The dashboard uses a complete light theme.
3. All displayed information comes from actual platform data.
4. Students can edit and preview their profiles.
5. Integration and verification statuses are accurate.
6. Learning and assessment progress is visible.
7. Placement eligibility includes understandable reasons.
8. Applications show current recruitment stages.
9. Privacy controls are accessible.
10. All pages work across supported screen sizes.
11. Loading, empty and error states are implemented.
12. No student can access another student's private data.
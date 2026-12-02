# College Dashboard

## 1. Purpose

The College Dashboard is the central workspace for college administrators, Training and Placement Officers (TPOs) and authorised faculty.

It provides a unified view of institutional activity, student progress, placement operations and industry intelligence.

The dashboard must present actionable information without overwhelming users with unnecessary statistics.

## 2. User Roles and Access

The dashboard adapts to the permissions assigned to each user.

### College Administrator
- Institution overview.
- Department and batch management.
- Student and staff management.
- Institution settings.
- College-wide reports.

### Training and Placement Officer
- Placement overview.
- Company and drive management.
- Eligibility configuration.
- Applications and recruitment stages.
- Industry intelligence.
- Placement reports.

### Faculty / Department Coordinator
- Assigned student cohorts.
- Student progress.
- Skill distribution.
- Assessment performance.
- Learning progress.
- Training recommendations.

Users must only see modules and records permitted by their role.

## 3. Dashboard Layout

Use a consistent application shell across all College modules.

### Sidebar Navigation

- Overview.
- Students.
- Departments and Batches.
- Staff and Roles.
- Cohort Analytics.
- Placement Management.
- Industry Intelligence.
- Reports.
- Settings.

Navigation items must be permission-aware.

### Topbar

Include:
- Current page title.
- College name.
- Department or batch context where relevant.
- Notifications.
- User profile menu.

Keep the topbar compact and functional.

### Main Content

Use a consistent content grid with:
- Page title and description.
- Relevant filters.
- Primary actions.
- Main data section.
- Supporting insights where needed.

Avoid excessive nesting and unnecessary card layouts.

## 4. College Overview

The overview page should answer four questions:

1. How many students are currently managed?
2. How prepared are the students?
3. What placement activities are ongoing?
4. Which areas require institutional attention?

### Institution Summary

Display:
- Total registered students.
- Active departments.
- Academic batches.
- Active staff accounts.

### Student Overview

Display:
- Completed student profiles.
- Students with verified skills.
- Pending skill verification.
- Students participating in mock assessments.

### Placement Overview

Display:
- Active placement drives.
- Upcoming deadlines.
- Applications received.
- Students shortlisted.
- Interviews scheduled.
- Offers received.

Clearly distinguish offers from accepted offers and confirmed joining outcomes.

### Institutional Alerts

Show important actionable items such as:
- Upcoming application deadlines.
- Pending eligibility reviews.
- Student records requiring correction.
- Incomplete cohort information.
- Training recommendations awaiting approval.

Every alert should link to the relevant module.

## 5. Student Management

Provide a central student directory.

Include:
- Search by student name or roll number.
- Filter by department, batch and semester.
- View student profiles.
- Manage academic records.
- Import student records.
- Export authorised records.

Use a structured table with pagination rather than displaying all students as cards.

## 6. Cohort Analytics

Provide direct access to institutional analytics.

The overview should display:
- Department-wise student distribution.
- Verified skill coverage.
- Assessment performance.
- Learning progress.
- Placement readiness factors.

Allow users to select a department or batch and open its detailed analytics.

Use charts only where they improve comparison or reveal meaningful trends.

## 7. Placement Management

Provide a consolidated view of recruitment operations.

Display:
- Active drives.
- Upcoming recruitment schedules.
- Application deadlines.
- Eligibility review requests.
- Shortlisted students.
- Interview schedules.
- Offer outcomes.

Provide quick actions to:
- Create a placement drive.
- Configure eligibility rules.
- Review applications.
- Schedule interviews.
- View recruitment reports.

All actions must follow the user's permissions.

## 8. Industry Intelligence

Provide access to AI-powered institutional insights.

Display:
- Frequently required industry skills.
- Analysed job descriptions.
- Cohort skill gaps.
- Recommended training programmes.
- Predictive placement analytics.
- Pending AI recommendation reviews.

AI-generated insights must be clearly distinguishable from verified institutional records.

Provide direct access to supporting evidence and analysis details.

## 9. Reports

Provide a central reporting section.

Supported reports:
- Student and department statistics.
- Cohort skill analysis.
- Skill verification.
- Assessment performance.
- Learning progress.
- Placement participation.
- Recruitment outcomes.
- Industry skill-gap reports.

Allow authorised users to filter reports and export them in CSV or PDF format.

Exports must respect role-based access and tenant isolation.

## 10. Notifications

Display relevant notifications for:

- New placement opportunities.
- Upcoming drive deadlines.
- Eligibility appeals.
- Assessment schedules.
- Interview schedules.
- Pending staff actions.
- Industry analysis completion.
- Training recommendations awaiting review.

Notifications should be prioritised and linked to their corresponding records.

## 11. UI and Visual Design

### Design Direction

The College Dashboard must look like a professional institutional management product.

Use a clean, light, information-dense interface inspired by well-designed enterprise software.

### Colour System

- Background: warm off-white or very light grey.
- Surfaces: white.
- Primary text: dark charcoal.
- Secondary text: muted grey.
- Primary accent: restrained blue.
- Borders: subtle neutral grey.
- Status colours: limited to meaningful states.

Maintain consistent colours across all College modules.

### Typography

- Use a modern sans-serif typeface.
- Clear page titles and section headings.
- Readable table and form text.
- Consistent font weights.
- Avoid oversized headings.

### Layout and Components

- Fixed desktop sidebar.
- Compact topbar.
- Consistent spacing system.
- Subtle borders instead of heavy shadows.
- Minimal corner rounding.
- Structured tables for management data.
- Simple filters and search controls.
- Clear forms with visible validation.
- Charts with readable labels and legends.

### Avoid

- Dark dashboard themes.
- Gradient-heavy backgrounds.
- Glassmorphism.
- Excessive rounded cards.
- Too many KPI cards.
- Unnecessary badges and pills.
- Decorative graphs.
- Random icons and emojis.
- Excessive animations.
- Fake statistics or placeholder data.

The dashboard must prioritise usability, clarity and information accuracy.

## 12. Responsive Behaviour

Support desktop, laptop, tablet and mobile.

Desktop:
- Persistent sidebar.
- Full-width tables and analytics.
- Multi-column layouts where appropriate.

Tablet:
- Collapsible sidebar.
- Adapted chart and table layouts.

Mobile:
- Navigation drawer.
- Single-column layout.
- Stacked filters and forms.
- Readable tables with suitable mobile alternatives.

All controls must remain accessible and usable on smaller screens.

## 13. Data and Security Requirements

- All dashboard data must come from the shared backend.
- Apply tenant isolation to every college-specific query.
- Enforce permissions at the API level.
- Do not expose student information beyond authorised access.
- Display accurate data timestamps.
- Clearly identify unavailable or incomplete information.
- Record sensitive administrative actions.
- Never use fabricated statistics.

The frontend must not calculate authoritative eligibility decisions or placement outcomes independently.

## 14. Functional Requirements

- **COL-DASH-01:** Display institution-level overview.
- **COL-DASH-02:** Adapt navigation to user permissions.
- **COL-DASH-03:** Provide student management access.
- **COL-DASH-04:** Display cohort analytics.
- **COL-DASH-05:** Provide placement management access.
- **COL-DASH-06:** Display industry intelligence.
- **COL-DASH-07:** Provide institutional reports.
- **COL-DASH-08:** Display actionable notifications.
- **COL-DASH-09:** Support responsive layouts.
- **COL-DASH-10:** Enforce role and tenant restrictions.
- **COL-DASH-11:** Display accurate and current data.
- **COL-DASH-12:** Maintain consistent visual design across modules.

## 15. Acceptance Criteria

1. Users see only the modules permitted by their roles.
2. The overview displays accurate institutional information.
3. Student management is accessible from the dashboard.
4. Cohort analytics supports department and batch-level views.
5. Placement activities are accessible from one central workspace.
6. Industry intelligence recommendations are reviewable.
7. Reports can be generated by authorised users.
8. Notifications link to relevant actions.
9. The entire dashboard follows the shared light-theme design system.
10. All modules work across supported screen sizes.
11. No fabricated or unsupported data is displayed.
12. Cross-college access is prevented.
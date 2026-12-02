# Company Dashboard

## 1. Purpose

The Company Dashboard is the central workspace for companies and recruiters using the Agentic Placement Intelligence Platform.

It allows companies to manage their organization, create job openings, discover suitable candidates, coordinate recruitment campaigns, and track hiring outcomes.

The dashboard must provide a clear view of the company's recruitment activities without exposing unauthorized student or college information.

## 2. User Roles

The platform should support the following company roles.

### Company Administrator

- Manage company information.
- Invite and manage recruiters.
- Configure company settings.
- Manage access permissions.
- View company-wide recruitment activity.

### Recruiter

- Create and manage job openings.
- Search authorized student profiles.
- Shortlist candidates.
- Manage recruitment campaigns.
- Coordinate assessments and interviews.
- Track offers and hiring progress.

### Hiring Manager

- Review shortlisted candidates.
- View authorized candidate profiles.
- Review interview feedback.
- Provide hiring recommendations.
- Participate in selection decisions.

### Interviewer

- View assigned interviews.
- Access permitted candidate information.
- Submit interview feedback.
- View assigned interview schedules.

Access must be controlled through role-based permissions. Company administrators should be able to assign roles and manage team access.

## 3. Dashboard Overview

The landing page should provide a summary of the company's recruitment activity.

### Key Metrics

- Active job openings.
- Total candidates discovered.
- Shortlisted candidates.
- Applications received.
- Assessments in progress.
- Interviews scheduled.
- Offers released.
- Offers accepted.

Metrics should be calculated from actual recruitment records.

### Recruitment Overview

Display:

- Active recruitment campaigns.
- Recent job openings.
- Upcoming interviews.
- Pending assessments.
- Recent candidate activity.
- Offers awaiting responses.

The dashboard should provide direct access to relevant workflows.

## 4. Job Management

The dashboard should provide a dedicated section for managing job openings.

### Features

- Create new job openings.
- Edit job descriptions and requirements.
- Configure mandatory and preferred skills.
- Define academic eligibility criteria.
- Select participating colleges.
- Publish and close openings.
- View applications and candidate matches.
- Track job opening status.

Job creation and requirement configuration must follow `job-and-role-management.md`.

## 5. Candidate Discovery

The dashboard should provide access to the Candidate Discovery module.

### Features

- Search authorized student profiles.
- Filter by academic and technical criteria.
- Discover candidates based on job requirements.
- Compare candidate profiles.
- View verified skills and supporting evidence where permitted.
- Review candidate match explanations.
- Create and manage shortlists.

Candidate discovery must follow `candidate-discovery.md`.

## 6. Recruitment Management

The dashboard should provide a centralized recruitment workspace.

### Features

- Create recruitment campaigns.
- Manage candidate applications.
- Review eligibility results.
- Configure assessments.
- Schedule interviews.
- Record interviewer feedback.
- Track selection and rejection decisions.
- Manage employment offers.
- Track candidate joining status.

Recruitment stages and their history must remain visible to authorized users.

## 7. Recruitment Analytics

The dashboard should provide insights into the company's hiring activities.

### Metrics

- Candidates discovered per job.
- Applications received.
- Shortlisting rate.
- Assessment completion rate.
- Interview progression rate.
- Selection rate.
- Offer acceptance rate.
- Joining rate.
- Hiring progress by college.

### Filters

Analytics should support filtering by:

- Job opening.
- Recruitment campaign.
- College.
- Graduation year.
- Date range.
- Recruitment stage.

Charts should be used only when they improve understanding. Tables should be preferred for detailed records.

Analytics must be based on actual platform data and clearly identify incomplete or unavailable information.

## 8. College Coordination

Companies should be able to coordinate recruitment activities with participating colleges.

### Features

- View participating colleges.
- View authorized college contact information.
- Share recruitment schedules.
- Coordinate assessments and interviews.
- Send campaign-related updates.
- Track candidate progress by college.
- Review placement outcomes.

Company users must only access college information relevant to their authorized recruitment activities.

## 9. Team Management

Company administrators should be able to manage the recruitment team.

### Features

- Invite team members.
- Assign roles.
- Update permissions.
- Deactivate accounts.
- View team membership.
- Assign recruiters to job openings and campaigns.

Sensitive actions such as changing permissions or removing users should be recorded in the audit history.

## 10. Notifications

The dashboard should provide notifications for:

- New applications.
- Candidate shortlisting.
- Assessment completion.
- Upcoming interviews.
- Interview feedback pending.
- Selection decisions.
- Offer responses.
- Joining updates.
- Recruitment campaign changes.

Users should only receive notifications relevant to their assigned roles and activities.

## 11. Company Profile and Settings

The company profile section should allow administrators to manage:

- Company name.
- Industry.
- Company description.
- Website.
- Headquarters and permitted locations.
- Company logo.
- Contact information.
- Organization details.

Settings should include:

- Team and role management.
- Notification preferences.
- Account security.
- Organization preferences.

Company profile information should be used consistently across job openings and recruitment campaigns.

## 12. Navigation Structure

The company dashboard should use a persistent sidebar with the following sections:

1. Overview
2. Job Openings
3. Candidate Discovery
4. Shortlists
5. Recruitment
6. Analytics
7. Colleges
8. Team
9. Notifications
10. Company Settings

The active section should be clearly identifiable.

Navigation should remain consistent across the company dashboard.

## 13. User Interface Requirements

The Company Dashboard should feel like a professional enterprise recruitment application.

### Visual Direction

- Light theme as the default.
- White and warm-neutral backgrounds.
- Dark, readable typography.
- Restrained accent colours.
- Consistent spacing and alignment.
- Clear distinction between primary and secondary actions.
- Consistent tables, forms, filters, and navigation.

### Layout

**Sidebar**

A fixed or collapsible sidebar containing the primary navigation.

**Top Bar**

- Current page title.
- Search access where relevant.
- Notifications.
- User profile and account menu.

**Main Content**

The main workspace should adapt to the selected section. Avoid forcing every page into the same card-based layout.

### Data Presentation

- Use tables for candidate lists and recruitment records.
- Use charts for meaningful recruitment trends.
- Use compact metric summaries for key counts.
- Use clear status indicators for job and campaign states.
- Provide filters and sorting for large datasets.

### Interaction Standards

- Provide clear loading and empty states.
- Show validation errors near relevant fields.
- Confirm destructive actions.
- Provide useful success and failure feedback.
- Maintain consistent interaction patterns.

### Avoid

- Excessive cards and nested containers.
- Large decorative illustrations.
- Unnecessary gradients and glassmorphism.
- Excessive badges and colourful status labels.
- Unnecessary animations and transitions.
- Artificial-looking AI-generated dashboard layouts.

The design should prioritize usability, information density, and consistency.

## 14. Responsive Design

The dashboard should support:

- Desktop screens as the primary experience.
- Tablet screens with adaptive navigation.
- Mobile screens with simplified navigation and responsive tables.

Complex candidate comparison and recruitment management workflows should remain usable on smaller screens.

## 15. Functional Requirements

- FR-01: Company users can access a role-appropriate dashboard.
- FR-02: Administrators can manage company information and team members.
- FR-03: Recruiters can manage job openings.
- FR-04: Recruiters can access candidate discovery.
- FR-05: Authorized users can manage shortlists.
- FR-06: Recruiters can manage recruitment campaigns.
- FR-07: Authorized users can access recruitment analytics.
- FR-08: Companies can coordinate with participating colleges.
- FR-09: Users receive role-appropriate notifications.
- FR-10: Company settings can be managed by authorized administrators.
- FR-11: Dashboard data reflects actual platform records.
- FR-12: All company data access follows organization-level permissions.

## 16. Security and Data Isolation

- Each company must have access only to its own organizational data.
- Recruiters must only access information permitted by their roles.
- Student information must follow consent and college-sharing policies.
- Company data must remain isolated from other companies.
- Backend APIs must validate permissions independently of the frontend.
- Sensitive actions must be recorded in the audit history.
- Unauthorized access to candidate profiles, assessments, and offers must be prevented.

## 17. Acceptance Criteria

The Company Dashboard is complete when:

1. Company users can sign in and access role-appropriate sections.
2. Administrators can manage company information and team permissions.
3. Recruiters can create and manage job openings.
4. Recruiters can discover and shortlist authorized candidates.
5. Recruitment campaigns can be managed from the dashboard.
6. Assessment, interview, selection, and offer progress is accessible.
7. Recruitment analytics display accurate data.
8. Companies can coordinate with participating colleges.
9. Notifications are delivered to relevant users.
10. Company data remains isolated from other organizations.
11. Student privacy and access permissions are enforced.
12. The interface follows the platform's light-theme and enterprise UI standards.
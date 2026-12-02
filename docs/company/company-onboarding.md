# Company Onboarding

## 1. Purpose

The Company Onboarding module allows organisations to register on the platform and access college placement opportunities.

Companies can create an organisation profile, verify their identity, invite recruiters and manage their recruitment team.

Each company must have an independent organisation account with controlled access to its recruitment information.

## 2. Company Registration

A company representative can register using an official business email.

### Required Information

- Official company name.
- Company website.
- Business email domain.
- Industry.
- Company size.
- Organisation type.
- Headquarters location.
- Company description.
- Official contact details.

### Primary Representative

Collect:
- Full name.
- Designation.
- Official email.
- Contact number.

The registering representative becomes the initial company administrator after verification.

## 3. Company Verification

Company information must be verified before access to sensitive recruitment features is enabled.

### Verification Methods

Depending on availability:
- Official business email verification.
- Website and domain verification.
- Supporting business documentation.
- Manual administrator review.

The platform must not treat email verification alone as proof of complete company legitimacy.

### Verification States

- Registration Pending.
- Email Verification Pending.
- Under Review.
- Verified.
- Rejected.
- Suspended.

Display the current status and any required next steps.

Only verified companies can publish or activate recruitment activities.

## 4. Company Profile

Each organisation has a public-facing company profile.

### Profile Information

- Company name.
- Logo.
- Industry.
- Website.
- Company description.
- Headquarters.
- Office locations.
- Company size.
- Areas of operation.
- Technology domains.
- Contact information.

Company administrators can edit permitted profile information.

Important verification-related changes may require reapproval.

## 5. Recruiter Management

Company administrators can invite recruiters to manage recruitment activities.

### Roles

**Company Administrator**
- Manage company information.
- Invite and remove recruiters.
- Manage permissions.
- Access all company recruitment records.

**Recruitment Manager**
- Create and manage job openings.
- Coordinate with colleges.
- Manage candidate shortlists.
- Oversee recruitment stages.

**Recruiter**
- View assigned job openings.
- Discover authorised candidates.
- Manage assigned applications.
- Coordinate interviews.

**Read-only Member**
- View permitted recruitment information.
- Cannot modify recruitment records.

Permissions must be enforced by the backend.

### Recruiter Invitation

Administrators can:
- Invite recruiters through email.
- Assign roles.
- Assign recruitment responsibilities.
- Update permissions.
- Revoke access.

Every invitation and permission change must be recorded.

## 6. Organisation Structure

Support multiple recruitment teams within one company.

Examples:
- Campus Recruitment.
- Technical Hiring.
- HR Recruitment.
- Internship Hiring.

Each team may have assigned recruiters and recruitment responsibilities.

Access to candidates and recruitment records must follow assigned permissions.

## 7. College Association

Verified companies can establish recruitment relationships with colleges.

The platform should support:
- Discovering participating colleges.
- Sending recruitment collaboration requests.
- Viewing approved college recruitment information.
- Managing college-specific placement activities.
- Tracking collaboration status.

College information must only be exposed according to the college's sharing permissions.

## 8. Company Settings

Provide controls for:
- Company profile.
- Recruiter accounts.
- Organisation teams.
- Notification preferences.
- Account security.
- Privacy and data access.

Company administrators must be able to review and revoke access granted to former recruiters.

## 9. Company Onboarding UI

### Layout

**Sidebar**
- Overview.
- Company Profile.
- Recruiters and Teams.
- College Connections.
- Settings.

**Topbar**
- Current page title.
- Company name.
- Notifications.
- Account menu.

### Registration Flow

Use a clear, multi-step onboarding process:

1. Company information.
2. Primary representative details.
3. Email verification.
4. Supporting verification information.
5. Review and submission.
6. Verification status.

Show progress and explain which information is required at each step.

### Visual Design

Follow the shared platform design system:

- Light theme.
- Warm off-white or light grey background.
- White content surfaces.
- Dark readable typography.
- Restrained blue accent.
- Subtle borders.
- Minimal shadows.
- Consistent form spacing.

Use structured forms and tables rather than oversized decorative cards.

Avoid gradients, glassmorphism, excessive rounded elements, unnecessary animations, decorative illustrations and excessive badges.

The experience should feel like a professional recruitment platform.

## 10. Security and Organisation Isolation

- Every company must have a unique organisation identifier.
- Company records must be associated with the correct organisation.
- Recruiters can only access permitted company information.
- One company must not access another company's private recruitment data.
- College and company permissions must remain separate.
- Sensitive actions must be audited.
- Company verification documents must be protected.
- Suspended organisations must lose access to restricted recruitment features.

## 11. Functional Requirements

- **COM-ONB-01:** Register companies.
- **COM-ONB-02:** Verify business email.
- **COM-ONB-03:** Support company verification.
- **COM-ONB-04:** Maintain company profiles.
- **COM-ONB-05:** Invite recruiters.
- **COM-ONB-06:** Assign recruiter roles.
- **COM-ONB-07:** Manage recruitment teams.
- **COM-ONB-08:** Establish college associations.
- **COM-ONB-09:** Manage company settings.
- **COM-ONB-10:** Revoke recruiter access.
- **COM-ONB-11:** Enforce organisation-level isolation.
- **COM-ONB-12:** Maintain audit records.

## 12. Acceptance Criteria

1. Companies can register using official business information.
2. Company email verification works.
3. Verification status is visible.
4. Unverified companies cannot access restricted recruitment features.
5. Verified companies can manage their organisation profile.
6. Administrators can invite recruiters and assign roles.
7. Recruiters can access only permitted records.
8. Companies can manage college associations.
9. Company data remains isolated from other organisations.
10. Important administrative actions are audited.
11. The onboarding experience follows the shared light-theme design system.
12. All onboarding and management pages are responsive.
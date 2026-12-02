# College Management

## 1. Purpose

The College Management module allows each institution to manage its organisational structure, academic information, student records and authorised staff members.

Each college operates as an independent tenant within the platform.

College administrators must only access information belonging to their institution.

## 2. College Onboarding

A college must complete onboarding before accessing its dashboard.

### Institution Information

Collect:

- Official college name.
- College code or institutional identifier.
- University affiliation.
- Institution type.
- Official email domain.
- Address and location.
- Website.
- Contact information.

### Administrator Information

Collect:
- Administrator name.
- Official email.
- Designation.
- Contact number.

The initial administrator account must be verified before the institution becomes active.

### Onboarding States

- Registration Pending.
- Verification Pending.
- Active.
- Suspended.

Only active institutions can use college management features.

## 3. Institution Structure

Each college can maintain its academic structure.

### Departments

Administrators can:
- Create departments.
- Edit department details.
- Activate or deactivate departments.
- Assign department coordinators.

Department fields:
- Department name.
- Department code.
- Description.
- Department coordinator.
- Status.

### Academic Programs

Maintain:
- Program name.
- Degree type.
- Department.
- Duration.
- Academic level.

### Academic Batches

A batch represents students belonging to a particular academic intake.

Fields:
- Batch name or year.
- Academic program.
- Department.
- Admission year.
- Expected graduation year.
- Current semester.
- Batch status.

Students must be associated with the correct department, program and batch.

## 4. Student Management

College administrators can manage students belonging to their institution.

### Student Registration

Students can be added through:

1. Individual registration.
2. Bulk import using CSV.

Required information:
- Student name.
- College email or student email.
- Roll number or institutional identifier.
- Department.
- Academic program.
- Batch.
- Current semester.

Validate duplicate student records before creating accounts.

### Student Records

Provide a searchable student directory.

Suggested columns:
- Student name.
- Roll number.
- Department.
- Batch.
- Academic status.
- Profile completion.
- Account status.

Available actions:
- View student profile.
- Edit permitted academic information.
- Activate or deactivate account.
- Assign or update batch.
- Export authorised student records.

College administrators must not directly modify student-owned skill verification evidence or external account credentials.

### Bulk Import

The CSV import process must include:

1. Upload CSV.
2. Validate column structure.
3. Preview records.
4. Identify invalid and duplicate entries.
5. Allow correction or exclusion.
6. Confirm import.
7. Display import summary.

Never silently skip invalid records.

## 5. Staff and Role Management

Colleges can invite staff members and assign permissions.

### Roles

**College Administrator**
- Full institution-level management.
- Manage departments and batches.
- Manage staff permissions.
- Access institution-wide reports.
- Configure college settings.

**Training and Placement Officer**
- Manage placement activities.
- Create and manage drives.
- Configure eligibility criteria.
- View student placement information.
- Manage recruiter coordination.

**Faculty / Department Coordinator**
- Access assigned departments or batches.
- View student progress.
- Monitor skill gaps.
- Support learning and training activities.

**Read-only Staff**
- View permitted reports and records.
- Cannot modify institutional data.

Permissions must be enforced by the backend, not merely hidden in the interface.

### Staff Invitation

Administrators can:
- Invite staff using email.
- Assign a role.
- Restrict access to selected departments or batches.
- Change permissions.
- Revoke access.

Maintain an audit record for permission changes.

## 6. Academic Configuration

Allow authorised administrators to maintain academic information.

Include:
- Academic years.
- Semesters.
- Departments.
- Programs.
- Batches.
- Graduation timelines.
- Student academic status.

Academic records must be validated before being used in placement eligibility decisions.

## 7. College Settings

Provide institution-level settings for:

- Institution profile.
- Official contact details.
- Academic structure.
- Staff permissions.
- Student registration rules.
- Notification preferences.
- Data export permissions.

Changes to important institutional settings must be recorded.

## 8. College Dashboard UI

Use the shared platform design system.

### Layout

**Sidebar**
- Overview.
- Students.
- Departments.
- Academic Batches.
- Staff and Roles.
- Academic Configuration.
- College Settings.

**Topbar**
- Current page title.
- Institution name.
- Notifications.
- Administrator account menu.

### Visual Direction

- Light theme only.
- White content surfaces.
- Off-white or light grey page background.
- Dark, readable typography.
- Restrained blue primary accent.
- Subtle borders and minimal shadows.
- Consistent spacing and alignment.

Use tables for student and staff management rather than displaying every record as a card.

Use compact forms with clear section headings.

Avoid excessive badges, gradients, decorative charts, oversized statistics and unnecessary animations.

The interface should resemble a professional institutional management product, not a generic admin template.

## 9. Security and Data Isolation

- Every college must have a unique tenant identifier.
- Every college-owned record must be associated with its tenant.
- All backend queries must enforce tenant isolation.
- Users must only access departments and batches permitted by their roles.
- Students must belong to the correct institution.
- Cross-college record access must be prevented.
- Sensitive operations must be audited.

SQLite is the initial database. Tenant isolation must be enforced through application-level authorization, database constraints and automated tests. Do not assume SQLite provides PostgreSQL-style row-level security.

## 10. Functional Requirements

- **COL-MGT-01:** Register and verify institutions.
- **COL-MGT-02:** Maintain institution information.
- **COL-MGT-03:** Create and manage departments.
- **COL-MGT-04:** Configure academic programs.
- **COL-MGT-05:** Create and manage academic batches.
- **COL-MGT-06:** Register students individually.
- **COL-MGT-07:** Import students through CSV.
- **COL-MGT-08:** Search and manage student records.
- **COL-MGT-09:** Invite and manage staff.
- **COL-MGT-10:** Enforce role-based permissions.
- **COL-MGT-11:** Configure academic information.
- **COL-MGT-12:** Maintain institution settings.
- **COL-MGT-13:** Enforce tenant isolation.
- **COL-MGT-14:** Maintain audit records for sensitive actions.

## 11. Acceptance Criteria

1. Institutions can complete onboarding and become active.
2. Administrators can configure departments, programs and batches.
3. Students can be registered individually or through CSV.
4. Duplicate and invalid student records are identified.
5. Staff can be invited with controlled permissions.
6. Department and batch access restrictions work correctly.
7. College users cannot access another institution's records.
8. Important administrative actions are audited.
9. The interface follows the shared light-theme design system.
10. All management pages work across supported screen sizes.
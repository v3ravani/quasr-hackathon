# Student Profile

**Document:** `docs/student/student-profile.md`  
**Module:** Student Dashboard  
**Status:** Draft  
**Priority:** High

---

## 1. Purpose

The Student Profile is the central record of a student's academic background, technical skills, projects, experience, certifications and achievements.

Every student should have one unified profile instead of maintaining separate information across resumes, coding platforms, certificates and college placement records.

The platform should automatically populate available information from connected sources, allow students to add or edit their information, and generate a professional resume directly from their profile.

The profile will also provide structured information to other platform modules, including skill verification, learning paths, placement eligibility and company candidate discovery.

## 2. Objectives

1. Maintain one central profile for every student.
2. Reduce manual data entry by importing available information from connected platforms.
3. Allow students to add projects, internships, certifications and achievements.
4. Clearly distinguish manually claimed information from evidence-backed information.
5. Keep imported information traceable to its source.
6. Generate a professional resume using existing profile information.
7. Allow students to control which profile information is shared.
8. Provide structured student information to college and company workflows through authorised access.

## 3. Profile Structure

The student profile should contain the following sections:

1. Personal Information
2. Academic Information
3. Skills
4. Projects
5. Internships and Experience
6. Certifications
7. Achievements and Competitions
8. Coding Platform Profiles
9. Professional Links
10. Resume

Each section should be independently editable and maintain its own completeness status.

---

## 4. Personal Information

Stores the student's basic identity and contact information.

### Fields

| Field | Description | Requirement |
|---|---|---|
| Full Name | Student's official name | Required |
| Profile Photo | Student profile picture | Optional |
| Email Address | Primary email address | Required |
| Phone Number | Contact number | Configurable |
| Location | City and state | Optional |
| LinkedIn URL | Professional profile | Optional |
| Personal Website | Portfolio website | Optional |
| Short Bio | Brief professional introduction | Optional |

### Requirements

- Email must be unique for the applicable account identity.
- Email verification should be completed before the account is treated as verified.
- Validate phone numbers and URLs.
- Students must be able to update editable personal information.
- The official name should be available for generated resumes and placement records.
- Profile photos must use supported image formats and file-size limits.

Personal contact details must not automatically become visible to every company. Their visibility must follow the platform's privacy and sharing rules.

---

## 5. Academic Information

Stores the student's current education and previous academic qualifications.

### Fields

| Field | Description |
|---|---|
| College | Institution the student belongs to |
| University | Affiliated university, where applicable |
| Degree | B.Tech, B.E., diploma or other qualification |
| Department | Computer Engineering, IT, AIDS, etc. |
| Branch | Specific academic branch |
| Current Year | Current academic year |
| Current Semester | Current semester |
| Admission Year | Year of admission |
| Expected Graduation | Expected completion year |
| Roll Number | College roll number |
| Division / Batch | Academic division |
| CGPA | Current cumulative grade point average |
| Percentage | Percentage, where applicable |
| Backlog Count | Current active backlog count, if applicable |

### Previous Education

Allow students to maintain previous academic records.

For each qualification, support:

- Qualification name
- School or institution
- Board or university
- Passing year
- Percentage, CGPA or grade
- Grading scale

### Requirements

- A student must have one current primary academic record.
- Previous qualifications can be added separately.
- Academic records must support different grading systems.
- CGPA and percentage must not be treated as interchangeable without a valid conversion rule.
- Academic details required by a particular college can be configured by that college.
- Students should be able to request corrections to institution-managed fields.
- College-controlled academic details should not be silently overwritten by student edits.

---

## 6. Skills

Stores the technical and non-technical skills associated with the student.

### Skill Categories

**Programming Languages**
- C
- C++
- Java
- Python
- JavaScript
- Kotlin

**Web Development**
- HTML
- CSS
- React
- Next.js
- Node.js

**Database**
- SQL
- SQLite
- PostgreSQL
- MongoDB

**Computer Science Fundamentals**
- Data Structures and Algorithms
- Operating Systems
- DBMS
- Computer Networks
- Object-Oriented Programming

**Other Skills**
- Cloud computing
- Mobile development
- Machine learning
- Communication
- Leadership
- Problem-solving

The above are examples. Students must not be restricted to a fixed list of skills.

### Skill Information

Each skill should support:

| Field | Description |
|---|---|
| Skill Name | Name of the skill |
| Category | Technical or non-technical category |
| Description | Optional explanation |
| Added By | Student, import or system |
| Evidence Reference | Supporting project, certificate, assessment or other evidence |
| Verification Status | Current verification state |
| Last Updated | Last profile update |

### Requirements

- Students can add skills manually.
- Skills can also be suggested from imported profile information.
- Duplicate skills should be prevented or consolidated.
- Similar skill names should be mapped to a consistent skill identity where possible.
- Students must be able to view the evidence supporting each verified skill.
- Claimed skills must not be displayed as verified.
- Skill verification rules and status transitions are defined in `skill-verification.md`.

A student's self-reported skill list must not automatically be treated as proof of competency.

---

## 7. Projects

Allows students to showcase academic, personal, professional and hackathon projects.

### Project Information

| Field | Description |
|---|---|
| Project Title | Name of the project |
| Description | What the project does |
| Problem Statement | Problem the project addresses |
| Role | Student's contribution |
| Technologies Used | Languages, frameworks and tools |
| Project Type | Academic, personal, hackathon or professional |
| Start Date | Project start date |
| End Date | Completion date, if completed |
| Status | Planned, ongoing or completed |
| GitHub URL | Repository link, where available |
| Live Demo URL | Deployed application, where available |
| Documentation URL | Optional documentation |
| Team Size | Number of contributors, if applicable |

### Requirements

- Students can manually create and edit project entries.
- Projects can also be suggested from connected GitHub repositories.
- Students must be able to review imported project details before adding them to their profile.
- A project can be linked to its supporting repository.
- Students should be able to explain their individual contribution to team projects.
- Projects should support multiple technologies.
- Project links must be validated.
- Students must be allowed to add projects that are not publicly available on GitHub.
- Deleting a profile entry must not delete the original external repository.

### Project Display

Each project should display:

- Project title
- Short description
- Technologies
- Student's contribution
- Repository or demonstration link
- Project status

The most relevant projects should appear first. Students should be able to manually reorder them.

---

## 8. Internships and Experience

Stores the student's professional experience.

### Fields

- Organisation name
- Role or designation
- Employment type
- Start date
- End date
- Currently working checkbox
- Responsibilities
- Technologies used
- Key contributions
- Achievements
- Supporting certificate or experience letter

### Requirements

- Support multiple internship and experience entries.
- Allow students to add ongoing internships.
- Validate date ranges.
- Do not require professional experience for students with no previous experience.
- Allow supporting documents to be linked to an experience entry.
- Do not present an internship as verified solely because it was entered manually.

---

## 9. Certifications

Stores professional, technical, academic and training certificates.

### Certificate Information

| Field | Description |
|---|---|
| Certificate Name | Name of the certification |
| Issuing Organisation | Certificate provider |
| Issue Date | Date issued |
| Expiry Date | Expiry date, if applicable |
| Credential ID | Certificate identification number |
| Credential URL | Verification or public certificate link |
| Certificate File | Uploaded supporting document |
| Related Skills | Skills associated with the certificate |

### Requirements

- Students can upload certificate documents.
- Supported formats should include PDF, JPG and PNG.
- File-size and file-type validation must be enforced.
- Students can add multiple certificates.
- Certificates should be linked to related skills where appropriate.
- Duplicate certificate submissions should be flagged.
- Certificate verification must be handled by the relevant evidence-verification workflow.
- Expired certificates should be clearly identified when applicable.
- Students can update or remove their certificate entries, subject to applicable record-retention requirements.

**Important distinction:** Students can upload certificates and supporting documents, but they should not need to upload an existing resume PDF. The platform generates the resume from structured profile information.

Detailed upload handling, document processing and verification will be defined in the relevant document-management specification.

---

## 10. Achievements and Competitions

Stores accomplishments that are relevant to a student's academic and professional profile.

### Achievement Categories

- Hackathon participation and wins
- Coding competition rankings
- Academic awards
- Scholarships
- Olympiads
- Research publications
- Workshops
- Technical events
- Leadership positions
- Volunteering and extracurricular achievements

### Fields

- Achievement title
- Category
- Description
- Organising institution
- Achievement date
- Position or rank, if applicable
- Prize or recognition, if applicable
- Supporting certificate
- Related URL

### Requirements

- Students can manually add achievements.
- Achievements can be linked to certificates or external evidence.
- Students must be able to distinguish participation from winning or ranking.
- Do not assign a rank or award unless supporting information is provided.
- Achievements should be ordered by date or relevance.
- Students should be able to choose which achievements appear on their generated resume.

---

## 11. Coding Platform Profiles

Displays the student's connected coding and development platform accounts.

### Supported Platforms

- GitHub
- LeetCode
- CodeChef
- Codeforces
- HackerRank
- GeeksforGeeks

Additional platforms should be supported through an extensible integration design.

### Display Information

- Platform name
- Username or profile handle
- Public profile URL
- Connection status
- Last successful sync
- Available imported statistics

### Requirements

- Students must be able to connect and disconnect platform accounts.
- Imported information should be displayed with its source.
- The platform must distinguish unavailable data from zero activity.
- Failed integrations must not display fabricated statistics.
- Students should be able to refresh supported data imports.
- Account connection and permission details belong in `platform-integrations.md`.

This section displays account information and summaries. It does not define the implementation of individual platform connectors.

---

## 12. Professional Links

Allows students to maintain external links relevant to their professional identity.

Supported links may include:

- LinkedIn
- GitHub
- Personal portfolio
- Blog
- Research profile
- Other professional websites

### Requirements

- Students can add and remove links.
- Validate URL formats.
- Display recognised platform icons and names.
- Broken links should be identifiable.
- Students should be able to choose which links appear on their resume.

---

## 13. Profile Completeness

The platform should provide a profile-completeness indicator.

### Suggested Sections

- Personal information
- Academic information
- Skills
- Projects
- Experience
- Certifications
- Achievements
- Coding profiles

### Requirements

- Show which sections are complete, incomplete or not applicable.
- Explain what information is missing.
- Allow students to navigate directly to incomplete sections.
- Do not require optional sections to be completed.
- Completeness should be calculated from meaningful fields, not from the number of skills or certificates added.
- The scoring approach should be documented and consistent.

**Important:** Profile completeness is not a measure of a student's technical ability, employability or placement eligibility. It must not be used as a substitute for skill verification.

---

## 14. Profile Data Sources and Ownership

Information can enter the profile through multiple sources:

1. Student-entered information
2. College-provided academic information
3. Connected external platforms
4. Uploaded documents
5. System-generated suggestions

### Data Provenance

Each imported or extracted field should retain information about its source.

Where applicable, store:

- Source type
- Source reference
- Import or extraction date
- Last updated date
- Whether the student confirmed the information

### Conflict Handling

When multiple sources provide different values for the same field:

- Do not silently overwrite student-confirmed information.
- Show the conflicting values and their sources.
- Allow the student to review the conflict.
- Preserve the relevant source information.
- Apply college authority rules to college-controlled academic information.

### AI-Extracted Information

AI may assist in extracting structured information from certificates or other documents.

However:

- Extracted values should be shown for review.
- Uncertain values must not be saved as confirmed facts automatically.
- AI must not invent dates, rankings, technologies or achievements.
- The original uploaded evidence should remain linked to extracted information.

---

## 15. Resume Generation

The platform must generate a professional resume directly from the student's profile.

A student should not need to upload an existing resume PDF.

### Resume Generation Workflow

1. Student completes profile information.
2. Student opens the Resume section.
3. Platform identifies available profile information.
4. Student chooses a resume template.
5. Student selects the sections to include.
6. Platform generates a resume preview.
7. Student reviews the content.
8. Student downloads the generated resume as a PDF.

### Resume Sections

The generated resume may include:

- Name and contact information
- Professional summary
- Education
- Technical skills
- Projects
- Internships and experience
- Certifications
- Achievements
- Coding profiles
- Professional links

### Requirements

- Resume content must come from the student's saved profile.
- Students must be able to preview the resume before exporting.
- Students can choose which sections and entries to include.
- Empty sections should be excluded.
- Students must be able to choose from multiple professional layouts.
- Templates must remain readable and ATS-friendly.
- Resume generation must not fabricate skills, experience or achievements.
- Generated resumes should reflect the latest saved profile information.
- Students should be able to regenerate their resume whenever their profile changes.
- PDF export must preserve layout and formatting.
- Resume generation should be available without requiring an external resume builder.

The generated resume is an output of the profile, not an independent source of student data.

---

## 16. Profile Editing and Management

### Requirements

- Students can edit permitted profile fields.
- Changes should be saved reliably.
- Provide clear save-success and validation-error feedback.
- Support adding, editing and deleting repeatable entries such as projects and certificates.
- Prevent accidental loss of unsaved changes.
- Maintain timestamps for profile updates.
- Provide a clear indication of imported versus manually entered information.
- College-managed fields must follow college permissions.
- Students should be able to preview their profile as it may appear to an authorised recruiter.

### Empty States

Every profile section should have a meaningful empty state.

Examples:

- No projects added yet.
- No certificates uploaded yet.
- No coding platforms connected.
- No internship experience added.

Empty states should explain how to add information instead of showing blank cards or fabricated sample records.

---

## 17. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| SP-001 | Every student must have one central profile. | Must |
| SP-002 | Students must be able to manage personal information. | Must |
| SP-003 | Students must be able to maintain academic records. | Must |
| SP-004 | Students must be able to add and manage skills. | Must |
| SP-005 | Students must be able to add and manage projects. | Must |
| SP-006 | Students must be able to add internship and experience records. | Must |
| SP-007 | Students must be able to upload and manage certificates. | Must |
| SP-008 | Students must be able to record achievements. | Must |
| SP-009 | The profile must display connected coding platforms. | Must |
| SP-010 | Imported data must retain source information. | Must |
| SP-011 | The profile must support a completeness indicator. | Should |
| SP-012 | Students must be able to generate a resume from their profile. | Must |
| SP-013 | Students must be able to preview and download their resume as PDF. | Must |
| SP-014 | Students must be able to select resume sections. | Should |
| SP-015 | Profile information must support authorised company discovery. | Must |
| SP-016 | Students must be able to review their recruiter-facing profile. | Should |

---

## 18. Validation Rules

- Required fields must be validated before saving.
- Email addresses must follow valid email formatting.
- URLs must be validated.
- Date fields must follow valid date formats.
- End dates must not precede start dates.
- CGPA must follow the configured grading scale.
- Percentage values must remain within the applicable valid range.
- Duplicate project and certificate entries should be flagged.
- Uploaded files must pass file-type and size validation.
- Invalid data must not be silently accepted.
- Optional sections must not block profile creation.

---

## 19. Non-Functional Requirements

### Usability
- Profile sections must be easy to navigate.
- Forms must provide clear labels and validation messages.
- The profile must work on mobile, tablet and desktop screens.
- Students must be able to edit individual sections without rebuilding the entire profile.

### Performance
- Profile loading should avoid unnecessary repeated database queries.
- Large lists should support pagination where appropriate.
- Resume generation should not block normal profile editing.

### Reliability
- Saved profile information must persist.
- Failed imports must not corrupt existing profile information.
- Failed document processing must not destroy uploaded files.
- Resume export failures should provide useful error messages.

### Security
- Students must only manage their own profile unless an authorised administrative permission applies.
- College and company access must be governed by role and data-sharing permissions.
- Sensitive personal information must not be exposed through public profile URLs.
- Uploaded files must not be accessible through predictable unauthorised links.

Detailed security and privacy controls are defined in `privacy-security-and-audit.md`.

---

## 20. Data Model Responsibilities

The profile module should work with structured records rather than storing the complete profile as one unstructured text field.

The logical entities include:

- Student
- StudentPersonalDetails
- StudentEducation
- StudentSkill
- StudentProject
- StudentExperience
- StudentCertificate
- StudentAchievement
- StudentPlatformAccount
- StudentProfessionalLink
- ResumeConfiguration
- ProfileSourceReference

Relationships, SQLite table definitions, foreign keys, indexes and migration rules will be specified in `database-schema.md`.

The profile module must use the shared database schema rather than independently creating duplicate student records.

---

## 21. Out of Scope

The following are related to the student profile but are specified in separate documents:

- GitHub OAuth and repository ingestion implementation
- LeetCode, CodeChef and other coding platform connector implementation
- Detailed certificate verification
- Skill verification algorithms and status transitions
- Industry demand analysis
- Target company recommendations
- Personalised learning path generation
- Mock drive question generation and assessment evaluation
- Placement eligibility calculations
- Application and offer management
- College and recruiter permission implementation

Relevant documents:

- `platform-integrations.md`
- `skill-verification.md`
- `learning-and-assessments.md`
- `../platform/authentication-and-multi-tenancy.md`
- `../platform/privacy-security-and-audit.md`

---

## 22. Acceptance Criteria

The Student Profile module is considered ready when:

1. A student can create and access one central profile.
2. Personal and academic information can be added and updated.
3. Multiple projects, internships, certificates and achievements can be maintained.
4. Skills can be added without automatically being marked verified.
5. Coding platform accounts can be displayed with their source and connection status.
6. Imported information can be distinguished from manually entered information.
7. Conflicting information does not silently overwrite confirmed values.
8. Profile completeness is calculated correctly.
9. A student can choose profile sections for a generated resume.
10. A resume can be previewed and exported as PDF.
11. The generated resume contains only actual saved profile information.
12. Empty sections and failed data imports are handled correctly.
13. Students cannot access or edit another student's private profile.
14. The module works on desktop and mobile devices.
15. All profile records follow the shared database schema and tenant-access rules.

---

## 23. Implementation Notes

- Build the profile around structured, reusable data.
- Keep student profile records separate from company and college dashboard presentation logic.
- Use one shared student identity across all three dashboards.
- Do not duplicate student records when a recruiter views a profile.
- Keep integration logic separate from profile presentation.
- Keep verification logic separate from student-entered skill information.
- Use SQLite through the shared SQLAlchemy data layer.
- Do not store uploaded documents directly as large binary fields unless a deliberate storage decision requires it. Store document metadata and a secure file reference.
- Do not create fake student records or hardcoded sample profile statistics in production flows.
- Keep the implementation consistent with the shared API and database specifications.

**End of document.**
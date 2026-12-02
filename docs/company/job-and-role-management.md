# Job and Role Management

## 1. Purpose

The Job and Role Management module allows verified companies to create and manage job openings and internship opportunities.

Recruiters can define role requirements, specify required skills, configure hiring criteria and share opportunities with selected colleges.

Each job opening must have clearly defined requirements that can be used by the candidate discovery and recruitment modules.

## 2. Job Opening Creation

Authorised recruiters can create, edit, save, publish, pause and close job openings.

### Job Information

Each opening must contain:

- Job title.
- Job description.
- Department or hiring team.
- Employment type.
- Work location.
- Work arrangement (On-site, Hybrid or Remote).
- Number of openings, if specified.
- Experience requirements.
- Compensation details, if provided.
- Application deadline.
- Expected joining date, if available.

### Employment Types

Support:
- Full-time.
- Internship.
- Part-time.
- Contract.
- Graduate Trainee.

## 3. Role Requirements

Recruiters must be able to define structured requirements rather than relying only on a free-text job description.

### Educational Requirements

- Eligible degree types.
- Eligible branches or departments.
- Graduation years.
- Minimum academic performance, if applicable.
- Other qualification requirements.

### Technical Requirements

- Required technical skills.
- Preferred technical skills.
- Minimum proficiency expectations.
- Relevant tools and technologies.
- Required project or practical experience.

### Professional Requirements

- Communication skills.
- Problem-solving ability.
- Relevant experience.
- Certifications, where required.
- Other role-specific capabilities.

Clearly distinguish mandatory requirements from preferred qualifications.

## 4. Skill Requirements

Skills must use the platform's shared skill taxonomy wherever possible.

For each skill, allow recruiters to specify:

- Skill name.
- Skill category.
- Mandatory or preferred status.
- Expected proficiency.
- Importance or priority.
- Additional description.

Allow multiple skills per role.

The system must preserve the original recruiter-entered skill name alongside its normalised taxonomy mapping.

Do not treat similar skill names as identical without valid taxonomy mapping.

## 5. Hiring Criteria

Recruiters can define structured candidate requirements.

Examples:
- Minimum CGPA.
- Eligible academic branches.
- Graduation year.
- Required verified skills.
- Relevant project experience.
- Internship experience.
- Certification requirements.

Criteria must support appropriate comparison operators and values.

The platform should distinguish:

**Hard Requirements:** Mandatory conditions that candidates must satisfy.

**Preferred Requirements:** Additional qualifications that improve candidate relevance but do not automatically disqualify someone.

Companies can configure their requirements, but college-controlled academic eligibility and institutional rules must remain separate.

## 6. Job Description Assistance

An AI assistant may help recruiters create structured job descriptions.

It can:
- Extract requirements from provided text.
- Identify missing role information.
- Suggest relevant skills.
- Separate mandatory and preferred requirements.
- Detect unclear or contradictory criteria.
- Map skills to the platform taxonomy.

Recruiters must review and approve AI-generated content before publication.

AI must not invent company policies, compensation details or job requirements.

## 7. College Selection and Publishing

Recruiters can choose which participating colleges receive a job opening.

Support:
- Selecting individual colleges.
- Selecting eligible academic programmes where supported.
- Sending collaboration requests.
- Publishing to approved college connections.
- Managing college-specific recruitment status.

The platform must respect each college's recruitment and data-sharing permissions.

A company must not automatically access all student records simply by publishing a job.

## 8. Job Opening Lifecycle

Each job opening must have a defined status.

- Draft.
- Pending Review.
- Published.
- Paused.
- Closed.
- Cancelled.

Only authorised recruiters can publish or close openings.

Published job requirements should be versioned when important criteria change.

Existing candidate evaluations must retain the job requirement version used during their evaluation.

## 9. Job Management UI

### Navigation

- Job Openings.
- Create Job.
- Role Requirements.
- Published Jobs.
- Drafts.
- Closed Jobs.

### Job Listing

Use a structured table containing:

- Job title.
- Employment type.
- Location.
- Colleges selected.
- Number of applications.
- Publication date.
- Application deadline.
- Status.
- Actions.

Provide search, filters and sorting.

### Job Creation Form

Use clearly separated sections:

1. Basic Information.
2. Job Description.
3. Educational Requirements.
4. Technical Skills.
5. Professional Requirements.
6. Hiring Criteria.
7. College Selection.
8. Review and Publish.

Allow recruiters to save drafts and return later.

Display validation errors beside the relevant fields.

### Visual Design

Follow the shared light-theme design system:

- Off-white or light grey background.
- White content surfaces.
- Dark readable typography.
- Restrained blue primary accent.
- Subtle borders.
- Consistent spacing.
- Minimal shadows.

Use structured forms, readable tables and clear section headings.

Avoid excessive cards, gradients, glassmorphism, decorative graphics, excessive badges and unnecessary animations.

## 10. Data and Validation

- Every job must belong to a verified company.
- Every job must have a unique identifier.
- Mandatory fields must be validated.
- Application deadlines must be valid.
- Required and preferred skills must remain separate.
- Job changes must be recorded.
- Published job versions must be preserved.
- AI-generated requirements must be reviewed.
- Closed jobs must not accept new applications.

## 11. Security and Permissions

- Only authorised company users can manage job openings.
- Recruiters must only modify jobs within their permitted scope.
- Company data must remain isolated.
- College-specific visibility must be enforced.
- Candidate data must not be exposed before authorised recruitment access.
- Sensitive changes must be audited.

## 12. Functional Requirements

- **COM-JOB-01:** Create job openings.
- **COM-JOB-02:** Edit and manage job details.
- **COM-JOB-03:** Define educational requirements.
- **COM-JOB-04:** Define technical and professional skills.
- **COM-JOB-05:** Separate mandatory and preferred criteria.
- **COM-JOB-06:** Configure hiring requirements.
- **COM-JOB-07:** Support AI-assisted job description creation.
- **COM-JOB-08:** Map skills to the shared taxonomy.
- **COM-JOB-09:** Select participating colleges.
- **COM-JOB-10:** Publish and manage job openings.
- **COM-JOB-11:** Maintain job requirement versions.
- **COM-JOB-12:** Enforce company permissions and data isolation.

## 13. Acceptance Criteria

1. Verified companies can create and manage job openings.
2. Recruiters can define structured educational and skill requirements.
3. Mandatory and preferred criteria are distinguishable.
4. Skills use consistent taxonomy mappings where available.
5. AI-generated job descriptions require recruiter approval.
6. Companies can select participating colleges.
7. Job publication follows company and college permissions.
8. Important job requirement changes are versioned.
9. Candidate evaluations can reference the correct job version.
10. Closed jobs cannot accept new applications.
11. The interface follows the shared light-theme design system.
12. All job management pages are responsive.
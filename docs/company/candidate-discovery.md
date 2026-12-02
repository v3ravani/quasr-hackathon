# Candidate Discovery

## 1. Purpose

The Candidate Discovery module allows company recruiters to find suitable students for their job openings using structured profiles, verified skills, academic information, projects, and assessment results.

The system should help recruiters identify relevant candidates while maintaining student privacy, transparent matching, and fair hiring practices.

Candidate discovery must be based on authorized student information only. Recruiters must not receive unrestricted access to the college or student database.

## 2. Core Features

- Search and discover eligible student profiles.
- Filter candidates using academic and technical criteria.
- Identify verified and claimed skills separately.
- View candidate profiles and supporting evidence.
- Compare candidates against job requirements.
- Generate explainable candidate relevance scores.
- Save candidates to shortlists.
- Manage access to candidate information.
- Track recruiter search and profile-view activity.

## 3. Candidate Search

Recruiters should be able to search candidates using keywords such as:

- Student name, where visibility is permitted.
- Technical skills.
- Programming languages.
- Frameworks and technologies.
- Project titles and descriptions.
- Certifications.
- Academic programs.

Search results must contain only students whose profiles are available to the company through the applicable sharing and college access policies.

## 4. Search Filters

Recruiters should be able to combine multiple filters.

### Academic Filters

- College
- Department
- Degree and program
- Graduation year
- Current academic year
- CGPA range, where shared
- Backlog eligibility, where shared and relevant

### Technical Filters

- Programming languages
- Frameworks and tools
- Verified skills
- Claimed skills
- Skill proficiency level
- Certifications
- Relevant projects

### Additional Filters

- Internship experience
- Work experience
- Assessment performance
- Placement readiness
- Availability
- Location, where shared

Verified and claimed skills must always be distinguishable. Recruiters should never see a claimed skill presented as verified.

## 5. Candidate Matching

The platform should compare student profiles with the requirements of a selected job opening.

Matching may consider:

- Required verified skills.
- Preferred skills.
- Academic eligibility.
- Relevant projects.
- Certifications.
- Assessment performance.
- Relevant experience.
- Other job-specific criteria.

### Match Results

Each candidate may receive a relevance indicator:

- Strong match
- Partial match
- Limited match

The system may also provide a numerical match score, provided its calculation is consistent and explainable.

### Match Explanation

Every match result should explain:

- Which required skills are satisfied.
- Which skills are missing.
- Which preferred skills are present.
- Whether the skills are verified or claimed.
- Which academic requirements are satisfied.
- Which information is unavailable.

Matching scores must support recruiter decisions, not automatically reject candidates. Recruiters must be able to inspect the underlying information.

## 6. Candidate Profile View

Recruiters can open an authorized candidate profile to review relevant information.

### Profile Sections

**Basic Information**
- Student name and permitted contact information.
- College and academic program.
- Graduation year.

**Skills**
- Technical and professional skills.
- Verification status.
- Supporting evidence, where accessible.

**Projects**
- Project title and description.
- Technologies used.
- GitHub repository links, where shared.
- Project evidence.

**Achievements**
- Certifications.
- Coding platform achievements.
- Hackathons and competitions.
- Other relevant accomplishments.

**Academic Information**
- CGPA and academic details, where shared.
- Relevant assessment results.

**Experience**
- Internships.
- Work experience.
- Relevant responsibilities.

Only information authorized for recruiter access should be displayed. Private profile fields and restricted evidence must remain hidden.

## 7. Candidate Shortlisting

Recruiters should be able to save relevant candidates into shortlists.

### Features

- Create multiple shortlists.
- Add or remove candidates.
- Add internal recruiter notes.
- View candidate match explanations.
- Associate shortlists with specific job openings.
- Share shortlisted candidates with authorized members of the recruitment team.

Shortlists must be private to the relevant company and accessible only to authorized recruiters.

Recruiters should not be able to modify student profiles or verification records.

## 8. Candidate Contact and Profile Access

- Contact information must follow student consent and college sharing policies.
- Recruiters should only access information permitted for their role.
- Restricted profile information must not appear in search results or exports.
- Students should be informed about relevant profile-sharing permissions.
- Access should be revocable where the applicable sharing arrangement allows it.
- Profile access and candidate exports must be recorded in the audit log.

The system must not expose private student information through search APIs, downloadable reports, or indirect query results.

## 9. Fair Hiring and Responsible Matching

Candidate discovery must support fair and explainable recruitment.

The system must:

- Avoid using sensitive personal attributes in candidate ranking.
- Avoid inferring sensitive characteristics.
- Use job-related criteria for matching.
- Keep claimed and verified skills separate.
- Avoid treating missing information as proof of lack of ability.
- Provide explanations for match results.
- Allow recruiters to make final decisions.
- Maintain records of significant search and shortlisting actions.

The platform must not automatically reject students based solely on an AI-generated score.

## 10. User Interface Requirements

The Candidate Discovery interface should be designed as a professional recruiter workspace.

### Search Page

- A clear search bar at the top.
- Filters in a structured sidebar.
- Candidate results in a clean table or compact list.
- Sorting by relevance, graduation year, or other meaningful criteria.
- Clear indication of active filters.
- Ability to reset filters.

### Candidate Results

Each result should display:

- Student name.
- College and academic program.
- Graduation year.
- Relevant verified skills.
- Match indicator.
- Short profile summary.
- Shortlist action.

Avoid displaying too many metrics in each result. Recruiters should be able to open the full profile for details.

### Candidate Profile Page

Use clearly separated sections for academics, skills, projects, achievements, and experience.

Show verification status using restrained visual indicators. Evidence and match explanations should be easy to access.

### Design Standards

- Light theme with white and warm-neutral surfaces.
- Dark, readable text and restrained accent colours.
- Consistent spacing and typography.
- Clear hierarchy between search, filters, results, and profile details.
- Functional tables, filters, and empty states.
- No excessive cards, badges, gradients, glassmorphism, or decorative animations.
- Responsive layouts for desktop and smaller screens.

The interface should prioritize information clarity and recruiter productivity over visual decoration.

## 11. Functional Requirements

- FR-01: Recruiters can search authorized student profiles.
- FR-02: Recruiters can combine academic and technical filters.
- FR-03: The system distinguishes claimed and verified skills.
- FR-04: The system provides job-specific candidate matching.
- FR-05: Match results include understandable explanations.
- FR-06: Recruiters can open permitted candidate profiles.
- FR-07: Recruiters can create and manage shortlists.
- FR-08: Authorized recruiters can share shortlists internally.
- FR-09: Profile access follows consent and college policies.
- FR-10: Candidate searches and significant access actions are auditable.
- FR-11: Matching does not automatically make final hiring decisions.
- FR-12: Private student information is excluded from unauthorized search results and exports.

## 12. Security and Data Handling

- Enforce company-level access boundaries.
- Validate recruiter permissions on the backend.
- Never rely only on frontend visibility controls.
- Restrict candidate profile and evidence access.
- Prevent unauthorized bulk extraction of student information.
- Record candidate searches, profile views, exports, and shortlist changes.
- Protect student data during storage and transmission.

## 13. Acceptance Criteria

The module is complete when:

1. Authorized recruiters can search and filter student profiles.
2. Search results contain only accessible student information.
3. Verified and claimed skills are clearly differentiated.
4. Recruiters can compare candidates against job requirements.
5. Every match score has an understandable explanation.
6. Recruiters can open permitted profiles and review relevant evidence.
7. Recruiters can create and manage shortlists.
8. Private student information remains protected.
9. Candidate discovery does not automatically reject candidates.
10. Search and profile access actions are recorded.
11. The interface is responsive, consistent, and follows the platform's light-theme design standards.

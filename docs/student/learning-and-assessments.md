# Learning and Assessments

**Document:** `docs/student/learning-and-assessments.md`  
**Module:** Student Dashboard  
**Status:** Draft  
**Priority:** High

---

## 1. Purpose

The Learning and Assessments module helps students prepare for placements by identifying their skill gaps, generating personalised learning paths and evaluating their progress through assessments.

The system should connect a student's current skills, target job roles and assessment performance to recommend relevant learning activities.

The objective is not just to provide courses, but to help students develop demonstrable skills and produce evidence of their learning.

## 2. Objectives

1. Identify skill gaps based on student goals and industry requirements.
2. Generate personalised learning roadmaps.
3. Recommend relevant topics, resources and practical projects.
4. Track learning progress.
5. Conduct aptitude, coding and technical assessments.
6. Simulate company placement drives.
7. Analyse assessment performance.
8. Use assessment results to improve future recommendations.

---

## 3. Skill Gap Analysis

The platform should compare a student's existing skills with the requirements of their selected job roles or target companies.

### Inputs

- Student's current skills.
- Verified and claimed skill statuses.
- Projects and experience.
- Coding platform performance.
- Previous assessment results.
- Selected job role.
- Company-specific skill requirements.
- Industry demand information.

### Example

A student selects Software Developer as their target role.

The system identifies the following requirements:

| Required skill | Student status | Result |
|---|---|---|
| Java | Verified | Available |
| SQL | Verified | Available |
| DSA | Claimed | Needs evidence |
| Operating Systems | Missing | Gap |
| OOP | Verified | Available |

### Requirements

- Show the skills required for a selected role.
- Compare required skills with the student's available evidence.
- Identify missing, claimed and verified skills.
- Prioritise important skill gaps.
- Explain why a skill is recommended.
- Allow students to select or change their target roles.

A claimed skill must not be treated as equivalent to a verified skill.

---

## 4. Personalised Learning Paths

The platform should generate a learning roadmap based on identified skill gaps.

### Learning Path Information

Each learning path should contain:

- Target job role.
- Learning objectives.
- Required skills.
- Topics to study.
- Recommended resources.
- Practical exercises.
- Suggested projects.
- Milestones.
- Progress status.
- Completion criteria.

### Example Roadmap

**Target: Backend Developer**

| Stage | Learning activity |
|---|---|
| 1 | Java fundamentals and OOP |
| 2 | SQL and DBMS |
| 3 | REST API development |
| 4 | Backend framework |
| 5 | Build a backend project |
| 6 | Complete a technical assessment |

### Requirements

- Generate paths using actual student skill gaps.
- Recommend relevant resources and exercises.
- Allow students to mark activities as completed.
- Support multiple learning paths for different roles.
- Allow students to pause, resume or change a roadmap.
- Track completed milestones.
- Recommend practical projects wherever useful.
- Explain why each activity is recommended.

AI-generated roadmaps must be reviewed for relevance and correctness before being presented as recommendations.

The platform should not claim that a student has learned a skill merely because they completed a recommended resource.

---

## 5. Learning Progress Tracking

Students should have a dedicated view of their learning progress.

### Information to Display

- Active learning paths.
- Completed activities.
- Pending activities.
- Skill gaps remaining.
- Assessment scores.
- Project milestones.
- Overall roadmap progress.

### Requirements

- Progress must reflect actual recorded activity.
- Students can update activity status.
- Completed assessments should be linked to their results.
- Progress should be calculated from defined milestones.
- Students should be able to revisit completed learning activities.
- The system should update recommendations when new assessment results or verified evidence become available.

---

## 6. Mock Placement Drive

Students should be able to participate in simulated placement drives.

A mock drive should reproduce the major stages of a typical campus recruitment process.

### Assessment Stages

**Stage 1: Aptitude Test**

- Quantitative aptitude.
- Logical reasoning.
- Verbal ability.
- Time-limited questions.
- Automatic scoring for objective questions.

**Stage 2: Coding Assessment**

- Programming questions.
- Multiple difficulty levels.
- Time-limited submissions.
- Test-case-based evaluation.
- Supported programming languages.
- Submission history and results.

**Stage 3: Technical Assessment**

- Computer science fundamentals.
- Programming concepts.
- Database knowledge.
- Operating systems.
- Computer networks.
- Role-specific technical questions.

**Stage 4: Interview Preparation**

- Technical interview questions.
- Project-related questions.
- Behavioural questions.
- Communication practice.
- Feedback and improvement suggestions.

The platform may simulate interview interactions using AI, but AI-generated feedback must be clearly identified as practice feedback rather than an actual recruiter decision.

---

## 7. Assessment Engine

The platform should provide a reusable assessment engine for mock drives and independent practice.

### Assessment Configuration

Each assessment should support:

- Assessment title.
- Description.
- Assessment category.
- Questions and question types.
- Difficulty level.
- Duration.
- Total marks.
- Passing criteria, where applicable.
- Attempt limits.
- Evaluation method.

### Supported Question Types

- Multiple-choice questions.
- Multiple-select questions.
- Numerical questions.
- Short-answer questions.
- Coding problems.
- Technical questions.

### Coding Evaluation

Coding assessments should support:

- Multiple programming languages.
- Code submission.
- Sample test cases.
- Hidden test cases.
- Execution time limits.
- Memory limits.
- Automated test-case evaluation.
- Submission history.

Code execution must happen in an isolated environment. Never execute student-submitted code directly inside the main backend process.

### Assessment Results

Students should receive:

- Total score.
- Correct and incorrect answers.
- Section-wise performance.
- Time taken.
- Coding test-case results.
- Areas requiring improvement.
- Recommended next steps.

---

## 8. AI-Powered Recommendations

AI should assist students throughout their preparation.

It may:

- Analyse assessment performance.
- Identify weak topics.
- Recommend learning resources.
- Generate practice questions.
- Suggest projects based on skill gaps.
- Recommend suitable mock assessments.
- Explain incorrect answers.
- Update learning recommendations based on progress.

AI must not fabricate assessment results or mark incomplete activities as completed.

Assessment scores must be calculated using the actual assessment evaluation system, not guessed by an LLM.

---

## 9. Assessment History

Students should have access to their previous assessments.

Each attempt should maintain:

- Assessment name.
- Assessment category.
- Attempt date.
- Duration.
- Score.
- Maximum marks.
- Performance breakdown.
- Submission details, where applicable.
- Evaluation status.

Students should be able to compare their performance across attempts and track improvement.

Previous results must not be silently overwritten by new attempts.

---

## 10. Placement Readiness

The platform should provide a placement-readiness overview based on available evidence.

Possible indicators include:

- Verified skills.
- Academic eligibility.
- Coding performance.
- Aptitude performance.
- Technical assessment results.
- Relevant projects.
- Completion of recommended learning activities.

### Requirements

- Display the factors contributing to readiness.
- Identify areas that need improvement.
- Link recommendations to actual skill gaps.
- Distinguish preparation progress from official company eligibility.
- Avoid presenting an unexplained AI-generated readiness score as a definitive measure of employability.

Placement eligibility is determined by the placement engine, not by this module.

---

## 11. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| LA-001 | Allow students to select target job roles. | Must |
| LA-002 | Identify gaps between student skills and role requirements. | Must |
| LA-003 | Generate personalised learning paths. | Must |
| LA-004 | Track learning activities and milestones. | Must |
| LA-005 | Provide aptitude assessments. | Must |
| LA-006 | Provide coding assessments. | Must |
| LA-007 | Provide technical assessments. | Must |
| LA-008 | Support mock placement drives. | Must |
| LA-009 | Evaluate objective and coding submissions. | Must |
| LA-010 | Maintain assessment history. | Must |
| LA-011 | Generate performance-based recommendations. | Must |
| LA-012 | Display placement-readiness indicators. | Should |

---

## 12. Security and Integrity

- Students must only access their own learning and assessment records.
- Assessment questions and hidden test cases must not be exposed before submission.
- Enforce assessment duration and attempt limits.
- Validate all submissions.
- Execute submitted code in isolated environments.
- Prevent unauthorised modification of assessment results.
- Maintain records of attempts and evaluation outcomes.
- Protect learning and assessment data using role-based access.

---

## 13. Acceptance Criteria

The module is ready when:

1. Students can select target job roles.
2. Skill gaps are identified using available profile information.
3. Personalised learning paths can be generated.
4. Students can track learning activities and milestones.
5. Students can attempt aptitude and coding assessments.
6. Coding submissions are evaluated securely.
7. Mock placement drives support multiple assessment stages.
8. Results and performance history are maintained.
9. Recommendations are based on actual performance and skill gaps.
10. Students can understand their preparation progress.
11. Assessment results cannot be modified through ordinary student profile editing.
12. The module integrates with the student profile and skill-verification engine.

---

## 14. Out of Scope

- External coding platform integrations: `platform-integrations.md`
- Skill verification decisions: `skill-verification.md`
- Company job requirements: `../company/job-and-role-management.md`
- College-managed mock drive configuration: `../college/placement-management.md`
- Official placement eligibility: `../platform` placement engine specification
- Shared database definitions: `../platform/database-schema.md`

**End of document.**
# Cohort Analytics

## 1. Purpose

The Cohort Analytics module helps colleges understand the overall academic, technical and placement readiness of their students.

It converts student profile, verified skill, assessment, learning and placement data into actionable institutional insights.

The module should help Training and Placement Officers and faculty answer:

- How prepared are our students for placements?
- Which skills are most common across a batch?
- Which technical skills are missing?
- Which departments need additional training?
- Which students need individual support?
- How has student readiness changed over time?

All analytics must be generated from actual platform data.

## 2. Cohort Structure

Analytics must support different levels of grouping:

- Entire college.
- Department.
- Academic program.
- Graduation year.
- Academic batch.
- Semester.

Users must only access cohorts permitted by their assigned roles.

Allow filtering by:
- Department.
- Batch.
- Graduation year.
- Semester.
- Profile completion.
- Skill verification status.
- Placement readiness.

## 3. Cohort Overview

Provide a high-level summary of the selected cohort.

### Key Metrics

Display:

- Total registered students.
- Active student accounts.
- Completed profiles.
- Students with verified skills.
- Students with pending verification.
- Students who attempted mock assessments.
- Students participating in placement drives.

Each metric must have a clear definition and calculation method.

Do not treat profile completion, skill verification and placement readiness as interchangeable measurements.

## 4. Skill Distribution

Show the distribution of skills across the selected cohort.

### Skill Categories

Organise skills into categories such as:

- Programming Languages.
- Web Development.
- Mobile Development.
- Databases.
- Cloud and DevOps.
- Data Science and AI.
- Cybersecurity.
- Core Computer Science.
- Communication and Professional Skills.

### Skill Analysis

For each skill, display:

- Number of students claiming the skill.
- Number of students with verified evidence.
- Number of students awaiting verification.
- Verification percentage.
- Relevant student list.

Allow users to compare claimed skills with verified skills.

A student claiming Python must not automatically count as having verified Python proficiency.

## 5. Skill Gap Analysis

Identify differences between existing student capabilities and industry or job-role requirements.

### Analysis Inputs

Use:
- Student skill profiles.
- Verified evidence.
- Assessment results.
- Target job roles.
- Company requirements.
- Industry skill demand data.

### Gap Identification

For each relevant skill, show:

- Required skill.
- Current cohort coverage.
- Verified student coverage.
- Demand level.
- Number of students requiring improvement.

### Example

If a target role requires SQL, Python and problem-solving:

The platform should identify how many students have evidence for each requirement and where the cohort needs additional training.

Do not classify a student as proficient based only on a self-declared skill.

## 6. Assessment Performance

Analyse student performance across mock assessments.

Display:

- Average score.
- Score distribution.
- Assessment participation.
- Completion rate.
- Aptitude performance.
- Coding performance.
- Technical assessment performance.
- Improvement across attempts.

Allow filtering by department, batch and assessment.

Avoid ranking students solely by one assessment score.

Provide context such as participation and assessment format.

## 7. Learning Progress

Monitor the effectiveness of learning activities.

Track:
- Students enrolled in learning paths.
- Activities completed.
- Activities pending.
- Learning path completion.
- Skills targeted by training.
- Improvement in subsequent assessments.

Colleges should be able to identify which learning recommendations are being completed and which areas require intervention.

## 8. Placement Readiness

Provide an evidence-based overview of placement readiness.

Readiness should consider configurable factors such as:

- Verified skill coverage.
- Assessment performance.
- Academic eligibility.
- Profile completeness.
- Relevant project evidence.
- Target role requirements.

Display individual factor breakdowns rather than presenting one unexplained readiness score.

If a combined score is used, its calculation and limitations must be visible.

It must not be presented as a guarantee of placement success.

## 9. Student-Level Insights

Allow authorised users to open a student's analytics view.

Display:
- Profile completion.
- Verified and claimed skills.
- Skill gaps.
- Assessment history.
- Learning progress.
- Placement participation.
- Relevant recommendations.

Only show information permitted by the user's role and the student's applicable privacy settings.

## 10. Reports and Exports

Allow authorised users to generate reports for:

- Cohort skill distribution.
- Skill verification.
- Assessment performance.
- Learning progress.
- Placement readiness.
- Department comparison.
- Batch comparison.
- Accreditation-ready exports (NAAC / NIRF placement statistics, salary bands, higher studies, and branch-wise outcomes).
- Fairness impact-ratio summary (four-fifths benchmark across authorized demographic/branch cohorts, flagged for human review).

Reports should support:
- Date range selection.
- Department and batch filters.
- CSV export.
- PDF export.

Exports must respect the same access restrictions as the dashboard.

Avoid exposing unnecessary personal student information in aggregate reports.

## 11. Analytics Dashboard UI

### Layout

**Sidebar**
- Overview.
- Cohort Analytics.
- Students.
- Skill Analysis.
- Assessment Performance.
- Learning Progress.
- Reports.

**Main Content**

Start with:
- Page title.
- Cohort selector.
- Department and batch filters.
- Date range filter.

Then organise the page into clear analytical sections.

### Visualisation Guidelines

Use charts only when they communicate useful comparisons or distributions.

Recommended:
- Horizontal bar charts for skill distribution.
- Stacked bars for claimed versus verified skills.
- Line charts for performance trends.
- Simple tables for department and batch comparisons.
- Progress indicators for learning completion.

### Visual Design

- Maintain the shared light theme.
- Use white surfaces and subtle borders.
- Use restrained blue and neutral chart colours.
- Keep chart labels readable.
- Provide exact values alongside visualisations.
- Include clear legends and explanatory labels.
- Avoid 3D charts, decorative graphs, excessive colours and unnecessary animations.

The page should prioritise analytical clarity over visual decoration.

## 12. Data Accuracy

- Analytics must use actual database records.
- Define every metric consistently.
- Exclude invalid or unavailable records where appropriate.
- Clearly identify missing data.
- Display the last updated timestamp.
- Avoid treating unverified skills as verified.
- Do not infer missing assessment results.
- Ensure filters are applied consistently.

Analytics should update when relevant student, assessment or verification records change.

## 13. Security and Privacy

- Enforce tenant isolation.
- Apply role-based access.
- Restrict student-level information to authorised users.
- Audit report exports and sensitive data access.
- Prevent cross-college analytics.
- Apply data minimisation to exported reports.

## 14. Functional Requirements

- **COL-ANL-01:** Provide college-level cohort analytics.
- **COL-ANL-02:** Filter analytics by department and batch.
- **COL-ANL-03:** Display skill distribution.
- **COL-ANL-04:** Separate claimed and verified skills.
- **COL-ANL-05:** Identify cohort skill gaps.
- **COL-ANL-06:** Analyse assessment performance.
- **COL-ANL-07:** Track learning progress.
- **COL-ANL-08:** Display placement readiness factors.
- **COL-ANL-09:** Provide authorised student-level insights.
- **COL-ANL-10:** Generate downloadable reports.
- **COL-ANL-11:** Display data freshness and missing data.
- **COL-ANL-12:** Enforce role and tenant restrictions.

## 15. Acceptance Criteria

1. Users can analyse college, department and batch-level data.
2. Claimed and verified skills are reported separately.
3. Skill gaps can be identified against selected role requirements.
4. Assessment and learning performance are measurable.
5. Placement readiness factors are transparent.
6. Student-level insights respect permissions.
7. Reports can be filtered and exported.
8. Analytics reflect actual platform data.
9. Visualisations remain readable and useful.
10. No institution can access another institution's analytics.

---

## 16. Stage 4 Extension: Cohort Interventions & Report Snapshots

### 16.1 Closed-Loop Intervention Workflow
1. Officer identifies a cohort-level gap (e.g., 60% of CSE Batch 2027 lacking verified SQL).
2. Inspects affected student list (`GET /api/v1/college/analytics/skill-gaps?skill=sql&batch_id=...`) and mock assessment scores.
3. Creates a `cohort_interventions` record (`POST /api/v1/college/interventions`) capturing a **baseline snapshot** (`baseline_verified_pct`, `baseline_avg_score`, target `batch_id`/`student_ids[]`, target `skill_id`).
4. Tracks student participation (`intervention_participants`: `assigned` → `in_progress` → `completed`).
5. Generates a follow-up **Before/After Comparison Report** (`GET /api/v1/college/interventions/{id}/impact`) comparing `baseline_verified_pct` vs current verified coverage and mock assessment score delta.

### 16.2 Report Snapshots & Exports (PDF / Excel / CSV)
- Every generated institutional report (`skill_coverage`, `mock_scores`, `weak_topics`, `intervention_impact`, `placement_outcomes`, `naac_nirf`) can be saved as an immutable `report_snapshots` record (`filters`, `generated_by`, `generated_at`, `summary_metrics`).
- Exports support **PDF** (PyMuPDF / ReportLab institutional template) and **Excel/CSV** (`openpyxl` / CSV streaming) with permission checks and `audit_logs` tracking.

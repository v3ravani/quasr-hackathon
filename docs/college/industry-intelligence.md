# Industry Intelligence

## 1. Purpose

The Industry Intelligence module helps colleges understand changing industry skill requirements and compare them with the capabilities of their students.

It uses AI agents to analyse job descriptions, identify skill demand, detect cohort-level gaps and recommend training interventions.

The module has two primary capabilities:

1. **Industry Skill-Gap Profiler:** Identifies skills required by companies and compares them with student capabilities.
2. **Predictive Placement Analytics:** Analyses historical and current placement data to identify trends and estimate cohort-level placement readiness.

AI-generated insights must be explainable, evidence-based and reviewable by authorised college staff.

## 2. Industry Skill-Gap Profiler

### 2.1 Input Sources

The profiler can analyse:

- Company job descriptions.
- Recruiter-provided role requirements.
- Historical placement requirements.
- Industry skill-demand datasets.
- Publicly available job descriptions from permitted sources.
- Standard occupational skill frameworks.

Each source must retain its origin and retrieval date.

Do not treat an outdated job description as current industry demand.

### 2.2 Job Description Analysis

The AI agent analyses a job description and extracts:

- Job title.
- Role category.
- Required skills.
- Preferred skills.
- Experience requirements.
- Educational requirements.
- Relevant tools and technologies.
- Responsibilities.

Extracted information must be shown for review before being treated as an official requirement.

### 2.3 Skill Taxonomy Mapping

Map extracted skills to a consistent skill taxonomy.

Where applicable, support alignment with:

- ESCO.
- O*NET.
- NSQF.

Store the original skill name alongside its normalised taxonomy mapping.

The system must handle synonyms and related skill names without incorrectly treating different skills as equivalent.

### 2.4 Industry Demand Analysis

Analyse skill demand across collected job requirements.

For each skill, display:

- Skill name.
- Number of relevant job descriptions.
- Demand frequency.
- Associated job roles.
- Source coverage.
- Last updated date.

Where sufficient historical data exists, show changes in demand over time.

Do not present a small collection of job descriptions as representative of the entire industry.

## 3. Cohort Skill-Gap Analysis

Compare industry requirements with verified student capabilities.

### Analysis

For each selected role:

1. Retrieve required skills.
2. Retrieve relevant student skill records.
3. Separate claimed and verified skills.
4. Calculate cohort coverage.
5. Identify missing or insufficiently evidenced skills.
6. Recommend relevant training interventions.

### Output

Display:

- Required skill.
- Industry demand.
- Number of students with verified evidence.
- Number of students with claimed evidence.
- Number of students requiring improvement.
- Recommended training priority.

Students should not be considered proficient solely because they have claimed a skill.

## 4. Training Recommendations

The profiler should recommend training based on:

- Industry demand.
- Cohort skill gaps.
- Assessment performance.
- Student learning progress.
- Target placement roles.

Recommendations may include:

- Conducting a Python training programme.
- Organising SQL workshops.
- Improving problem-solving skills.
- Introducing cloud fundamentals.
- Conducting technical interview preparation.

Each recommendation must include:
- Identified gap.
- Supporting data.
- Target department or batch.
- Recommended training activity.
- Expected outcome.
- Priority.

TPOs or authorised faculty must review recommendations before converting them into official training programmes.

## 5. Predictive Placement Analytics

### 5.1 Purpose

Predictive analytics helps colleges understand placement trends and identify cohorts that may require additional preparation.

It should support planning, not make guaranteed predictions about individual students.

### 5.2 Input Data

Use relevant historical and current information:

- Previous placement records.
- Historical recruitment participation.
- Assessment performance.
- Verified skill coverage.
- Academic information.
- Learning progress.
- Placement drive requirements.
- Historical company recruitment patterns.

Only use data that the institution is authorised to process.

### 5.3 Supported Insights

The system may estimate:

- Cohort-level placement readiness.
- Department-level preparation gaps.
- Skills associated with successful recruitment outcomes.
- Expected training requirements.
- Recruitment participation trends.
- Potential differences between current and previous batches.

Predictions must be based on sufficient and relevant historical data.

### 5.4 Prediction Output

Each prediction should include:

- Metric being estimated.
- Cohort or department.
- Prediction period.
- Estimated value or range.
- Supporting factors.
- Data coverage.
- Confidence or uncertainty information.
- Model version.
- Generated timestamp.

If data is insufficient, display that a reliable prediction cannot be generated.

Never invent a confidence percentage.

## 6. AI Agent Behaviour

The module uses specialised AI agents.

### Industry Profiler Agent

Responsibilities:
- Analyse job descriptions.
- Extract skill requirements.
- Normalise skill names.
- Identify industry demand patterns.
- Compare industry requirements with cohort capabilities.
- Generate training recommendations.

### Placement Analytics Agent

Responsibilities:
- Analyse historical placement records.
- Identify recruitment trends.
- Evaluate cohort-level readiness indicators.
- Estimate relevant placement trends.
- Identify areas requiring intervention.
- Explain the factors influencing predictions.

### Human Oversight

AI agents must not independently:

- Publish official placement requirements.
- Change eligibility rules.
- Reject student applications.
- Guarantee placement outcomes.
- Make consequential student decisions.

All recommendations must remain reviewable by authorised college staff.

## 7. Review and Approval Workflow

AI-generated insights follow this workflow:

1. Agent collects authorised data.
2. Agent generates an analysis.
3. Platform stores the output and supporting evidence.
4. TPO or authorised faculty reviews the result.
5. Reviewer approves, edits or rejects the recommendation.
6. Approved recommendations can be converted into training actions.

Maintain reviewer identity, decision, timestamp and relevant changes.

## 8. Intelligence Dashboard UI

### Navigation

- Industry Overview.
- Job Description Analysis.
- Skill Demand.
- Cohort Skill Gaps.
- Training Recommendations.
- Predictive Placement Analytics.
- Analysis History.

### Industry Overview

Display:
- Analysed job descriptions.
- Frequently required skills.
- Growing skill demand, where supported by time-series data.
- Relevant job roles.
- Latest analysis date.

### Skill Gap View

Provide a role selector and cohort filters.

Display a comparison between:
- Required skills.
- Verified student coverage.
- Claimed student coverage.
- Remaining gaps.

Use horizontal bar charts and comparison tables.

### Predictive Analytics View

Show:
- Cohort-level estimates.
- Historical trends.
- Supporting factors.
- Data coverage.
- Model limitations.

Keep predictions visually distinct from actual placement results.

### Visual Design

Follow the shared light-theme system:

- White surfaces.
- Light neutral background.
- Dark typography.
- Restrained blue accent.
- Subtle separators.
- Consistent chart styling.

Charts must communicate actual findings. Avoid decorative graphs, excessive colours, gradient backgrounds, oversized KPI cards and unnecessary animations.

AI-generated recommendations should appear as structured, reviewable records rather than conversational chatbot responses.

## 9. Data Quality and Limitations

- Retain source information for industry data.
- Record retrieval and analysis dates.
- Detect duplicate job descriptions.
- Identify incomplete descriptions.
- Preserve original and normalised skill names.
- Distinguish verified student evidence from claimed skills.
- Record model versions.
- Display missing data and uncertainty.
- Prevent unsupported predictions.

Industry demand should be presented with its source coverage and time period.

## 10. Privacy, Fairness and Audit

- Enforce tenant isolation.
- Restrict access to authorised institutional users.
- Minimise personal data used in predictive analysis.
- Evaluate model outputs for systematic differences across student groups where lawful and appropriate.
- Do not use sensitive personal attributes to disadvantage students.
- Preserve analysis history and approval records.
- Make AI-generated recommendations explainable.

Predictions must never automatically determine student eligibility or placement access.

## 11. Functional Requirements

- **COL-INT-01:** Analyse job descriptions.
- **COL-INT-02:** Extract required and preferred skills.
- **COL-INT-03:** Map skills to recognised taxonomies.
- **COL-INT-04:** Analyse industry skill demand.
- **COL-INT-05:** Compare industry demand with cohort capabilities.
- **COL-INT-06:** Separate claimed and verified skill coverage.
- **COL-INT-07:** Generate training recommendations.
- **COL-INT-08:** Analyse historical placement data.
- **COL-INT-09:** Generate cohort-level placement estimates.
- **COL-INT-10:** Explain prediction factors and uncertainty.
- **COL-INT-11:** Support human review and approval.
- **COL-INT-12:** Maintain source and model history.
- **COL-INT-13:** Enforce privacy and tenant restrictions.

## 12. Acceptance Criteria

1. Job descriptions can be analysed and extracted skills reviewed.
2. Skills can be mapped to a consistent taxonomy.
3. Industry demand is traceable to its sources.
4. Cohort gaps are calculated using actual student records.
5. Claimed and verified skills are clearly separated.
6. Training recommendations include supporting evidence.
7. Predictive analytics uses relevant historical data.
8. Insufficient data produces an explicit limitation rather than an invented prediction.
9. AI outputs include supporting factors and model information.
10. Authorised staff can review and approve recommendations.
11. AI predictions cannot independently make consequential placement decisions.
12. All analysis respects tenant isolation and privacy rules.

---

## 13. Stage 4 Extension: JD Source Ingestion, Deduplication & Reproducible Gap Math

- **Authorized Sources (`industry_jd_sources`):** Only approved internal `job_openings`, partner-submitted JDs, and officer-uploaded/approved JD feeds are ingested. Never claims to scrape the entire internet.
- **Deduplication (`industry_job_descriptions`):** Compute a SHA-256 content hash (`content_hash`) over normalized `(company_name, title, description)` + `source_id` so duplicate JDs do not inflate demand frequencies.
- **Reproducible Quantitative Comparison:**
  - `demand_pct(skill, window) = count(distinct active JDs in window requiring skill) / count(distinct active JDs in window) * 100`
  - `verified_coverage_pct(skill, cohort) = count(students in cohort with student_skills.status == 'verified') / count(students in cohort) * 100`
  - `gap_score = demand_pct - verified_coverage_pct`
- **Confidence & Coverage:** Every insight displays `jd_sample_size`, `source_count`, `window_days` (`30d`, `90d`, `180d`), and `last_collected_at`.
- **Governance:** See `docs/college/ai-approval-and-governance.md` and `docs/college/predictive-placement-analytics.md`.
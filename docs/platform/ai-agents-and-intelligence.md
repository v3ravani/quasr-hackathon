# AI Agents and Intelligence

## 1. Purpose

This document defines the AI architecture and agentic capabilities of the Agentic Placement Intelligence Platform.

AI should help students improve employability, help colleges understand placement readiness, and help companies identify relevant candidates.

The platform will use:

- LangGraph for AI workflow orchestration.
- Gemini API as the primary language model.
- Python services for deterministic processing.
- SQLAlchemy and SQLite for storing approved outputs and execution records.

AI must support existing business workflows rather than replace them.

## 2. AI Design Principles

1. Use AI only where it provides meaningful value.
2. Keep deterministic business rules separate from LLM decisions.
3. Use structured inputs and outputs.
4. Validate all model-generated responses.
5. Ground recommendations in available evidence.
6. Provide explanations for important outputs.
7. Respect user permissions and consent.
8. Require human approval for significant placement decisions.
9. Track AI execution and failures.
10. Avoid generating unsupported claims.

AI agents must never have unrestricted access to the database or external services.

## 3. Agent Architecture

The platform should use specialized agents rather than one general-purpose agent responsible for everything.

### Agent Execution Flow

```text
User Request
     |
Backend Authentication
     |
Authorization and Consent Check
     |
Input Collection
     |
Data Validation
     |
LangGraph Workflow
     |
Specialized Agent
     |
Gemini API / Deterministic Services
     |
Structured Output Validation
     |
Explanation and Confidence
     |
Human Review if Required
     |
Store Result
     |
Return Result
```

### Agent Components

**Input Handler**

Collects permitted information required for the task.

**Agent Workflow**

Defines the sequence of operations using LangGraph.

**LLM Service**

Calls Gemini API for supported reasoning and generation tasks.

**Validation Layer**

Checks output structure, required fields, and supported references.

**Review Layer**

Routes outputs requiring human approval to authorized users.

**Execution Logger**

Stores execution status, timestamps, and relevant metadata.

## 4. Student Intelligence Agents

### 4.1 Profile Extraction Agent

**Purpose:** Extract structured information from uploaded student documents.

Supported inputs:

- Certificates.
- Academic documents.
- Project descriptions.
- Other approved evidence.

Responsibilities:

- Extract names, dates, organizations, qualifications, and relevant details.
- Identify possible skills and achievements.
- Return structured extraction results.
- Identify missing or ambiguous information.

The extracted information must be presented to the student for review before updating the profile.

The agent must not automatically declare a certificate or skill verified.

### 4.2 Skill Gap Analysis Agent

**Purpose:** Identify differences between a student's current skills and a target job role.

Inputs:

- Student profile.
- Verified skills.
- Claimed skills.
- Relevant projects.
- Assessment results.
- Target job requirements.

Responsibilities:

- Compare existing skills with required skills.
- Identify missing skills.
- Identify skills needing stronger evidence.
- Prioritize important gaps.
- Explain the comparison.

Outputs:

- Matched skills.
- Missing skills.
- Weak or insufficiently supported skills.
- Priority level.
- Explanation.

Claimed skills must not be treated as verified skills.

### 4.3 Learning Path Agent

**Purpose:** Generate personalized learning recommendations.

Inputs:

- Skill-gap analysis.
- Target role.
- Current student proficiency.
- Assessment performance.
- Available learning resources.

Responsibilities:

- Recommend relevant learning activities.
- Organize activities by priority.
- Suggest practice exercises.
- Recommend assessments.
- Define measurable completion criteria.

The generated path should focus on skills that improve readiness for the selected role.

The agent should not invent courses, URLs, or learning resources.

### 4.4 Assessment Feedback Agent

**Purpose:** Help students understand assessment performance.

Responsibilities:

- Summarize assessment results.
- Identify weak topics.
- Explain common mistakes.
- Recommend relevant practice.
- Track improvement areas.

The agent must use actual assessment results and must not fabricate scores or responses.

## 5. College Intelligence Agents

### 5.1 Industry Skill-Gap Profiler Agent

<badge color="success">Core college agent</badge>

**Purpose:** Identify differences between the skills demanded by industry and the capabilities available across a college's student cohort.

#### Inputs

- Student skill profiles.
- Verified and claimed skill distribution.
- Academic programs.
- Graduation batches.
- Job descriptions.
- Industry skill requirements.
- Relevant recruitment data.

#### Responsibilities

1. Analyze job descriptions.
2. Extract technical and professional skills.
3. Normalize skill names.
4. Map skills to relevant taxonomies.
5. Analyze demand across available job data.
6. Compare industry demand with cohort capabilities.
7. Identify important skill gaps.
8. Recommend targeted training.

#### Taxonomy Alignment

The agent should support mapping to:

- ESCO.
- O*NET.
- NSQF.

Taxonomy mappings must use available reference data. The model must not invent taxonomy codes.

#### Expected Output

- High-demand skills.
- Available cohort skills.
- Verified skill coverage.
- Claimed skill coverage.
- Missing skills.
- Program-wise skill gaps.
- Batch-wise skill gaps.
- Recommended training areas.
- Supporting evidence and explanations.

#### Example

If available job descriptions frequently require Python, SQL, and cloud fundamentals, but a cohort has limited verified SQL and cloud skills, the agent should identify those gaps and recommend relevant training.

It must distinguish between a genuine absence of skills and missing profile information.

### 5.2 Predictive Placement Analytics Agent

<badge color="success">Core college agent</badge>

**Purpose:** Generate placement-related insights using historical institutional and recruitment data.

#### Inputs

- Historical placement records.
- Student academic information.
- Verified skills.
- Assessment performance.
- Internship and project information.
- Previous recruitment outcomes.
- Current placement activity.

#### Responsibilities

- Analyze historical placement trends.
- Identify factors associated with placement outcomes.
- Estimate cohort placement readiness.
- Identify groups requiring additional support.
- Highlight possible skill-related risks.
- Recommend targeted training and preparation.

#### Expected Output

- Placement trend summaries.
- Cohort readiness insights.
- Skill-related risk indicators.
- Program-wise analysis.
- Batch-wise analysis.
- Suggested interventions.
- Explanation of contributing factors.

#### Prediction Rules

- Predictions must be based on sufficient available data.
- Show uncertainty and limitations.
- Clearly distinguish predictions from confirmed placement outcomes.
- Do not guarantee individual placement.
- Do not use sensitive personal attributes for predicting employability.
- Do not automatically exclude students based on predictions.

If historical data is insufficient, the agent must report that limitation instead of generating misleading predictions.

## 6. Company Intelligence Agents

### 6.1 Job Description Analysis Agent

**Purpose:** Convert job descriptions into structured role requirements.

Inputs:

- Recruiter-provided job description.
- Job title.
- Role information.
- Optional recruiter configuration.

Responsibilities:

- Extract required skills.
- Identify preferred skills.
- Identify academic criteria.
- Identify experience requirements.
- Identify responsibilities.
- Normalize technical terminology.
- Suggest taxonomy mappings.

The recruiter must review the extracted requirements before publishing a job opening.

### 6.2 Candidate Matching Agent

**Purpose:** Compare authorized student profiles against job requirements.

Inputs:

- Published job requirements.
- Authorized student profiles.
- Verified skills.
- Claimed skills.
- Projects and relevant experience.
- Permitted assessment results.

Responsibilities:

- Compare mandatory skills.
- Compare preferred skills.
- Identify academic eligibility information.
- Evaluate relevant project evidence.
- Generate explainable match results.
- Identify missing information.

#### Output

- Match score or relevance category.
- Satisfied requirements.
- Missing requirements.
- Verified skill matches.
- Claimed skill matches.
- Relevant supporting evidence.
- Explanation and limitations.

Matching must use job-related criteria only.

An AI-generated match score must not automatically reject or select candidates.

## 7. Shared Intelligence Services

The following capabilities should be implemented as reusable services rather than separate agents wherever possible.

### Skill Normalization

- Normalize different names for equivalent skills.
- Maintain a common skill catalogue.
- Associate skills with taxonomy references.
- Preserve original source values.

### Taxonomy Mapping

Support mapping to ESCO, O*NET, and NSQF where suitable reference data is available.

Mappings should retain:

- Original skill name.
- Normalized skill.
- Taxonomy identifier.
- Mapping source.
- Mapping confidence.
- Review status.

### Evidence Analysis

Evaluate available evidence for relevance and completeness.

Evidence analysis may support verification workflows but cannot independently bypass verification rules.

### Explanation Generation

Generate understandable explanations for:

- Skill gaps.
- Candidate matches.
- Learning recommendations.
- Placement predictions.
- Cohort analytics.

Explanations must be grounded in the underlying data.

## 8. Agent Permissions

Every agent must operate under the permissions of the requesting user.

| User | Permitted AI Operations |
|---|---|
| Student | Profile extraction, skill gaps, learning paths, assessment feedback |
| College | Cohort analysis, industry skill gaps, placement insights |
| Company | Job analysis, candidate matching, recruitment insights |

Agents must not:

- Access another college's private records.
- Access another company's recruitment data.
- Retrieve student information without authorization.
- Modify protected records directly.
- Bypass student consent.
- Publish jobs or send external communications without required approval.
- Make final hiring decisions.

## 9. Human Review and Approval

Human review is required for AI-assisted outputs that can materially affect placement outcomes.

Examples:

- Skill verification decisions.
- Eligibility exceptions.
- Changes to eligibility rules.
- Candidate selection and rejection.
- Final placement decisions.
- Publication of AI-generated job requirements.
- External communications initiated by agents.

AI can prepare recommendations and supporting explanations. Authorized users must make or approve the final decisions.

## 10. Agent Execution Management

Every agent execution should be tracked.

### Execution Information

- Execution ID.
- Agent type.
- Requesting user.
- Organization context.
- Input references.
- Execution status.
- Start and completion time.
- Validated output reference.
- Error information.

### Execution Status

- Pending.
- Running.
- Completed.
- Failed.
- Requires review.
- Cancelled.

### Failure Handling

- Record failures safely.
- Retry only when appropriate.
- Avoid duplicate side effects.
- Preserve previous successful results.
- Notify users when relevant.
- Never treat failed AI output as a successful result.

## 11. AI Output Standards

Agents should return structured JSON rather than unrestricted text wherever possible.

Example:

```json
{
  "agent": "skill_gap_analysis",
  "status": "completed",
  "summary": "Several required skills need improvement.",
  "matched_skills": [],
  "missing_skills": [],
  "recommendations": [],
  "limitations": [],
  "requires_review": false
}
```

Every output must be validated against its expected Pydantic schema.

Where a score or confidence value is provided, its meaning and calculation must be documented. Model-generated confidence must not be presented as a statistically calibrated probability.

## 12. Cost and Performance Management

- Use AI only when deterministic logic is insufficient.
- Avoid repeated calls for unchanged inputs.
- Cache reusable taxonomy and reference data.
- Track model usage and execution time.
- Set request and output limits.
- Handle provider rate limits.
- Use asynchronous execution for longer tasks.
- Allow users to retry failed operations safely.

Do not send unnecessary personal information to external AI providers.

## 13. AI Safety and Data Privacy

- Validate all inputs before processing.
- Treat uploaded documents and external content as untrusted data.
- Prevent prompt injection from documents and external sources.
- Never expose API keys or system prompts.
- Restrict tools available to each agent.
- Validate external tool arguments.
- Enforce authorization before retrieving data.
- Minimize personal information sent to the LLM.
- Store only necessary execution information.
- Record important AI-assisted decisions.

The AI provider must only receive data permitted under the platform's privacy and consent policies.

## 14. User Interface Requirements

AI features should be integrated naturally into the existing three dashboards.

### Student Interface

- Skill-gap summaries.
- Learning recommendations.
- Assessment feedback.
- Profile extraction review.

### College Interface

- Industry skill-gap reports.
- Cohort readiness insights.
- Placement trend summaries.
- Training recommendations.

### Company Interface

- Job requirement extraction.
- Candidate match explanations.
- Recruitment summaries.

### Design Standards

- Light theme.
- White and warm-neutral surfaces.
- Clear explanations instead of unexplained scores.
- Evidence links wherever available.
- Clear distinction between AI suggestions and confirmed facts.
- Loading and failure states for agent execution.
- Review and approval controls for authorized users.

Avoid decorative AI chat interfaces when a structured report, table, or explanation is more useful.

## 15. Functional Requirements

- FR-01: AI workflows use LangGraph orchestration.
- FR-02: Gemini API provides language model capabilities.
- FR-03: Agents have clearly defined responsibilities.
- FR-04: All agent inputs are permission-checked.
- FR-05: Outputs follow validated structured schemas.
- FR-06: Student profile extraction requires student review.
- FR-07: Skill-gap analysis compares students with target roles.
- FR-08: Learning paths use identified skill gaps.
- FR-09: Industry Skill-Gap Profiler analyzes cohort and industry requirements.
- FR-10: Predictive Placement Analytics uses available historical data.
- FR-11: Job Description Analysis extracts structured job requirements.
- FR-12: Candidate Matching generates explainable results.
- FR-13: Important decisions require human review.
- FR-14: Agent executions and failures are tracked.
- FR-15: Sensitive information is protected during AI processing.

## 16. Acceptance Criteria

The AI intelligence module is complete when:

1. Specialized agents are implemented for defined use cases.
2. LangGraph manages multi-step workflows.
3. Gemini API integration is configured securely.
4. All outputs are validated before use.
5. Student skill-gap analysis produces evidence-based results.
6. Learning paths are generated from actual skill gaps.
7. Industry Skill-Gap Profiler produces cohort-level insights.
8. Predictive Placement Analytics reports uncertainty and limitations.
9. Job Description Analysis generates structured requirements.
10. Candidate Matching provides understandable explanations.
11. AI does not independently make final placement decisions.
12. Human approval is available for significant actions.
13. Agent executions and failures are recorded.
14. AI workflows respect organization boundaries and student consent.
15. AI-generated information is distinguishable from verified platform data.
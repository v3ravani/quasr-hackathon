# Skill Verification

**Document:** `docs/student/skill-verification.md`  
**Module:** Student Dashboard  
**Status:** Draft  
**Priority:** High

---

## 1. Purpose

The Skill Verification Engine evaluates the skills listed in a student's profile using available supporting evidence.

Its purpose is to distinguish between skills a student claims to possess and skills supported by sufficient evidence.

The system must provide transparent verification decisions with traceable evidence.

## 2. Skill Status

Every student skill must have one of the following statuses:

| Status | Meaning |
|---|---|
| Claimed | Student has added the skill, but sufficient evidence is not available. |
| Verified | Available evidence satisfies the defined verification criteria. |
| Expired | Previously verified evidence is no longer considered valid or requires revalidation. |

A student must never receive Verified status merely by adding a skill manually.

> **Processing vs. Canonical States:** `Claimed`, `Verified`, and `Expired` are the three canonical `student_skills` statuses. Intermediate ingestion states such as `Observed` and `Evidence-linked` are tracked on `skill_evidence.processing_state` during evidence collection and evaluation, not as canonical skill statuses.

## 3. Evidence Sources

The system should evaluate evidence from multiple sources.

| Source | Example evidence |
|---|---|
| GitHub | Repositories, code, project contributions and programming languages |
| LeetCode | Solved problems, contest participation and performance |
| CodeChef | Coding practice and contest performance |
| Codeforces | Problem-solving and contest ratings |
| HackerRank | Skill assessments, badges and certifications |
| Projects | Demonstrated implementation and technologies used |
| Certificates | Relevant professional or academic certifications |
| Mock Assessments | Results from platform assessments |
| College | Approved academic assessments or mentor attestations |

Evidence availability depends on the source and its access permissions.

## 4. Verification Workflow

```text
Student Adds Skill
        |
        v
Evidence Collection
        |
        v
Evidence Evaluation
        |
        v
Verification Rules
        |
        v
Verification Decision
        |
        v
Student Profile Updated
```

### Requirements

1. Identify the skill being evaluated.
2. Collect relevant available evidence.
3. Check evidence authenticity and source.
4. Evaluate relevance and strength.
5. Apply the corresponding verification criteria.
6. Store the decision and supporting evidence.
7. Update the student's skill status.
8. Allow the student to view the decision and its explanation.

## 5. Evidence Evaluation

Each piece of evidence should be evaluated using:

- **Relevance:** Does it actually demonstrate the skill?
- **Authenticity:** Can its source be trusted?
- **Recency:** Is the evidence sufficiently recent?
- **Consistency:** Is it supported by other available information?
- **Strength:** Does it demonstrate practical ability or only participation?

Evidence should be classified by its strength and purpose.

For example:

| Evidence | Possible interpretation |
|---|---|
| GitHub repository using Python | Supporting evidence of Python usage |
| Multiple substantial Python projects | Stronger evidence of practical usage |
| Python certificate | Supporting evidence of completed training |
| Python assessment result | Evidence of demonstrated assessment performance |
| Student manually adds Python | Self-reported claim only |

No single evidence source should automatically guarantee verification.

## 6. Verification Rules

- Verification criteria must be defined and configurable.
- Different skills may require different evidence types.
- Multiple evidence sources should be considered where appropriate.
- Evidence must be linked to the skill it supports.
- Duplicate evidence must not artificially increase verification strength.
- Outdated evidence may require revalidation.
- Unsupported or inaccessible evidence must not be treated as verified.
- Verification decisions must include an explanation.

The system should not rely only on repository counts, commit counts, solved-problem counts or certificate counts.

## 7. AI's Role

AI may assist with:

- Identifying skills from project descriptions and repositories.
- Mapping technologies to standard skill categories.
- Extracting relevant evidence.
- Assessing evidence relevance.
- Identifying missing or conflicting information.
- Generating explanations for verification decisions.

AI must not independently mark a skill Verified without satisfying the defined verification rules.

Verification decisions must be reproducible and traceable to their supporting evidence.

## 8. Verification Record

Each verification decision should maintain:

- Student ID
- Skill ID
- Verification status
- Evidence references
- Verification method
- Verification timestamp
- Rule or criteria version
- Explanation
- Review status, where applicable
- Expiry or revalidation date, where applicable

Previous decisions should remain available in the verification history.

## 9. Reverification and Expiry

A previously verified skill may require revalidation when:

- Its evidence becomes outdated.
- A certificate expires.
- The original source becomes inaccessible.
- New evidence contradicts previous information.
- Verification criteria change.

The system must not automatically treat a skill as invalid just because a student has not recently used it.

Expiry rules should depend on the type of evidence and skill.

## 10. Student Controls

Students should be able to:

- View all their skills and statuses.
- View evidence supporting each skill.
- Understand why a skill was or was not verified.
- Add additional supporting evidence.
- Request a review of a verification decision.
- View previous verification decisions.

Students must not be allowed to manually change a verification status to Verified.

## 11. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| SV-001 | Support Claimed, Verified and Expired statuses. | Must |
| SV-002 | Collect evidence from supported sources. | Must |
| SV-003 | Link evidence to relevant skills. | Must |
| SV-004 | Apply defined verification criteria. | Must |
| SV-005 | Provide explanations for verification decisions. | Must |
| SV-006 | Maintain verification history. | Must |
| SV-007 | Support revalidation and expiry rules. | Must |
| SV-008 | Allow students to submit additional evidence. | Must |
| SV-009 | Support review requests. | Should |
| SV-010 | Maintain versioned verification criteria. | Must |

## 12. Security and Integrity

- Evidence must retain its original source.
- Students must not be able to modify system verification records directly.
- Verification history must be auditable.
- Imported information must be validated before evaluation.
- One student's evidence must never be accessible to another student without authorisation.
- Changes to verification criteria must not silently rewrite historical decisions.

## 13. Acceptance Criteria

The module is ready when:

1. Manually added skills receive Claimed status.
2. Evidence can be collected from supported sources.
3. Evidence is linked to the appropriate skills.
4. Verification rules determine the final status.
5. Students can understand why a skill is verified or unverified.
6. Verification decisions retain their evidence and history.
7. Expired evidence can trigger revalidation.
8. AI-generated suggestions cannot bypass verification rules.
9. Students cannot manually assign Verified status.
10. Verification records are protected and auditable.

---

## 14. Out of Scope

- External platform account connections: `platform-integrations.md`
- Student profile management: `student-profle.md`
- Industry skill-demand analysis: `../college/industry-intelligence.md`
- Personalised learning paths: `learning-and-assessments.md`
- Database implementation: `../platform/database-schema.md`

**End of document.**
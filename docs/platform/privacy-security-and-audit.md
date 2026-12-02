# Privacy, Security and Audit

## 1. Purpose

This document defines how the platform collects, processes, stores, protects, and audits user information.

The platform handles sensitive placement-related information, including:

- Student personal and academic profiles.
- Skills and verification evidence.
- Certificates and uploaded documents.
- GitHub and coding platform integrations.
- Assessment results.
- Placement eligibility and recruitment records.
- Company and recruiter information.
- AI-generated recommendations and predictions.

Privacy and security must be built into every dashboard and backend module.

## 2. Core Privacy Principles

1. Collect only information required for platform functionality.
2. Explain why information is collected.
3. Obtain consent where required.
4. Allow users to manage applicable permissions.
5. Restrict access according to roles and organization boundaries.
6. Protect personal information during storage and transmission.
7. Avoid unnecessary retention.
8. Maintain accountability through audit records.
9. Never expose private student information to unauthorized recruiters.
10. Do not use personal information for unrelated AI processing.

The platform must follow applicable Indian data protection requirements, including the Digital Personal Data Protection Act, 2023 and applicable rules and notifications.

Legal requirements must be reviewed before production deployment.

## 3. Data Classification

Information should be classified according to its sensitivity.

| Classification | Examples | Access |
|---|---|---|
| Public | Public company information, public project links | Public where intended |
| Internal | Platform configuration, general reports | Authorized users |
| Confidential | Student profiles, academic records, recruitment data | Authorized users only |
| Restricted | Authentication secrets, access tokens, sensitive personal information | Strictly limited |

Classification must determine access, storage, logging, and sharing requirements.

## 4. Student Privacy and Consent

Students must have clear control over applicable personal data and external integrations.

### Consent Categories

- Profile information processing.
- External platform account connection.
- Repository data import.
- Certificate and document processing.
- Sharing profile information with companies.
- Assessment and placement participation.
- AI-assisted analysis where applicable.

Consent must be specific to its purpose.

### Consent Records

Store:

- Consent ID.
- Student ID.
- Consent purpose.
- Consent status.
- Policy version.
- Granted timestamp.
- Revoked timestamp, if applicable.
- Source of consent.

Do not treat general platform registration as consent for every optional data-processing activity.

### Under-18 Students and Parental Consent

- If a student's recorded date of birth indicates they are under 18, require verifiable parental/guardian consent (`purpose = parental_consent`, `is_under_18_guardian_consent = true`) before enabling optional data sharing or external integrations.
- Disable behavioural profiling or tracking for under-18 students.
- Treat DPDP Act 2023 / Rules 2025 alignment as engineering requirements; external legal review remains mandatory before production deployment.

### Consent Management

Students must be able to:

- View active permissions.
- Understand why information is used.
- Disconnect external integrations.
- Revoke optional sharing permissions.
- Request applicable data corrections or deletion.
- Review relevant sharing activity.

Revoking consent must prevent future processing that depends on that consent, subject to applicable legal and operational retention requirements.

## 5. External Integration Security

External platforms may provide access to personal or professional information.

### GitHub and Coding Platforms

- Request minimum necessary permissions.
- Prefer read-only access.
- Never request repository write permissions for profile ingestion.
- Store tokens securely.
- Never expose tokens to the frontend.
- Do not import private repository information without explicit permission.
- Support account disconnection.
- Revoke or delete stored credentials when no longer required.

### Repository Processing

Repository content must be treated as untrusted input.

The platform must:

- Avoid executing imported code.
- Restrict file sizes and supported formats.
- Prevent path traversal.
- Prevent access to internal infrastructure.
- Avoid storing unnecessary repository content.
- Respect platform API terms and access restrictions.

## 6. File and Document Security

Students may upload certificates and other supporting documents.

### Requirements

- Validate file extensions and actual file types.
- Limit upload size.
- Generate safe internal filenames.
- Reject unsupported or dangerous files.
- Scan uploads for malware where supported.
- Store files outside publicly accessible directories.
- Require authorization before file retrieval.
- Use expiring access links where applicable.
- Restrict document processing to approved services.

Original documents should not be exposed through predictable public URLs.

### Document Processing

AI extraction must use only authorized documents.

Extracted information must remain separate from confirmed profile information until reviewed.

## 7. Authentication and Application Security

Implement the following protections:

- Secure password hashing using Argon2id.
- HTTPS in production.
- HTTP-only session cookies.
- CSRF protection where applicable.
- Login rate limiting.
- Input validation using Pydantic.
- Output encoding.
- SQL injection prevention through parameterized database operations.
- Protection against cross-site scripting.
- Secure CORS configuration.
- Request size limits.
- Secure error handling.
- Dependency and vulnerability scanning.

Use SQLAlchemy safely and avoid constructing SQL queries through unsafe string concatenation.

## 8. Authorization and Data Isolation

Every API request must validate:

1. Authentication.
2. Account status.
3. User role.
4. Organization membership.
5. Resource ownership.
6. Required permission.
7. Relevant consent and sharing permissions.

### College Isolation

A college must only access its own:

- Students.
- Departments.
- Batches.
- Placement records.
- Cohort analytics.
- Institutional reports.

### Company Isolation

A company must only access its own:

- Jobs.
- Recruitment campaigns.
- Shortlists.
- Candidate access records.
- Hiring activity.

### Student Isolation

Students must only access their own private profile, evidence, integrations, and assessment records.

Cross-tenant access must be rejected even if the requester knows a valid record ID.

## 9. AI Privacy and Security

AI agents may process personal and institutional information.

Mandatory requirements:

- Send only necessary context to Gemini.
- Never send passwords, access tokens, or authentication secrets.
- Enforce tenant scope before retrieving AI inputs.
- Verify student consent where required.
- Treat uploaded documents and repository content as untrusted.
- Prevent prompt injection from external content.
- Restrict agent tools to approved operations.
- Validate model-generated outputs.
- Avoid retaining unnecessary personal information in prompts or logs.
- Document external AI processing and applicable provider data-handling settings.

AI agents must not bypass existing authorization or verification workflows.

## 10. Fairness and Responsible AI

Placement-related recommendations and matching must use relevant, job-related information.

The platform must not use sensitive personal attributes to determine candidate suitability.

### Fairness Requirements

- Use consistent matching criteria.
- Explain important recommendations.
- Distinguish missing information from negative evidence.
- Avoid treating claimed skills as verified.
- Monitor outcomes across relevant cohorts (gender, category, branch, and college tier where lawfully permitted) using impact-ratio analysis (four-fifths / 80% benchmark) and flag disparities for human review.
- Investigate unexplained disparities.
- Allow authorized human review.
- Avoid automatic rejection based solely on AI predictions.

Do not use AI-code detectors to decide whether a student's project or code is genuine.

Project evaluation should rely on explainable evidence such as repository history, documentation, demonstrations, and student explanations.

## 11. Audit Logging

Important platform activities must be recorded.

### Events to Audit

**Authentication**
- Successful login.
- Failed login.
- Logout.
- Password change.
- Account suspension.

**Student**
- Profile changes.
- Certificate uploads and deletions.
- Integration connection and disconnection.
- Consent changes.
- Skill verification decisions.
- Profile sharing.

**College**
- Student record changes.
- Eligibility rule creation and modification.
- Placement drive creation.
- Candidate approval or rejection.
- Bulk communication.
- Report exports.

**Company**
- Job creation and modification.
- Candidate profile access.
- Shortlist changes.
- Assessment and interview decisions.
- Offer creation and updates.

**AI**
- Agent execution.
- AI-assisted recommendation.
- Human approval or override.
- Failed execution.
- Important generated decision-support output.

### Audit Record Structure

Each audit record should include:

- Audit ID.
- Actor user ID, where applicable.
- Organization context.
- Action.
- Resource type.
- Resource ID.
- Timestamp.
- Outcome.
- Relevant change summary.
- Request or correlation ID.

Avoid storing passwords, access tokens, full documents, or unnecessary personal information in audit logs.

## 12. Audit Integrity

Audit records must be append-only through application permissions and service design.

- Normal users must not modify audit records.
- Administrative operations must not silently rewrite historical events.
- Record important before-and-after values where appropriate.
- Restrict audit access to authorized roles.
- Record access to sensitive audit information.
- Maintain backups.
- Detect unexpected modification where feasible.

For stronger integrity, periodically generate cryptographic hashes of audit batches and store verification metadata separately.

SQLite alone does not guarantee tamper-proof audit history. Production deployment must protect database files, backups, and administrative access.

## 13. Data Retention and Deletion

Different categories of information may require different retention periods.

Define retention policies for:

- Student profiles.
- Uploaded documents.
- External integration credentials.
- Assessment attempts.
- Placement applications.
- Recruitment records.
- AI execution records.
- Audit logs.
- Authentication sessions.

### Deletion Requirements

- Allow applicable user data deletion requests.
- Remove or anonymize data when retention is no longer justified.
- Revoke connected credentials when required.
- Remove unnecessary uploaded documents.
- Preserve records where a legal or legitimate retention requirement applies.
- Document deletion outcomes.

Deleting a student account must not silently corrupt historical placement records or violate required institutional retention.

Retention periods must be configurable and documented before production use.

## 14. Data Export and Correction

Users must have appropriate mechanisms to access and correct their information.

### Student

- View profile information.
- Export permitted profile data.
- Request corrections.
- Review connected accounts.
- Review sharing and consent activity.

### College

- Export authorized institutional reports.
- Correct student records through authorized workflows.
- Track administrative changes.

### Company

- Export permitted recruitment information.
- Correct company and job information.
- Restrict exports to authorized recruitment data.

Exports must enforce the same permissions as normal API access.

## 15. Backup and Recovery

SQLite database files must be backed up consistently.

Requirements:

- Use SQLite-supported backup mechanisms.
- Avoid copying an actively written database file without a safe backup procedure.
- Encrypt backups.
- Restrict backup access.
- Define backup frequency.
- Define recovery objectives.
- Test restoration periodically.
- Maintain documented recovery procedures.

Uploaded files must be backed up separately from the database.

Database and file backups should be coordinated to avoid inconsistent recovery states.

## 16. Security Monitoring and Incident Response

The platform must record and investigate suspicious activity.

Examples:

- Repeated failed login attempts.
- Unexpected access patterns.
- Cross-tenant access attempts.
- Unusual data exports.
- Unauthorized file access.
- Unexpected integration activity.
- Repeated AI tool failures.

Incident response should include:

1. Detection.
2. Investigation.
3. Containment.
4. Impact assessment.
5. Recovery.
6. Required notifications.
7. Documentation and corrective actions.

Do not expose internal stack traces or sensitive infrastructure details to users.

## 17. User Interface Requirements

Privacy and security controls must be understandable.

### Student Dashboard

Provide:

- Connected accounts and permissions.
- Consent management.
- Profile visibility controls.
- Document management.
- Data export and correction options.
- Sharing activity.

### College Dashboard

Provide:

- User and role management.
- Access-controlled reports.
- Administrative activity history.
- Relevant audit records.

### Company Dashboard

Provide:

- Recruiter access management.
- Candidate access controls.
- Recruitment activity history.
- Authorized data export.

### Design Standards

- Light theme.
- Clear privacy settings.
- Descriptive permission labels.
- Confirmation before sensitive actions.
- Clear success and failure messages.
- No confusing security indicators or decorative badges.
- Accessible forms and tables.

## 18. Functional Requirements

- FR-01: Personal information is handled according to defined purposes.
- FR-02: Consent is recorded and manageable.
- FR-03: External integration credentials are securely stored.
- FR-04: Uploaded files are validated and access-controlled.
- FR-05: Authentication and authorization are enforced.
- FR-06: College and company tenant boundaries are maintained.
- FR-07: AI processing follows privacy and consent requirements.
- FR-08: Sensitive personal attributes are excluded from candidate matching.
- FR-09: Important activities generate audit records.
- FR-10: Audit records cannot be modified through normal application operations.
- FR-11: Data retention and deletion policies are supported.
- FR-12: Authorized users can export permitted information.
- FR-13: Database and file backups are protected.
- FR-14: Security incidents can be investigated.

## 19. Acceptance Criteria

Privacy, security, and audit functionality is complete when:

1. Sensitive information is protected during storage and transmission.
2. Consent is recorded with purpose and policy version.
3. Students can manage applicable permissions.
4. External credentials are not exposed to the frontend.
5. Uploaded documents require authorized access.
6. Cross-tenant access attempts are blocked.
7. AI processing respects permissions and consent.
8. Candidate matching avoids sensitive personal attributes.
9. Important administrative and recruitment actions are audited.
10. Audit records are protected from normal modification.
11. Data export and deletion workflows follow retention policies.
12. Backups can be securely restored.
13. Security tests cover authentication, authorization, files, and tenant isolation.
14. Privacy and security controls are available through the appropriate dashboards.
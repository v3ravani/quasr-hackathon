# Platform Integrations

**Document:** `docs/student/platform-integrations.md`  
**Module:** Student Dashboard  
**Status:** Draft  
**Priority:** High

---

## 1. Purpose

Allow students to connect external coding and development platforms so the system can automatically import available information into their student profile.

The integration system must support multiple platforms through a common architecture while respecting each platform's API availability, permissions and usage policies.

## 2. Supported Platforms

The platform should support these integrations:

| Platform | Information to import |
|---|---|
| GitHub | Repositories, programming languages, project information and available contribution activity |
| LeetCode | Solved problems, contest information, ratings and public profile details where available |
| CodeChef | Problem-solving statistics, contest ratings and achievements where available |
| Codeforces | Problem-solving statistics, contest history, ratings and ranks where available |
| HackerRank | Available skills, badges, certifications and profile information |
| GeeksforGeeks | Available coding practice statistics, scores and achievements |

Additional platforms should be supported without changing the entire integration architecture.

**Important:** Data availability differs between platforms. Do not assume every platform provides an official API or supports every listed field. Verify available access methods before implementing each connector.

## 3. Account Connection

Students should be able to connect platforms from their profile.

### Requirements

- Provide a separate connect option for each supported platform.
- Use OAuth where officially supported.
- Use the platform's documented APIs or permitted public profile access where available.
- Allow students to provide their public profile URL where direct account linking is unavailable.
- Validate the connected account and profile URL.
- Prevent accidental linking of duplicate accounts.
- Display connection status and last successful sync.
- Allow students to disconnect accounts at any time.

## 4. Permissions and Consent

### GitHub

GitHub repository access must be read-only.

- Request only the minimum permissions required.
- Explain what information will be accessed before authorisation.
- Do not modify, delete or create repositories.
- Do not push commits or change repository settings.
- Allow students to revoke access.
- Stop future imports after access is withdrawn.

Access to private repositories, if supported, must require explicit additional permission. It must never be assumed.

### Other Platforms

- Follow each platform's authentication and access rules.
- Do not request unnecessary account permissions.
- Do not bypass rate limits or access restrictions.
- Do not scrape data where prohibited by platform policies.
- Clearly explain what information will be imported.

## 5. Data Import

Each integration should import only information that is actually available and permitted.

### GitHub

Possible imported information:

- Repository name and description
- Repository URL
- Programming languages
- Topics and metadata
- Available commit and contribution activity
- Project information

### Coding Platforms

Possible imported information:

- Username and profile URL
- Problems solved
- Contest participation
- Ratings and rankings
- Available badges and achievements
- Available practice statistics

The exact fields must depend on the platform's supported access method.

## 6. Integration Architecture

Use a common integration architecture.

Each platform should have an independent connector that converts its source data into a common internal format.

```text
Student Account
      |
      v
Integration Manager
      |
      +---- GitHub Connector
      |
      +---- LeetCode Connector
      |
      +---- CodeChef Connector
      |
      +---- Codeforces Connector
      |
      +---- HackerRank Connector
      |
      +---- GeeksforGeeks Connector
      |
      v
Data Normalisation
      |
      v
Student Profile
```

### Requirements

- Each connector must be independent.
- One platform failure must not affect other integrations.
- Normalise imported data into consistent internal structures.
- Preserve the original platform and source reference.
- Do not overwrite student-confirmed information without review.
- Keep platform-specific logic outside the student profile module.

## 7. Synchronisation

The system must support:

- Initial import after successful connection.
- Manual refresh by the student.
- Scheduled refresh where permitted.
- Last successful sync timestamp.
- Sync status and error details.
- Duplicate prevention.

### Sync Status

| Status | Meaning |
|---|---|
| Connected | Account successfully linked |
| Syncing | Data import in progress |
| Synced | Latest import completed |
| Failed | Import unsuccessful |
| Disconnected | Account access withdrawn |

Failed imports must not erase previously imported information.

The system must distinguish missing data from a genuine zero value.

## 8. Data Storage

Store integration information separately from the main student profile.

Each connected account should maintain:

- Student ID
- Platform name
- Platform username
- Public profile URL
- External account identifier, where available
- Connection status
- Consent information
- Last sync timestamp
- Last sync status

Imported records should retain:

- Student reference
- Platform source
- External record identifier, where available
- Imported data
- Import timestamp

Use the shared SQLite database through SQLAlchemy. Credentials and access tokens must be stored securely and never exposed to the frontend.

Detailed database definitions belong in `../platform/database-schema.md`.

## 9. Disconnecting an Account

When a student disconnects a platform:

1. Stop future synchronisation.
2. Revoke stored access credentials where applicable.
3. Mark the integration as disconnected.
4. Record the permission change.
5. Apply the student's data-retention or deletion choice according to platform and privacy rules.

The student must be informed whether previously imported information will be retained or deleted.

## 10. Error Handling

Handle the following cases:

- Invalid account or profile URL
- Failed authentication
- Expired or revoked access token
- API rate limit reached
- Platform unavailable
- Unsupported data endpoint
- Private or inaccessible profile
- Partial data import
- Network failure

Display understandable error messages and provide a retry option where appropriate.

Never show fabricated platform statistics when an import fails.

## 11. Security Requirements

- Use secure authentication and token handling.
- Never expose access tokens in API responses or frontend code.
- Use encrypted storage for credentials.
- Validate imported data before saving.
- Enforce student-level data access permissions.
- Respect platform rate limits and access policies.
- Record connection, disconnection and sync events.
- Prevent one student's imported data from being accessible to another student.

## 12. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| PI-001 | Support multiple coding platform integrations. | Must |
| PI-002 | Allow students to connect and disconnect accounts. | Must |
| PI-003 | GitHub repository access must be read-only. | Must |
| PI-004 | Import available data from connected platforms. | Must |
| PI-005 | Display connection and sync status. | Must |
| PI-006 | Support manual synchronisation. | Must |
| PI-007 | Handle expired permissions and API failures. | Must |
| PI-008 | Preserve the source of imported information. | Must |
| PI-009 | Prevent duplicate imported records. | Must |
| PI-010 | Support scheduled synchronisation where permitted. | Should |

## 13. Acceptance Criteria

The integration module is ready when:

1. Students can connect supported platform accounts.
2. GitHub access is read-only and revocable.
3. Available platform information is imported correctly.
4. Imported information is linked to its original source.
5. Students can view connection and sync status.
6. Students can refresh or disconnect accounts.
7. Failed integrations do not corrupt existing profile data.
8. Unsupported data is clearly identified rather than fabricated.
9. Credentials remain secure.
10. Each connector operates independently.

---

**Out of scope:** Skill verification decisions, skill-gap calculations, learning recommendations and resume generation. These are handled by their respective modules.

**End of document.**
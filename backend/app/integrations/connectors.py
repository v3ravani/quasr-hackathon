"""Reusable platform integration framework for GitHub and coding platforms.

Implements:
- `BasePlatformConnector` extensible interface.
- `GitHubConnector`: Official read-only OAuth (`read:user public_repo`), encrypted
  token storage, `api.github.com` repo/language/topic/commit ingestion into
  `imported_records` and `skill_evidence` (`processing_state='observed'`).
- `CodingPlatformConnector`: Honest public handle linking and official API
  retrieval where supported (e.g., Codeforces public API), never scraping or
  fabricating unavailable statistics.
"""

from abc import ABC, abstractmethod
from datetime import UTC, datetime
from urllib.parse import urlencode

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import AppException
from app.core.security import decrypt_secret, encrypt_secret, generate_opaque_token, hash_token
from app.models.auth import AuthToken
from app.models.integrations import ImportedRecord, PlatformAccount, SyncLog
from app.models.student import ConsentRecord, Project, Skill, StudentSkill
from app.models.verification import SkillEvidence
from app.services.audit_service import record_audit_event

SUPPORTED_PLATFORMS: list[dict[str, object]] = [
    {
        "platform": "github",
        "name": "GitHub",
        "auth_type": "oauth_readonly",
        "scopes": "read:user public_repo",
        "supports_auto_sync": True,
        "notes": "Official read-only OAuth. Imports public repositories, languages, and topics.",
    },
    {
        "platform": "codeforces",
        "name": "Codeforces",
        "auth_type": "public_handle",
        "scopes": "public_api",
        "supports_auto_sync": True,
        "notes": "Official Codeforces public API for rating and rank.",
    },
    {
        "platform": "leetcode",
        "name": "LeetCode",
        "auth_type": "public_handle",
        "scopes": "manual_profile_link",
        "supports_auto_sync": False,
        "notes": "No official public OAuth API. Stores verified profile link; submit contest/problem evidence manually.",
    },
    {
        "platform": "codechef",
        "name": "CodeChef",
        "auth_type": "public_handle",
        "scopes": "manual_profile_link",
        "supports_auto_sync": False,
        "notes": "No official public API for student accounts. Stores profile link without scraping.",
    },
    {
        "platform": "hackerrank",
        "name": "HackerRank",
        "auth_type": "public_handle",
        "scopes": "manual_profile_link",
        "supports_auto_sync": False,
        "notes": "Stores public profile link; upload certificates or badges as skill evidence.",
    },
    {
        "platform": "geeksforgeeks",
        "name": "GeeksforGeeks",
        "auth_type": "public_handle",
        "scopes": "manual_profile_link",
        "supports_auto_sync": False,
        "notes": "Stores public profile link; submit problem-solving evidence manually.",
    },
]


class BasePlatformConnector(ABC):
    """Abstract connector interface so additional platforms plug in cleanly."""

    platform: str

    @abstractmethod
    def sync(
        self,
        db: Session,
        *,
        account: PlatformAccount,
        settings: Settings,
    ) -> SyncLog:
        """Synchronize permitted records for `account` and record a `SyncLog`."""


class GitHubConnector(BasePlatformConnector):
    """Official read-only GitHub OAuth & REST API v3 connector."""

    platform = "github"
    READ_ONLY_SCOPES = "read:user public_repo"

    def build_oauth_authorize_url(
        self,
        db: Session,
        *,
        user_id: str,
        student_id: str,
        settings: Settings,
    ) -> str:
        """Generate a state-protected GitHub OAuth authorization URL."""
        if not settings.github_client_id or not settings.github_client_secret:
            raise AppException(
                message="GitHub OAuth is not configured on this server (GITHUB_CLIENT_ID missing). You may still add projects and repository URLs manually.",
                code="INTEGRATION_NOT_CONFIGURED",
                status_code=503,
            )

        raw_state = generate_opaque_token(24)
        db.add(
            AuthToken(
                user_id=user_id,
                token_type="github_oauth_state",
                token_hash=hash_token(raw_state),
                metadata_json={"student_id": student_id},
                expires_at=datetime.now(UTC).replace(microsecond=0),
            )
        )
        # Set 15-minute expiry properly
        from datetime import timedelta

        db.rollback()
        db.add(
            AuthToken(
                user_id=user_id,
                token_type="github_oauth_state",
                token_hash=hash_token(raw_state),
                metadata_json={"student_id": student_id},
                expires_at=datetime.now(UTC) + timedelta(minutes=15),
            )
        )
        db.commit()

        params = urlencode(
            {
                "client_id": settings.github_client_id,
                "redirect_uri": settings.github_redirect_uri,
                "scope": self.READ_ONLY_SCOPES,
                "state": raw_state,
            }
        )
        return f"https://github.com/login/oauth/authorize?{params}"

    def complete_oauth_callback(
        self,
        db: Session,
        *,
        code: str,
        state: str,
        settings: Settings,
    ) -> PlatformAccount:
        """Validate OAuth state, exchange code for read-only token, and store encrypted."""
        if not settings.github_client_id or not settings.github_client_secret:
            raise AppException(
                message="GitHub OAuth is not configured",
                code="INTEGRATION_NOT_CONFIGURED",
                status_code=503,
            )

        now = datetime.now(UTC)
        state_rec = db.scalar(
            select(AuthToken).where(
                AuthToken.token_hash == hash_token(state),
                AuthToken.token_type == "github_oauth_state",
            )
        )
        exp = state_rec.expires_at if state_rec and state_rec.expires_at.tzinfo else (
            state_rec.expires_at.replace(tzinfo=UTC) if state_rec else None
        )
        if state_rec is None or state_rec.used_at is not None or (exp and exp <= now):
            raise AppException(
                message="Invalid or expired OAuth state",
                code="INVALID_OAUTH_STATE",
                status_code=400,
            )
        state_rec.used_at = now
        student_id = str((state_rec.metadata_json or {}).get("student_id", ""))

        with httpx.Client(timeout=15.0) as client:
            token_res = client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": settings.github_client_id,
                    "client_secret": settings.github_client_secret,
                    "code": code,
                    "redirect_uri": settings.github_redirect_uri,
                },
            )
            token_json = token_res.json()
            access_token = token_json.get("access_token")
            if not access_token:
                raise AppException(
                    message="GitHub OAuth token exchange failed",
                    code="OAUTH_EXCHANGE_FAILED",
                    status_code=502,
                )

            user_res = client.get(
                "https://api.github.com/user",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Accept": "application/vnd.github+json",
                },
            )
            if user_res.status_code != 200:
                raise AppException(
                    message="Failed to retrieve GitHub user profile",
                    code="GITHUB_API_ERROR",
                    status_code=502,
                )
            gh_user = user_res.json()

        account = db.scalar(
            select(PlatformAccount).where(
                PlatformAccount.student_id == student_id,
                PlatformAccount.platform == "github",
            )
        )
        encrypted = encrypt_secret(access_token, auth_secret=settings.auth_secret)
        if account is None:
            account = PlatformAccount(
                student_id=student_id,
                platform="github",
                username=gh_user["login"],
                profile_url=gh_user.get("html_url"),
                external_id=str(gh_user["id"]),
                access_token_encrypted=encrypted,
                scopes=token_json.get("scope", self.READ_ONLY_SCOPES),
                connection_status="connected",
            )
            db.add(account)
        else:
            account.username = gh_user["login"]
            account.profile_url = gh_user.get("html_url")
            account.external_id = str(gh_user["id"])
            account.access_token_encrypted = encrypted
            account.scopes = token_json.get("scope", self.READ_ONLY_SCOPES)
            account.connection_status = "connected"

        # Record explicit repo_import consent
        db.add(
            ConsentRecord(
                student_id=student_id,
                purpose="repo_import",
                status="granted",
                source="github_oauth",
            )
        )
        record_audit_event(
            db,
            action="integration.github.connect",
            entity_type="platform_account",
            entity_id=account.id,
            actor_id=state_rec.user_id,
            new_value={"username": account.username, "scopes": account.scopes},
        )
        db.commit()
        db.refresh(account)
        try:
            self.sync(db, account=account, settings=settings)
            db.refresh(account)
        except (AppException, httpx.HTTPError):
            # OAuth succeeded; initial sync can be retried manually via /sync.
            db.rollback()
        return account

    def sync(
        self,
        db: Session,
        *,
        account: PlatformAccount,
        settings: Settings,
    ) -> SyncLog:
        """Import public repositories, languages, topics, and observed skill evidence."""
        started = datetime.now(UTC)
        log = SyncLog(platform_account_id=account.id, status="syncing", started_at=started)
        db.add(log)
        db.flush()

        # Verify consent has not been revoked
        active_consent = db.scalar(
            select(ConsentRecord).where(
                ConsentRecord.student_id == account.student_id,
                ConsentRecord.purpose == "repo_import",
                ConsentRecord.status == "granted",
            )
        )
        if active_consent is None or account.connection_status == "disconnected":
            log.status = "failed"
            log.error_message = "Repository import consent withdrawn or account disconnected"
            log.completed_at = datetime.now(UTC)
            db.commit()
            raise AppException(
                message=log.error_message,
                code="CONSENT_REQUIRED",
                status_code=403,
            )

        headers: dict[str, str] = {"Accept": "application/vnd.github+json"}
        if account.access_token_encrypted:
            raw_token = decrypt_secret(
                account.access_token_encrypted,
                auth_secret=settings.auth_secret,
            )
            if raw_token:
                headers["Authorization"] = f"Bearer {raw_token}"

        try:
            with httpx.Client(timeout=15.0) as client:
                res = client.get(
                    f"https://api.github.com/users/{account.username}/repos?type=owner&sort=updated&per_page=20",
                    headers=headers,
                )
                if res.status_code != 200:
                    raise AppException(
                        message=f"GitHub API returned HTTP {res.status_code}",
                        code="GITHUB_API_ERROR",
                        status_code=502,
                    )
                repos = res.json()
        except AppException:
            log.status = "failed"
            log.error_message = "GitHub API request failed"
            log.completed_at = datetime.now(UTC)
            account.connection_status = "failed"
            db.commit()
            raise
        except Exception as exc:
            log.status = "failed"
            log.error_message = str(exc)
            log.completed_at = datetime.now(UTC)
            account.connection_status = "failed"
            db.commit()
            raise AppException(
                message="Unable to reach GitHub API",
                code="EXTERNAL_SERVICE_UNAVAILABLE",
                status_code=503,
            ) from exc

        imported_count = 0
        existing_skill_ids = set(
            db.scalars(
                select(StudentSkill.skill_id).where(StudentSkill.student_id == account.student_id)
            ).all()
        )
        existing_evidence_keys = {
            (row[0], row[1])
            for row in db.execute(
                select(SkillEvidence.skill_id, SkillEvidence.source_reference).where(
                    SkillEvidence.student_id == account.student_id
                )
            ).all()
        }

        for repo in repos:
            if repo.get("private"):
                continue
            ext_id = str(repo["id"])
            existing = db.scalar(
                select(ImportedRecord).where(
                    ImportedRecord.platform_account_id == account.id,
                    ImportedRecord.record_type == "repository",
                    ImportedRecord.external_record_id == ext_id,
                )
            )
            repo_payload = {
                "name": repo.get("name"),
                "html_url": repo.get("html_url"),
                "description": repo.get("description") or "",
                "language": repo.get("language"),
                "topics": repo.get("topics") or [],
                "stargazers_count": repo.get("stargazers_count", 0),
                "updated_at": repo.get("updated_at"),
            }
            if existing is None:
                db.add(
                    ImportedRecord(
                        student_id=account.student_id,
                        platform_account_id=account.id,
                        record_type="repository",
                        external_record_id=ext_id,
                        data=repo_payload,
                    )
                )
                imported_count += 1
            else:
                existing.data = repo_payload

            # Suggest Project entry if not already linked by repository_url
            repo_url = repo.get("html_url")
            if repo_url and db.scalar(
                select(Project).where(
                    Project.student_id == account.student_id,
                    Project.repository_url == repo_url,
                )
            ) is None:
                techs = [t for t in ([repo.get("language")] + (repo.get("topics") or [])) if t]
                db.add(
                    Project(
                        student_id=account.student_id,
                        title=repo.get("name", "GitHub Repository"),
                        description=repo.get("description") or "Imported public GitHub repository.",
                        project_type="personal",
                        technologies=techs[:10],
                        repository_url=repo_url,
                        status="completed",
                    )
                )
                db.flush()

            # Create 'observed' skill evidence for detected language & topics (NOT auto-verified!)
            candidate_terms = []
            if repo.get("language"):
                candidate_terms.append(str(repo["language"]))
            for topic in repo.get("topics") or []:
                candidate_terms.append(str(topic))

            src_ref = repo_url or ext_id
            for term in candidate_terms:
                norm_term = term.strip().lower()
                if not norm_term:
                    continue
                skill = db.scalar(select(Skill).where(Skill.normalized_name == norm_term))
                if skill is None:
                    continue
                if skill.id not in existing_skill_ids:
                    db.add(
                        StudentSkill(
                            student_id=account.student_id,
                            skill_id=skill.id,
                            status="claimed",
                            source="github_import",
                        )
                    )
                    existing_skill_ids.add(skill.id)
                if (skill.id, src_ref) not in existing_evidence_keys:
                    db.add(
                        SkillEvidence(
                            student_id=account.student_id,
                            skill_id=skill.id,
                            evidence_type="github",
                            source_reference=src_ref,
                            evidence_description=(
                                f"Observed {skill.name} in public GitHub repository {repo.get('name')}."
                            ),
                            processing_state="observed",
                        )
                    )
                    existing_evidence_keys.add((skill.id, src_ref))

        now = datetime.now(UTC)
        account.connection_status = "synced"
        account.last_synced_at = now
        log.status = "success"
        log.records_imported = imported_count
        log.completed_at = now
        db.commit()
        db.refresh(log)
        return log


class CodingPlatformConnector(BasePlatformConnector):
    """Connector for coding platforms (Codeforces official API + honest manual links)."""

    def __init__(self, platform: str) -> None:
        self.platform = platform

    def sync(
        self,
        db: Session,
        *,
        account: PlatformAccount,
        settings: Settings,
    ) -> SyncLog:
        """Sync official public API data where supported; otherwise mark manual-link only."""
        del settings
        started = datetime.now(UTC)
        log = SyncLog(platform_account_id=account.id, status="syncing", started_at=started)
        db.add(log)
        db.flush()

        if self.platform != "codeforces":
            log.status = "partial"
            log.records_imported = 0
            log.error_message = (
                f"{self.platform} does not expose an official public API; profile handle is linked "
                "for reference. Submit certificates or problem evidence manually."
            )
            log.completed_at = datetime.now(UTC)
            account.connection_status = "connected"
            account.last_synced_at = log.completed_at
            db.commit()
            db.refresh(log)
            return log

        try:
            with httpx.Client(timeout=10.0) as client:
                res = client.get(
                    "https://codeforces.com/api/user.info",
                    params={"handles": account.username},
                )
                payload = res.json()
                if res.status_code != 200 or payload.get("status") != "OK":
                    raise AppException(
                        message="Codeforces handle not found or API unavailable",
                        code="EXTERNAL_SERVICE_UNAVAILABLE",
                        status_code=502,
                    )
                user_info = payload["result"][0]
        except AppException:
            log.status = "failed"
            log.error_message = "Codeforces API rejected handle or returned error"
            log.completed_at = datetime.now(UTC)
            account.connection_status = "failed"
            db.commit()
            raise
        except Exception as exc:
            log.status = "failed"
            log.error_message = str(exc)
            log.completed_at = datetime.now(UTC)
            account.connection_status = "failed"
            db.commit()
            raise AppException(
                message="Unable to reach Codeforces public API",
                code="EXTERNAL_SERVICE_UNAVAILABLE",
                status_code=503,
            ) from exc

        existing = db.scalar(
            select(ImportedRecord).where(
                ImportedRecord.platform_account_id == account.id,
                ImportedRecord.record_type == "profile",
                ImportedRecord.external_record_id == account.username,
            )
        )
        cf_data = {
            "handle": user_info.get("handle"),
            "rating": user_info.get("rating"),
            "maxRating": user_info.get("maxRating"),
            "rank": user_info.get("rank"),
        }
        if existing is None:
            db.add(
                ImportedRecord(
                    student_id=account.student_id,
                    platform_account_id=account.id,
                    record_type="profile",
                    external_record_id=account.username,
                    data=cf_data,
                )
            )
            count = 1
        else:
            existing.data = cf_data
            count = 0

        now = datetime.now(UTC)
        account.connection_status = "synced"
        account.last_synced_at = now
        log.status = "success"
        log.records_imported = count
        log.completed_at = now
        db.commit()
        db.refresh(log)
        return log


def get_connector(platform: str) -> BasePlatformConnector:
    """Factory returning the appropriate connector for a supported platform."""
    norm = platform.strip().lower()
    if norm == "github":
        return GitHubConnector()
    if norm in {"codeforces", "leetcode", "codechef", "hackerrank", "geeksforgeeks"}:
        return CodingPlatformConnector(norm)
    raise AppException(
        message=f"Unsupported platform: {platform}",
        code="VALIDATION_ERROR",
        status_code=422,
    )

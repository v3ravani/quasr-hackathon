"""External platform integration endpoints (`/api/v1/integrations/*`)."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import RedirectResponse
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.integrations.connectors import (
    SUPPORTED_PLATFORMS,
    GitHubConnector,
    get_connector,
)
from app.models.integrations import ImportedRecord, PlatformAccount, SyncLog
from app.models.student import ConsentRecord
from app.repositories.tenant_repository import get_own_student_profile
from app.schemas.common import SuccessResponse
from app.schemas.student import PlatformConnectRequest
from app.services.audit_service import record_audit_event
from app.services.student_profile_service import require_owned_record

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("/supported-platforms", response_model=SuccessResponse[list[dict[str, object]]])
def list_supported_platforms(
    _ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
) -> SuccessResponse[list[dict[str, object]]]:
    """List supported coding and development platforms with honest capability metadata."""
    return SuccessResponse(message="Supported platforms retrieved", data=SUPPORTED_PLATFORMS)


@router.get("/accounts", response_model=SuccessResponse[list[dict[str, object]]])
def list_connected_accounts(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """List the student's connected accounts (credentials are never exposed)."""
    student = get_own_student_profile(db, ctx)
    accounts = list(
        db.scalars(
            select(PlatformAccount).where(PlatformAccount.student_id == student.id)
        ).all()
    )
    return SuccessResponse(
        message="Connected accounts retrieved",
        data=[
            {
                "id": a.id,
                "platform": a.platform,
                "username": a.username,
                "profile_url": a.profile_url,
                "scopes": a.scopes,
                "connection_status": a.connection_status,
                "last_synced_at": a.last_synced_at,
                "created_at": a.created_at,
            }
            for a in accounts
        ],
    )


@router.post("/{platform}/connect", response_model=SuccessResponse[dict[str, object]])
def connect_platform(
    platform: str,
    payload: PlatformConnectRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[dict[str, object]]:
    """Initiate platform connection (official read-only OAuth for GitHub, handle for others)."""
    student = get_own_student_profile(db, ctx)
    norm = platform.strip().lower()

    if norm == "github":
        connector = GitHubConnector()
        auth_url = connector.build_oauth_authorize_url(
            db,
            user_id=ctx.user.id,
            student_id=student.id,
            settings=settings,
        )
        return SuccessResponse(
            message="GitHub OAuth authorization URL generated",
            data={"platform": "github", "authorize_url": auth_url},
        )

    # Validate supported coding platform
    get_connector(norm)
    existing = db.scalar(
        select(PlatformAccount).where(
            PlatformAccount.student_id == student.id,
            PlatformAccount.platform == norm,
        )
    )
    if existing is None:
        account = PlatformAccount(
            student_id=student.id,
            platform=norm,
            username=payload.username.strip(),
            profile_url=payload.profile_url,
            scopes="public_handle",
            connection_status="connected",
        )
        db.add(account)
    else:
        account = existing
        account.username = payload.username.strip()
        account.profile_url = payload.profile_url
        account.connection_status = "connected"

    db.add(
        ConsentRecord(
            student_id=student.id,
            purpose="platform_connection",
            status="granted",
            source="integrations_ui",
        )
    )
    db.flush()
    record_audit_event(
        db,
        action="integration.connect",
        entity_type="platform_account",
        entity_id=account.id,
        actor_id=ctx.user.id,
        new_value={"platform": norm, "username": account.username},
    )
    db.commit()
    db.refresh(account)
    return SuccessResponse(
        message=f"{norm} account connected",
        data={
            "id": account.id,
            "platform": account.platform,
            "username": account.username,
            "connection_status": account.connection_status,
        },
    )


@router.get("/github/callback")
def github_oauth_callback(
    code: Annotated[str, Query()],
    state: Annotated[str, Query()],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> RedirectResponse:
    """Handle GitHub OAuth callback, store encrypted read-only token, and redirect to UI."""
    connector = GitHubConnector()
    connector.complete_oauth_callback(db, code=code, state=state, settings=settings)
    return RedirectResponse(url=f"{settings.frontend_url}/student/integrations?connected=github")


@router.post("/accounts/{account_id}/sync", response_model=SuccessResponse[dict[str, object]])
def sync_account(
    account_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[dict[str, object]]:
    """Trigger synchronization for a connected account."""
    student = get_own_student_profile(db, ctx)
    account = require_owned_record(
        db.scalar(select(PlatformAccount).where(PlatformAccount.id == account_id)),
        student.id,
        "Platform account",
    )
    if account.connection_status == "disconnected":
        raise AppException(
            message="Account is disconnected. Reconnect before syncing.",
            code="ACCOUNT_DISCONNECTED",
            status_code=400,
        )

    connector = get_connector(account.platform)
    log = connector.sync(db, account=account, settings=settings)
    return SuccessResponse(
        message="Synchronization finished",
        data={
            "sync_log_id": log.id,
            "status": log.status,
            "records_imported": log.records_imported,
            "error_message": log.error_message,
            "completed_at": log.completed_at,
        },
    )


@router.get("/accounts/{account_id}/status", response_model=SuccessResponse[list[dict[str, object]]])
def get_account_sync_status(
    account_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """Return synchronization history for a connected account."""
    student = get_own_student_profile(db, ctx)
    account = require_owned_record(
        db.scalar(select(PlatformAccount).where(PlatformAccount.id == account_id)),
        student.id,
        "Platform account",
    )
    logs = list(
        db.scalars(
            select(SyncLog)
            .where(SyncLog.platform_account_id == account.id)
            .order_by(SyncLog.started_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Sync history retrieved",
        data=[
            {
                "id": lg.id,
                "status": lg.status,
                "records_imported": lg.records_imported,
                "error_message": lg.error_message,
                "started_at": lg.started_at,
                "completed_at": lg.completed_at,
            }
            for lg in logs
        ],
    )


@router.get("/accounts/{account_id}/records", response_model=SuccessResponse[list[dict[str, object]]])
def get_account_imported_records(
    account_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """Return imported repositories or profile records for a connected account."""
    student = get_own_student_profile(db, ctx)
    account = require_owned_record(
        db.scalar(select(PlatformAccount).where(PlatformAccount.id == account_id)),
        student.id,
        "Platform account",
    )
    records = list(
        db.scalars(
            select(ImportedRecord)
            .where(ImportedRecord.platform_account_id == account.id)
            .order_by(ImportedRecord.imported_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Imported records retrieved",
        data=[
            {
                "id": rec.id,
                "record_type": rec.record_type,
                "external_record_id": rec.external_record_id,
                "data": rec.data,
                "imported_at": rec.imported_at,
            }
            for rec in records
        ],
    )


@router.delete("/accounts/{account_id}", response_model=SuccessResponse[dict[str, object]])
def disconnect_account(
    account_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Disconnect an integration, purge stored credentials, and withdraw sync consent."""
    student = get_own_student_profile(db, ctx)
    account = require_owned_record(
        db.scalar(select(PlatformAccount).where(PlatformAccount.id == account_id)),
        student.id,
        "Platform account",
    )
    now = datetime.now(UTC)
    account.connection_status = "disconnected"
    account.access_token_encrypted = None

    if account.platform == "github":
        db.execute(
            update(ConsentRecord)
            .where(
                ConsentRecord.student_id == student.id,
                ConsentRecord.purpose == "repo_import",
                ConsentRecord.status == "granted",
            )
            .values(status="revoked", revoked_at=now)
        )

    record_audit_event(
        db,
        action="integration.disconnect",
        entity_type="platform_account",
        entity_id=account.id,
        actor_id=ctx.user.id,
        new_value={"platform": account.platform, "connection_status": "disconnected"},
    )
    db.commit()
    return SuccessResponse(
        message=f"{account.platform} disconnected and stored credentials removed",
        data={"id": account.id, "connection_status": account.connection_status},
    )

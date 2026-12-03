"""Tenant-scoped audit log retrieval API (`/api/v1/audit/logs`)."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.audit import AuditLog
from app.repositories.tenant_repository import require_college_tenant
from app.schemas.common import SuccessResponse

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/logs", response_model=SuccessResponse[list[dict[str, object]]])
def list_college_audit_logs(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """Return immutable audit events scoped strictly to the caller's college tenant."""
    college_id, _, _ = require_college_tenant(ctx)
    logs = list(
        db.scalars(
            select(AuditLog)
            .where(AuditLog.organization_id == college_id)
            .order_by(AuditLog.timestamp.desc())
            .limit(100)
        ).all()
    )
    return SuccessResponse(
        message="Audit logs retrieved",
        data=[
            {
                "id": lg.id,
                "actor_id": lg.actor_id,
                "action": lg.action,
                "entity_type": lg.entity_type,
                "entity_id": lg.entity_id,
                "outcome": lg.outcome,
                "correlation_id": lg.correlation_id,
                "timestamp": lg.timestamp,
            }
            for lg in logs
        ],
    )

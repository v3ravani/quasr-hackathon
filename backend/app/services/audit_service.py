"""Append-only audit logging service."""

from sqlalchemy.orm import Session

from app.core.logging import request_id_ctx
from app.models.audit import AuditLog


def record_audit_event(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    actor_id: str | None = None,
    organization_type: str | None = None,
    organization_id: str | None = None,
    previous_value: dict[str, object] | None = None,
    new_value: dict[str, object] | None = None,
    outcome: str = "success",
) -> AuditLog:
    """Append an immutable audit log entry with request correlation ID.

    Never store passwords, session tokens, or raw secrets in `previous_value`
    or `new_value`.
    """
    entry = AuditLog(
        actor_id=actor_id,
        organization_type=organization_type,
        organization_id=organization_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        previous_value=previous_value,
        new_value=new_value,
        outcome=outcome,
        correlation_id=request_id_ctx.get(),
    )
    db.add(entry)
    return entry

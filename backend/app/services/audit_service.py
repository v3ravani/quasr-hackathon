"""Append-only, hash-chained audit logging service and verification CLI."""

import argparse
import hashlib
import json
import sys
import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.logging import request_id_ctx
from app.models.audit import AuditLog

_GENESIS_HASH = "0" * 64


def _canonical_audit_payload(
    *,
    row_id: str,
    seq: int,
    actor_type: str,
    actor_id: str | None,
    organization_type: str | None,
    organization_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str | None,
    outcome: str,
    timestamp_str: str,
) -> str:
    return json.dumps(
        {
            "id": row_id,
            "seq": seq,
            "actor_type": actor_type,
            "actor_id": actor_id,
            "organization_type": organization_type,
            "organization_id": organization_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "outcome": outcome,
            "timestamp": timestamp_str,
        },
        sort_keys=True,
        separators=(",", ":"),
    )


def _compute_row_hash(canonical: str, prev_hash: str) -> str:
    return hashlib.sha256((canonical + prev_hash).encode("utf-8")).hexdigest()


def record_audit_event(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    actor_id: str | None = None,
    actor_type: str = "user",
    organization_type: str | None = None,
    organization_id: str | None = None,
    previous_value: dict[str, object] | None = None,
    new_value: dict[str, object] | None = None,
    outcome: str = "success",
) -> AuditLog:
    """Append an immutable, hash-chained audit log entry with request correlation ID."""
    # Flush pending audit rows in the same transaction so seq/prev_hash stay strictly monotonic.
    db.flush()
    stmt = select(AuditLog).order_by(AuditLog.seq.desc())
    if organization_id is None:
        stmt = stmt.where(AuditLog.organization_id.is_(None))
    else:
        stmt = stmt.where(AuditLog.organization_id == organization_id)
    prev = db.scalar(stmt.limit(1))

    seq = (prev.seq + 1) if prev is not None else 1
    prev_hash = prev.hash if prev is not None and prev.hash else _GENESIS_HASH
    row_id = str(uuid.uuid4())
    now = datetime.now(UTC)

    canonical = _canonical_audit_payload(
        row_id=row_id,
        seq=seq,
        actor_type=actor_type,
        actor_id=actor_id,
        organization_type=organization_type,
        organization_id=organization_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        outcome=outcome,
        timestamp_str=now.isoformat(),
    )
    row_hash = _compute_row_hash(canonical, prev_hash)

    entry = AuditLog(
        id=row_id,
        seq=seq,
        actor_type=actor_type,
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
        prev_hash=prev_hash,
        hash=row_hash,
        timestamp=now,
    )
    db.add(entry)
    return entry


def verify_audit_chain(
    db: Session,
    *,
    organization_id: str | None = None,
) -> dict[str, Any]:
    """Recompute the per-tenant audit hash chain and report the first tamper break."""
    stmt = select(AuditLog).order_by(AuditLog.seq.asc(), AuditLog.timestamp.asc())
    if organization_id is not None:
        stmt = stmt.where(AuditLog.organization_id == organization_id)
    else:
        stmt = stmt.where(AuditLog.organization_id.is_(None))
    rows = list(db.scalars(stmt).all())

    expected_prev = _GENESIS_HASH
    expected_seq = 1
    for row in rows:
        if row.seq != expected_seq or row.prev_hash != expected_prev:
            return {
                "valid": False,
                "checked_count": len(rows),
                "first_broken_seq": row.seq,
                "reason": "Sequence or prev_hash mismatch",
            }
        ts = (
            (row.timestamp.replace(tzinfo=UTC) if row.timestamp.tzinfo is None else row.timestamp.astimezone(UTC)).isoformat()
            if row.timestamp
            else ""
        )
        canonical = _canonical_audit_payload(
            row_id=row.id,
            seq=row.seq,
            actor_type=row.actor_type,
            actor_id=row.actor_id,
            organization_type=row.organization_type,
            organization_id=row.organization_id,
            action=row.action,
            entity_type=row.entity_type,
            entity_id=row.entity_id,
            outcome=row.outcome,
            timestamp_str=ts,
        )
        expected_hash = _compute_row_hash(canonical, expected_prev)
        if row.hash != expected_hash:
            return {
                "valid": False,
                "checked_count": len(rows),
                "first_broken_seq": row.seq,
                "reason": f"Hash mismatch at seq {row.seq}",
            }
        expected_prev = row.hash
        expected_seq += 1

    return {
        "valid": True,
        "checked_count": len(rows),
        "first_broken_seq": None,
        "reason": None,
    }


def _main() -> int:
    parser = argparse.ArgumentParser(description="Verify tamper-evident audit hash chain.")
    parser.add_argument("--college-id", default=None, help="Optional college tenant ID")
    args = parser.parse_args()
    db = SessionLocal()
    try:
        res = verify_audit_chain(db, organization_id=args.college_id)
        print(json.dumps(res, indent=2))
        return 0 if res["valid"] else 1
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(_main())

"""Stage 4.0 governance endpoints: academic verification, audit chain verify, approvals, and jobs."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.governance import ApprovalRequest, Job
from app.models.student import AcademicRecord
from app.repositories.tenant_repository import (
    get_scoped_college_entity,
    get_scoped_college_student,
    list_scoped_college_entities,
    require_college_tenant,
)
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event, verify_audit_chain
from app.services.governance_service import decide_approval_request
from app.tasks.worker import run_pending_jobs

router = APIRouter(prefix="/college", tags=["college-governance"])


class AcademicVerifyRequest(BaseModel):
    decision: str = Field(pattern="^(verified|rejected)$")


class ApprovalDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(approved|rejected)$")
    decision_reason: str | None = None


@router.patch(
    "/students/{student_id}/academic-records/{record_id}/verify",
    response_model=SuccessResponse[dict[str, object]],
)
def verify_student_academic_record(
    student_id: str,
    record_id: str,
    payload: AcademicVerifyRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Verify or reject a student-entered academic record (eligibility reads only verified records)."""
    student = get_scoped_college_student(db, ctx, student_id)
    rec = db.scalar(
        select(AcademicRecord).where(
            AcademicRecord.id == record_id,
            AcademicRecord.student_id == student.id,
        )
    )
    if rec is None:
        raise AppException(message="Academic record not found", code="RESOURCE_NOT_FOUND", status_code=404)

    prev_status = rec.verification_status
    rec.verification_status = payload.decision
    rec.verified_by = ctx.user.id
    rec.verified_at = datetime.now(UTC)

    record_audit_event(
        db,
        action=f"college.academic_record.{payload.decision}",
        entity_type="academic_record",
        entity_id=rec.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=student.college_id,
        previous_value={"verification_status": prev_status},
        new_value={"verification_status": rec.verification_status},
    )
    db.commit()
    db.refresh(rec)
    return SuccessResponse(
        message=f"Academic record {payload.decision}",
        data={
            "id": rec.id,
            "student_id": rec.student_id,
            "verification_status": rec.verification_status,
            "verified_by": rec.verified_by,
            "verified_at": rec.verified_at,
        },
    )


@router.get("/audit/verify", response_model=SuccessResponse[dict[str, object]])
def verify_college_audit_chain(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:audit:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Recompute and verify the tamper-evident SHA-256 audit chain for this college tenant."""
    college_id, _, _ = require_college_tenant(ctx)
    result = verify_audit_chain(db, organization_id=college_id)
    return SuccessResponse(message="Audit chain verification completed", data=result)


@router.get("/approvals", response_model=SuccessResponse[list[dict[str, object]]])
def list_approval_requests(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
    status: str | None = Query(default=None),
) -> SuccessResponse[list[dict[str, object]]]:
    """List human-in-the-loop approval requests scoped to the caller's college."""
    rows = list_scoped_college_entities(db, ctx, ApprovalRequest)
    if status:
        rows = [r for r in rows if r.status == status]
    return SuccessResponse(
        message="Approval requests retrieved",
        data=[
            {
                "id": r.id,
                "action_type": r.action_type,
                "subject_type": r.subject_type,
                "subject_id": r.subject_id,
                "payload_json": r.payload_json,
                "payload_hash": r.payload_hash,
                "evidence_refs": r.evidence_refs,
                "status": r.status,
                "decision_reason": r.decision_reason,
                "created_at": r.created_at,
                "decided_at": r.decided_at,
            }
            for r in rows
        ],
    )


@router.post("/approvals/{approval_id}/decide", response_model=SuccessResponse[dict[str, object]])
def decide_approval(
    approval_id: str,
    payload: ApprovalDecisionRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Approve or reject a candidacy-affecting approval request."""
    req = decide_approval_request(
        db,
        approval_id=approval_id,
        ctx=ctx,
        decision=payload.decision,
        decision_reason=payload.decision_reason,
    )
    return SuccessResponse(
        message=f"Approval request {req.status}",
        data={
            "id": req.id,
            "action_type": req.action_type,
            "status": req.status,
            "payload_hash": req.payload_hash,
            "decided_at": req.decided_at,
        },
    )


@router.get("/jobs/{job_id}", response_model=SuccessResponse[dict[str, object]])
def get_job_status(
    job_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return status of a background job scoped to the caller's college."""
    job = get_scoped_college_entity(db, ctx, Job, job_id, label="Job")
    return SuccessResponse(
        message="Job status retrieved",
        data={
            "id": job.id,
            "job_type": job.job_type,
            "status": job.status,
            "attempts": job.attempts,
            "result_json": job.result_json,
            "error": job.error,
        },
    )


@router.post("/jobs/run", response_model=SuccessResponse[dict[str, object]])
def trigger_pending_jobs(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Execute due background jobs immediately (used by ops/tests)."""
    require_college_tenant(ctx)
    processed = run_pending_jobs(db)
    return SuccessResponse(
        message="Job worker tick completed",
        data={"processed_count": len(processed), "job_ids": [j.id for j in processed]},
    )

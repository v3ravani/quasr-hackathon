"""Stage 4.1-4.3 API routes: staged CSV import, mentor assignment, blueprints, and versioned eligibility."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.stage4_core import DriveBlueprint, EligibilityRuleVersion
from app.repositories.tenant_repository import (
    get_scoped_college_entity,
    get_scoped_college_student,
    require_college_tenant,
)
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event
from app.services.governance_service import apply_action
from app.services.stage4_core_service import (
    IMPORT_CSV_TEMPLATE,
    confirm_student_csv_import,
    create_eligibility_rule_version,
    decide_eligibility_appeal_with_override,
    evaluate_and_store_eligibility,
    stage_student_csv_import,
)

router = APIRouter(prefix="/college", tags=["college-stage4-core"])


class CsvStageRequest(BaseModel):
    csv_text: str = Field(min_length=5)


class MentorAssignRequest(BaseModel):
    mentor_id: str


class BlueprintCreateRequest(BaseModel):
    name: str
    aptitude_count: int = Field(default=30, ge=1)
    coding_count: int = Field(default=2, ge=1)
    interview_count: int = Field(default=5, ge=1)


class RuleVersionCreateRequest(BaseModel):
    rules_json: dict[str, object]


class AppealOverrideRequest(BaseModel):
    decision: str = Field(pattern="^(approved|rejected)$")
    reason: str = Field(min_length=3)


@router.get("/students/import-template")
def download_import_template(
    _ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:read"))],
) -> Response:
    """Download the canonical CSV header template for bulk student import."""
    return Response(
        content=IMPORT_CSV_TEMPLATE,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=student_import_template.csv"},
    )


@router.post("/students/import/stage", response_model=SuccessResponse[dict[str, object]])
def stage_csv_import(
    payload: CsvStageRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Validate CSV into staging rows and return a dry-run report."""
    college_id, _, _ = require_college_tenant(ctx)
    res = stage_student_csv_import(
        db,
        college_id=college_id,
        actor_id=ctx.user.id,
        csv_text=payload.csv_text,
    )
    return SuccessResponse(message="CSV import staged for review", data=res)


@router.post("/students/import/{batch_id}/confirm", response_model=SuccessResponse[dict[str, object]])
def confirm_csv_import(
    batch_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Enqueue background job to apply a staged import batch idempotently."""
    college_id, _, _ = require_college_tenant(ctx)
    res = confirm_student_csv_import(
        db,
        college_id=college_id,
        actor_id=ctx.user.id,
        batch_id=batch_id,
    )
    return SuccessResponse(message="CSV import job queued", data=res)


@router.post("/students/{student_id}/assign-mentor", response_model=SuccessResponse[dict[str, object]])
def assign_mentor(
    student_id: str,
    payload: MentorAssignRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Assign a faculty mentor to a student (approval-gated via `mentor_assignment`)."""
    student = get_scoped_college_student(db, ctx, student_id)
    apply_action(
        db,
        college_id=student.college_id,
        action_type="mentor_assignment",
        subject_type="student_profile",
        subject_id=student.id,
        payload={"student_id": student.id, "mentor_id": payload.mentor_id},
        actor_id=ctx.user.id,
    )
    student.mentor_id = payload.mentor_id
    record_audit_event(
        db,
        action="college.student.mentor_assigned",
        entity_type="student_profile",
        entity_id=student.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=student.college_id,
        new_value={"mentor_id": payload.mentor_id},
    )
    db.commit()
    return SuccessResponse(
        message="Mentor assigned",
        data={"student_id": student.id, "mentor_id": student.mentor_id},
    )


@router.post("/mock-drives/blueprints", response_model=SuccessResponse[dict[str, object]])
def create_blueprint(
    payload: BlueprintCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Create a mock-drive blueprint defining seeded per-student quotas."""
    college_id, _, _ = require_college_tenant(ctx)
    bp = DriveBlueprint(
        college_id=college_id,
        name=payload.name,
        aptitude_count=payload.aptitude_count,
        coding_count=payload.coding_count,
        interview_count=payload.interview_count,
        status="approved",
    )
    db.add(bp)
    db.commit()
    db.refresh(bp)
    return SuccessResponse(
        message="Blueprint created",
        data={"id": bp.id, "name": bp.name, "status": bp.status},
    )


@router.post("/drives/{drive_id}/rule-versions", response_model=SuccessResponse[dict[str, object]])
def create_rule_version(
    drive_id: str,
    payload: RuleVersionCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Create an immutable versioned eligibility rule DSL snapshot for a drive."""
    college_id, _, _ = require_college_tenant(ctx)
    ver = create_eligibility_rule_version(
        db,
        college_id=college_id,
        drive_id=drive_id,
        rules_json=payload.rules_json,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(
        message="Eligibility rule version created",
        data={"id": ver.id, "version_no": ver.version_no, "content_hash": ver.content_hash},
    )


@router.post(
    "/drives/{drive_id}/rule-versions/{version_id}/evaluate",
    response_model=SuccessResponse[dict[str, object]],
)
def evaluate_rule_version(
    drive_id: str,
    version_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
    publish: bool = False,
) -> SuccessResponse[dict[str, object]]:
    """Evaluate cohort against an immutable rule version (draft or approval-gated publish)."""
    college_id, _, _ = require_college_tenant(ctx)
    ver = get_scoped_college_entity(db, ctx, EligibilityRuleVersion, version_id, label="Rule version")
    rows = evaluate_and_store_eligibility(
        db,
        college_id=college_id,
        drive_id=drive_id,
        rule_version=ver,
        publish_now=publish,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(
        message="Eligibility evaluation completed",
        data={"evaluated_count": len(rows), "status": "published" if publish else "draft"},
    )


@router.post("/appeals/{appeal_id}/override", response_model=SuccessResponse[dict[str, object]])
def review_appeal_override(
    appeal_id: str,
    payload: AppealOverrideRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Review an eligibility appeal through approval gate and append override row."""
    college_id, _, _ = require_college_tenant(ctx)
    appeal = decide_eligibility_appeal_with_override(
        db,
        college_id=college_id,
        appeal_id=appeal_id,
        decision=payload.decision,
        reason=payload.reason,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(
        message="Appeal decision recorded",
        data={"id": appeal.id, "review_status": appeal.review_status},
    )

"""Stage 4.4-4.12 API endpoints: drive state, JD profiling, risk suggestions, proposals, outcomes, fairness."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.stage4_ops import StudentOutcome
from app.repositories.tenant_repository import require_college_tenant
from app.schemas.common import SuccessResponse
from app.services.stage4_ops_service import (
    compute_fairness_impact_ratios,
    compute_placement_rate,
    confirm_allocation_proposal,
    confirm_risk_suggestion,
    dispatch_bulk_campaign_jobs,
    generate_risk_suggestions,
    ingest_jd_and_profile_gaps,
    parse_inbound_email_to_proposal,
    record_offer_with_approval,
    schedule_calendar_event_checked,
    search_authorized_candidates,
    transition_drive_status,
)

router = APIRouter(prefix="/college", tags=["college-stage4-ops"])


class DriveTransitionRequest(BaseModel):
    status: str


class CheckedCalendarRequest(BaseModel):
    title: str
    event_type: str
    starts_at: datetime
    ends_at: datetime
    venue: str | None = None
    drive_id: str | None = None
    override_reason: str | None = None


class OfferRecordRequest(BaseModel):
    application_id: str
    company_name: str
    role: str
    ctc: float


class JdIngestRequest(BaseModel):
    company_name: str
    role_title: str
    raw_text: str
    min_sample_size: int = 30


class InboundEmailRequest(BaseModel):
    sender_email: str
    subject: str
    body_text: str


class OutcomeCreateRequest(BaseModel):
    student_id: str
    outcome_type: str
    organisation: str | None = None
    role: str | None = None
    ctc: float | None = None


class FairnessCheckRequest(BaseModel):
    stage: str
    group_dimension: str
    groups: list[dict[str, object]]


@router.patch("/drives/{drive_id}/transition", response_model=SuccessResponse[dict[str, object]])
def api_transition_drive(
    drive_id: str,
    payload: DriveTransitionRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    d = transition_drive_status(
        db, college_id=college_id, drive_id=drive_id, target_status=payload.status, actor_id=ctx.user.id
    )
    return SuccessResponse(message="Drive status updated", data={"id": d.id, "status": d.status})


@router.post("/calendar/checked", response_model=SuccessResponse[dict[str, object]])
def api_schedule_checked(
    payload: CheckedCalendarRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    ev = schedule_calendar_event_checked(
        db,
        college_id=college_id,
        title=payload.title,
        event_type=payload.event_type,
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
        venue=payload.venue,
        drive_id=payload.drive_id,
        actor_id=ctx.user.id,
        override_reason=payload.override_reason,
    )
    return SuccessResponse(message="Calendar event scheduled", data={"id": ev.id})


@router.post("/offers", response_model=SuccessResponse[dict[str, object]])
def api_record_offer(
    payload: OfferRecordRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    off = record_offer_with_approval(
        db,
        college_id=college_id,
        application_id=payload.application_id,
        company_name=payload.company_name,
        role=payload.role,
        ctc=payload.ctc,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Offer recorded", data={"id": off.id, "status": off.status})


@router.get("/metrics/placement-rate", response_model=SuccessResponse[dict[str, object]])
def api_placement_rate(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="Placement rate computed",
        data=compute_placement_rate(db, college_id=college_id),
    )


@router.post("/intelligence/jds", response_model=SuccessResponse[dict[str, object]])
def api_ingest_jd(
    payload: JdIngestRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = ingest_jd_and_profile_gaps(
        db,
        college_id=college_id,
        actor_id=ctx.user.id,
        company_name=payload.company_name,
        role_title=payload.role_title,
        raw_text=payload.raw_text,
        min_sample_size=payload.min_sample_size,
    )
    return SuccessResponse(message="JD ingested and profiled", data=res)


@router.post("/predictions/run", response_model=SuccessResponse[dict[str, object]])
def api_run_predictions(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:ai:review"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = generate_risk_suggestions(db, college_id=college_id, actor_id=ctx.user.id)
    return SuccessResponse(message="Prediction run completed", data=res)


@router.post("/predictions/suggestions/{suggestion_id}/confirm", response_model=SuccessResponse[dict[str, object]])
def api_confirm_suggestion(
    suggestion_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:ai:review"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    sug = confirm_risk_suggestion(
        db, college_id=college_id, suggestion_id=suggestion_id, actor_id=ctx.user.id
    )
    return SuccessResponse(
        message="Suggestion confirmed",
        data={"id": sug.id, "status": sug.status, "support_flag_text": sug.support_flag_text},
    )


@router.post("/outreach/campaigns/{campaign_id}/dispatch", response_model=SuccessResponse[dict[str, object]])
def api_dispatch_campaign(
    campaign_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:outreach:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = dispatch_bulk_campaign_jobs(
        db, college_id=college_id, campaign_id=campaign_id, actor_id=ctx.user.id
    )
    return SuccessResponse(message="Bulk outreach jobs queued", data=res)


@router.post("/drives/inbound-email", response_model=SuccessResponse[dict[str, object]])
def api_inbound_email_proposal(
    payload: InboundEmailRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    prop = parse_inbound_email_to_proposal(
        db,
        college_id=college_id,
        sender_email=payload.sender_email,
        subject=payload.subject,
        body_text=payload.body_text,
    )
    return SuccessResponse(
        message="Drive allocation proposal created",
        data={"id": prop.id, "status": prop.status, "proposed_slots": prop.proposed_slots_json},
    )


@router.post("/drives/proposals/{proposal_id}/confirm", response_model=SuccessResponse[dict[str, object]])
def api_confirm_proposal(
    proposal_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    drive = confirm_allocation_proposal(
        db, college_id=college_id, proposal_id=proposal_id, actor_id=ctx.user.id
    )
    return SuccessResponse(message="Proposal confirmed and drive scheduled", data={"drive_id": drive.id})


@router.get("/recruiter-grants/{grant_id}/search", response_model=SuccessResponse[list[dict[str, object]]])
def api_search_grant_candidates(
    grant_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
    skill: str | None = Query(default=None),
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = search_authorized_candidates(
        db, college_id=college_id, grant_id=grant_id, actor_id=ctx.user.id, required_skill=skill
    )
    return SuccessResponse(message="Authorized candidates retrieved", data=rows)


@router.post("/outcomes", response_model=SuccessResponse[dict[str, object]])
def api_record_outcome(
    payload: OutcomeCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    row = StudentOutcome(
        college_id=college_id,
        student_id=payload.student_id,
        outcome_type=payload.outcome_type,
        organisation=payload.organisation,
        role=payload.role,
        ctc=payload.ctc,
        verified_by=ctx.user.id,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return SuccessResponse(
        message="Student outcome recorded (prepared for officer verification)",
        data={"id": row.id, "outcome_type": row.outcome_type},
    )


@router.post("/fairness/check", response_model=SuccessResponse[list[dict[str, object]]])
def api_fairness_check(
    payload: FairnessCheckRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:fairness:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = compute_fairness_impact_ratios(
        db,
        college_id=college_id,
        stage=payload.stage,
        group_dimension=payload.group_dimension,
        groups=payload.groups,
    )
    return SuccessResponse(message="Fairness impact ratios computed", data=res)

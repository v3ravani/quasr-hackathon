"""Stage 6 Recruitment Integration API endpoints."""

from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.repositories.tenant_repository import (
    require_college_tenant,
    require_company_tenant,
    require_student_profile,
)
from app.schemas.common import SuccessResponse
from app.services.stage6_recruitment_service import (
    apply_to_drive,
    create_drive_round,
    create_offer,
    list_college_applications,
    list_college_offers,
    list_company_applications,
    list_company_offers,
    list_student_applications,
    record_interview_decision,
    schedule_interview,
    student_respond_offer,
    submit_shortlist_to_drive,
    tpo_approve_offer,
    tpo_review_application,
)

router = APIRouter(prefix="/recruitment", tags=["Stage 6 Recruitment"])


class TpoReviewRequest(BaseModel):
    decision: str = Field(pattern="^(approve|hold)$")
    notes: str | None = Field(default=None, max_length=1000)


class DriveRoundRequest(BaseModel):
    round_no: int = Field(ge=1, le=20)
    title: str = Field(min_length=2, max_length=160)
    round_type: str = Field(default="technical_interview", max_length=32)
    location: str | None = Field(default=None, max_length=200)


class ShortlistSubmitRequest(BaseModel):
    drive_id: str


class ScheduleInterviewRequest(BaseModel):
    interviewer_name: str = Field(min_length=2, max_length=160)
    scheduled_at: datetime
    meeting_link: str | None = Field(default=None, max_length=300)
    round_id: str | None = None


class InterviewDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(selected|rejected|next_round)$")
    feedback_summary: str | None = Field(default=None, max_length=2000)


class OfferCreateRequest(BaseModel):
    role_title: str = Field(min_length=2, max_length=200)
    ctc_lpa: float | None = Field(default=None, ge=0, le=500)
    joining_date: str | None = Field(default=None, max_length=32)


class OfferApproveRequest(BaseModel):
    approve: bool = True


class OfferRespondRequest(BaseModel):
    response: str = Field(pattern="^(accepted|declined|joined)$")


@router.post("/drives/{drive_id}/apply")
def student_apply_endpoint(
    drive_id: str,
    context: AuthenticatedContext = Depends(require_permissions("student:profile:write")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    student = require_student_profile(db, context)
    data = apply_to_drive(db, student=student, user_id=context.user.id, drive_id=drive_id)
    return SuccessResponse(message="Application submitted", data=data)


@router.get("/student/applications")
def student_applications_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("student:profile:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    student = require_student_profile(db, context)
    return SuccessResponse(
        message="Student applications",
        data=list_student_applications(db, student_id=student.id),
    )


@router.post("/offers/{offer_id}/respond")
def student_offer_respond_endpoint(
    offer_id: str,
    payload: OfferRespondRequest,
    context: AuthenticatedContext = Depends(require_permissions("student:profile:write")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    student = require_student_profile(db, context)
    data = student_respond_offer(
        db,
        student_id=student.id,
        user_id=context.user.id,
        offer_id=offer_id,
        response=payload.response,
    )
    return SuccessResponse(message="Offer response recorded", data=data)


@router.get("/college/applications")
def college_applications_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("college:drives:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    return SuccessResponse(
        message="College applications",
        data=list_college_applications(db, college_id=college_id),
    )


@router.post("/applications/{app_id}/tpo-review")
def college_tpo_review_endpoint(
    app_id: str,
    payload: TpoReviewRequest,
    context: AuthenticatedContext = Depends(require_permissions("college:drives:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    data = tpo_review_application(
        db,
        college_id=college_id,
        actor_id=context.user.id,
        app_id=app_id,
        decision=payload.decision,
        notes=payload.notes,
    )
    return SuccessResponse(message="Application reviewed", data=data)


@router.post("/drives/{drive_id}/rounds")
def create_drive_round_endpoint(
    drive_id: str,
    payload: DriveRoundRequest,
    context: AuthenticatedContext = Depends(require_permissions("college:drives:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    data = create_drive_round(
        db,
        college_id=college_id,
        actor_id=context.user.id,
        drive_id=drive_id,
        round_no=payload.round_no,
        title=payload.title,
        round_type=payload.round_type,
        location=payload.location,
    )
    return SuccessResponse(message="Drive round created", data=data)


@router.get("/college/offers")
def college_offers_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("college:drives:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    return SuccessResponse(
        message="College offers",
        data=list_college_offers(db, college_id=college_id),
    )


@router.post("/offers/{offer_id}/approve")
def college_approve_offer_endpoint(
    offer_id: str,
    payload: OfferApproveRequest,
    context: AuthenticatedContext = Depends(require_permissions("college:drives:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    data = tpo_approve_offer(
        db,
        college_id=college_id,
        actor_id=context.user.id,
        offer_id=offer_id,
        approve=payload.approve,
    )
    return SuccessResponse(message="Offer approval recorded", data=data)


@router.get("/company/applications")
def company_applications_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("company:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    return SuccessResponse(
        message="Company recruitment applications",
        data=list_company_applications(db, company_id=company_id),
    )


@router.post("/company/shortlists/{shortlist_id}/submit")
def company_submit_shortlist_endpoint(
    shortlist_id: str,
    payload: ShortlistSubmitRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:shortlists:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    data = submit_shortlist_to_drive(
        db,
        company_id=company_id,
        actor_id=context.user.id,
        shortlist_id=shortlist_id,
        drive_id=payload.drive_id,
    )
    return SuccessResponse(message="Shortlist submitted to drive", data=data)


@router.post("/applications/{app_id}/interviews")
def company_schedule_interview_endpoint(
    app_id: str,
    payload: ScheduleInterviewRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:shortlists:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    data = schedule_interview(
        db,
        company_id=company_id,
        actor_id=context.user.id,
        app_id=app_id,
        interviewer_name=payload.interviewer_name,
        scheduled_at=payload.scheduled_at,
        meeting_link=payload.meeting_link,
        round_id=payload.round_id,
    )
    return SuccessResponse(message="Interview scheduled", data=data)


@router.post("/interviews/{slot_id}/decision")
def company_interview_decision_endpoint(
    slot_id: str,
    payload: InterviewDecisionRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:shortlists:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    data = record_interview_decision(
        db,
        company_id=company_id,
        actor_id=context.user.id,
        slot_id=slot_id,
        decision=payload.decision,
        feedback_summary=payload.feedback_summary,
    )
    return SuccessResponse(message="Interview decision recorded", data=data)


@router.post("/applications/{app_id}/offers")
def company_create_offer_endpoint(
    app_id: str,
    payload: OfferCreateRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:shortlists:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    data = create_offer(
        db,
        company_id=company_id,
        actor_id=context.user.id,
        app_id=app_id,
        role_title=payload.role_title,
        ctc_lpa=payload.ctc_lpa,
        joining_date=payload.joining_date,
    )
    return SuccessResponse(message="Offer proposed for TPO approval", data=data)


@router.get("/company/offers")
def company_offers_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("company:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    return SuccessResponse(
        message="Company offers",
        data=list_company_offers(db, company_id=company_id),
    )

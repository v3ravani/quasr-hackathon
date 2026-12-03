"""Tenant-scoped College API endpoints for Stage 2 RBAC and isolation verification."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.rbac import normalize_role_name
from app.core.security import generate_opaque_token, hash_password, hash_token, normalize_email
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.auth import User, UserRole
from app.models.college_ops import (
    CalendarEvent,
    CandidateAccess,
    CohortIntervention,
    EmailTemplate,
    OutreachCampaign,
    PlacementPrediction,
    Recommendation,
    ReportSnapshot,
)
from app.models.learning import AssessmentQuestion
from app.models.placement import DriveEligibilityRule, EligibilityAppeal, JobOpening, PlacementDrive
from app.repositories.tenant_repository import (
    get_scoped_college,
    get_scoped_college_student,
    list_scoped_college_staff,
    list_scoped_college_students,
    require_college_tenant,
)
from app.schemas.auth import StaffInviteRequest, StaffUpdateRequest, StudentUpdateByCollegeRequest
from app.schemas.college import (
    AiReviewDecisionRequest,
    AppealReviewRequest,
    BatchCreateRequest,
    CalendarEventCreateRequest,
    DepartmentCreateRequest,
    DriveCreateRequest,
    DriveRulePreviewOrPublishRequest,
    EmailTemplateCreateRequest,
    IntelligenceTriggerRequest,
    InterventionCreateRequest,
    OutreachCampaignSendRequest,
    ProgramCreateRequest,
    QuestionApproveRequest,
    QuestionGenerateRequest,
    RecruiterAccessGrantRequest,
    StudentCsvImportRequest,
)
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role
from app.services.college_ai_service import (
    generate_interview_questions_agent,
    review_ai_recommendation,
    run_industry_skill_gap_agent,
    run_placement_prediction_agent,
)
from app.services.college_service import (
    compute_college_analytics_overview,
    compute_fairness_report,
    compute_intervention_impact,
    compute_skill_distribution,
    create_batch,
    create_calendar_event,
    create_department,
    create_intervention,
    create_program,
    evaluate_drive_cohort,
    export_report_bytes,
    grant_recruiter_access,
    import_students_csv,
    list_batches,
    list_departments,
    list_programs,
    preview_or_publish_drive_rules,
    review_drive_appeal,
    revoke_recruiter_access,
    send_outreach_campaign,
)

router = APIRouter(prefix="/college", tags=["college"])


@router.get("/profile", response_model=SuccessResponse[dict[str, object]])
def get_college_profile(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return the authenticated college user's own institution profile."""
    college = get_scoped_college(db, ctx)
    return SuccessResponse(
        message="College profile retrieved",
        data={
            "id": college.id,
            "name": college.name,
            "code": college.code,
            "email": college.email,
            "status": college.status,
        },
    )


@router.get("/students", response_model=SuccessResponse[list[dict[str, object]]])
def list_students(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """List students belonging strictly to the authenticated college and staff scope."""
    students = list_scoped_college_students(db, ctx)
    return SuccessResponse(
        message="Students retrieved",
        data=[
            {
                "id": s.id,
                "user_id": s.user_id,
                "college_id": s.college_id,
                "department_id": s.department_id,
                "batch_id": s.batch_id,
                "student_number": s.student_number,
                "location": s.location,
            }
            for s in students
        ],
    )


@router.get("/students/{student_id}", response_model=SuccessResponse[dict[str, object]])
def get_student(
    student_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Retrieve a single student profile if within the caller's college and dept/batch scope."""
    s = get_scoped_college_student(db, ctx, student_id)
    return SuccessResponse(
        message="Student retrieved",
        data={
            "id": s.id,
            "user_id": s.user_id,
            "college_id": s.college_id,
            "department_id": s.department_id,
            "batch_id": s.batch_id,
            "student_number": s.student_number,
            "location": s.location,
        },
    )


@router.patch("/students/{student_id}", response_model=SuccessResponse[dict[str, object]])
def update_student(
    student_id: str,
    payload: StudentUpdateByCollegeRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update permitted student fields within the caller's college tenant."""
    s = get_scoped_college_student(db, ctx, student_id)
    if payload.department_id is not None:
        s.department_id = payload.department_id
    if payload.batch_id is not None:
        s.batch_id = payload.batch_id
    if payload.location is not None:
        s.location = payload.location

    record_audit_event(
        db,
        action="college.student.update",
        entity_type="student_profile",
        entity_id=s.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=s.college_id,
    )
    db.commit()
    db.refresh(s)
    return SuccessResponse(
        message="Student updated",
        data={"id": s.id, "college_id": s.college_id, "location": s.location},
    )


@router.get("/staff", response_model=SuccessResponse[list[dict[str, object]]])
def list_staff(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:staff:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """List staff role assignments within the authenticated college."""
    rows = list_scoped_college_staff(db, ctx)
    return SuccessResponse(
        message="College staff retrieved",
        data=[
            {
                "id": ur.id,
                "user_id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": ur.role.name,
                "department_id": ur.department_id,
                "batch_id": ur.batch_id,
                "status": ur.status,
            }
            for ur, u in rows
        ],
    )


@router.post("/staff/invite", response_model=SuccessResponse[dict[str, object]], status_code=201)
def invite_staff(
    payload: StaffInviteRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:staff:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Invite or assign a staff member scoped to the caller's college tenant."""
    college_id, _, _ = require_college_tenant(ctx)
    role = get_or_create_role(db, payload.role)
    if not role.name.startswith("college_") and role.name not in {
        "tpo",
        "placement_coordinator",
        "faculty",
    }:
        raise AppException(
            message="Role is not a valid college staff role",
            code="VALIDATION_ERROR",
            status_code=422,
        )

    norm_email = normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == norm_email))
    if user is None:
        # Invited user starts with an unusable random password hash until onboarding completes.
        user = User(
            email=norm_email,
            password_hash=hash_password(generate_opaque_token()),
            full_name=payload.full_name.strip(),
            account_status="pending_verification",
            email_verified=False,
        )
        db.add(user)
        db.flush()

    assignment = UserRole(
        user_id=user.id,
        role_id=role.id,
        college_id=college_id,
        department_id=payload.department_id,
        batch_id=payload.batch_id,
        status="invited",
        invited_by=ctx.user.id,
    )
    db.add(assignment)
    db.flush()

    record_audit_event(
        db,
        action="college.staff.invite",
        entity_type="user_role",
        entity_id=assignment.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=college_id,
        new_value={
            "role": role.name,
            "department_id": payload.department_id,
            "batch_id": payload.batch_id,
            "invite_token_ref": hash_token(assignment.id)[:12],
        },
    )
    db.commit()
    return SuccessResponse(
        message="Staff invitation created",
        data={
            "id": assignment.id,
            "user_id": user.id,
            "college_id": college_id,
            "role": role.name,
            "status": assignment.status,
        },
    )


@router.patch("/staff/{assignment_id}", response_model=SuccessResponse[dict[str, object]])
def update_staff(
    assignment_id: str,
    payload: StaffUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:staff:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update a college staff assignment strictly within the caller's college."""
    college_id, _, _ = require_college_tenant(ctx)
    assignment = db.scalar(
        select(UserRole).where(UserRole.id == assignment_id, UserRole.college_id == college_id)
    )
    if assignment is None:
        raise AppException(
            message="Staff assignment not found",
            code="RESOURCE_NOT_FOUND",
            status_code=404,
        )

    if payload.role is not None:
        role = get_or_create_role(db, normalize_role_name(payload.role))
        assignment.role_id = role.id
    if payload.department_id is not None:
        assignment.department_id = payload.department_id
    if payload.batch_id is not None:
        assignment.batch_id = payload.batch_id
    if payload.status is not None:
        assignment.status = payload.status

    record_audit_event(
        db,
        action="college.staff.update",
        entity_type="user_role",
        entity_id=assignment.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=college_id,
        new_value={"status": assignment.status},
    )
    db.commit()
    return SuccessResponse(
        message="Staff assignment updated",
        data={"id": assignment.id, "college_id": college_id, "status": assignment.status},
    )


# ---------------------------------------------------------------------------
# Stage 4: Institution Structure & Bulk Student Import
# ---------------------------------------------------------------------------


@router.get("/departments", response_model=SuccessResponse[list[dict[str, object]]])
def get_departments(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list_departments(db, college_id)
    return SuccessResponse(
        message="Departments retrieved",
        data=[{"id": d.id, "name": d.name, "code": d.code} for d in rows],
    )


@router.post("/departments", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_department(
    payload: DepartmentCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    dept = create_department(
        db, college_id=college_id, name=payload.name, code=payload.code, actor_id=ctx.user.id
    )
    return SuccessResponse(
        message="Department created", data={"id": dept.id, "name": dept.name, "code": dept.code}
    )


@router.get("/programs", response_model=SuccessResponse[list[dict[str, object]]])
def get_programs(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list_programs(db, college_id)
    return SuccessResponse(
        message="Programs retrieved",
        data=[
            {"id": p.id, "department_id": p.department_id, "name": p.name, "degree_type": p.degree_type}
            for p in rows
        ],
    )


@router.post("/programs", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_program(
    payload: ProgramCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    prog = create_program(
        db,
        college_id=college_id,
        department_id=payload.department_id,
        name=payload.name,
        degree_type=payload.degree_type,
        duration_years=payload.duration_years,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Program created", data={"id": prog.id, "name": prog.name})


@router.get("/batches", response_model=SuccessResponse[list[dict[str, object]]])
def get_batches(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list_batches(db, college_id)
    return SuccessResponse(
        message="Batches retrieved",
        data=[
            {
                "id": b.id,
                "program_id": b.program_id,
                "batch_name": b.batch_name,
                "graduation_year": b.graduation_year,
            }
            for b in rows
        ],
    )


@router.post("/batches", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_batch(
    payload: BatchCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    batch = create_batch(
        db,
        college_id=college_id,
        program_id=payload.program_id,
        admission_year=payload.admission_year,
        graduation_year=payload.graduation_year,
        batch_name=payload.batch_name,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Batch created", data={"id": batch.id, "batch_name": batch.batch_name})


@router.post("/students/import", response_model=SuccessResponse[dict[str, object]], status_code=201)
def import_students(
    payload: StudentCsvImportRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = import_students_csv(db, college_id=college_id, csv_text=payload.csv_text, actor_id=ctx.user.id)
    return SuccessResponse(message="Student CSV import completed", data=res)


# ---------------------------------------------------------------------------
# Stage 4: Cohort Analytics, Fairness, Interventions & Reports
# ---------------------------------------------------------------------------


@router.get("/analytics/overview", response_model=SuccessResponse[dict[str, object]])
def get_analytics_overview(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="College analytics overview retrieved",
        data=compute_college_analytics_overview(db, college_id=college_id),
    )


@router.get("/analytics/skills", response_model=SuccessResponse[dict[str, object]])
def get_analytics_skills(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
    department: Annotated[str | None, Query()] = None,
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="Cohort skill distribution retrieved",
        data=compute_skill_distribution(db, college_id=college_id, department_code=department),
    )


@router.get("/analytics/fairness", response_model=SuccessResponse[dict[str, object]])
def get_analytics_fairness(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="Fairness impact-ratio report retrieved",
        data=compute_fairness_report(db, college_id=college_id),
    )


@router.get("/analytics/reports", response_model=SuccessResponse[list[dict[str, object]]])
def list_analytics_reports(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    snaps = list(
        db.scalars(
            select(ReportSnapshot)
            .where(ReportSnapshot.college_id == college_id)
            .order_by(ReportSnapshot.generated_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Report snapshots retrieved",
        data=[
            {
                "id": s.id,
                "report_type": s.report_type,
                "summary_metrics": s.summary_metrics,
                "generated_at": s.generated_at,
            }
            for s in snaps
        ],
    )


@router.get("/analytics/reports/{report_type}/export")
def export_analytics_report(
    report_type: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
    format: Annotated[str, Query()] = "pdf",
) -> Response:
    college = get_scoped_college(db, ctx)
    fmt = "csv" if format.lower() == "csv" else "pdf"
    content, media_type, filename = export_report_bytes(
        db, college=college, report_type=report_type, fmt=fmt, actor_id=ctx.user.id
    )
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/interventions", response_model=SuccessResponse[list[dict[str, object]]])
def get_interventions(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(
        db.scalars(
            select(CohortIntervention)
            .where(CohortIntervention.college_id == college_id)
            .order_by(CohortIntervention.created_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Interventions retrieved",
        data=[
            {
                "id": iv.id,
                "title": iv.title,
                "status": iv.status,
                "baseline_verified_pct": iv.baseline_verified_pct,
                "created_at": iv.created_at,
            }
            for iv in rows
        ],
    )


@router.post("/interventions", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_intervention(
    payload: InterventionCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:students:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    iv = create_intervention(
        db,
        college_id=college_id,
        title=payload.title,
        skill_name=payload.skill_name,
        department_id=payload.department_id,
        batch_id=payload.batch_id,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(
        message="Cohort intervention created",
        data={"id": iv.id, "title": iv.title, "baseline_verified_pct": iv.baseline_verified_pct},
    )


@router.get("/interventions/{intervention_id}/impact", response_model=SuccessResponse[dict[str, object]])
def get_intervention_impact(
    intervention_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="Intervention impact computed",
        data=compute_intervention_impact(db, college_id=college_id, intervention_id=intervention_id),
    )


# ---------------------------------------------------------------------------
# Stage 4: Mock Drive Question Bank & AI Question Approval
# ---------------------------------------------------------------------------


@router.get("/mock-drives/questions", response_model=SuccessResponse[list[dict[str, object]]])
def get_question_bank(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(
        db.scalars(
            select(AssessmentQuestion).where(
                (AssessmentQuestion.college_id == college_id) | (AssessmentQuestion.college_id.is_(None))
            )
        ).all()
    )
    return SuccessResponse(
        message="Question bank retrieved",
        data=[
            {
                "id": q.id,
                "question_type": q.question_type,
                "topic": q.topic,
                "difficulty": q.difficulty,
                "marks": q.marks,
                "review_status": q.review_status,
                "version": q.version,
                "question_data": q.question_data,
            }
            for q in rows
        ],
    )


@router.post("/mock-drives/questions/generate", response_model=SuccessResponse[dict[str, object]], status_code=201)
def generate_questions(
    payload: QuestionGenerateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    out = generate_interview_questions_agent(
        db,
        college_id=college_id,
        actor_id=ctx.user.id,
        target_role=payload.target_role,
        required_skills=payload.required_skills,
        difficulty=payload.difficulty,
        count=payload.count,
    )
    return SuccessResponse(message="AI interview questions generated for officer approval", data=out)


@router.post("/mock-drives/questions/{question_id}/approve", response_model=SuccessResponse[dict[str, object]])
def approve_question(
    question_id: str,
    payload: QuestionApproveRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:ai:review"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    q = db.scalar(
        select(AssessmentQuestion).where(
            AssessmentQuestion.id == question_id,
            AssessmentQuestion.college_id == college_id,
        )
    )
    if q is None:
        raise AppException(message="Question not found", code="RESOURCE_NOT_FOUND", status_code=404)
    q.review_status = "approved" if payload.approved else "rejected"
    record_audit_event(
        db,
        action="college.question.review",
        entity_type="assessment_question",
        entity_id=q.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=college_id,
        new_value={"review_status": q.review_status},
    )
    db.commit()
    return SuccessResponse(
        message="Question review recorded", data={"id": q.id, "review_status": q.review_status}
    )


# ---------------------------------------------------------------------------
# Stage 4: Bulk Company Outreach & Templates
# ---------------------------------------------------------------------------


@router.get("/email-templates", response_model=SuccessResponse[list[dict[str, object]]])
def get_email_templates(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:outreach:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(db.scalars(select(EmailTemplate).where(EmailTemplate.college_id == college_id)).all())
    return SuccessResponse(
        message="Email templates retrieved",
        data=[{"id": t.id, "name": t.name, "subject_template": t.subject_template} for t in rows],
    )


@router.post("/email-templates", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_email_template(
    payload: EmailTemplateCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:outreach:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    tpl = EmailTemplate(
        college_id=college_id,
        name=payload.name,
        subject_template=payload.subject_template,
        body_template=payload.body_template,
        variables=payload.variables,
        created_by=ctx.user.id,
    )
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return SuccessResponse(message="Email template created", data={"id": tpl.id, "name": tpl.name})


@router.get("/company-invitations", response_model=SuccessResponse[list[dict[str, object]]])
def get_outreach_campaigns(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:outreach:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(
        db.scalars(
            select(OutreachCampaign)
            .where(OutreachCampaign.college_id == college_id)
            .order_by(OutreachCampaign.confirmed_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Outreach campaigns retrieved",
        data=[
            {
                "id": c.id,
                "name": c.name,
                "status": c.status,
                "total_recipients": c.total_recipients,
                "sent_count": c.sent_count,
                "confirmed_at": c.confirmed_at,
            }
            for c in rows
        ],
    )


@router.post("/company-invitations", response_model=SuccessResponse[dict[str, object]], status_code=201)
def create_outreach_campaign(
    payload: OutreachCampaignSendRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:outreach:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = send_outreach_campaign(
        db,
        college_id=college_id,
        name=payload.name,
        template_id=payload.template_id,
        recipient_emails=payload.recipient_emails,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Outreach campaign queued", data=res)


# ---------------------------------------------------------------------------
# Stage 4: Placement Drives, Calendar Clash Detection & Versioned Eligibility
# ---------------------------------------------------------------------------


@router.get("/calendar", response_model=SuccessResponse[list[dict[str, object]]])
def get_calendar_events(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(
        db.scalars(
            select(CalendarEvent)
            .where(CalendarEvent.college_id == college_id)
            .order_by(CalendarEvent.start_at)
        ).all()
    )
    return SuccessResponse(
        message="Calendar events retrieved",
        data=[
            {
                "id": ev.id,
                "title": ev.title,
                "event_type": ev.event_type,
                "start_at": ev.start_at,
                "end_at": ev.end_at,
                "status": ev.status,
                "location_or_room": ev.location_or_room,
            }
            for ev in rows
        ],
    )


@router.post("/calendar", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_calendar_event(
    payload: CalendarEventCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    ev = create_calendar_event(
        db,
        college_id=college_id,
        title=payload.title,
        event_type=payload.event_type,
        start_at=payload.start_at,
        end_at=payload.end_at,
        drive_id=payload.drive_id,
        batch_id=payload.batch_id,
        location_or_room=payload.location_or_room,
        status=payload.status,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Calendar event created", data={"id": ev.id, "status": ev.status})


@router.post("/calendar/{event_id}/approve", response_model=SuccessResponse[dict[str, object]])
def approve_calendar_slot(
    event_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    ev = db.scalar(
        select(CalendarEvent).where(CalendarEvent.id == event_id, CalendarEvent.college_id == college_id)
    )
    if ev is None:
        raise AppException(message="Calendar event not found", code="RESOURCE_NOT_FOUND", status_code=404)
    ev.status = "confirmed"
    ev.approved_by = ctx.user.id
    db.commit()
    return SuccessResponse(message="Calendar slot confirmed", data={"id": ev.id, "status": ev.status})


@router.get("/drives", response_model=SuccessResponse[list[dict[str, object]]])
def get_college_drives(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(
        db.scalars(
            select(PlacementDrive)
            .where(PlacementDrive.college_id == college_id)
            .order_by(PlacementDrive.created_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="College placement drives retrieved",
        data=[
            {
                "id": d.id,
                "title": d.title,
                "status": d.status,
                "drive_date": d.drive_date,
                "application_deadline": d.application_deadline,
            }
            for d in rows
        ],
    )


@router.post("/drives", response_model=SuccessResponse[dict[str, object]], status_code=201)
def create_college_drive(
    payload: DriveCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    drv = PlacementDrive(
        college_id=college_id,
        company_id=payload.company_id,
        job_id=payload.job_id,
        title=payload.title,
        description=payload.description or "",
        drive_date=payload.drive_date,
        application_deadline=payload.application_deadline,
        status="draft",
    )
    db.add(drv)
    db.flush()
    record_audit_event(
        db,
        action="college.drive.create",
        entity_type="placement_drive",
        entity_id=drv.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=college_id,
    )
    db.commit()
    db.refresh(drv)
    return SuccessResponse(message="Placement drive created", data={"id": drv.id, "status": drv.status})


@router.get("/drives/{drive_id}/rules", response_model=SuccessResponse[list[dict[str, object]]])
def get_drive_rules(
    drive_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)
    rules = list(
        db.scalars(
            select(DriveEligibilityRule)
            .where(DriveEligibilityRule.drive_id == drive.id)
            .order_by(DriveEligibilityRule.rule_version.desc())
        ).all()
    )
    return SuccessResponse(
        message="Drive eligibility rule versions retrieved",
        data=[
            {"id": r.id, "rule_version": r.rule_version, "criteria": r.criteria, "updated_at": r.created_at}
            for r in rules
        ],
    )


@router.post("/drives/{drive_id}/rules/preview", response_model=SuccessResponse[dict[str, object]])
def preview_drive_rule_impact(
    drive_id: str,
    payload: DriveRulePreviewOrPublishRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    criteria = payload.model_dump(exclude={"change_summary"}, exclude_none=True)
    res = preview_or_publish_drive_rules(
        db, college_id=college_id, drive_id=drive_id, criteria=criteria, actor_id=ctx.user.id, publish=False
    )
    return SuccessResponse(message="Rule impact preview computed", data=res)


@router.post("/drives/{drive_id}/rules", response_model=SuccessResponse[dict[str, object]], status_code=201)
def publish_drive_rule_version(
    drive_id: str,
    payload: DriveRulePreviewOrPublishRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    criteria = payload.model_dump(exclude={"change_summary"}, exclude_none=True)
    res = preview_or_publish_drive_rules(
        db,
        college_id=college_id,
        drive_id=drive_id,
        criteria=criteria,
        actor_id=ctx.user.id,
        publish=True,
        change_summary=payload.change_summary,
    )
    return SuccessResponse(message="Published immutable eligibility rule version", data=res)


@router.post("/drives/{drive_id}/evaluate", response_model=SuccessResponse[list[dict[str, object]]])
def evaluate_drive_students(
    drive_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    return SuccessResponse(
        message="Cohort eligibility evaluated",
        data=evaluate_drive_cohort(db, college_id=college_id, drive_id=drive_id),
    )


@router.get("/drives/{drive_id}/appeals", response_model=SuccessResponse[list[dict[str, object]]])
def get_drive_appeals(
    drive_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)
    appeals = list(db.scalars(select(EligibilityAppeal).where(EligibilityAppeal.drive_id == drive.id)).all())
    return SuccessResponse(
        message="Drive appeals retrieved",
        data=[
            {
                "id": ap.id,
                "student_id": ap.student_id,
                "appeal_reason": ap.appeal_reason,
                "status": ap.review_status,
            }
            for ap in appeals
        ],
    )


@router.post("/drives/{drive_id}/appeals/{appeal_id}/review", response_model=SuccessResponse[dict[str, object]])
def review_appeal(
    drive_id: str,
    appeal_id: str,
    payload: AppealReviewRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    ap = review_drive_appeal(
        db,
        college_id=college_id,
        drive_id=drive_id,
        appeal_id=appeal_id,
        status=payload.status,
        review_notes=payload.review_notes,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Appeal decision recorded", data={"id": ap.id, "status": ap.review_status})


# ---------------------------------------------------------------------------
# Stage 4: Recruiter Candidate Discovery Access
# ---------------------------------------------------------------------------


@router.get("/recruiter-access", response_model=SuccessResponse[list[dict[str, object]]])
def get_recruiter_access(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    rows = list(db.scalars(select(CandidateAccess).where(CandidateAccess.college_id == college_id)).all())
    return SuccessResponse(
        message="Recruiter access grants retrieved",
        data=[
            {"id": g.id, "company_id": g.company_id, "status": g.status, "created_at": g.created_at}
            for g in rows
        ],
    )


@router.post("/recruiter-access", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_recruiter_access(
    payload: RecruiterAccessGrantRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    g = grant_recruiter_access(
        db,
        college_id=college_id,
        company_id=payload.company_id,
        batch_id=payload.batch_id,
        drive_id=payload.drive_id,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(message="Recruiter access granted", data={"id": g.id, "status": g.status})


@router.delete("/recruiter-access/{grant_id}", response_model=SuccessResponse[dict[str, object]])
def remove_recruiter_access(
    grant_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:drives:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    g = revoke_recruiter_access(db, college_id=college_id, grant_id=grant_id, actor_id=ctx.user.id)
    return SuccessResponse(message="Recruiter access revoked", data={"id": g.id, "status": g.status})


# ---------------------------------------------------------------------------
# Stage 4: Industry Intelligence, Predictive Analytics & AI Approval Queue
# ---------------------------------------------------------------------------


@router.post("/intelligence/skill-gap", response_model=SuccessResponse[dict[str, object]])
def trigger_skill_gap_profiler(
    payload: IntelligenceTriggerRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = run_industry_skill_gap_agent(
        db, college_id=college_id, actor_id=ctx.user.id, window_days=payload.window_days
    )
    return SuccessResponse(message="Industry skill-gap analysis completed", data=res)


@router.post("/intelligence/placement-prediction", response_model=SuccessResponse[dict[str, object]])
def trigger_placement_prediction(
    payload: IntelligenceTriggerRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    res = run_placement_prediction_agent(
        db, college_id=college_id, actor_id=ctx.user.id, horizon_days=payload.horizon_days
    )
    return SuccessResponse(message="Placement prediction run completed", data=res)


@router.get("/intelligence/reports", response_model=SuccessResponse[dict[str, object]])
def get_intelligence_reports(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:analytics:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    overview = compute_college_analytics_overview(db, college_id=college_id)
    preds = list(
        db.scalars(
            select(PlacementPrediction)
            .where(PlacementPrediction.college_id == college_id)
            .order_by(PlacementPrediction.created_at.desc())
        ).all()
    )
    support_queue = [
        {
            "id": p.id,
            "student_number": p.student_id[:8] if p.student_id else "Cohort",
            "factors": p.contributing_factors,
            "confidence": p.confidence_score,
            "review_status": p.review_status,
        }
        for p in preds
        if p.student_id is not None
    ][:10]
    jd_count = len(db.scalars(select(JobOpening).where(JobOpening.status == "published")).all())
    return SuccessResponse(
        message="Intelligence reports retrieved",
        data={
            "jd_count": jd_count,
            "last_collected_at": datetime.now(UTC).isoformat(),
            "emerging_skills": overview["emerging_gaps"],
            "demand_trends": [
                {"label": g["skill"], "demand_pct": g["demand_pct"], "coverage_pct": g["coverage_pct"]}
                for g in overview["emerging_gaps"]
            ],
            "quantile_forecast": [
                {
                    "label": f"+{p.horizon_days}d",
                    "p1": max(0.0, round(p.predicted_rate_or_score - 10, 1)),
                    "p2": p.predicted_rate_or_score,
                    "p3": min(100.0, round(p.predicted_rate_or_score + 10, 1)),
                }
                for p in preds
                if p.student_id is None
            ][:5],
            "support_queue": support_queue,
        },
    )


@router.get("/ai-queue", response_model=SuccessResponse[list[dict[str, object]]])
def get_ai_queue(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    college_id, _, _ = require_college_tenant(ctx)
    recs = list(
        db.scalars(
            select(Recommendation)
            .where(Recommendation.college_id == college_id)
            .order_by(Recommendation.created_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="AI approval queue retrieved",
        data=[
            {
                "id": r.id,
                "title": r.title,
                "recommendation_type": r.recommendation_type,
                "agent_type": r.recommendation_type.replace("_", " ").title(),
                "priority": r.priority,
                "explanation": r.explanation,
                "review_status": r.review_status,
                "created_at": r.created_at,
            }
            for r in recs
        ],
    )


@router.post("/ai-queue/{rec_id}/review", response_model=SuccessResponse[dict[str, object]])
def review_ai_queue_item(
    rec_id: str,
    payload: AiReviewDecisionRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("college:ai:review"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    college_id, _, _ = require_college_tenant(ctx)
    rec = review_ai_recommendation(
        db,
        college_id=college_id,
        rec_id=rec_id,
        decision=payload.decision,
        notes=payload.notes,
        actor_id=ctx.user.id,
    )
    return SuccessResponse(
        message="AI recommendation decision recorded",
        data={"id": rec.id, "review_status": rec.review_status},
    )

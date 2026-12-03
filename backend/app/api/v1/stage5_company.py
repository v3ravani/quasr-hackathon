"""Stage 5 Company Platform API routes (`/api/v1/company/*`)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.base import sanitize_untrusted_text
from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.rbac import normalize_role_name
from app.core.tenancy import AuthenticatedContext, get_current_context, require_permissions
from app.models.audit import AuditLog
from app.models.company import Company, CompanyMember
from app.models.placement import JobOpening
from app.models.stage5_company import CompanyNotification, JobVersion, Shortlist, ShortlistEntry
from app.repositories.tenant_repository import get_scoped_company, require_company_tenant
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event
from app.services.stage5_company_service import (
    accept_company_invitation,
    create_company_invitation,
    discover_candidates_for_job,
    get_candidate_dossier,
    get_company_today,
    list_company_college_relationships,
    publish_job_version,
    register_company_with_admin,
    request_college_access_grant,
    save_draft_job,
    verify_company_by_admin,
)

router = APIRouter(prefix="/company", tags=["company-stage5"])


class CompanyRegisterRequest(BaseModel):
    company_name: str = Field(min_length=2)
    industry: str | None = None
    website: str | None = None
    size_band: str | None = None
    hiring_regions: list[str] = Field(default_factory=list)
    admin_name: str = Field(min_length=2)
    admin_email: str
    password: str = Field(min_length=8)


class CompanyVerifyRequest(BaseModel):
    decision: str = Field(pattern="^(verified|rejected)$")
    reason: str | None = None


class CompanyProfileUpdateRequest(BaseModel):
    name: str | None = None
    industry: str | None = None
    website: str | None = None
    description: str | None = None
    headquarters: str | None = None
    size_band: str | None = None
    hiring_regions: list[str] | None = None


class InviteTokenCreateRequest(BaseModel):
    email: str
    role: str = "recruiter"


class InviteAcceptRequest(BaseModel):
    token: str
    full_name: str = Field(min_length=2)
    password: str = Field(min_length=8)


class JobSaveRequest(BaseModel):
    job_id: str | None = None
    title: str = Field(min_length=2)
    description: str = Field(min_length=5)
    employment_type: str = "full_time"
    location: str = "Hybrid"
    salary_min: float | None = None
    salary_max: float | None = None
    min_cgpa: float | None = None
    max_active_backlogs: int | None = None
    allowed_branches: list[str] = Field(default_factory=list)
    batch_year: int | None = None
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    college_ids: list[str] = Field(default_factory=list)


class CollegeAccessRequestPayload(BaseModel):
    note: str | None = None


class ShortlistCreateRequest(BaseModel):
    job_id: str
    name: str = Field(min_length=2)


class ShortlistAddEntryRequest(BaseModel):
    student_id: str
    note: str | None = None


class ShortlistUpdateNoteRequest(BaseModel):
    note: str


@router.post("/register", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_register_company(
    payload: CompanyRegisterRequest,
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    res = register_company_with_admin(db, **payload.model_dump())
    return SuccessResponse(message="Company registered; verification pending", data=res)


@router.post("/admin/{company_id}/verify", response_model=SuccessResponse[dict[str, object]])
def api_verify_company(
    company_id: str,
    payload: CompanyVerifyRequest,
    ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Platform-admin verification action (`verified` or `rejected`)."""
    if not {"college_admin", "university_admin", "tpo"}.intersection(ctx.role_names):
        raise AppException(message="Admin role required to verify companies", code="PERMISSION_DENIED", status_code=403)
    comp = verify_company_by_admin(
        db,
        company_id=company_id,
        decision=payload.decision,
        reason=payload.reason,
        reviewer_id=ctx.user.id,
    )
    return SuccessResponse(
        message=f"Company {comp.verification_status}",
        data={"id": comp.id, "verification_status": comp.verification_status},
    )


@router.patch("/profile", response_model=SuccessResponse[dict[str, object]])
def api_update_company_profile(
    payload: CompanyProfileUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company = get_scoped_company(db, ctx)
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(company, k, v)
    record_audit_event(
        db,
        action="company.profile.updated",
        entity_type="company",
        entity_id=company.id,
        actor_id=ctx.user.id,
        organization_type="company",
        organization_id=company.id,
    )
    db.commit()
    db.refresh(company)
    return SuccessResponse(
        message="Company profile saved",
        data={
            "id": company.id,
            "name": company.name,
            "industry": company.industry,
            "website": company.website,
            "description": company.description,
            "headquarters": company.headquarters,
            "size_band": company.size_band,
            "hiring_regions": company.hiring_regions,
            "verification_status": company.verification_status,
        },
    )


@router.post("/invitations", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_create_invitation(
    payload: InviteTokenCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:members:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    canonical = normalize_role_name(payload.role)
    res = create_company_invitation(
        db, company_id=company_id, email=payload.email, role=canonical, invited_by=ctx.user.id
    )
    return SuccessResponse(message="Invitation created", data=res)


@router.post("/invitations/accept", response_model=SuccessResponse[dict[str, object]])
def api_accept_invitation(
    payload: InviteAcceptRequest,
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    res = accept_company_invitation(
        db, raw_token=payload.token, full_name=payload.full_name, password=payload.password
    )
    return SuccessResponse(message="Invitation accepted", data=res)


@router.delete("/members/{member_id}", response_model=SuccessResponse[dict[str, object]])
def api_remove_member(
    member_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:members:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    member = db.scalar(
        select(CompanyMember).where(CompanyMember.id == member_id, CompanyMember.company_id == company_id)
    )
    if member is None:
        raise AppException(message="Member not found", code="RESOURCE_NOT_FOUND", status_code=404)
    if member.role == "company_admin":
        admins = list(
            db.scalars(
                select(CompanyMember).where(
                    CompanyMember.company_id == company_id,
                    CompanyMember.role == "company_admin",
                    CompanyMember.status == "active",
                )
            ).all()
        )
        if len(admins) <= 1:
            raise AppException(
                message="Last company_admin cannot be removed or demoted",
                code="LAST_OWNER_GUARD",
                status_code=422,
            )
    db.delete(member)
    db.commit()
    return SuccessResponse(message="Member removed", data={"id": member_id})


@router.get("/today", response_model=SuccessResponse[dict[str, object]])
def api_company_today(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    return SuccessResponse(message="Company today overview", data=get_company_today(db, company_id=company_id))


@router.get("/jobs", response_model=SuccessResponse[list[dict[str, object]]])
def api_list_jobs(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    jobs = list(
        db.scalars(
            select(JobOpening).where(JobOpening.company_id == company_id).order_by(JobOpening.created_at.desc())
        ).all()
    )
    out = []
    for j in jobs:
        vers = list(
            db.scalars(
                select(JobVersion)
                .where(JobVersion.job_id == j.id, JobVersion.company_id == company_id)
                .order_by(JobVersion.version_no.desc())
            ).all()
        )
        out.append(
            {
                "id": j.id,
                "title": j.title,
                "description": j.description,
                "employment_type": j.employment_type,
                "location": j.location,
                "status": j.status,
                "versions": [
                    {
                        "id": v.id,
                        "version_no": v.version_no,
                        "status": v.status,
                        "required_skills": v.required_skills_json,
                        "preferred_skills": v.preferred_skills_json,
                        "min_cgpa": v.min_cgpa,
                        "college_ids": v.college_ids_json,
                        "published_at": v.published_at,
                    }
                    for v in vers
                ],
            }
        )
    return SuccessResponse(message="Company jobs retrieved", data=out)


@router.post("/jobs", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_save_job(
    payload: JobSaveRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:jobs:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    res = save_draft_job(db, company_id=company_id, actor_id=ctx.user.id, **payload.model_dump())
    return SuccessResponse(message="Job saved", data=res)


@router.post("/jobs/{job_id}/versions/{version_id}/publish", response_model=SuccessResponse[dict[str, object]])
def api_publish_job(
    job_id: str,
    version_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:jobs:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    res = publish_job_version(
        db, company_id=company_id, job_id=job_id, version_id=version_id, actor_id=ctx.user.id
    )
    return SuccessResponse(message="Job version published", data=res)


@router.get("/colleges", response_model=SuccessResponse[list[dict[str, object]]])
def api_list_colleges(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    return SuccessResponse(
        message="College relationships retrieved",
        data=list_company_college_relationships(db, company_id=company_id),
    )


@router.post("/colleges/{college_id}/request-access", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_request_college_access(
    college_id: str,
    payload: CollegeAccessRequestPayload,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:colleges:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    res = request_college_access_grant(
        db, company_id=company_id, college_id=college_id, actor_id=ctx.user.id, note=payload.note
    )
    return SuccessResponse(message="Access request sent to college", data=res)


@router.get("/discover", response_model=SuccessResponse[list[dict[str, object]]])
def api_discover_candidates(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:discover:read"))],
    db: Annotated[Session, Depends(get_db)],
    job_id: str = Query(...),
    min_cgpa: float | None = Query(default=None),
    college_id: str | None = Query(default=None),
    skill: str | None = Query(default=None),
    sort_by: str = Query(default="required_verified"),
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    rows = discover_candidates_for_job(
        db,
        company_id=company_id,
        job_id=job_id,
        min_cgpa=min_cgpa,
        college_id_filter=college_id,
        required_skill_filter=skill,
        sort_by=sort_by,
    )
    return SuccessResponse(message="Discoverable candidates retrieved", data=rows)


@router.get("/discover/{student_id}", response_model=SuccessResponse[dict[str, object]])
def api_candidate_dossier(
    student_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:discover:read"))],
    db: Annotated[Session, Depends(get_db)],
    job_id: str | None = Query(default=None),
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    dossier = get_candidate_dossier(
        db, company_id=company_id, student_id=student_id, job_id=job_id, actor_id=ctx.user.id
    )
    return SuccessResponse(message="Candidate dossier retrieved", data=dossier)


@router.get("/shortlists", response_model=SuccessResponse[list[dict[str, object]]])
def api_list_shortlists(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
    job_id: str | None = Query(default=None),
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    stmt = select(Shortlist).where(Shortlist.company_id == company_id)
    if job_id:
        stmt = stmt.where(Shortlist.job_id == job_id)
    lists = list(db.scalars(stmt.order_by(Shortlist.created_at.desc())).all())
    out = []
    for sl in lists:
        entries = list(
            db.scalars(
                select(ShortlistEntry)
                .where(ShortlistEntry.shortlist_id == sl.id, ShortlistEntry.company_id == company_id)
                .order_by(ShortlistEntry.position.asc())
            ).all()
        )
        out.append(
            {
                "id": sl.id,
                "job_id": sl.job_id,
                "name": sl.name,
                "entries": [
                    {
                        "id": e.id,
                        "student_id": e.student_id,
                        "note": e.note,
                        "position": e.position,
                    }
                    for e in entries
                ],
            }
        )
    return SuccessResponse(message="Shortlists retrieved", data=out)


@router.post("/shortlists", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_create_shortlist(
    payload: ShortlistCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:shortlists:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    sl = Shortlist(company_id=company_id, job_id=payload.job_id, name=payload.name.strip(), created_by=ctx.user.id)
    db.add(sl)
    db.commit()
    db.refresh(sl)
    return SuccessResponse(message="Shortlist created", data={"id": sl.id, "name": sl.name, "job_id": sl.job_id})


@router.post("/shortlists/{shortlist_id}/entries", response_model=SuccessResponse[dict[str, object]], status_code=201)
def api_add_shortlist_entry(
    shortlist_id: str,
    payload: ShortlistAddEntryRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:shortlists:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    sl = db.scalar(select(Shortlist).where(Shortlist.id == shortlist_id, Shortlist.company_id == company_id))
    if sl is None:
        raise AppException(message="Shortlist not found", code="RESOURCE_NOT_FOUND", status_code=404)
    existing = db.scalar(
        select(ShortlistEntry).where(
            ShortlistEntry.shortlist_id == sl.id,
            ShortlistEntry.company_id == company_id,
            ShortlistEntry.student_id == payload.student_id,
        )
    )
    if existing is not None:
        return SuccessResponse(message="Already in shortlist", data={"id": existing.id})
    count = len(list(db.scalars(select(ShortlistEntry).where(ShortlistEntry.shortlist_id == sl.id)).all()))
    entry = ShortlistEntry(
        shortlist_id=sl.id,
        company_id=company_id,
        student_id=payload.student_id,
        note=sanitize_untrusted_text(payload.note or "", max_len=1000) if payload.note else None,
        position=count + 1,
        added_by=ctx.user.id,
    )
    db.add(entry)
    record_audit_event(
        db,
        action="company.shortlist.entry_added",
        entity_type="shortlist",
        entity_id=sl.id,
        actor_id=ctx.user.id,
        organization_type="company",
        organization_id=company_id,
        new_value={"student_id": payload.student_id},
    )
    db.commit()
    db.refresh(entry)
    return SuccessResponse(message="Added to shortlist", data={"id": entry.id, "student_id": entry.student_id})


@router.patch("/shortlists/{shortlist_id}/entries/{entry_id}", response_model=SuccessResponse[dict[str, object]])
def api_update_shortlist_note(
    shortlist_id: str,
    entry_id: str,
    payload: ShortlistUpdateNoteRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:shortlists:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    entry = db.scalar(
        select(ShortlistEntry).where(
            ShortlistEntry.id == entry_id,
            ShortlistEntry.shortlist_id == shortlist_id,
            ShortlistEntry.company_id == company_id,
        )
    )
    if entry is None:
        raise AppException(message="Shortlist entry not found", code="RESOURCE_NOT_FOUND", status_code=404)
    entry.note = sanitize_untrusted_text(payload.note, max_len=1000)
    db.commit()
    return SuccessResponse(message="Note saved", data={"id": entry.id, "note": entry.note})


@router.delete("/shortlists/{shortlist_id}/entries/{entry_id}", response_model=SuccessResponse[dict[str, object]])
def api_remove_shortlist_entry(
    shortlist_id: str,
    entry_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:shortlists:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    entry = db.scalar(
        select(ShortlistEntry).where(
            ShortlistEntry.id == entry_id,
            ShortlistEntry.shortlist_id == shortlist_id,
            ShortlistEntry.company_id == company_id,
        )
    )
    if entry is None:
        raise AppException(message="Shortlist entry not found", code="RESOURCE_NOT_FOUND", status_code=404)
    db.delete(entry)
    db.commit()
    return SuccessResponse(message="Removed from shortlist", data={"id": entry_id})


@router.get("/activity", response_model=SuccessResponse[list[dict[str, object]]])
def api_company_activity(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    rows = list(
        db.scalars(
            select(AuditLog)
            .where(AuditLog.organization_id == company_id)
            .order_by(AuditLog.timestamp.desc())
            .limit(50)
        ).all()
    )
    return SuccessResponse(
        message="Company activity retrieved",
        data=[
            {
                "id": r.id,
                "action": r.action,
                "entity_type": r.entity_type,
                "entity_id": r.entity_id,
                "timestamp": r.timestamp,
            }
            for r in rows
        ],
    )


@router.get("/notifications", response_model=SuccessResponse[list[dict[str, object]]])
def api_company_notifications(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    company_id = require_company_tenant(ctx)
    rows = list(
        db.scalars(
            select(CompanyNotification)
            .where(CompanyNotification.company_id == company_id)
            .order_by(CompanyNotification.created_at.desc())
            .limit(30)
        ).all()
    )
    return SuccessResponse(
        message="Company notifications retrieved",
        data=[
            {
                "id": n.id,
                "title": n.title,
                "detail": n.detail,
                "link_href": n.link_href,
                "is_read": n.is_read,
                "created_at": n.created_at,
            }
            for n in rows
        ],
    )


@router.post("/notifications/read-all", response_model=SuccessResponse[dict[str, object]])
def api_mark_notifications_read(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    company_id = require_company_tenant(ctx)
    rows = list(
        db.scalars(
            select(CompanyNotification).where(
                CompanyNotification.company_id == company_id,
                CompanyNotification.is_read.is_(False),
            )
        ).all()
    )
    for n in rows:
        n.is_read = True
    db.commit()
    return SuccessResponse(message="Notifications marked read", data={"updated": len(rows)})

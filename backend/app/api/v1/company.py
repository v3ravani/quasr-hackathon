"""Tenant-scoped Company API endpoints for Stage 2 RBAC and isolation verification."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.rbac import normalize_role_name
from app.core.security import generate_opaque_token, hash_password, normalize_email
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.auth import User, UserRole
from app.models.company import CompanyMember
from app.repositories.tenant_repository import (
    get_scoped_company,
    list_scoped_company_members,
    require_company_tenant,
)
from app.schemas.auth import CompanyMemberInviteRequest, CompanyMemberUpdateRequest
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role

router = APIRouter(prefix="/company", tags=["company"])

_COMPANY_ROLES = {
    "company_admin",
    "recruitment_manager",
    "recruiter",
    "hiring_manager",
    "interviewer",
    "company_viewer",
}


@router.get("/profile", response_model=SuccessResponse[dict[str, object]])
def get_company_profile(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return the authenticated company user's own organization profile."""
    company = get_scoped_company(db, ctx)
    return SuccessResponse(
        message="Company profile retrieved",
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
            "verification_reason": company.verification_reason,
        },
    )


@router.get("/members", response_model=SuccessResponse[list[dict[str, object]]])
def list_members(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """List team members belonging strictly to the authenticated company."""
    rows = list_scoped_company_members(db, ctx)
    return SuccessResponse(
        message="Company members retrieved",
        data=[
            {
                "id": m.id,
                "user_id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": m.role,
                "status": m.status,
            }
            for m, u in rows
        ],
    )


@router.post("/members/invite", response_model=SuccessResponse[dict[str, object]], status_code=201)
def invite_member(
    payload: CompanyMemberInviteRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:members:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Invite a recruiter or team member strictly within the caller's company."""
    company_id = require_company_tenant(ctx)
    canonical_role = normalize_role_name(payload.role)
    if canonical_role not in _COMPANY_ROLES:
        raise AppException(
            message="Role is not a valid company role",
            code="VALIDATION_ERROR",
            status_code=422,
        )
    role = get_or_create_role(db, canonical_role)

    norm_email = normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == norm_email))
    if user is None:
        user = User(
            email=norm_email,
            password_hash=hash_password(generate_opaque_token()),
            full_name=payload.full_name.strip(),
            account_status="pending_verification",
            email_verified=False,
        )
        db.add(user)
        db.flush()

    existing_member = db.scalar(
        select(CompanyMember).where(
            CompanyMember.company_id == company_id,
            CompanyMember.user_id == user.id,
        )
    )
    if existing_member is not None:
        raise AppException(
            message="User is already a member of this company",
            code="RESOURCE_CONFLICT",
            status_code=409,
        )

    member = CompanyMember(
        company_id=company_id,
        user_id=user.id,
        role=canonical_role,
        status="invited",
    )
    db.add(member)
    db.add(
        UserRole(
            user_id=user.id,
            role_id=role.id,
            company_id=company_id,
            status="invited",
            invited_by=ctx.user.id,
        )
    )
    db.flush()

    record_audit_event(
        db,
        action="company.member.invite",
        entity_type="company_member",
        entity_id=member.id,
        actor_id=ctx.user.id,
        organization_type="company",
        organization_id=company_id,
        new_value={"role": canonical_role},
    )
    db.commit()
    return SuccessResponse(
        message="Company member invited",
        data={
            "id": member.id,
            "company_id": company_id,
            "user_id": user.id,
            "role": member.role,
            "status": member.status,
        },
    )


@router.patch("/members/{member_id}", response_model=SuccessResponse[dict[str, object]])
def update_member(
    member_id: str,
    payload: CompanyMemberUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("company:members:manage"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update a company member's role or status strictly within the caller's company."""
    company_id = require_company_tenant(ctx)
    member = db.scalar(
        select(CompanyMember).where(
            CompanyMember.id == member_id,
            CompanyMember.company_id == company_id,
        )
    )
    if member is None:
        raise AppException(
            message="Company member not found",
            code="RESOURCE_NOT_FOUND",
            status_code=404,
        )

    if payload.role is not None:
        canonical_role = normalize_role_name(payload.role)
        if canonical_role not in _COMPANY_ROLES:
            raise AppException(
                message="Role is not a valid company role",
                code="VALIDATION_ERROR",
                status_code=422,
            )
        member.role = canonical_role
    if payload.status is not None:
        member.status = payload.status

    record_audit_event(
        db,
        action="company.member.update",
        entity_type="company_member",
        entity_id=member.id,
        actor_id=ctx.user.id,
        organization_type="company",
        organization_id=company_id,
        new_value={"role": member.role, "status": member.status},
    )
    db.commit()
    return SuccessResponse(
        message="Company member updated",
        data={"id": member.id, "role": member.role, "status": member.status},
    )

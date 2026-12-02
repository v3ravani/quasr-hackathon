"""Tenant-scoped College API endpoints for Stage 2 RBAC and isolation verification."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.rbac import normalize_role_name
from app.core.security import generate_opaque_token, hash_password, hash_token, normalize_email
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.auth import User, UserRole
from app.repositories.tenant_repository import (
    get_scoped_college,
    get_scoped_college_student,
    list_scoped_college_staff,
    list_scoped_college_students,
    require_college_tenant,
)
from app.schemas.auth import StaffInviteRequest, StaffUpdateRequest, StudentUpdateByCollegeRequest
from app.schemas.common import SuccessResponse
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role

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

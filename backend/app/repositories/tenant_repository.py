"""Tenant-scoped repository helpers enforcing application-level isolation.

Because SQLite does not support PostgreSQL-style Row-Level Security, all
organization-owned queries must pass through tenant-scoped filters derived
from `AuthenticatedContext`.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext
from app.models.auth import User, UserRole
from app.models.college import College, StudentProfile
from app.models.company import Company, CompanyMember


def require_college_tenant(ctx: AuthenticatedContext) -> tuple[str, list[str], list[str]]:
    """Resolve the user's authorized college tenant and optional dept/batch scopes."""
    college_id, dept_ids, batch_ids = ctx.college_scope()
    if not college_id:
        raise AppException(
            message="College tenant membership required",
            code="PERMISSION_DENIED",
            status_code=403,
        )
    return college_id, dept_ids, batch_ids


def require_company_tenant(ctx: AuthenticatedContext) -> str:
    """Resolve the user's authorized company tenant ID."""
    company_id = ctx.primary_company_id
    if not company_id:
        raise AppException(
            message="Company tenant membership required",
            code="PERMISSION_DENIED",
            status_code=403,
        )
    return company_id


def get_scoped_college(db: Session, ctx: AuthenticatedContext) -> College:
    """Fetch only the authenticated user's college record."""
    college_id, _, _ = require_college_tenant(ctx)
    college = db.scalar(select(College).where(College.id == college_id))
    if college is None:
        raise AppException(message="College not found", code="RESOURCE_NOT_FOUND", status_code=404)
    return college


def list_scoped_college_students(db: Session, ctx: AuthenticatedContext) -> list[StudentProfile]:
    """List students belonging strictly to the user's college and dept/batch scope."""
    college_id, dept_ids, batch_ids = require_college_tenant(ctx)
    stmt = select(StudentProfile).where(StudentProfile.college_id == college_id)
    if dept_ids:
        stmt = stmt.where(StudentProfile.department_id.in_(dept_ids))
    if batch_ids:
        stmt = stmt.where(StudentProfile.batch_id.in_(batch_ids))
    return list(db.scalars(stmt).all())


def get_scoped_college_student(
    db: Session,
    ctx: AuthenticatedContext,
    student_id: str,
) -> StudentProfile:
    """Fetch a single student profile only if it falls within the user's tenant & scope.

    Cross-tenant or out-of-scope IDs return 404 without leaking record existence.
    """
    college_id, dept_ids, batch_ids = require_college_tenant(ctx)
    stmt = select(StudentProfile).where(
        StudentProfile.id == student_id,
        StudentProfile.college_id == college_id,
    )
    if dept_ids:
        stmt = stmt.where(StudentProfile.department_id.in_(dept_ids))
    if batch_ids:
        stmt = stmt.where(StudentProfile.batch_id.in_(batch_ids))
    student = db.scalar(stmt)
    if student is None:
        raise AppException(message="Student not found", code="RESOURCE_NOT_FOUND", status_code=404)
    return student


def list_scoped_college_staff(
    db: Session,
    ctx: AuthenticatedContext,
) -> list[tuple[UserRole, User]]:
    """List staff role assignments belonging strictly to the user's college."""
    college_id, _, _ = require_college_tenant(ctx)
    rows = db.execute(
        select(UserRole, User)
        .join(User, User.id == UserRole.user_id)
        .where(UserRole.college_id == college_id)
    ).all()
    return [(ur, u) for ur, u in rows]


def get_scoped_company(db: Session, ctx: AuthenticatedContext) -> Company:
    """Fetch only the authenticated user's company record."""
    company_id = require_company_tenant(ctx)
    company = db.scalar(select(Company).where(Company.id == company_id))
    if company is None:
        raise AppException(message="Company not found", code="RESOURCE_NOT_FOUND", status_code=404)
    return company


def list_scoped_company_members(
    db: Session,
    ctx: AuthenticatedContext,
) -> list[tuple[CompanyMember, User]]:
    """List company members belonging strictly to the user's company tenant."""
    company_id = require_company_tenant(ctx)
    rows = db.execute(
        select(CompanyMember, User)
        .join(User, User.id == CompanyMember.user_id)
        .where(CompanyMember.company_id == company_id)
    ).all()
    return [(m, u) for m, u in rows]


def get_own_student_profile(db: Session, ctx: AuthenticatedContext) -> StudentProfile:
    """Fetch only the authenticated student's own profile."""
    profile = db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == ctx.user.id)
    )
    if profile is None:
        raise AppException(
            message="Student profile not found",
            code="RESOURCE_NOT_FOUND",
            status_code=404,
        )
    return profile

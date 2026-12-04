"""Tenant-scoped repository helpers enforcing application-level isolation.

Because SQLite does not support PostgreSQL-style Row-Level Security, all
organization-owned queries must pass through tenant-scoped filters derived
from `AuthenticatedContext`.
"""

from typing import Any, TypeVar

from sqlalchemy import event, select
from sqlalchemy.orm import ORMExecuteState, Session

from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext
from app.models.auth import User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.college_ops import (
    AgentRun,
    CalendarEvent,
    CandidateAccess,
    CohortIntervention,
    EmailTemplate,
    OutreachCampaign,
    PlacementPrediction,
    Recommendation,
    ReportSnapshot,
)
from app.models.company import Company, CompanyMember
from app.models.governance import ApprovalRequest, Job
from app.models.placement import PlacementDrive
from app.models.stage4_ops import (
    CompanyContact,
    DriveAllocationProposal,
    FairnessFlag,
    InboundEmail,
    JdSkillMention,
    OfferRecord,
    RiskSuggestion,
    SkillGapAlert,
    StudentOutcome,
)

T = TypeVar("T")

TENANT_SCOPED_MODELS: tuple[type[Any], ...] = (
    Department,
    Program,
    Batch,
    StudentProfile,
    PlacementDrive,
    CalendarEvent,
    CohortIntervention,
    EmailTemplate,
    OutreachCampaign,
    CandidateAccess,
    Recommendation,
    PlacementPrediction,
    ReportSnapshot,
    ApprovalRequest,
    AgentRun,
    CompanyContact,
    DriveAllocationProposal,
    FairnessFlag,
    InboundEmail,
    JdSkillMention,
    OfferRecord,
    RiskSuggestion,
    SkillGapAlert,
    StudentOutcome,
)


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


def get_scoped_college_entity(
    db: Session,
    ctx: AuthenticatedContext,
    model: type[T],
    entity_id: str,
    *,
    label: str = "Resource",
) -> T:
    """Fetch a single tenant-owned entity by ID scoped to `ctx`'s college_id."""
    college_id, dept_ids, _ = require_college_tenant(ctx)
    col_field = getattr(model, "college_id", None) or getattr(model, "organization_id")
    stmt = select(model).where(getattr(model, "id") == entity_id, col_field == college_id)
    if dept_ids and hasattr(model, "department_id"):
        stmt = stmt.where(getattr(model, "department_id").in_(dept_ids))
    obj = db.scalar(stmt)
    if obj is None:
        raise AppException(message=f"{label} not found", code="RESOURCE_NOT_FOUND", status_code=404)
    return obj


def list_scoped_college_entities(
    db: Session,
    ctx: AuthenticatedContext,
    model: type[T],
) -> list[T]:
    """List tenant-owned entities scoped to `ctx`'s college_id and optional department scope."""
    college_id, dept_ids, _ = require_college_tenant(ctx)
    col_field = getattr(model, "college_id", None) or getattr(model, "organization_id")
    stmt = select(model).where(col_field == college_id)
    if dept_ids and hasattr(model, "department_id"):
        stmt = stmt.where(getattr(model, "department_id").in_(dept_ids))
    return list(db.scalars(stmt).all())


_GUARD_REGISTERED = False


def enable_tenant_query_guard(session_cls: type[Session] | Any) -> None:
    """Test-time SQLAlchemy guard rejecting SELECTs on tenant models lacking a college/org filter."""
    global _GUARD_REGISTERED
    if not _GUARD_REGISTERED:
        @event.listens_for(Session, "do_orm_execute")
        def _guard_unscoped_tenant_select(execute_state: ORMExecuteState) -> None:
            if not execute_state.session.info.get("tenant_guard"):
                return
            if not execute_state.is_select or execute_state.execution_options.get("allow_unscoped"):
                return
            if getattr(execute_state.load_options, "_refresh_state", None) is not None:
                return
            stmt = execute_state.statement
            scoped_tables = {m.__tablename__ for m in TENANT_SCOPED_MODELS}
            hit_tables: set[str] = set()
            for t in stmt.get_final_froms():
                tname = getattr(t, "name", None)
                if tname in scoped_tables:
                    hit_tables.add(tname)
            for desc in getattr(stmt, "column_descriptions", []):
                ent = desc.get("entity")
                tname = getattr(ent, "__tablename__", None)
                if tname in scoped_tables:
                    hit_tables.add(tname)
            if not hit_tables:
                return
            wc = getattr(stmt, "whereclause", None)
            where_sql = "" if wc is None else str(wc)
            if "college_id" not in where_sql and "organization_id" not in where_sql and "user_id" not in where_sql:
                raise RuntimeError(
                    f"Unscoped tenant SELECT detected on {sorted(hit_tables)}; "
                    "must filter by college_id/organization_id or pass allow_unscoped=True."
                )
        _GUARD_REGISTERED = True


def require_student_profile(db: Session, context: AuthenticatedContext) -> StudentProfile:
    """Resolve and return the StudentProfile for the authenticated student user."""
    student = db.scalar(select(StudentProfile).where(StudentProfile.user_id == context.user.id))
    if student is None:
        raise AppException(
            message="Student profile not found",
            code="STUDENT_PROFILE_NOT_FOUND",
            status_code=404,
        )
    return student

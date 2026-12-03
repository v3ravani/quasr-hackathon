"""Authentication, CSRF, RBAC, and tenant-context dependencies for FastAPI.

Every protected endpoint resolves `AuthenticatedContext` from the server-side
session referenced by the HTTP-only session cookie. Client-supplied tenant IDs
are never trusted without validated membership.
"""

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.rbac import ROLE_PERMISSIONS, normalize_role_name
from app.core.security import constant_time_compare, hash_token
from app.models.auth import SessionRecord, User, UserRole

_SAFE_HTTP_METHODS = {"GET", "HEAD", "OPTIONS"}


@dataclass
class RoleAssignment:
    """Active role and tenant/department/batch scope for the authenticated user."""

    role: str
    college_id: str | None = None
    department_id: str | None = None
    batch_id: str | None = None
    company_id: str | None = None


@dataclass
class AuthenticatedContext:
    """Resolved identity, session, RBAC permissions, and tenant context."""

    user: User
    session: SessionRecord
    assignments: list[RoleAssignment] = field(default_factory=list)
    permissions: set[str] = field(default_factory=set)

    @property
    def role_names(self) -> list[str]:
        """Return distinct active canonical role names."""
        return sorted({a.role for a in self.assignments})

    @property
    def primary_college_id(self) -> str | None:
        """Return the user's active college tenant ID, if any."""
        for a in self.assignments:
            if a.college_id:
                return a.college_id
        return None

    @property
    def primary_company_id(self) -> str | None:
        """Return the user's active company tenant ID, if any."""
        for a in self.assignments:
            if a.company_id:
                return a.company_id
        return None

    def college_scope(self) -> tuple[str | None, list[str], list[str]]:
        """Return `(college_id, department_ids, batch_ids)` for college queries.

        An empty `department_ids` or `batch_ids` list means no sub-college
        restriction applies (college-wide access for that dimension).
        """
        college_id = self.primary_college_id
        if not college_id:
            return None, [], []
        college_assignments = [a for a in self.assignments if a.college_id == college_id]
        # If any active assignment has unrestricted access (None), grant full dimension access.
        has_unrestricted_dept = any(a.department_id is None for a in college_assignments)
        has_unrestricted_batch = any(a.batch_id is None for a in college_assignments)
        depts = (
            []
            if has_unrestricted_dept
            else [a.department_id for a in college_assignments if a.department_id]
        )
        batches = (
            []
            if has_unrestricted_batch
            else [a.batch_id for a in college_assignments if a.batch_id]
        )
        return college_id, depts, batches


def _as_utc(dt: datetime) -> datetime:
    """Ensure SQLite-loaded naive datetimes are compared as UTC."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


def get_current_context(
    request: Request,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthenticatedContext:
    """Validate the HTTP-only session cookie, user status, and CSRF header.

    Raises:
        AppException(401): Missing, invalid, expired, or revoked session, or inactive user.
        AppException(403): Missing or invalid CSRF token on state-changing requests.
    """
    raw_session_token = request.cookies.get(settings.session_cookie_name)
    if not raw_session_token:
        raise AppException(
            message="Authentication required",
            code="AUTHENTICATION_REQUIRED",
            status_code=401,
        )

    token_digest = hash_token(raw_session_token)
    session_rec = db.scalar(
        select(SessionRecord).where(SessionRecord.token_hash == token_digest)
    )
    now = datetime.now(UTC)
    if (
        session_rec is None
        or session_rec.revoked_at is not None
        or _as_utc(session_rec.expires_at) <= now
    ):
        raise AppException(
            message="Session is invalid or expired",
            code="SESSION_INVALID",
            status_code=401,
        )

    user = db.scalar(select(User).where(User.id == session_rec.user_id))
    if user is None or user.account_status != "active":
        raise AppException(
            message="Account is inactive or suspended",
            code="ACCOUNT_INACTIVE",
            status_code=401,
        )

    # Enforce server-side CSRF validation on all state-changing cookie-authenticated requests.
    if request.method.upper() not in _SAFE_HTTP_METHODS:
        csrf_header = request.headers.get("X-CSRF-Token")
        if not csrf_header or not constant_time_compare(
            hash_token(csrf_header), session_rec.csrf_token_hash
        ):
            raise AppException(
                message="CSRF validation failed",
                code="CSRF_VALIDATION_FAILED",
                status_code=403,
            )

    session_rec.last_seen_at = now
    db.commit()

    active_user_roles = db.scalars(
        select(UserRole)
        .options(joinedload(UserRole.role))
        .where(UserRole.user_id == user.id, UserRole.status == "active")
    ).all()

    assignments: list[RoleAssignment] = []
    permissions: set[str] = set()
    for ur in active_user_roles:
        canonical = normalize_role_name(ur.role.name)
        assignments.append(
            RoleAssignment(
                role=canonical,
                college_id=ur.college_id,
                department_id=ur.department_id,
                batch_id=ur.batch_id,
                company_id=ur.company_id,
            )
        )
        permissions.update(ROLE_PERMISSIONS.get(canonical, set()))

    return AuthenticatedContext(
        user=user,
        session=session_rec,
        assignments=assignments,
        permissions=permissions,
    )


def require_permissions(*required: str) -> Callable[..., AuthenticatedContext]:
    """Dependency enforcing deny-by-default RBAC permissions."""

    def dependency(
        ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    ) -> AuthenticatedContext:
        if not set(required).issubset(ctx.permissions):
            raise AppException(
                message="Insufficient permissions",
                code="PERMISSION_DENIED",
                status_code=403,
            )
        return ctx

    return dependency


def authorize(
    ctx: AuthenticatedContext,
    action: str,
    resource: object | None = None,
) -> None:
    """Single enforcement point for RBAC permission and tenant/department/batch scope."""
    if action not in ctx.permissions:
        raise AppException(
            message=f"Insufficient permissions for {action}",
            code="PERMISSION_DENIED",
            status_code=403,
        )
    if resource is None:
        return
    res_college = getattr(resource, "college_id", None)
    if res_college is not None:
        college_id, dept_ids, batch_ids = ctx.college_scope()
        if not college_id or res_college != college_id:
            raise AppException(
                message="Resource not found in tenant",
                code="RESOURCE_NOT_FOUND",
                status_code=404,
            )
        res_dept = getattr(resource, "department_id", None)
        if dept_ids and res_dept is not None and res_dept not in dept_ids:
            raise AppException(
                message="Resource outside department scope",
                code="PERMISSION_DENIED",
                status_code=403,
            )
        res_batch = getattr(resource, "batch_id", None)
        if batch_ids and res_batch is not None and res_batch not in batch_ids:
            raise AppException(
                message="Resource outside batch scope",
                code="PERMISSION_DENIED",
                status_code=403,
            )


def require_roles(*allowed_roles: str) -> Callable[..., AuthenticatedContext]:
    """Dependency enforcing that the user holds at least one allowed canonical role."""
    normalized = {normalize_role_name(r) for r in allowed_roles}

    def dependency(
        ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    ) -> AuthenticatedContext:
        if not normalized.intersection(ctx.role_names):
            raise AppException(
                message="Role not authorized for this resource",
                code="PERMISSION_DENIED",
                status_code=403,
            )
        return ctx

    return dependency

"""Authentication, session lifecycle, and token management service.

FastAPI is the single authentication and session authority. Sessions are backed
by server-side `sessions` rows storing SHA-256 hashes of opaque tokens and
delivered to browsers strictly via HTTP-only cookies.
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings
from app.core.exceptions import AppException
from app.core.rbac import ROLE_PERMISSIONS, normalize_role_name, seed_canonical_roles
from app.core.security import (
    generate_opaque_token,
    hash_password,
    hash_token,
    login_rate_limiter,
    normalize_email,
    verify_dummy_password,
    verify_password,
)
from app.models.auth import AuthToken, Role, SessionRecord, User, UserRole
from app.schemas.auth import AuthUserOut, RoleAssignmentOut
from app.services.audit_service import record_audit_event


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


def register_user(
    db: Session,
    *,
    full_name: str,
    email: str,
    password: str,
    account_type: str,
    settings: Settings,
) -> tuple[User, str]:
    """Register a new user in `pending_verification` state and issue a verification token.

    Organization membership is NOT granted during registration; college/company
    memberships require explicit invitation or administrative assignment.
    """
    seed_canonical_roles(db)
    norm_email = normalize_email(email)

    existing = db.scalar(select(User).where(User.email == norm_email))
    if existing is not None:
        raise AppException(
            message="An account with this email already exists",
            code="RESOURCE_CONFLICT",
            status_code=409,
        )

    user = User(
        email=norm_email,
        password_hash=hash_password(password),
        full_name=full_name.strip(),
        account_status="pending_verification",
        email_verified=False,
    )
    db.add(user)
    db.flush()

    raw_verification_token = generate_opaque_token()
    token_rec = AuthToken(
        user_id=user.id,
        token_type="email_verification",
        token_hash=hash_token(raw_verification_token),
        metadata_json={"account_type": account_type},
        expires_at=datetime.now(UTC) + timedelta(minutes=settings.email_verification_ttl_minutes),
    )
    db.add(token_rec)

    record_audit_event(
        db,
        action="auth.register",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        new_value={"account_type": account_type, "account_status": user.account_status},
    )
    db.commit()
    db.refresh(user)
    return user, raw_verification_token


def verify_email_token(db: Session, *, raw_token: str) -> User:
    """Validate a single-use email verification token and activate the user account."""
    now = datetime.now(UTC)
    token_rec = db.scalar(
        select(AuthToken).where(
            AuthToken.token_hash == hash_token(raw_token),
            AuthToken.token_type == "email_verification",
        )
    )
    if token_rec is None or token_rec.used_at is not None or _as_utc(token_rec.expires_at) <= now:
        raise AppException(
            message="Verification token is invalid or expired",
            code="INVALID_TOKEN",
            status_code=400,
        )

    user = db.scalar(select(User).where(User.id == token_rec.user_id))
    if user is None:
        raise AppException(message="User not found", code="RESOURCE_NOT_FOUND", status_code=404)

    token_rec.used_at = now
    user.email_verified = True
    if user.account_status == "pending_verification":
        user.account_status = "active"

    record_audit_event(
        db,
        action="auth.verify_email",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        new_value={"email_verified": True, "account_status": user.account_status},
    )
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(
    db: Session,
    *,
    email: str,
    password: str,
    client_ip: str,
    user_agent: str | None,
    settings: Settings,
) -> tuple[User, str, str]:
    """Authenticate credentials with Argon2id and create a fresh session (prevents fixation).

    Returns `(user, raw_session_token, raw_csrf_token)`.
    """
    norm_email = normalize_email(email)
    rate_key = f"{client_ip}:{norm_email}"
    login_rate_limiter.max_attempts = settings.login_rate_limit_attempts
    login_rate_limiter.window_seconds = settings.login_rate_limit_window_seconds
    if not login_rate_limiter.check_and_record(rate_key):
        raise AppException(
            message="Too many login attempts. Please try again later.",
            code="RATE_LIMIT_EXCEEDED",
            status_code=429,
        )

    user = db.scalar(select(User).where(User.email == norm_email))
    if user is None:
        # Constant-cost dummy check prevents timing-based email enumeration.
        verify_dummy_password(password)
        record_audit_event(
            db,
            action="auth.login_failed",
            entity_type="user",
            outcome="failure",
            new_value={"reason": "invalid_credentials"},
        )
        db.commit()
        raise AppException(
            message="Invalid email or password",
            code="INVALID_CREDENTIALS",
            status_code=401,
        )

    if not verify_password(password, user.password_hash):
        record_audit_event(
            db,
            action="auth.login_failed",
            entity_type="user",
            entity_id=user.id,
            actor_id=user.id,
            outcome="failure",
            new_value={"reason": "invalid_credentials"},
        )
        db.commit()
        raise AppException(
            message="Invalid email or password",
            code="INVALID_CREDENTIALS",
            status_code=401,
        )

    if user.account_status != "active":
        record_audit_event(
            db,
            action="auth.login_blocked",
            entity_type="user",
            entity_id=user.id,
            actor_id=user.id,
            outcome="denied",
            new_value={"account_status": user.account_status},
        )
        db.commit()
        raise AppException(
            message="Account is not active",
            code="ACCOUNT_INACTIVE",
            status_code=403,
        )

    raw_session_token = generate_opaque_token()
    raw_csrf_token = generate_opaque_token()
    now = datetime.now(UTC)

    session_rec = SessionRecord(
        user_id=user.id,
        token_hash=hash_token(raw_session_token),
        csrf_token_hash=hash_token(raw_csrf_token),
        expires_at=now + timedelta(minutes=settings.session_ttl_minutes),
        ip_address=client_ip,
        user_agent=user_agent[:512] if user_agent else None,
    )
    db.add(session_rec)
    user.last_login_at = now

    record_audit_event(
        db,
        action="auth.login",
        entity_type="session",
        entity_id=session_rec.id,
        actor_id=user.id,
    )
    db.commit()
    db.refresh(user)
    return user, raw_session_token, raw_csrf_token


def rotate_session(
    db: Session,
    *,
    session_rec: SessionRecord,
    settings: Settings,
) -> tuple[str, str]:
    """Rotate the session token and CSRF token while revoking the previous token."""
    raw_session_token = generate_opaque_token()
    raw_csrf_token = generate_opaque_token()
    now = datetime.now(UTC)

    session_rec.token_hash = hash_token(raw_session_token)
    session_rec.csrf_token_hash = hash_token(raw_csrf_token)
    session_rec.expires_at = now + timedelta(minutes=settings.session_ttl_minutes)
    session_rec.last_seen_at = now

    record_audit_event(
        db,
        action="auth.session_refresh",
        entity_type="session",
        entity_id=session_rec.id,
        actor_id=session_rec.user_id,
    )
    db.commit()
    return raw_session_token, raw_csrf_token


def revoke_session(db: Session, *, session_rec: SessionRecord) -> None:
    """Revoke a single active session on logout."""
    session_rec.revoked_at = datetime.now(UTC)
    record_audit_event(
        db,
        action="auth.logout",
        entity_type="session",
        entity_id=session_rec.id,
        actor_id=session_rec.user_id,
    )
    db.commit()


def request_password_reset(
    db: Session,
    *,
    email: str,
    settings: Settings,
) -> str | None:
    """Create a password reset token if the account exists.

    Callers must return a generic success message regardless of whether an
    account exists to prevent user enumeration.
    """
    norm_email = normalize_email(email)
    user = db.scalar(select(User).where(User.email == norm_email))
    if user is None:
        return None

    raw_reset_token = generate_opaque_token()
    token_rec = AuthToken(
        user_id=user.id,
        token_type="password_reset",
        token_hash=hash_token(raw_reset_token),
        expires_at=datetime.now(UTC) + timedelta(minutes=settings.password_reset_ttl_minutes),
    )
    db.add(token_rec)
    record_audit_event(
        db,
        action="auth.forgot_password",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
    )
    db.commit()
    return raw_reset_token


def reset_password_with_token(
    db: Session,
    *,
    raw_token: str,
    new_password: str,
) -> None:
    """Reset a user's password and revoke all active sessions for security."""
    now = datetime.now(UTC)
    token_rec = db.scalar(
        select(AuthToken).where(
            AuthToken.token_hash == hash_token(raw_token),
            AuthToken.token_type == "password_reset",
        )
    )
    if token_rec is None or token_rec.used_at is not None or _as_utc(token_rec.expires_at) <= now:
        raise AppException(
            message="Password reset token is invalid or expired",
            code="INVALID_TOKEN",
            status_code=400,
        )

    user = db.scalar(select(User).where(User.id == token_rec.user_id))
    if user is None:
        raise AppException(message="User not found", code="RESOURCE_NOT_FOUND", status_code=404)

    token_rec.used_at = now
    user.password_hash = hash_password(new_password)

    # Revoke all active sessions so compromised sessions cannot persist after password reset.
    db.execute(
        update(SessionRecord)
        .where(SessionRecord.user_id == user.id, SessionRecord.revoked_at.is_(None))
        .values(revoked_at=now)
    )

    record_audit_event(
        db,
        action="auth.password_reset",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
    )
    db.commit()


def build_auth_user_out(
    db: Session,
    *,
    user: User,
    csrf_token: str | None = None,
) -> AuthUserOut:
    """Serialize an authenticated user with canonical roles, scopes, and permissions."""
    active_user_roles = db.scalars(
        select(UserRole)
        .options(joinedload(UserRole.role))
        .where(UserRole.user_id == user.id, UserRole.status == "active")
    ).all()

    assignments: list[RoleAssignmentOut] = []
    roles: set[str] = set()
    permissions: set[str] = set()
    for ur in active_user_roles:
        canonical = normalize_role_name(ur.role.name)
        roles.add(canonical)
        permissions.update(ROLE_PERMISSIONS.get(canonical, set()))
        assignments.append(
            RoleAssignmentOut(
                role=canonical,
                college_id=ur.college_id,
                department_id=ur.department_id,
                batch_id=ur.batch_id,
                company_id=ur.company_id,
            )
        )

    return AuthUserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        account_status=user.account_status,
        email_verified=user.email_verified,
        roles=sorted(roles),
        assignments=assignments,
        permissions=sorted(permissions),
        csrf_token=csrf_token,
        last_login_at=user.last_login_at,
    )


def get_or_create_role(db: Session, role_name: str) -> Role:
    """Resolve a canonical role record, seeding defaults if needed."""
    seed_canonical_roles(db)
    canonical = normalize_role_name(role_name)
    role = db.scalar(select(Role).where(Role.name == canonical))
    if role is None:
        raise AppException(
            message=f"Unsupported role: {role_name}",
            code="VALIDATION_ERROR",
            status_code=422,
        )
    return role

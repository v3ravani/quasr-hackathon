"""Authentication API endpoints (`/api/v1/auth/*`).

FastAPI is the single authentication and session authority, issuing HTTP-only
session cookies and server-validated CSRF tokens.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import generate_opaque_token, hash_token
from app.core.tenancy import AuthenticatedContext, get_current_context
from app.schemas.auth import (
    AuthUserOut,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    RegisterResponseData,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.schemas.common import SuccessResponse
from app.services.auth_service import (
    authenticate_user,
    build_auth_user_out,
    register_user,
    request_password_reset,
    reset_password_with_token,
    revoke_session,
    rotate_session,
    verify_email_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookies(
    response: Response,
    *,
    session_token: str,
    csrf_token: str,
    settings: Settings,
) -> None:
    """Attach HTTP-only session cookie and readable CSRF cookie to response."""
    max_age = settings.session_ttl_minutes * 60
    response.set_cookie(
        key=settings.session_cookie_name,
        value=session_token,
        max_age=max_age,
        httponly=True,
        secure=settings.effective_cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    # CSRF cookie is readable by frontend JS so it can be echoed in X-CSRF-Token.
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=max_age,
        httponly=False,
        secure=settings.effective_cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )


def _clear_auth_cookies(response: Response, *, settings: Settings) -> None:
    """Clear session and CSRF cookies on logout."""
    response.delete_cookie(key=settings.session_cookie_name, path="/")
    response.delete_cookie(key=settings.csrf_cookie_name, path="/")


@router.post("/register", response_model=SuccessResponse[RegisterResponseData], status_code=201)
def register(
    payload: RegisterRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[RegisterResponseData]:
    """Register a new user account in `pending_verification` status."""
    user, _raw_token = register_user(
        db,
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password,
        account_type=payload.account_type,
        settings=settings,
    )
    return SuccessResponse(
        message="Account registered. Email verification is required before login.",
        data=RegisterResponseData(
            user_id=user.id,
            email=user.email,
            account_status=user.account_status,
            verification_required=True,
        ),
    )


@router.post("/verify-email", response_model=SuccessResponse[dict[str, str]])
def verify_email(
    payload: VerifyEmailRequest,
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, str]]:
    """Verify an email address using a single-use verification token."""
    user = verify_email_token(db, raw_token=payload.token)
    return SuccessResponse(
        message="Email verified successfully",
        data={"user_id": user.id, "account_status": user.account_status},
    )


@router.post("/login", response_model=SuccessResponse[AuthUserOut])
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[AuthUserOut]:
    """Authenticate a user and establish an HTTP-only cookie session."""
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("User-Agent")
    user, session_token, csrf_token = authenticate_user(
        db,
        email=payload.email,
        password=payload.password,
        client_ip=client_ip,
        user_agent=user_agent,
        settings=settings,
    )
    _set_auth_cookies(
        response,
        session_token=session_token,
        csrf_token=csrf_token,
        settings=settings,
    )
    return SuccessResponse(
        message="Authenticated successfully",
        data=build_auth_user_out(db, user=user, csrf_token=csrf_token),
    )


@router.post("/logout", response_model=SuccessResponse[dict[str, bool]])
def logout(
    response: Response,
    ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[dict[str, bool]]:
    """Revoke the current session and clear authentication cookies."""
    revoke_session(db, session_rec=ctx.session)
    _clear_auth_cookies(response, settings=settings)
    return SuccessResponse(message="Logged out successfully", data={"logged_out": True})


@router.post("/refresh", response_model=SuccessResponse[AuthUserOut])
def refresh(
    response: Response,
    ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[AuthUserOut]:
    """Rotate the active session token and CSRF token."""
    session_token, csrf_token = rotate_session(db, session_rec=ctx.session, settings=settings)
    _set_auth_cookies(
        response,
        session_token=session_token,
        csrf_token=csrf_token,
        settings=settings,
    )
    return SuccessResponse(
        message="Session refreshed",
        data=build_auth_user_out(db, user=ctx.user, csrf_token=csrf_token),
    )


@router.post("/forgot-password", response_model=SuccessResponse[dict[str, bool]])
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[dict[str, bool]]:
    """Request a password reset without disclosing whether the email exists."""
    request_password_reset(db, email=payload.email, settings=settings)
    return SuccessResponse(
        message="If an account matches that email, password reset instructions have been prepared.",
        data={"accepted": True},
    )


@router.post("/reset-password", response_model=SuccessResponse[dict[str, bool]])
def reset_password(
    payload: ResetPasswordRequest,
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    """Reset password using a valid single-use reset token."""
    reset_password_with_token(
        db,
        raw_token=payload.token,
        new_password=payload.new_password,
    )
    return SuccessResponse(
        message="Password reset successfully. Please sign in with your new password.",
        data={"reset": True},
    )


@router.get("/me", response_model=SuccessResponse[AuthUserOut])
def get_me(
    response: Response,
    ctx: Annotated[AuthenticatedContext, Depends(get_current_context)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[AuthUserOut]:
    """Return the authenticated user's profile, roles, tenant scopes, and a fresh CSRF token."""
    # Re-issue a synchronized CSRF token on /me so page reloads always have a valid token in memory.
    csrf_token = generate_opaque_token()
    ctx.session.csrf_token_hash = hash_token(csrf_token)
    db.commit()
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=settings.session_ttl_minutes * 60,
        httponly=False,
        secure=settings.effective_cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    return SuccessResponse(
        message="Authenticated user retrieved",
        data=build_auth_user_out(db, user=ctx.user, csrf_token=csrf_token),
    )

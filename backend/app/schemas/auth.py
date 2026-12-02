"""Pydantic schemas for Stage 2 authentication, sessions, and tenant memberships."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    """User registration payload.

    Organization memberships are never granted automatically from client-supplied
    tenant identifiers during registration.
    """

    full_name: str = Field(min_length=2, max_length=200)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    account_type: Literal["student", "college", "company"] = "student"


class LoginRequest(BaseModel):
    """User login payload."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class VerifyEmailRequest(BaseModel):
    """Email verification payload."""

    token: str = Field(min_length=16, max_length=256)


class ForgotPasswordRequest(BaseModel):
    """Password reset request payload."""

    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Password reset confirmation payload."""

    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class RoleAssignmentOut(BaseModel):
    """Authorized role and organizational scope returned to the client."""

    role: str
    college_id: str | None = None
    department_id: str | None = None
    batch_id: str | None = None
    company_id: str | None = None


class AuthUserOut(BaseModel):
    """Sanitized authenticated user profile (never includes password_hash)."""

    id: str
    email: EmailStr
    full_name: str
    account_status: str
    email_verified: bool
    roles: list[str]
    assignments: list[RoleAssignmentOut]
    permissions: list[str]
    csrf_token: str | None = None
    last_login_at: datetime | None = None


class RegisterResponseData(BaseModel):
    """Registration outcome without leaking sensitive tokens in production."""

    user_id: str
    email: EmailStr
    account_status: str
    verification_required: bool = True


class StaffInviteRequest(BaseModel):
    """College administrator staff invitation payload."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=200)
    role: str = Field(min_length=2, max_length=64)
    department_id: str | None = None
    batch_id: str | None = None


class StaffUpdateRequest(BaseModel):
    """Update college staff role, department/batch scope, or status."""

    role: str | None = None
    department_id: str | None = None
    batch_id: str | None = None
    status: Literal["active", "invited", "disabled"] | None = None


class CompanyMemberInviteRequest(BaseModel):
    """Company administrator member invitation payload."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=200)
    role: str = Field(min_length=2, max_length=64)


class CompanyMemberUpdateRequest(BaseModel):
    """Update company member role or status."""

    role: str | None = None
    status: Literal["active", "invited", "disabled"] | None = None


class StudentUpdateByCollegeRequest(BaseModel):
    """Permitted college-managed student academic/visibility update."""

    department_id: str | None = None
    batch_id: str | None = None
    location: str | None = None

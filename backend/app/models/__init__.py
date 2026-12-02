"""Export all SQLAlchemy ORM models so Alembic metadata discovery includes them."""

from app.models.audit import AuditLog
from app.models.auth import AuthToken, Role, SessionRecord, User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.company import Company, CompanyMember

__all__ = [
    "AuditLog",
    "AuthToken",
    "Batch",
    "College",
    "Company",
    "CompanyMember",
    "Department",
    "Program",
    "Role",
    "SessionRecord",
    "StudentProfile",
    "User",
    "UserRole",
]

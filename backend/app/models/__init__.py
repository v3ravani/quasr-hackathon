"""Export all SQLAlchemy ORM models so Alembic metadata discovery includes them."""

from app.models.audit import AuditLog
from app.models.auth import AuthToken, Role, SessionRecord, User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.company import Company, CompanyMember
from app.models.integrations import ImportedRecord, PlatformAccount, SyncLog
from app.models.learning import (
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    LearningActivity,
    LearningPath,
)
from app.models.placement import (
    Application,
    ApplicationEvent,
    DriveEligibilityRule,
    EligibilityAppeal,
    JobEligibility,
    JobOpening,
    JobSkill,
    PlacementDrive,
)
from app.models.student import (
    AcademicRecord,
    Achievement,
    Certificate,
    ConsentRecord,
    Experience,
    FileRecord,
    ProfessionalLink,
    Project,
    ResumeConfiguration,
    ResumeVersion,
    Skill,
    StudentSkill,
)
from app.models.verification import SkillEvidence, VerificationRecord

__all__ = [
    "AcademicRecord",
    "Achievement",
    "Application",
    "ApplicationEvent",
    "Assessment",
    "AssessmentAttempt",
    "AssessmentQuestion",
    "AssessmentResponse",
    "AuditLog",
    "AuthToken",
    "Batch",
    "Certificate",
    "College",
    "Company",
    "CompanyMember",
    "ConsentRecord",
    "Department",
    "DriveEligibilityRule",
    "EligibilityAppeal",
    "Experience",
    "FileRecord",
    "ImportedRecord",
    "JobEligibility",
    "JobOpening",
    "JobSkill",
    "LearningActivity",
    "LearningPath",
    "PlacementDrive",
    "PlatformAccount",
    "ProfessionalLink",
    "Program",
    "Project",
    "ResumeConfiguration",
    "ResumeVersion",
    "Role",
    "SessionRecord",
    "Skill",
    "SkillEvidence",
    "StudentProfile",
    "StudentSkill",
    "SyncLog",
    "User",
    "UserRole",
    "VerificationRecord",
]

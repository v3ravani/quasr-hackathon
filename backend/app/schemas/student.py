"""Pydantic schemas for Stage 3 Student Platform APIs."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class StudentProfileUpdateRequest(BaseModel):
    """Editable personal student profile fields."""

    full_name: str | None = Field(default=None, min_length=2, max_length=200)
    phone: str | None = Field(default=None, max_length=32)
    location: str | None = Field(default=None, max_length=200)
    date_of_birth: date | None = None
    profile_visibility: Literal["private", "college_only", "approved_companies"] | None = None


class AcademicRecordCreateRequest(BaseModel):
    """Add an academic qualification record."""

    qualification: str = Field(min_length=2, max_length=120)
    institution: str = Field(min_length=2, max_length=255)
    board_or_university: str | None = Field(default=None, max_length=255)
    score: float = Field(ge=0.0, le=100.0)
    grading_scale: Literal["CGPA_10", "CGPA_4", "PERCENTAGE"] = "CGPA_10"
    start_year: int | None = Field(default=None, ge=1990, le=2035)
    end_year: int | None = Field(default=None, ge=1990, le=2035)
    is_current: bool = False
    active_backlogs: int = Field(default=0, ge=0, le=50)


class SkillCreateRequest(BaseModel):
    """Add a claimed skill to the student profile."""

    skill_name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Technical", max_length=64)
    proficiency: Literal["beginner", "intermediate", "advanced"] | None = None


class SkillEvidenceCreateRequest(BaseModel):
    """Submit supporting evidence for a student skill."""

    evidence_type: Literal[
        "project",
        "github",
        "certificate",
        "assessment",
        "lab",
        "mentor_attestation",
    ]
    source_reference: str = Field(min_length=2, max_length=255)
    evidence_description: str = Field(min_length=5, max_length=2000)


class ProjectCreateRequest(BaseModel):
    """Create or update a student project."""

    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=5, max_length=4000)
    role_contribution: str | None = Field(default=None, max_length=2000)
    project_type: Literal["academic", "personal", "hackathon", "professional"] = "personal"
    technologies: list[str] = Field(default_factory=list)
    repository_url: str | None = Field(default=None, max_length=512)
    project_url: str | None = Field(default=None, max_length=512)
    status: Literal["planned", "ongoing", "completed"] = "completed"
    start_date: date | None = None
    end_date: date | None = None


class CertificateCreateRequest(BaseModel):
    """Add a student certificate entry."""

    title: str = Field(min_length=2, max_length=200)
    issuer: str = Field(min_length=2, max_length=200)
    issue_date: date | None = None
    expiry_date: date | None = None
    credential_id: str | None = Field(default=None, max_length=120)
    credential_url: str | None = Field(default=None, max_length=512)
    file_id: str | None = None


class ExperienceCreateRequest(BaseModel):
    """Add an internship or work experience entry."""

    organization: str = Field(min_length=2, max_length=200)
    role: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=5, max_length=4000)
    technologies: list[str] = Field(default_factory=list)
    start_date: date
    end_date: date | None = None
    is_current: bool = False
    experience_type: Literal["internship", "employment"] = "internship"


class AchievementCreateRequest(BaseModel):
    """Add a student achievement or competition entry."""

    title: str = Field(min_length=2, max_length=200)
    category: str = Field(default="hackathon", max_length=64)
    description: str = Field(min_length=5, max_length=2000)
    organizing_institution: str | None = Field(default=None, max_length=200)
    achievement_date: date | None = None
    rank_or_position: str | None = Field(default=None, max_length=120)
    external_url: str | None = Field(default=None, max_length=512)
    include_in_resume: bool = True


class ProfessionalLinkCreateRequest(BaseModel):
    """Add an external professional link."""

    platform_name: str = Field(min_length=2, max_length=64)
    url: str = Field(min_length=8, max_length=512)
    include_in_resume: bool = True


class ResumeConfigUpdateRequest(BaseModel):
    """Update resume configuration for target-role prioritization."""

    target_role: str = Field(min_length=2, max_length=120)
    template_name: Literal["technical_ats", "project_focused", "academic_compact"] = "technical_ats"
    included_sections: list[str] = Field(default_factory=list)
    custom_summary: str | None = Field(default=None, max_length=2000)


class PlatformConnectRequest(BaseModel):
    """Connect an external coding platform using authorized handle or OAuth."""

    username: str = Field(min_length=1, max_length=120)
    profile_url: str | None = Field(default=None, max_length=512)


class ConsentGrantRequest(BaseModel):
    """Grant or record a purpose-specific consent."""

    purpose: Literal[
        "profile_processing",
        "platform_connection",
        "repo_import",
        "document_processing",
        "company_sharing",
        "assessment",
        "ai_analysis",
        "parental_consent",
    ]
    policy_version: str = Field(default="2026.1", max_length=32)
    is_under_18_guardian_consent: bool = False
    guardian_reference: str | None = Field(default=None, max_length=200)


class MockDriveStartRequest(BaseModel):
    """Start a 3-round mock placement drive for a chosen target role."""

    target_role: str = Field(default="Backend Developer", min_length=2, max_length=120)


class AptitudeSubmitRequest(BaseModel):
    """Submit objective MCQ answers for deterministic aptitude scoring."""

    attempt_id: str
    answers: dict[str, int]


class CodingSubmitRequest(BaseModel):
    """Submit coding solutions for the 2-question machine test."""

    attempt_id: str
    submissions: dict[str, dict[str, str]]  # question_id -> {"language": "python", "code": "..."}


class InterviewSubmitRequest(BaseModel):
    """Submit structured interview responses."""

    attempt_id: str
    answers: dict[str, str]


class LearningPathGenerateRequest(BaseModel):
    """Generate a personalized learning path from skill gaps and assessment reports."""

    target_role: str = Field(min_length=2, max_length=120)
    target_company_id: str | None = None


class LearningActivityUpdateRequest(BaseModel):
    """Update progress or submit project evidence for a learning activity."""

    status: Literal["pending", "in_progress", "completed"]
    submission_notes: str | None = Field(default=None, max_length=2000)
    repository_url: str | None = Field(default=None, max_length=512)


class DriveAppealRequest(BaseModel):
    """Submit an eligibility appeal for a college placement drive."""

    appeal_reason: str = Field(min_length=10, max_length=2000)
    supporting_file_id: str | None = None


class DeletionRequestCreate(BaseModel):
    """Request account or personal data deletion under DPDP controls."""

    reason: str = Field(min_length=5, max_length=1000)
    confirm_export_checked: bool = True


class SyncStatusOut(BaseModel):
    """External integration sync log summary."""

    id: str
    status: str
    records_imported: int
    error_message: str | None
    started_at: datetime
    completed_at: datetime | None

"""Pydantic schemas for Stage 4 College Platform endpoints."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class DepartmentCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    code: str = Field(min_length=1, max_length=64)


class ProgramCreateRequest(BaseModel):
    department_id: str
    name: str = Field(min_length=2, max_length=200)
    degree_type: str = Field(min_length=2, max_length=64)
    duration_years: int = Field(ge=1, le=6)


class BatchCreateRequest(BaseModel):
    program_id: str
    admission_year: int = Field(ge=2000, le=2100)
    graduation_year: int = Field(ge=2000, le=2100)
    batch_name: str = Field(min_length=2, max_length=120)


class StudentCsvImportRequest(BaseModel):
    csv_text: str = Field(min_length=5)


class InterventionCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    skill_name: str = Field(min_length=1, max_length=120)
    department_id: str | None = None
    batch_id: str | None = None


class DriveCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None
    company_id: str | None = None
    job_id: str | None = None
    drive_date: datetime | None = None
    application_deadline: datetime | None = None


class DriveRulePreviewOrPublishRequest(BaseModel):
    min_cgpa: float | None = Field(default=None, ge=0.0, le=10.0)
    max_active_backlogs: int | None = Field(default=None, ge=0)
    required_verified_skills: list[str] = Field(default_factory=list)
    allowed_department_ids: list[str] = Field(default_factory=list)
    change_summary: str = Field(default="TPO rule update", max_length=500)


class AppealReviewRequest(BaseModel):
    status: Literal["approved", "rejected"]
    review_notes: str = Field(min_length=3, max_length=1000)


class CalendarEventCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    event_type: str = Field(default="company_visit", max_length=32)
    start_at: datetime
    end_at: datetime
    drive_id: str | None = None
    batch_id: str | None = None
    location_or_room: str | None = None
    status: Literal["proposed", "pending_approval", "confirmed"] = "confirmed"


class QuestionGenerateRequest(BaseModel):
    target_role: str = Field(default="Backend Developer", min_length=2, max_length=120)
    required_skills: list[str] = Field(default_factory=list)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    count: int = Field(default=3, ge=1, le=10)


class QuestionApproveRequest(BaseModel):
    approved: bool
    notes: str | None = None


class EmailTemplateCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    subject_template: str = Field(min_length=3, max_length=255)
    body_template: str = Field(min_length=5)
    variables: list[str] = Field(default_factory=list)


class OutreachCampaignSendRequest(BaseModel):
    name: str = Field(min_length=3, max_length=200)
    template_id: str | None = None
    recipient_emails: list[str] = Field(min_length=1)


class RecruiterAccessGrantRequest(BaseModel):
    company_id: str
    batch_id: str | None = None
    drive_id: str | None = None


class IntelligenceTriggerRequest(BaseModel):
    window_days: int = Field(default=90, ge=7, le=365)
    horizon_days: int = Field(default=90, ge=7, le=365)
    extra: dict[str, Any] = Field(default_factory=dict)


class AiReviewDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected", "edited"]
    notes: str | None = None

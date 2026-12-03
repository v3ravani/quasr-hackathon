"""Stage 4.4-4.12 ORM models: offers, JD mentions/alerts, risk suggestions, mail contacts, inbound emails, outcomes, fairness."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _uuid_str() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(UTC)


class OfferRecord(Base):
    """Official job offer recorded through `offer_record` approval gate."""

    __tablename__ = "offers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    application_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("applications.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    company_name: Mapped[str] = mapped_column(String(200), nullable=False)
    role: Mapped[str] = mapped_column(String(200), nullable=False)
    ctc: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    joining_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="offered")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class JdSkillMention(Base):
    """Extracted skill mention from an ingested job description."""

    __tablename__ = "jd_skill_mentions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    jd_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("industry_job_descriptions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    requirement_level: Mapped[str] = mapped_column(String(32), nullable=False, default="required")
    snippet_offset: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class SkillGapAlert(Base):
    """Configurable industry demand vs verified cohort supply alert."""

    __tablename__ = "skill_gap_alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    demand_pct: Mapped[float] = mapped_column(Float, nullable=False)
    supply_pct: Mapped[float] = mapped_column(Float, nullable=False)
    gap_pct: Mapped[float] = mapped_column(Float, nullable=False)
    jd_count: Mapped[int] = mapped_column(Integer, nullable=False)
    cohort_size: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="open")
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    intervention_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("cohort_interventions.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class RiskSuggestion(Base):
    """Internal predictive support suggestion invisible to students until officer-confirmed."""

    __tablename__ = "risk_suggestions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    run_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("agent_runs.id", ondelete="SET NULL"), nullable=True
    )
    risk_band: Mapped[str] = mapped_column(String(32), nullable=False)
    readiness_score: Mapped[float] = mapped_column(Float, nullable=False)
    factors_json: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="suggested", index=True)
    support_flag_text: Mapped[str | None] = mapped_column(String(200), nullable=True)
    mentor_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CompanyContact(Base):
    """College-owned company recruiter contact directory for bulk outreach."""

    __tablename__ = "company_contacts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    contact_person: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str] = mapped_column(String(320), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    unsubscribed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_contacted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class InboundEmail(Base):
    """Inbound company email stored as untrusted input for allocation proposals."""

    __tablename__ = "inbound_emails"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_email: Mapped[str] = mapped_column(String(320), nullable=False)
    subject: Mapped[str] = mapped_column(String(300), nullable=False)
    body_text: Mapped[str] = mapped_column(Text, nullable=False)
    in_reply_to: Mapped[str | None] = mapped_column(String(200), nullable=True)
    parsed_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="received")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class DriveAllocationProposal(Base):
    """Ranked slot proposal generated from an inbound company email; requires officer confirmation."""

    __tablename__ = "drive_allocation_proposals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    inbound_email_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("inbound_emails.id", ondelete="CASCADE"), nullable=False
    )
    company_name: Mapped[str] = mapped_column(String(200), nullable=False)
    proposed_slots_json: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False, default=list)
    selected_slot_json: Mapped[dict[str, object] | None] = mapped_column(JSON, nullable=True)
    draft_reply: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    drive_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("placement_drives.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class StudentOutcome(Base):
    """Verified post-graduation outcome for Placement Rate & accreditation exports."""

    __tablename__ = "student_outcomes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    outcome_type: Mapped[str] = mapped_column(String(32), nullable=False)
    organisation: Mapped[str | None] = mapped_column(String(200), nullable=True)
    role: Mapped[str | None] = mapped_column(String(160), nullable=True)
    ctc: Mapped[float | None] = mapped_column(Float, nullable=True)
    source_application_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("applications.id", ondelete="SET NULL"), nullable=True
    )
    verified_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class FairnessFlag(Base):
    """Officer-reviewed four-fifths impact-ratio flag (prompt for review, never automated bias verdict)."""

    __tablename__ = "fairness_flags"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    stage: Mapped[str] = mapped_column(String(32), nullable=False)
    group_dimension: Mapped[str] = mapped_column(String(64), nullable=False)
    group_value: Mapped[str] = mapped_column(String(120), nullable=False)
    group_rate: Mapped[float] = mapped_column(Float, nullable=False)
    highest_rate: Mapped[float] = mapped_column(Float, nullable=False)
    impact_ratio: Mapped[float] = mapped_column(Float, nullable=False)
    group_size: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="open")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

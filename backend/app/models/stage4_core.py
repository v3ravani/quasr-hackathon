"""Stage 4.1-4.3 ORM models: staged bulk import, taxonomy aliases, blueprints, instances, and versioned eligibility."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _uuid_str() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(UTC)


class ImportBatch(Base):
    """Staged CSV/XLSX student bulk-import batch with dry-run summary and file hash."""

    __tablename__ = "import_batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    uploaded_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    file_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="staged")
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    create_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    update_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    reject_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ImportStagingRow(Base):
    """Validated staging row belonging to an `ImportBatch`."""

    __tablename__ = "import_staging_rows"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    batch_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("import_batches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    row_number: Mapped[int] = mapped_column(Integer, nullable=False)
    action: Mapped[str] = mapped_column(String(16), nullable=False)  # create | update | reject
    roll_number: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    email: Mapped[str] = mapped_column(String(320), nullable=False, default="")
    payload_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)


class SkillAlias(Base):
    """Maps normalized skill aliases (e.g. 'k8s') to canonical `skills.id`."""

    __tablename__ = "skill_aliases"
    __table_args__ = (UniqueConstraint("alias_normalized", name="uq_skill_alias_norm"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    alias_name: Mapped[str] = mapped_column(String(120), nullable=False)
    alias_normalized: Mapped[str] = mapped_column(String(120), nullable=False, index=True)


class TaxonomyReviewItem(Base):
    """Unmatched JD terms queued for officer taxonomy curation (alias / new skill / ignore)."""

    __tablename__ = "taxonomy_review_queue"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    term: Mapped[str] = mapped_column(String(120), nullable=False)
    normalized_term: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    resolved_skill_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class DriveBlueprint(Base):
    """Defines mock-drive composition quotas for seeded per-student sampling."""

    __tablename__ = "drive_blueprints"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    aptitude_count: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    coding_count: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    interview_count: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    topic_quotas: Mapped[dict[str, int]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AssessmentInstance(Base):
    """Persisted per-student seeded question set + versions for exact reproducibility."""

    __tablename__ = "assessment_instances"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    attempt_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("assessment_attempts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    blueprint_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("drive_blueprints.id", ondelete="SET NULL"), nullable=True
    )
    attempt_no: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    seed_hex: Mapped[str] = mapped_column(String(64), nullable=False)
    question_refs: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class EligibilityRuleSet(Base):
    """Container for immutable versioned eligibility rule definitions per drive."""

    __tablename__ = "eligibility_rule_sets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    drive_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("placement_drives.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class EligibilityRuleVersion(Base):
    """Immutable versioned JSON Rule DSL snapshot (`all`/`any`/`not`)."""

    __tablename__ = "eligibility_rule_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    rule_set_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("eligibility_rule_sets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    version_no: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    rules_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    created_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class EligibilityResultRecord(Base):
    """Stored, reproducible eligibility decision with inputs snapshot and approval status."""

    __tablename__ = "eligibility_results"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    college_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    drive_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("placement_drives.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rule_version_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("eligibility_rule_versions.id", ondelete="CASCADE"), nullable=False
    )
    inputs_snapshot_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    inputs_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    result: Mapped[str] = mapped_column(String(32), nullable=False)  # ELIGIBLE | NOT_ELIGIBLE | UNDETERMINED
    per_rule_json: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft", index=True)
    appeal_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("eligibility_appeals.id", ondelete="SET NULL"), nullable=True
    )
    evaluated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

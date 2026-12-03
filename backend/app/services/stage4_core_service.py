"""Stage 4.1-4.3 services: staged CSV import, 5-state skill lifecycle, blueprints, and versioned eligibility DSL."""

import csv
import hashlib
import io
import json
import random
import re
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppException
from app.core.privacy import sanitize_spreadsheet_cell
from app.core.security import generate_opaque_token, hash_password, normalize_email
from app.models.auth import User, UserRole
from app.models.college import Department, StudentProfile
from app.models.learning import AssessmentAttempt, AssessmentQuestion
from app.models.placement import EligibilityAppeal, PlacementDrive
from app.models.stage4_core import (
    AssessmentInstance,
    DriveBlueprint,
    EligibilityResultRecord,
    EligibilityRuleSet,
    EligibilityRuleVersion,
    ImportBatch,
    ImportStagingRow,
    SkillAlias,
    TaxonomyReviewItem,
)
from app.models.student import AcademicRecord, Skill, StudentSkill
from app.models.verification import VerificationRecord
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role
from app.services.governance_service import apply_action
from app.tasks.worker import enqueue_job, register_job_handler

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
IMPORT_CSV_TEMPLATE = "full_name,email,roll_number,department_code,cgpa,active_backlogs,location\n"

ALLOWED_SKILL_TRANSITIONS: dict[str, set[str]] = {
    "claimed": {"observed", "evidence_linked", "verified"},
    "observed": {"evidence_linked", "verified"},
    "evidence_linked": {"verified", "expired"},
    "verified": {"expired", "evidence_linked"},
    "expired": {"evidence_linked", "verified"},
}

ALLOWED_DSL_FIELDS = {
    "cgpa",
    "active_backlogs",
    "department",
    "program",
    "batch_year",
    "skill.verified",
    "already_placed",
    "offers_count",
}
ALLOWED_DSL_OPS = {">=", "<=", "==", "!=", "in", "contains"}


# ---------------------------------------------------------------------------
# 4.1 Staged Bulk CSV Student Import & Mentor Assignment
# ---------------------------------------------------------------------------


def stage_student_csv_import(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    csv_text: str,
) -> dict[str, Any]:
    """Parse and validate CSV into staging rows and return a dry-run summary."""
    file_hash = hashlib.sha256(csv_text.encode("utf-8")).hexdigest()
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    depts = {
        d.code.upper(): d
        for d in db.scalars(select(Department).where(Department.college_id == college_id)).all()
    }
    existing_students = {
        s.student_number: s
        for s in db.scalars(
            select(StudentProfile).where(StudentProfile.college_id == college_id)
        ).all()
        if s.student_number
    }

    batch = ImportBatch(
        college_id=college_id,
        uploaded_by=actor_id,
        file_hash=file_hash,
        status="staged",
    )
    db.add(batch)
    db.flush()

    seen_rolls: set[str] = set()
    seen_emails: set[str] = set()
    errors: list[dict[str, Any]] = []
    create_c = update_c = reject_c = total = 0

    for idx, raw in enumerate(reader, start=1):
        total += 1
        email = normalize_email(raw.get("email") or "")
        roll = (raw.get("roll_number") or "").strip()
        full_name = (raw.get("full_name") or "").strip()
        dept_code = (raw.get("department_code") or "").strip().upper()
        cgpa_raw = (raw.get("cgpa") or "").strip()
        backlogs_raw = (raw.get("active_backlogs") or "0").strip()

        row_err: str | None = None
        if not full_name:
            row_err = "Missing full_name"
        elif not _EMAIL_RE.match(email):
            row_err = f"Malformed email: {sanitize_spreadsheet_cell(email)}"
        elif not roll:
            row_err = "Missing roll_number"
        elif roll in seen_rolls or email in seen_emails:
            row_err = f"Duplicate roll_number or email in file: {sanitize_spreadsheet_cell(roll)}"
        elif dept_code and dept_code not in depts:
            row_err = f"Unknown department_code: {sanitize_spreadsheet_cell(dept_code)}"

        if cgpa_raw and not row_err:
            try:
                cgpa_val = float(cgpa_raw)
                if cgpa_val < 0 or cgpa_val > 10:
                    row_err = "CGPA out of 0-10 range"
            except ValueError:
                row_err = "Invalid CGPA value"

        seen_rolls.add(roll)
        seen_emails.add(email)

        if row_err:
            action = "reject"
            reject_c += 1
            errors.append({"row": idx, "roll_number": sanitize_spreadsheet_cell(roll), "error": row_err})
        elif roll in existing_students:
            action = "update"
            update_c += 1
        else:
            action = "create"
            create_c += 1

        db.add(
            ImportStagingRow(
                batch_id=batch.id,
                college_id=college_id,
                row_number=idx,
                action=action,
                roll_number=roll,
                email=email,
                payload_json={
                    "full_name": sanitize_spreadsheet_cell(full_name),
                    "department_id": depts[dept_code].id if dept_code in depts else None,
                    "cgpa": float(cgpa_raw) if cgpa_raw and not row_err else None,
                    "active_backlogs": int(backlogs_raw) if backlogs_raw.isdigit() else 0,
                    "location": sanitize_spreadsheet_cell((raw.get("location") or "").strip()),
                },
                error_message=row_err,
            )
        )

    batch.total_rows = total
    batch.create_count = create_c
    batch.update_count = update_c
    batch.reject_count = reject_c

    record_audit_event(
        db,
        action="college.students.import_staged",
        entity_type="import_batch",
        entity_id=batch.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"file_hash": file_hash, "total": total, "reject": reject_c},
    )
    db.commit()
    return {
        "batch_id": batch.id,
        "file_hash": file_hash,
        "total_rows": total,
        "create_count": create_c,
        "update_count": update_c,
        "reject_count": reject_c,
        "errors": errors,
    }


def _execute_import_batch_job(db: Session, job: Any) -> dict[str, Any]:
    batch_id = str(job.payload_json["batch_id"])
    college_id = str(job.college_id)
    actor_id = str(job.payload_json["actor_id"])
    batch = db.scalar(
        select(ImportBatch).where(ImportBatch.id == batch_id, ImportBatch.college_id == college_id)
    )
    if batch is None:
        raise AppException(message="Import batch not found", code="RESOURCE_NOT_FOUND", status_code=404)
    if batch.status == "completed":
        return {"already_completed": True, "created": 0, "updated": 0}

    rows = list(
        db.scalars(
            select(ImportStagingRow).where(
                ImportStagingRow.batch_id == batch_id,
                ImportStagingRow.college_id == college_id,
                ImportStagingRow.action != "reject",
            )
        ).all()
    )
    stu_role = get_or_create_role(db, "student")
    created = updated = 0

    for row in rows:
        p = row.payload_json or {}
        existing_sp = db.scalar(
            select(StudentProfile).where(
                StudentProfile.college_id == college_id,
                StudentProfile.student_number == row.roll_number,
            )
        )
        if existing_sp is not None:
            if p.get("department_id"):
                existing_sp.department_id = str(p["department_id"])
            if p.get("location"):
                existing_sp.location = str(p["location"])
            updated += 1
            continue

        user = db.scalar(select(User).where(User.email == row.email))
        if user is None:
            user = User(
                email=row.email,
                password_hash=hash_password(generate_opaque_token(12)),
                full_name=str(p.get("full_name") or row.roll_number),
                account_status="active",
                email_verified=False,
            )
            db.add(user)
            db.flush()
            db.add(
                UserRole(
                    user_id=user.id,
                    role_id=stu_role.id,
                    college_id=college_id,
                    department_id=p.get("department_id"),
                )
            )
        sp = StudentProfile(
            user_id=user.id,
            college_id=college_id,
            department_id=p.get("department_id"),
            student_number=row.roll_number,
            location=str(p.get("location") or ""),
        )
        db.add(sp)
        db.flush()
        if p.get("cgpa") is not None:
            db.add(
                AcademicRecord(
                    student_id=sp.id,
                    qualification="Undergraduate",
                    institution="College Import",
                    score=float(p["cgpa"]),
                    active_backlogs=int(p.get("active_backlogs") or 0),
                    is_current=True,
                    record_source="college_import",
                    verification_status="verified",
                    verified_by=actor_id,
                    verified_at=datetime.now(UTC),
                )
            )
        created += 1

    batch.status = "completed"
    record_audit_event(
        db,
        action="college.students.import_applied",
        entity_type="import_batch",
        entity_id=batch.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"file_hash": batch.file_hash, "created": created, "updated": updated},
    )
    return {"created": created, "updated": updated, "rejected": batch.reject_count}


register_job_handler("bulk_student_import", _execute_import_batch_job)


def confirm_student_csv_import(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    batch_id: str,
) -> dict[str, Any]:
    """Enqueue an idempotent background job to apply a staged student import batch."""
    batch = db.scalar(
        select(ImportBatch).where(ImportBatch.id == batch_id, ImportBatch.college_id == college_id)
    )
    if batch is None:
        raise AppException(message="Import batch not found", code="RESOURCE_NOT_FOUND", status_code=404)
    job = enqueue_job(
        db,
        job_type="bulk_student_import",
        college_id=college_id,
        payload={"batch_id": batch.id, "actor_id": actor_id},
        idempotency_key=f"import:{batch.id}",
    )
    return {"job_id": job.id, "batch_id": batch.id, "status": job.status}


# ---------------------------------------------------------------------------
# 4.2 Skill Lifecycle (5 States), Expiry Sweep, Aliases, & Seeded Blueprints
# ---------------------------------------------------------------------------


def transition_skill_state(
    db: Session,
    *,
    student_skill: StudentSkill,
    new_status: str,
    actor_id: str | None,
    reason: str,
) -> VerificationRecord:
    """Enforce valid 5-state skill transitions and record immutable verification history."""
    current = student_skill.status
    allowed = ALLOWED_SKILL_TRANSITIONS.get(current, set())
    if new_status != current and new_status not in allowed:
        raise AppException(
            message=f"Illegal skill state transition: {current} -> {new_status}",
            code="INVALID_STATE_TRANSITION",
            status_code=422,
        )
    student_skill.status = new_status
    rec = VerificationRecord(
        student_skill_id=student_skill.id,
        status=new_status,
        verification_method="policy_engine" if actor_id is None else "mentor_attestation",
        reviewer_id=actor_id,
        reason=reason,
    )
    db.add(rec)
    record_audit_event(
        db,
        action=f"student.skill.transition.{new_status}",
        entity_type="student_skill",
        entity_id=student_skill.id,
        actor_id=actor_id,
        previous_value={"status": current},
        new_value={"status": new_status, "reason": reason},
    )
    db.flush()
    return rec


def run_skill_expiry_sweep(db: Session) -> dict[str, Any]:
    """Scheduled sweep marking expired `verified` skills whose latest `expires_at <= now`."""
    now = datetime.now(UTC)
    verified_skills = list(
        db.scalars(select(StudentSkill).where(StudentSkill.status == "verified")).all()
    )
    expired_count = 0
    for ss in verified_skills:
        latest = db.scalar(
            select(VerificationRecord)
            .where(VerificationRecord.student_skill_id == ss.id, VerificationRecord.status == "verified")
            .order_by(VerificationRecord.verified_at.desc())
        )
        if latest and latest.expires_at:
            exp = latest.expires_at if latest.expires_at.tzinfo else latest.expires_at.replace(tzinfo=UTC)
            if exp <= now:
                transition_skill_state(
                    db,
                    student_skill=ss,
                    new_status="expired",
                    actor_id=None,
                    reason="Verification validity window expired",
                )
                expired_count += 1
    db.commit()
    return {"expired_count": expired_count}


def resolve_skill_by_name_or_alias(db: Session, term: str) -> Skill | None:
    """Resolve a skill term via canonical `skills.normalized_name` or `skill_aliases`."""
    norm = term.strip().lower()
    sk = db.scalar(select(Skill).where(Skill.normalized_name == norm))
    if sk is not None:
        return sk
    alias = db.scalar(select(SkillAlias).where(SkillAlias.alias_normalized == norm))
    if alias is not None:
        return db.scalar(select(Skill).where(Skill.id == alias.skill_id))
    return None


def sample_blueprint_for_student(
    db: Session,
    *,
    college_id: str,
    student_id: str,
    blueprint_id: str,
    attempt_id: str,
    attempt_no: int = 1,
) -> AssessmentInstance:
    """Deterministically sample approved questions per blueprint quotas and persist `AssessmentInstance`."""
    bp = db.scalar(
        select(DriveBlueprint).where(
            DriveBlueprint.id == blueprint_id,
            DriveBlueprint.college_id == college_id,
        )
    )
    if bp is None:
        raise AppException(message="Blueprint not found", code="RESOURCE_NOT_FOUND", status_code=404)

    seed_hex = hashlib.sha256(f"{student_id}:{blueprint_id}:{attempt_no}".encode("utf-8")).hexdigest()
    rng = random.Random(int(seed_hex[:16], 16))

    approved_apt = list(
        db.scalars(
            select(AssessmentQuestion).where(
                AssessmentQuestion.question_type == "aptitude_mcq",
                AssessmentQuestion.review_status == "approved",
            )
        ).all()
    )
    if len(approved_apt) < bp.aptitude_count:
        raise AppException(
            message=f"Insufficient approved aptitude pool: need {bp.aptitude_count}, found {len(approved_apt)}",
            code="POOL_TOO_SMALL",
            status_code=422,
        )
    selected_apt = rng.sample(approved_apt, bp.aptitude_count)

    approved_code = list(
        db.scalars(
            select(AssessmentQuestion).where(
                AssessmentQuestion.question_type == "coding",
                AssessmentQuestion.review_status == "approved",
            )
        ).all()
    )
    if len(approved_code) < bp.coding_count:
        raise AppException(
            message=f"Insufficient approved coding pool: need {bp.coding_count}, found {len(approved_code)}",
            code="POOL_TOO_SMALL",
            status_code=422,
        )
    selected_code = rng.sample(approved_code, bp.coding_count)

    refs = [
        {"question_id": q.id, "version": q.version, "question_type": q.question_type}
        for q in (selected_apt + selected_code)
    ]
    inst = AssessmentInstance(
        attempt_id=attempt_id,
        student_id=student_id,
        blueprint_id=bp.id,
        attempt_no=attempt_no,
        seed_hex=seed_hex,
        question_refs=refs,
    )
    db.add(inst)
    db.flush()
    return inst


# ---------------------------------------------------------------------------
# 4.3 Versioned Eligibility Engine (JSON Rule DSL)
# ---------------------------------------------------------------------------


def validate_rule_dsl(node: dict[str, Any]) -> None:
    """Validate recursive `all`/`any`/`not` JSON Rule DSL against allowed fields & operators."""
    if not isinstance(node, dict):
        raise AppException(message="Rule DSL node must be an object", code="VALIDATION_ERROR", status_code=422)
    for key in ("all", "any"):
        if key in node:
            children = node[key]
            if not isinstance(children, list):
                raise AppException(message=f"'{key}' must be a list", code="VALIDATION_ERROR", status_code=422)
            for child in children:
                validate_rule_dsl(child)
            return
    if "not" in node:
        validate_rule_dsl(node["not"])
        return

    field = node.get("field")
    op = node.get("op")
    if field not in ALLOWED_DSL_FIELDS:
        raise AppException(message=f"Unsupported rule field: {field}", code="VALIDATION_ERROR", status_code=422)
    if op not in ALLOWED_DSL_OPS:
        raise AppException(message=f"Unsupported rule operator: {op}", code="VALIDATION_ERROR", status_code=422)


def create_eligibility_rule_version(
    db: Session,
    *,
    college_id: str,
    drive_id: str,
    rules_json: dict[str, Any],
    actor_id: str,
) -> EligibilityRuleVersion:
    """Create an immutable versioned rule snapshot for a drive."""
    validate_rule_dsl(rules_json)
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)

    rset = db.scalar(
        select(EligibilityRuleSet).where(
            EligibilityRuleSet.drive_id == drive_id,
            EligibilityRuleSet.college_id == college_id,
        )
    )
    if rset is None:
        rset = EligibilityRuleSet(college_id=college_id, drive_id=drive_id)
        db.add(rset)
        db.flush()

    latest = db.scalar(
        select(EligibilityRuleVersion)
        .where(
            EligibilityRuleVersion.rule_set_id == rset.id,
            EligibilityRuleVersion.college_id == college_id,
        )
        .order_by(EligibilityRuleVersion.version_no.desc())
    )
    next_ver = (latest.version_no + 1) if latest is not None else 1
    content_hash = hashlib.sha256(
        json.dumps(rules_json, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()

    ver = EligibilityRuleVersion(
        rule_set_id=rset.id,
        college_id=college_id,
        version_no=next_ver,
        rules_json=rules_json,
        content_hash=content_hash,
        created_by=actor_id,
    )
    db.add(ver)
    record_audit_event(
        db,
        action="college.eligibility.rule_version_created",
        entity_type="eligibility_rule_version",
        entity_id=ver.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"drive_id": drive_id, "version_no": next_ver, "content_hash": content_hash},
    )
    db.commit()
    db.refresh(ver)
    return ver


def _eval_leaf(
    leaf: dict[str, Any],
    inputs: dict[str, Any],
    per_rule: list[dict[str, Any]],
) -> str:
    field = str(leaf["field"])
    op = str(leaf["op"])
    expected = leaf["value"]
    actual = inputs.get(field)

    if actual is None:
        per_rule.append(
            {
                "rule_id": leaf.get("id") or field,
                "field": field,
                "expected": expected,
                "actual": None,
                "passed": False,
                "reason_code": "MISSING_DATA",
            }
        )
        return "UNDETERMINED"

    passed = False
    if op == ">=":
        passed = float(actual) >= float(expected)
    elif op == "<=":
        passed = float(actual) <= float(expected)
    elif op == "==":
        passed = actual == expected
    elif op == "!=":
        passed = actual != expected
    elif op == "in":
        passed = actual in (expected if isinstance(expected, list) else [expected])
    elif op == "contains":
        passed = str(expected).lower() in [str(x).lower() for x in (actual or [])]

    reason_code = "OK" if passed else f"{field.upper().replace('.', '_')}_FAILED"
    per_rule.append(
        {
            "rule_id": leaf.get("id") or field,
            "field": field,
            "expected": expected,
            "actual": actual,
            "passed": passed,
            "reason_code": reason_code,
        }
    )
    return "ELIGIBLE" if passed else "NOT_ELIGIBLE"


def _eval_node(node: dict[str, Any], inputs: dict[str, Any], per_rule: list[dict[str, Any]]) -> str:
    if "all" in node:
        res = [_eval_node(c, inputs, per_rule) for c in node["all"]]
        if "NOT_ELIGIBLE" in res:
            return "NOT_ELIGIBLE"
        if "UNDETERMINED" in res:
            return "UNDETERMINED"
        return "ELIGIBLE"
    if "any" in node:
        res = [_eval_node(c, inputs, per_rule) for c in node["any"]]
        if "ELIGIBLE" in res:
            return "ELIGIBLE"
        if "UNDETERMINED" in res:
            return "UNDETERMINED"
        return "NOT_ELIGIBLE"
    if "not" in node:
        inner = _eval_node(node["not"], inputs, per_rule)
        if inner == "ELIGIBLE":
            return "NOT_ELIGIBLE"
        if inner == "NOT_ELIGIBLE":
            return "ELIGIBLE"
        return "UNDETERMINED"
    return _eval_leaf(node, inputs, per_rule)


def build_verified_student_inputs(db: Session, student: StudentProfile) -> dict[str, Any]:
    """Collect college-verified academic fields and verified skills for eligibility evaluation."""
    academic = db.scalar(
        select(AcademicRecord).where(
            AcademicRecord.student_id == student.id,
            AcademicRecord.verification_status == "verified",
        )
    )
    verified_skills = [
        ss.skill.normalized_name
        for ss in db.scalars(
            select(StudentSkill)
            .options(joinedload(StudentSkill.skill))
            .where(StudentSkill.student_id == student.id, StudentSkill.status == "verified")
        ).all()
    ]
    return {
        "cgpa": academic.score if academic else None,
        "active_backlogs": academic.active_backlogs if academic else None,
        "department": student.department_id,
        "program": student.program_id,
        "skill.verified": verified_skills,
    }


def evaluate_and_store_eligibility(
    db: Session,
    *,
    college_id: str,
    drive_id: str,
    rule_version: EligibilityRuleVersion,
    publish_now: bool = False,
    actor_id: str | None = None,
) -> list[EligibilityResultRecord]:
    """Evaluate all college students against `rule_version` and store `draft` or `published` rows."""
    if publish_now:
        apply_action(
            db,
            college_id=college_id,
            action_type="eligibility_results_publish",
            subject_type="eligibility_rule_version",
            subject_id=rule_version.id,
            payload={"drive_id": drive_id, "rule_version_id": rule_version.id},
            actor_id=actor_id,
        )

    students = list(
        db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all()
    )
    created: list[EligibilityResultRecord] = []
    target_status = "published" if publish_now else "draft"

    for stu in students:
        inputs = build_verified_student_inputs(db, stu)
        per_rule: list[dict[str, Any]] = []
        verdict = _eval_node(rule_version.rules_json, inputs, per_rule)
        inputs_hash = hashlib.sha256(
            json.dumps(inputs, sort_keys=True, separators=(",", ":")).encode("utf-8")
        ).hexdigest()

        if publish_now:
            for old in db.scalars(
                select(EligibilityResultRecord).where(
                    EligibilityResultRecord.college_id == college_id,
                    EligibilityResultRecord.drive_id == drive_id,
                    EligibilityResultRecord.student_id == stu.id,
                    EligibilityResultRecord.status == "published",
                )
            ).all():
                old.status = "superseded"

        rec = EligibilityResultRecord(
            college_id=college_id,
            drive_id=drive_id,
            student_id=stu.id,
            rule_version_id=rule_version.id,
            inputs_snapshot_json=inputs,
            inputs_hash=inputs_hash,
            result=verdict,
            per_rule_json=per_rule,
            status=target_status,
        )
        db.add(rec)
        created.append(rec)

    if publish_now:
        rule_version.published_at = datetime.now(UTC)

    db.commit()
    return created


def decide_eligibility_appeal_with_override(
    db: Session,
    *,
    college_id: str,
    appeal_id: str,
    decision: str,
    reason: str,
    actor_id: str,
) -> EligibilityAppeal:
    """Resolve a student eligibility appeal through `apply_action` and append an override row."""
    appeal = db.scalar(select(EligibilityAppeal).where(EligibilityAppeal.id == appeal_id))
    if appeal is None:
        raise AppException(message="Appeal not found", code="RESOURCE_NOT_FOUND", status_code=404)
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == appeal.drive_id,
            PlacementDrive.college_id == college_id,
        )
    )
    if drive is None:
        raise AppException(message="Appeal not found in college", code="RESOURCE_NOT_FOUND", status_code=404)

    apply_action(
        db,
        college_id=college_id,
        action_type="eligibility_appeal_decision",
        subject_type="eligibility_appeal",
        subject_id=appeal.id,
        payload={"appeal_id": appeal.id, "decision": decision},
        actor_id=actor_id,
    )

    appeal.review_status = decision
    appeal.reviewer_id = actor_id
    appeal.override_reason = reason
    appeal.reviewed_at = datetime.now(UTC)

    if decision == "approved":
        latest_ver = db.scalar(
            select(EligibilityRuleVersion)
            .where(EligibilityRuleVersion.college_id == college_id)
            .order_by(EligibilityRuleVersion.version_no.desc())
        )
        if latest_ver is not None:
            db.add(
                EligibilityResultRecord(
                    college_id=college_id,
                    drive_id=appeal.drive_id,
                    student_id=appeal.student_id,
                    rule_version_id=latest_ver.id,
                    inputs_snapshot_json={"override_reason": reason},
                    inputs_hash=hashlib.sha256(reason.encode("utf-8")).hexdigest(),
                    result="ELIGIBLE",
                    per_rule_json=[{"rule_id": "appeal_override", "passed": True, "reason_code": "APPEAL_OVERTURNED"}],
                    status="override",
                    appeal_id=appeal.id,
                )
            )
    record_audit_event(
        db,
        action=f"college.eligibility.appeal.{decision}",
        entity_type="eligibility_appeal",
        entity_id=appeal.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"decision": decision, "reason": reason},
    )
    db.commit()
    db.refresh(appeal)
    return appeal

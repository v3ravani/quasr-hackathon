"""Student-scoped API endpoints (`/api/v1/student/*`) for Stage 3."""

from datetime import UTC, date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.models.learning import AssessmentAttempt, LearningActivity, LearningPath
from app.models.placement import (
    Application,
    ApplicationEvent,
    EligibilityAppeal,
    PlacementDrive,
)
from app.models.student import (
    AcademicRecord,
    Achievement,
    Certificate,
    ConsentRecord,
    Experience,
    ProfessionalLink,
    Project,
    ResumeConfiguration,
    ResumeVersion,
    Skill,
    StudentSkill,
)
from app.models.verification import SkillEvidence, VerificationRecord
from app.repositories.tenant_repository import get_own_student_profile
from app.schemas.common import SuccessResponse
from app.schemas.student import (
    AcademicRecordCreateRequest,
    AchievementCreateRequest,
    AptitudeSubmitRequest,
    CertificateCreateRequest,
    CodingSubmitRequest,
    ConsentGrantRequest,
    DeletionRequestCreate,
    DriveAppealRequest,
    ExperienceCreateRequest,
    InterviewSubmitRequest,
    LearningActivityUpdateRequest,
    LearningPathGenerateRequest,
    MockDriveStartRequest,
    ProfessionalLinkCreateRequest,
    ProjectCreateRequest,
    ResumeConfigUpdateRequest,
    SkillCreateRequest,
    SkillEvidenceCreateRequest,
    StudentProfileUpdateRequest,
)
from app.services.assessment_service import (
    compute_company_skill_matches,
    evaluate_aptitude_submission,
    evaluate_coding_submission,
    evaluate_drive_eligibility,
    evaluate_interview_submission,
    generate_learning_path,
    start_mock_drive_session,
)
from app.services.audit_service import record_audit_event
from app.services.student_profile_service import (
    build_student_resume_payload,
    calculate_profile_completeness,
    evaluate_skill_verification,
    get_or_create_skill,
    get_student_overview,
    render_resume_pdf,
    require_owned_record,
)
from app.services.student_seed import seed_stage3_catalog

router = APIRouter(prefix="/student", tags=["student"])


def _ensure_catalog(db: Session) -> None:
    if db.scalar(select(Skill)) is None:
        seed_stage3_catalog(db)


def _is_under_18(dob: date | None) -> bool:
    if dob is None:
        return False
    today = datetime.now(UTC).date()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    return age < 18


@router.get("/overview", response_model=SuccessResponse[dict[str, object]])
def get_overview(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return real-data overview summary for the Student Dashboard."""
    _ensure_catalog(db)
    student = get_own_student_profile(db, ctx)
    data = get_student_overview(db, student=student, full_name=ctx.user.full_name)
    return SuccessResponse(message="Student overview retrieved", data=data)


@router.get("/profile", response_model=SuccessResponse[dict[str, object]])
def get_student_profile(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return only the authenticated student's own profile."""
    profile = get_own_student_profile(db, ctx)
    return SuccessResponse(
        message="Student profile retrieved",
        data={
            "id": profile.id,
            "user_id": profile.user_id,
            "full_name": ctx.user.full_name,
            "email": ctx.user.email,
            "college_id": profile.college_id,
            "department_id": profile.department_id,
            "batch_id": profile.batch_id,
            "student_number": profile.student_number,
            "phone": profile.phone,
            "location": profile.location,
            "date_of_birth": profile.date_of_birth.isoformat() if profile.date_of_birth else None,
            "is_under_18": _is_under_18(profile.date_of_birth),
            "profile_visibility": profile.profile_visibility,
            "profile_completion": profile.profile_completion,
            "updated_at": profile.updated_at,
        },
    )


@router.patch("/profile", response_model=SuccessResponse[dict[str, object]])
def update_student_profile(
    payload: StudentProfileUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update editable personal student profile fields."""
    profile = get_own_student_profile(db, ctx)
    if payload.full_name is not None:
        ctx.user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        profile.phone = payload.phone.strip() or None
    if payload.location is not None:
        profile.location = payload.location.strip() or None
    if payload.date_of_birth is not None:
        profile.date_of_birth = payload.date_of_birth
    if payload.profile_visibility is not None:
        if _is_under_18(profile.date_of_birth) and payload.profile_visibility == "approved_companies":
            guardian = db.scalar(
                select(ConsentRecord).where(
                    ConsentRecord.student_id == profile.id,
                    ConsentRecord.purpose == "parental_consent",
                    ConsentRecord.status == "granted",
                    ConsentRecord.is_under_18_guardian_consent.is_(True),
                )
            )
            if guardian is None:
                raise AppException(
                    message="Under-18 students require verifiable guardian consent before sharing with companies.",
                    code="PARENTAL_CONSENT_REQUIRED",
                    status_code=403,
                )
        profile.profile_visibility = payload.profile_visibility

    record_audit_event(
        db,
        action="student.profile.update",
        entity_type="student_profile",
        entity_id=profile.id,
        actor_id=ctx.user.id,
    )
    db.commit()
    completeness = calculate_profile_completeness(db, profile)
    return SuccessResponse(
        message="Profile updated",
        data={"id": profile.id, "profile_completion": completeness["percentage"]},
    )


@router.get("/profile/completion", response_model=SuccessResponse[dict[str, object]])
def get_profile_completion(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return section-by-section profile completeness."""
    profile = get_own_student_profile(db, ctx)
    return SuccessResponse(
        message="Profile completeness retrieved",
        data=calculate_profile_completeness(db, profile),
    )


# --- Academics ---
@router.get("/academics", response_model=SuccessResponse[list[dict[str, object]]])
def list_academics(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(db.scalars(select(AcademicRecord).where(AcademicRecord.student_id == student.id)).all())
    return SuccessResponse(
        message="Academic records retrieved",
        data=[
            {
                "id": r.id,
                "qualification": r.qualification,
                "institution": r.institution,
                "board_or_university": r.board_or_university,
                "score": r.score,
                "grading_scale": r.grading_scale,
                "start_year": r.start_year,
                "end_year": r.end_year,
                "is_current": r.is_current,
                "active_backlogs": r.active_backlogs,
                "record_source": r.record_source,
            }
            for r in rows
        ],
    )


@router.post("/academics", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_academic(
    payload: AcademicRecordCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    rec = AcademicRecord(student_id=student.id, **payload.model_dump())
    db.add(rec)
    db.commit()
    db.refresh(rec)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Academic record added", data={"id": rec.id})


@router.delete("/academics/{record_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_academic(
    record_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    rec = require_owned_record(
        db.scalar(select(AcademicRecord).where(AcademicRecord.id == record_id)),
        student.id,
        "Academic record",
    )
    db.delete(rec)
    db.commit()
    return SuccessResponse(message="Academic record removed", data={"deleted": True})


# --- Skills & Verification ---
@router.get("/skills", response_model=SuccessResponse[list[dict[str, object]]])
def list_skills(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    _ensure_catalog(db)
    student = get_own_student_profile(db, ctx)
    rows = list(
        db.scalars(
            select(StudentSkill)
            .options(joinedload(StudentSkill.skill))
            .where(StudentSkill.student_id == student.id)
        ).all()
    )
    result = []
    for ss in rows:
        evidences = list(
            db.scalars(
                select(SkillEvidence)
                .where(
                    SkillEvidence.student_id == student.id,
                    SkillEvidence.skill_id == ss.skill_id,
                )
                .order_by(SkillEvidence.submitted_at.desc())
            ).all()
        )
        ev_count = len(evidences)
        latest_ver = db.scalar(
            select(VerificationRecord)
            .where(VerificationRecord.student_skill_id == ss.id)
            .order_by(VerificationRecord.verified_at.desc())
        )
        strong_types = {"assessment", "certificate", "mentor_attestation", "lab"}
        has_strong = any(e.evidence_type in strong_types for e in evidences)
        distinct_sources = {e.source_reference for e in evidences}
        if ss.status == "verified":
            confidence = 0.95 if has_strong and len(distinct_sources) >= 2 else 0.85
            missing: list[str] = []
        elif ev_count > 0:
            confidence = 0.45
            missing = [
                "Requires an assessment, certificate, mentor attestation, or a second independent evidence source."
            ]
        else:
            confidence = 0.1
            missing = ["No supporting repository, project, certificate, or assessment linked yet."]

        result.append(
            {
                "id": ss.id,
                "skill_id": ss.skill_id,
                "name": ss.skill.name,
                "category": ss.skill.category,
                "status": ss.status,
                "proficiency": ss.proficiency,
                "source": ss.source,
                "evidence_count": ev_count,
                "evidence_source": evidences[0].evidence_type if evidences else None,
                "supporting_reference": evidences[0].source_reference if evidences else None,
                "confidence_score": confidence,
                "missing_or_insufficient_evidence": missing,
                "verification_method": latest_ver.verification_method if latest_ver else None,
                "verified_at": latest_ver.verified_at if latest_ver else None,
                "expires_at": latest_ver.expires_at if latest_ver else None,
                "reason": latest_ver.reason if latest_ver else "Claimed manually; awaiting evidence.",
            }
        )
    return SuccessResponse(message="Student skills retrieved", data=result)


@router.post("/skills", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_skill(
    payload: SkillCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Add a skill in `claimed` status (never auto-verified without evidence)."""
    student = get_own_student_profile(db, ctx)
    skill = get_or_create_skill(db, name=payload.skill_name, category=payload.category)
    existing = db.scalar(
        select(StudentSkill).where(
            StudentSkill.student_id == student.id,
            StudentSkill.skill_id == skill.id,
        )
    )
    if existing is not None:
        raise AppException(message="Skill already added", code="RESOURCE_CONFLICT", status_code=409)

    ss = StudentSkill(
        student_id=student.id,
        skill_id=skill.id,
        status="claimed",
        proficiency=payload.proficiency,
        source="student",
    )
    db.add(ss)
    db.commit()
    db.refresh(ss)
    calculate_profile_completeness(db, student)
    return SuccessResponse(
        message="Skill added as Claimed",
        data={"id": ss.id, "name": skill.name, "status": ss.status},
    )


@router.delete("/skills/{student_skill_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_skill(
    student_skill_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    ss = require_owned_record(
        db.scalar(select(StudentSkill).where(StudentSkill.id == student_skill_id)),
        student.id,
        "Student skill",
    )
    db.delete(ss)
    db.commit()
    return SuccessResponse(message="Skill removed", data={"deleted": True})


@router.get("/skills/{student_skill_id}/evidence", response_model=SuccessResponse[list[dict[str, object]]])
def list_skill_evidence(
    student_skill_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    ss = require_owned_record(
        db.scalar(select(StudentSkill).where(StudentSkill.id == student_skill_id)),
        student.id,
        "Student skill",
    )
    rows = list(
        db.scalars(
            select(SkillEvidence).where(
                SkillEvidence.student_id == student.id,
                SkillEvidence.skill_id == ss.skill_id,
            )
        ).all()
    )
    return SuccessResponse(
        message="Skill evidence retrieved",
        data=[
            {
                "id": e.id,
                "evidence_type": e.evidence_type,
                "source_reference": e.source_reference,
                "evidence_description": e.evidence_description,
                "processing_state": e.processing_state,
                "submitted_at": e.submitted_at,
            }
            for e in rows
        ],
    )


@router.post("/skills/{student_skill_id}/evidence", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_skill_evidence(
    student_skill_id: str,
    payload: SkillEvidenceCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Submit evidence for a skill and run deterministic verification rules."""
    student = get_own_student_profile(db, ctx)
    ss = require_owned_record(
        db.scalar(select(StudentSkill).where(StudentSkill.id == student_skill_id)),
        student.id,
        "Student skill",
    )
    ev = SkillEvidence(
        student_id=student.id,
        skill_id=ss.skill_id,
        evidence_type=payload.evidence_type,
        source_reference=payload.source_reference.strip(),
        evidence_description=payload.evidence_description.strip(),
        processing_state="evidence_linked",
    )
    db.add(ev)
    db.flush()

    ver_rec = evaluate_skill_verification(db, student=student, student_skill=ss)
    record_audit_event(
        db,
        action="student.skill.evidence_submitted",
        entity_type="student_skill",
        entity_id=ss.id,
        actor_id=ctx.user.id,
        new_value={"status": ss.status, "evidence_type": payload.evidence_type},
    )
    db.commit()
    return SuccessResponse(
        message="Evidence submitted and verification evaluated",
        data={"evidence_id": ev.id, "skill_status": ss.status, "reason": ver_rec.reason},
    )


@router.post("/skills/{student_skill_id}/review-request", response_model=SuccessResponse[dict[str, object]])
def request_skill_review(
    student_skill_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    ss = require_owned_record(
        db.scalar(select(StudentSkill).where(StudentSkill.id == student_skill_id)),
        student.id,
        "Student skill",
    )
    ver_rec = evaluate_skill_verification(
        db, student=student, student_skill=ss, force_manual_review=True
    )
    return SuccessResponse(
        message="Manual verification review requested",
        data={"verification_record_id": ver_rec.id, "review_status": ver_rec.review_status},
    )


@router.get("/skills/{student_skill_id}/history", response_model=SuccessResponse[list[dict[str, object]]])
def get_skill_history(
    student_skill_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    ss = require_owned_record(
        db.scalar(select(StudentSkill).where(StudentSkill.id == student_skill_id)),
        student.id,
        "Student skill",
    )
    rows = list(
        db.scalars(
            select(VerificationRecord)
            .where(VerificationRecord.student_skill_id == ss.id)
            .order_by(VerificationRecord.verified_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Verification history retrieved",
        data=[
            {
                "id": r.id,
                "status": r.status,
                "verification_method": r.verification_method,
                "rule_version": r.rule_version,
                "review_status": r.review_status,
                "reason": r.reason,
                "verified_at": r.verified_at,
                "expires_at": r.expires_at,
            }
            for r in rows
        ],
    )


# --- Projects, Certificates, Experiences, Achievements, Links ---
@router.get("/projects", response_model=SuccessResponse[list[dict[str, object]]])
def list_projects(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(db.scalars(select(Project).where(Project.student_id == student.id)).all())
    return SuccessResponse(
        message="Projects retrieved",
        data=[
            {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "role_contribution": p.role_contribution,
                "project_type": p.project_type,
                "technologies": p.technologies,
                "repository_url": p.repository_url,
                "project_url": p.project_url,
                "status": p.status,
            }
            for p in rows
        ],
    )


@router.post("/projects", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_project(
    payload: ProjectCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    proj = Project(student_id=student.id, **payload.model_dump())
    db.add(proj)
    db.commit()
    db.refresh(proj)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Project added", data={"id": proj.id, "title": proj.title})


@router.delete("/projects/{project_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_project(
    project_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    proj = require_owned_record(
        db.scalar(select(Project).where(Project.id == project_id)), student.id, "Project"
    )
    db.delete(proj)
    db.commit()
    return SuccessResponse(message="Project removed", data={"deleted": True})


@router.get("/certificates", response_model=SuccessResponse[list[dict[str, object]]])
def list_certificates(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(db.scalars(select(Certificate).where(Certificate.student_id == student.id)).all())
    return SuccessResponse(
        message="Certificates retrieved",
        data=[
            {
                "id": c.id,
                "title": c.title,
                "issuer": c.issuer,
                "issue_date": c.issue_date.isoformat() if c.issue_date else None,
                "expiry_date": c.expiry_date.isoformat() if c.expiry_date else None,
                "credential_id": c.credential_id,
                "credential_url": c.credential_url,
                "verification_status": c.verification_status,
            }
            for c in rows
        ],
    )


@router.post("/certificates", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_certificate(
    payload: CertificateCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    cert = Certificate(student_id=student.id, **payload.model_dump())
    db.add(cert)
    db.commit()
    db.refresh(cert)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Certificate added", data={"id": cert.id, "title": cert.title})


@router.delete("/certificates/{cert_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_certificate(
    cert_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    cert = require_owned_record(
        db.scalar(select(Certificate).where(Certificate.id == cert_id)),
        student.id,
        "Certificate",
    )
    db.delete(cert)
    db.commit()
    return SuccessResponse(message="Certificate removed", data={"deleted": True})


@router.get("/experiences", response_model=SuccessResponse[list[dict[str, object]]])
def list_experiences(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(db.scalars(select(Experience).where(Experience.student_id == student.id)).all())
    return SuccessResponse(
        message="Experiences retrieved",
        data=[
            {
                "id": e.id,
                "organization": e.organization,
                "role": e.role,
                "description": e.description,
                "technologies": e.technologies,
                "start_date": e.start_date.isoformat(),
                "end_date": e.end_date.isoformat() if e.end_date else None,
                "is_current": e.is_current,
                "experience_type": e.experience_type,
            }
            for e in rows
        ],
    )


@router.post("/experiences", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_experience(
    payload: ExperienceCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    exp = Experience(student_id=student.id, **payload.model_dump())
    db.add(exp)
    db.commit()
    db.refresh(exp)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Experience added", data={"id": exp.id})


@router.delete("/experiences/{exp_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_experience(
    exp_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    exp = require_owned_record(
        db.scalar(select(Experience).where(Experience.id == exp_id)),
        student.id,
        "Experience",
    )
    db.delete(exp)
    db.commit()
    return SuccessResponse(message="Experience removed", data={"deleted": True})


@router.get("/achievements", response_model=SuccessResponse[list[dict[str, object]]])
def list_achievements(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(db.scalars(select(Achievement).where(Achievement.student_id == student.id)).all())
    return SuccessResponse(
        message="Achievements retrieved",
        data=[
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "description": a.description,
                "organizing_institution": a.organizing_institution,
                "rank_or_position": a.rank_or_position,
                "include_in_resume": a.include_in_resume,
            }
            for a in rows
        ],
    )


@router.post("/achievements", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_achievement(
    payload: AchievementCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    ach = Achievement(student_id=student.id, **payload.model_dump())
    db.add(ach)
    db.commit()
    db.refresh(ach)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Achievement added", data={"id": ach.id})


@router.delete("/achievements/{ach_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_achievement(
    ach_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    ach = require_owned_record(
        db.scalar(select(Achievement).where(Achievement.id == ach_id)),
        student.id,
        "Achievement",
    )
    db.delete(ach)
    db.commit()
    return SuccessResponse(message="Achievement removed", data={"deleted": True})


@router.get("/links", response_model=SuccessResponse[list[dict[str, object]]])
def list_links(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(
        db.scalars(select(ProfessionalLink).where(ProfessionalLink.student_id == student.id)).all()
    )
    return SuccessResponse(
        message="Professional links retrieved",
        data=[
            {"id": r.id, "platform_name": r.platform_name, "url": r.url, "include_in_resume": r.include_in_resume}
            for r in rows
        ],
    )


@router.post("/links", response_model=SuccessResponse[dict[str, object]], status_code=201)
def add_link(
    payload: ProfessionalLinkCreateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    lnk = ProfessionalLink(student_id=student.id, **payload.model_dump())
    db.add(lnk)
    db.commit()
    db.refresh(lnk)
    calculate_profile_completeness(db, student)
    return SuccessResponse(message="Professional link added", data={"id": lnk.id})


@router.delete("/links/{link_id}", response_model=SuccessResponse[dict[str, bool]])
def delete_link(
    link_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, bool]]:
    student = get_own_student_profile(db, ctx)
    lnk = require_owned_record(
        db.scalar(select(ProfessionalLink).where(ProfessionalLink.id == link_id)),
        student.id,
        "Professional link",
    )
    db.delete(lnk)
    db.commit()
    return SuccessResponse(message="Professional link removed", data={"deleted": True})


# --- Resume Builder & PDF Export ---
@router.get("/profile/resume", response_model=SuccessResponse[dict[str, object]])
def get_resume_preview(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Generate live profile-driven resume preview."""
    student = get_own_student_profile(db, ctx)
    data = build_student_resume_payload(
        db, student=student, full_name=ctx.user.full_name, email=ctx.user.email
    )
    return SuccessResponse(message="Resume preview generated", data=data)


@router.patch("/profile/resume/config", response_model=SuccessResponse[dict[str, object]])
def update_resume_config(
    payload: ResumeConfigUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update target role, layout template, and sections, and snapshot a resume version."""
    student = get_own_student_profile(db, ctx)
    cfg = db.scalar(select(ResumeConfiguration).where(ResumeConfiguration.student_id == student.id))
    if cfg is None:
        cfg = ResumeConfiguration(student_id=student.id)
        db.add(cfg)
    cfg.target_role = payload.target_role
    cfg.template_name = payload.template_name
    if payload.included_sections:
        cfg.included_sections = payload.included_sections
    cfg.custom_summary = payload.custom_summary
    db.commit()

    data = build_student_resume_payload(
        db,
        student=student,
        full_name=ctx.user.full_name,
        email=ctx.user.email,
        save_version=True,
    )
    return SuccessResponse(message="Resume configuration saved and versioned", data=data)


@router.get("/profile/resume/versions", response_model=SuccessResponse[list[dict[str, object]]])
def list_resume_versions(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(
        db.scalars(
            select(ResumeVersion)
            .where(ResumeVersion.student_id == student.id)
            .order_by(ResumeVersion.version_number.desc())
        ).all()
    )
    return SuccessResponse(
        message="Resume versions retrieved",
        data=[
            {
                "id": v.id,
                "target_role": v.target_role,
                "template_name": v.template_name,
                "version_number": v.version_number,
                "created_at": v.created_at,
            }
            for v in rows
        ],
    )


@router.get("/profile/resume/pdf")
def download_resume_pdf(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    """Export the student's profile-driven resume as a downloadable PDF."""
    student = get_own_student_profile(db, ctx)
    resume_data = build_student_resume_payload(
        db, student=student, full_name=ctx.user.full_name, email=ctx.user.email
    )
    pdf_bytes = render_resume_pdf(resume_data)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="student_resume.pdf"'},
    )


# --- Target Companies & Skill Gaps ---
@router.get("/target-companies", response_model=SuccessResponse[list[dict[str, object]]])
def list_target_companies(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """Return approved verified companies with deterministic skill-gap explanations."""
    _ensure_catalog(db)
    student = get_own_student_profile(db, ctx)
    matches = compute_company_skill_matches(db, student=student)
    return SuccessResponse(message="Target company matches retrieved", data=matches)


# --- Mock Drives & Assessments ---
@router.post("/mock-drives/start", response_model=SuccessResponse[dict[str, object]], status_code=201)
def start_mock_drive(
    payload: MockDriveStartRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    _ensure_catalog(db)
    student = get_own_student_profile(db, ctx)
    session_data = start_mock_drive_session(db, student=student, target_role=payload.target_role)
    return SuccessResponse(message="Mock placement drive started", data=session_data)


@router.post("/mock-drives/aptitude/submit", response_model=SuccessResponse[dict[str, object]])
def submit_aptitude(
    payload: AptitudeSubmitRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    attempt = require_owned_record(
        db.scalar(select(AssessmentAttempt).where(AssessmentAttempt.id == payload.attempt_id)),
        student.id,
        "Assessment attempt",
    )
    report = evaluate_aptitude_submission(db, attempt=attempt, answers=payload.answers)
    return SuccessResponse(message="Aptitude round evaluated", data=report)


@router.post("/mock-drives/coding/submit", response_model=SuccessResponse[dict[str, object]])
def submit_coding(
    payload: CodingSubmitRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    attempt = require_owned_record(
        db.scalar(select(AssessmentAttempt).where(AssessmentAttempt.id == payload.attempt_id)),
        student.id,
        "Assessment attempt",
    )
    report = evaluate_coding_submission(
        db, attempt=attempt, submissions=payload.submissions, settings=settings
    )
    return SuccessResponse(message="Machine test submission recorded", data=report)


@router.post("/mock-drives/interview/submit", response_model=SuccessResponse[dict[str, object]])
def submit_interview(
    payload: InterviewSubmitRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    attempt = require_owned_record(
        db.scalar(select(AssessmentAttempt).where(AssessmentAttempt.id == payload.attempt_id)),
        student.id,
        "Assessment attempt",
    )
    report = evaluate_interview_submission(db, attempt=attempt, answers=payload.answers)
    return SuccessResponse(message="Interview round evaluated", data=report)


@router.get("/assessment-attempts", response_model=SuccessResponse[list[dict[str, object]]])
def list_assessment_attempts(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    attempts = list(
        db.scalars(
            select(AssessmentAttempt)
            .where(AssessmentAttempt.student_id == student.id)
            .order_by(AssessmentAttempt.started_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Assessment history retrieved",
        data=[
            {
                "id": a.id,
                "assessment_id": a.assessment_id,
                "mock_drive_session_id": a.mock_drive_session_id,
                "score": a.score,
                "status": a.status,
                "report_json": a.report_json,
                "started_at": a.started_at,
                "submitted_at": a.submitted_at,
            }
            for a in attempts
        ],
    )


# --- Personal Learning Path ---
@router.get("/learning-paths", response_model=SuccessResponse[list[dict[str, object]]])
def list_learning_paths(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    paths = list(
        db.scalars(
            select(LearningPath)
            .where(LearningPath.student_id == student.id)
            .order_by(LearningPath.generated_at.desc())
        ).all()
    )
    data = []
    for p in paths:
        acts = list(
            db.scalars(
                select(LearningActivity)
                .where(LearningActivity.learning_path_id == p.id)
                .order_by(LearningActivity.sequence_order)
            ).all()
        )
        data.append(
            {
                "id": p.id,
                "target_role": p.target_role,
                "status": p.status,
                "generated_at": p.generated_at,
                "activities": [
                    {
                        "id": act.id,
                        "title": act.title,
                        "description": act.description,
                        "skill_id": act.skill_id,
                        "activity_type": act.activity_type,
                        "priority": act.priority,
                        "status": act.status,
                        "submission_notes": act.submission_notes,
                    }
                    for act in acts
                ],
            }
        )
    return SuccessResponse(message="Learning paths retrieved", data=data)


@router.post("/learning-paths/generate", response_model=SuccessResponse[dict[str, object]], status_code=201)
def create_learning_path(
    payload: LearningPathGenerateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    _ensure_catalog(db)
    student = get_own_student_profile(db, ctx)
    path = generate_learning_path(
        db,
        student=student,
        target_role=payload.target_role,
        target_company_id=payload.target_company_id,
    )
    return SuccessResponse(
        message="Personalized learning path generated",
        data={"id": path.id, "target_role": path.target_role, "status": path.status},
    )


@router.patch("/learning-activities/{activity_id}", response_model=SuccessResponse[dict[str, object]])
def update_learning_activity(
    activity_id: str,
    payload: LearningActivityUpdateRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Update learning task status; project submissions can create new skill evidence."""
    student = get_own_student_profile(db, ctx)
    act = db.scalar(select(LearningActivity).where(LearningActivity.id == activity_id))
    if act is None:
        raise AppException(message="Activity not found", code="RESOURCE_NOT_FOUND", status_code=404)
    path = require_owned_record(
        db.scalar(select(LearningPath).where(LearningPath.id == act.learning_path_id)),
        student.id,
        "Learning path",
    )
    del path

    act.status = payload.status
    if payload.submission_notes is not None:
        act.submission_notes = payload.submission_notes

    created_evidence_id: str | None = None
    if payload.status == "completed" and act.activity_type == "project" and payload.repository_url:
        proj = Project(
            student_id=student.id,
            title=act.title,
            description=payload.submission_notes or act.description,
            project_type="personal",
            repository_url=payload.repository_url,
            status="completed",
        )
        db.add(proj)
        db.flush()
        if act.skill_id:
            ss = db.scalar(
                select(StudentSkill).where(
                    StudentSkill.student_id == student.id,
                    StudentSkill.skill_id == act.skill_id,
                )
            )
            if ss is None:
                ss = StudentSkill(
                    student_id=student.id,
                    skill_id=act.skill_id,
                    status="claimed",
                    source="learning_path",
                )
                db.add(ss)
                db.flush()
            ev = SkillEvidence(
                student_id=student.id,
                skill_id=act.skill_id,
                evidence_type="project",
                source_reference=payload.repository_url,
                evidence_description=payload.submission_notes or act.title,
                processing_state="evidence_linked",
            )
            db.add(ev)
            db.flush()
            created_evidence_id = ev.id
            evaluate_skill_verification(db, student=student, student_skill=ss)

    db.commit()
    return SuccessResponse(
        message="Learning activity updated",
        data={
            "id": act.id,
            "status": act.status,
            "created_evidence_id": created_evidence_id,
        },
    )


# --- My Drives, Eligibility & Appeals ---
@router.get("/drives", response_model=SuccessResponse[list[dict[str, object]]])
def list_student_drives(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    """List only published placement drives belonging to the student's college."""
    student = get_own_student_profile(db, ctx)
    drives = list(
        db.scalars(
            select(PlacementDrive).where(
                PlacementDrive.college_id == student.college_id,
                PlacementDrive.status == "published",
            )
        ).all()
    )
    results = []
    for d in drives:
        elig = evaluate_drive_eligibility(db, student=student, drive=d)
        app_rec = db.scalar(
            select(Application).where(
                Application.drive_id == d.id,
                Application.student_id == student.id,
            )
        )
        results.append(
            {
                "id": d.id,
                "title": d.title,
                "description": d.description,
                "application_deadline": d.application_deadline,
                "drive_date": d.drive_date,
                "application_status": app_rec.status if app_rec else None,
                **elig,
            }
        )
    return SuccessResponse(message="Placement drives retrieved", data=results)


@router.post("/drives/{drive_id}/apply", response_model=SuccessResponse[dict[str, object]], status_code=201)
def apply_to_drive(
    drive_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == drive_id,
            PlacementDrive.college_id == student.college_id,
            PlacementDrive.status == "published",
        )
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)

    existing = db.scalar(
        select(Application).where(Application.drive_id == drive.id, Application.student_id == student.id)
    )
    if existing is not None:
        raise AppException(message="Already applied to this drive", code="RESOURCE_CONFLICT", status_code=409)

    elig = evaluate_drive_eligibility(db, student=student, drive=drive)
    if elig["eligibility_status"] != "eligible":
        raise AppException(
            message="You are not eligible for this drive based on current rules. You may submit an appeal.",
            code="NOT_ELIGIBLE",
            status_code=403,
            details={"reason_codes": elig["reason_codes"]},
        )

    app_rec = Application(
        student_id=student.id,
        job_id=drive.job_id,
        drive_id=drive.id,
        eligibility_rule_version=elig["rule_version"],
        status="applied",
        eligibility_status=elig["eligibility_status"],
        profile_snapshot={"student_number": student.student_number, "full_name": ctx.user.full_name},
    )
    db.add(app_rec)
    db.flush()
    db.add(
        ApplicationEvent(
            application_id=app_rec.id,
            event_type="submitted",
            actor_id=ctx.user.id,
            new_status="applied",
            reason_or_notes=f"Evaluated under rule version {elig['rule_version']}",
        )
    )
    db.commit()
    return SuccessResponse(message="Application submitted", data={"id": app_rec.id, "status": app_rec.status})


@router.post("/drives/{drive_id}/appeal", response_model=SuccessResponse[dict[str, object]], status_code=201)
def submit_drive_appeal(
    drive_id: str,
    payload: DriveAppealRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == drive_id,
            PlacementDrive.college_id == student.college_id,
            PlacementDrive.status == "published",
        )
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)

    elig = evaluate_drive_eligibility(db, student=student, drive=drive)
    appeal = EligibilityAppeal(
        drive_id=drive.id,
        student_id=student.id,
        rule_version=elig["rule_version"],
        automated_status=elig["eligibility_status"],
        reason_codes=elig["reason_codes"],
        appeal_reason=payload.appeal_reason.strip(),
        supporting_file_id=payload.supporting_file_id,
        review_status="pending",
    )
    db.add(appeal)
    db.flush()
    record_audit_event(
        db,
        action="student.drive.appeal_submitted",
        entity_type="eligibility_appeal",
        entity_id=appeal.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=student.college_id,
    )
    db.commit()
    return SuccessResponse(
        message="Eligibility appeal submitted for TPO review",
        data={"id": appeal.id, "review_status": appeal.review_status},
    )


@router.get("/applications", response_model=SuccessResponse[list[dict[str, object]]])
def list_applications(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    apps = list(db.scalars(select(Application).where(Application.student_id == student.id)).all())
    return SuccessResponse(
        message="Applications retrieved",
        data=[
            {
                "id": a.id,
                "drive_id": a.drive_id,
                "status": a.status,
                "eligibility_status": a.eligibility_status,
                "eligibility_rule_version": a.eligibility_rule_version,
                "applied_at": a.applied_at,
            }
            for a in apps
        ],
    )


# --- Privacy, Consent & Data Rights ---
@router.get("/consents", response_model=SuccessResponse[list[dict[str, object]]])
def list_consents(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[list[dict[str, object]]]:
    student = get_own_student_profile(db, ctx)
    rows = list(
        db.scalars(
            select(ConsentRecord)
            .where(ConsentRecord.student_id == student.id)
            .order_by(ConsentRecord.granted_at.desc())
        ).all()
    )
    return SuccessResponse(
        message="Consent records retrieved",
        data=[
            {
                "id": c.id,
                "purpose": c.purpose,
                "status": c.status,
                "policy_version": c.policy_version,
                "source": c.source,
                "is_under_18_guardian_consent": c.is_under_18_guardian_consent,
                "granted_at": c.granted_at,
                "revoked_at": c.revoked_at,
            }
            for c in rows
        ],
    )


@router.post("/consents", response_model=SuccessResponse[dict[str, object]], status_code=201)
def grant_consent(
    payload: ConsentGrantRequest,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    rec = ConsentRecord(
        student_id=student.id,
        purpose=payload.purpose,
        status="granted",
        policy_version=payload.policy_version,
        source="guardian_verification" if payload.is_under_18_guardian_consent else "privacy_center",
        is_under_18_guardian_consent=payload.is_under_18_guardian_consent,
        guardian_reference=payload.guardian_reference,
    )
    db.add(rec)
    db.flush()
    record_audit_event(
        db,
        action="student.consent.granted",
        entity_type="consent_record",
        entity_id=rec.id,
        actor_id=ctx.user.id,
        new_value={"purpose": rec.purpose},
    )
    db.commit()
    return SuccessResponse(message="Consent recorded", data={"id": rec.id, "purpose": rec.purpose})


@router.delete("/consents/{consent_id}", response_model=SuccessResponse[dict[str, object]])
def revoke_consent(
    consent_id: str,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    student = get_own_student_profile(db, ctx)
    rec = require_owned_record(
        db.scalar(select(ConsentRecord).where(ConsentRecord.id == consent_id)),
        student.id,
        "Consent record",
    )
    rec.status = "revoked"
    rec.revoked_at = datetime.now(UTC)
    record_audit_event(
        db,
        action="student.consent.revoked",
        entity_type="consent_record",
        entity_id=rec.id,
        actor_id=ctx.user.id,
        new_value={"purpose": rec.purpose},
    )
    db.commit()
    return SuccessResponse(message="Consent revoked", data={"id": rec.id, "status": rec.status})


@router.get("/export", response_model=SuccessResponse[dict[str, object]])
def export_student_data(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Export permitted student personal profile and evidence records."""
    student = get_own_student_profile(db, ctx)
    resume_payload = build_student_resume_payload(
        db, student=student, full_name=ctx.user.full_name, email=ctx.user.email
    )
    record_audit_event(
        db,
        action="student.data.exported",
        entity_type="student_profile",
        entity_id=student.id,
        actor_id=ctx.user.id,
    )
    db.commit()
    return SuccessResponse(message="Student data exported", data=resume_payload)


@router.post("/deletion-request", response_model=SuccessResponse[dict[str, object]], status_code=201)
def request_data_deletion(
    payload: DeletionRequestCreate,
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:write"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Record a formal DPDP data-deletion request for administrative processing."""
    student = get_own_student_profile(db, ctx)
    record_audit_event(
        db,
        action="student.data.deletion_requested",
        entity_type="student_profile",
        entity_id=student.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=student.college_id,
        new_value={"reason": payload.reason},
    )
    db.commit()
    return SuccessResponse(
        message="Data deletion request recorded for institutional retention review",
        data={"status": "submitted"},
    )

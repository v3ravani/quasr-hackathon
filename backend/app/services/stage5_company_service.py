"""Stage 5 Company Platform services: onboarding, jobs/versions, grants, discover, shortlists, today."""

from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.agents.base import sanitize_untrusted_text
from app.core.exceptions import AppException
from app.core.security import generate_opaque_token, hash_password, hash_token, normalize_email
from app.models.audit import AuditLog
from app.models.auth import User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.college_ops import CalendarEvent, CandidateAccess
from app.models.company import Company, CompanyInvitation, CompanyMember
from app.models.governance import ApprovalRequest
from app.models.placement import JobOpening, JobSkill, PlacementDrive
from app.models.stage4_core import TaxonomyReviewItem
from app.models.stage5_company import (
    CompanyNotification,
    JobCollege,
    JobVersion,
    SavedDiscoverFilter,
    Shortlist,
    ShortlistEntry,
)
from app.models.student import AcademicRecord, ConsentRecord, Experience, Project, Skill, StudentSkill
from app.models.verification import SkillEvidence, VerificationRecord
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role
from app.services.governance_service import create_approval_request
from app.services.stage4_core_service import resolve_skill_by_name_or_alias


def _notify_company(
    db: Session,
    *,
    company_id: str,
    notification_type: str,
    title: str,
    detail: str,
    link_href: str | None = None,
) -> CompanyNotification:
    n = CompanyNotification(
        company_id=company_id,
        notification_type=notification_type,
        title=title,
        detail=detail,
        link_href=link_href,
    )
    db.add(n)
    return n


# ---------------------------------------------------------------------------
# 5.1 Onboarding, Verification, Profile & Invitations
# ---------------------------------------------------------------------------


def register_company_with_admin(
    db: Session,
    *,
    company_name: str,
    industry: str | None,
    website: str | None,
    size_band: str | None,
    hiring_regions: list[str],
    admin_name: str,
    admin_email: str,
    password: str,
) -> dict[str, Any]:
    """Register a new company tenant in `pending` verification state with its first `company_admin`."""
    norm_email = normalize_email(admin_email)
    if db.scalar(select(User).where(User.email == norm_email)) is not None:
        raise AppException(message="Email already registered", code="RESOURCE_CONFLICT", status_code=409)

    company = Company(
        name=company_name.strip(),
        industry=industry.strip() if industry else None,
        website=website.strip() if website else None,
        size_band=size_band,
        hiring_regions=hiring_regions,
        verification_status="pending",
    )
    db.add(company)
    db.flush()

    user = User(
        email=norm_email,
        password_hash=hash_password(password),
        full_name=admin_name.strip(),
        email_verified=True,
        account_status="active",
    )
    db.add(user)
    db.flush()

    role = get_or_create_role(db, "company_admin")
    db.add(UserRole(user_id=user.id, role_id=role.id, company_id=company.id))
    db.add(CompanyMember(company_id=company.id, user_id=user.id, role="company_admin", status="active"))

    record_audit_event(
        db,
        action="company.registered",
        entity_type="company",
        entity_id=company.id,
        actor_id=user.id,
        organization_type="company",
        organization_id=company.id,
        new_value={"name": company.name, "verification_status": company.verification_status},
    )
    db.commit()
    return {"company_id": company.id, "user_id": user.id, "verification_status": company.verification_status}


def verify_company_by_admin(
    db: Session,
    *,
    company_id: str,
    decision: str,
    reason: str | None,
    reviewer_id: str,
) -> Company:
    """Platform-admin verification decision (`verified` or `rejected` with reason)."""
    company = db.scalar(select(Company).where(Company.id == company_id))
    if company is None:
        raise AppException(message="Company not found", code="RESOURCE_NOT_FOUND", status_code=404)
    if decision not in {"verified", "rejected"}:
        raise AppException(message="Invalid verification decision", code="VALIDATION_ERROR", status_code=422)
    if decision == "rejected" and not (reason and reason.strip()):
        raise AppException(message="Rejection requires a reason", code="VALIDATION_ERROR", status_code=422)

    prev = company.verification_status
    company.verification_status = decision
    company.reviewer_id = reviewer_id
    company.verification_reason = reason
    company.verified_at = datetime.now(UTC)

    _notify_company(
        db,
        company_id=company.id,
        notification_type="company_verification",
        title=f"Company verification {decision}",
        detail=reason or "Your company profile has been verified and can now publish jobs.",
        link_href="/company/settings",
    )
    record_audit_event(
        db,
        action=f"company.verification.{decision}",
        entity_type="company",
        entity_id=company.id,
        actor_id=reviewer_id,
        organization_type="company",
        organization_id=company.id,
        previous_value={"verification_status": prev},
        new_value={"verification_status": decision, "reason": reason},
    )
    db.commit()
    db.refresh(company)
    return company


def create_company_invitation(
    db: Session,
    *,
    company_id: str,
    email: str,
    role: str,
    invited_by: str,
) -> dict[str, Any]:
    """Create a single-use expiring invitation token (hashed at rest)."""
    norm_email = normalize_email(email)
    raw_token = generate_opaque_token(24)
    inv = CompanyInvitation(
        company_id=company_id,
        email=norm_email,
        role=role,
        token_hash=hash_token(raw_token),
        invited_by=invited_by,
        status="pending",
        expires_at=datetime.now(UTC) + timedelta(hours=72),
    )
    db.add(inv)
    record_audit_event(
        db,
        action="company.member.invited",
        entity_type="company_invitation",
        entity_id=inv.id,
        actor_id=invited_by,
        organization_type="company",
        organization_id=company_id,
        new_value={"email": norm_email, "role": role},
    )
    db.commit()
    return {"invitation_id": inv.id, "token": raw_token, "email": norm_email, "role": role}


def accept_company_invitation(
    db: Session,
    *,
    raw_token: str,
    full_name: str,
    password: str,
) -> dict[str, Any]:
    """Redeem a single-use invitation token and attach the user to the company."""
    inv = db.scalar(
        select(CompanyInvitation).where(CompanyInvitation.token_hash == hash_token(raw_token))
    )
    if inv is None or inv.status != "pending":
        raise AppException(message="Invalid or used invitation token", code="INVALID_TOKEN", status_code=400)
    exp = inv.expires_at if inv.expires_at.tzinfo else inv.expires_at.replace(tzinfo=UTC)
    if exp <= datetime.now(UTC):
        inv.status = "expired"
        db.commit()
        raise AppException(message="Invitation token expired", code="TOKEN_EXPIRED", status_code=400)

    user = db.scalar(select(User).where(User.email == inv.email))
    if user is None:
        user = User(
            email=inv.email,
            password_hash=hash_password(password),
            full_name=full_name.strip(),
            email_verified=True,
            account_status="active",
        )
        db.add(user)
        db.flush()

    role_obj = get_or_create_role(db, inv.role)
    if (
        db.scalar(
            select(CompanyMember).where(
                CompanyMember.company_id == inv.company_id,
                CompanyMember.user_id == user.id,
            )
        )
        is None
    ):
        db.add(CompanyMember(company_id=inv.company_id, user_id=user.id, role=inv.role, status="active"))
        db.add(UserRole(user_id=user.id, role_id=role_obj.id, company_id=inv.company_id))

    inv.status = "accepted"
    record_audit_event(
        db,
        action="company.member.joined",
        entity_type="company_member",
        entity_id=user.id,
        actor_id=user.id,
        organization_type="company",
        organization_id=inv.company_id,
        new_value={"role": inv.role},
    )
    db.commit()
    return {"company_id": inv.company_id, "user_id": user.id, "role": inv.role}


# ---------------------------------------------------------------------------
# 5.2 Jobs, Immutable Versions, Taxonomy Picker & Diff
# ---------------------------------------------------------------------------


def save_draft_job(
    db: Session,
    *,
    company_id: str,
    actor_id: str,
    job_id: str | None,
    title: str,
    description: str,
    employment_type: str,
    location: str,
    salary_min: float | None,
    salary_max: float | None,
    min_cgpa: float | None,
    max_active_backlogs: int | None,
    allowed_branches: list[str],
    batch_year: int | None,
    required_skills: list[str],
    preferred_skills: list[str],
    college_ids: list[str],
) -> dict[str, Any]:
    """Create or update a draft job opening and its draft version snapshot (unverified companies allowed)."""
    clean_desc = sanitize_untrusted_text(description)
    clean_title = sanitize_untrusted_text(title, max_len=200)

    if job_id:
        job = db.scalar(
            select(JobOpening).where(JobOpening.id == job_id, JobOpening.company_id == company_id)
        )
        if job is None:
            raise AppException(message="Job not found", code="RESOURCE_NOT_FOUND", status_code=404)
        job.title = clean_title
        job.description = clean_desc
        job.employment_type = employment_type
        job.location = location
        job.salary_min = salary_min
        job.salary_max = salary_max
        job.graduation_year = batch_year
    else:
        job = JobOpening(
            company_id=company_id,
            title=clean_title,
            description=clean_desc,
            employment_type=employment_type,
            location=location,
            salary_min=salary_min,
            salary_max=salary_max,
            graduation_year=batch_year,
            status="draft",
        )
        db.add(job)
        db.flush()

    # Resolve taxonomy skills; queue unknown terms for officer taxonomy review rather than creating freely
    for old_js in db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all():
        db.delete(old_js)
    db.flush()

    resolved_req: list[str] = []
    resolved_pref: list[str] = []
    for req_type, names in [("mandatory", required_skills), ("preferred", preferred_skills)]:
        for name in names:
            sk = resolve_skill_by_name_or_alias(db, name)
            if sk is not None:
                db.add(JobSkill(job_id=job.id, skill_id=sk.id, requirement_type=req_type))
                if req_type == "mandatory":
                    resolved_req.append(sk.name)
                else:
                    resolved_pref.append(sk.name)
            elif college_ids:
                db.add(
                    TaxonomyReviewItem(
                        college_id=college_ids[0],
                        term=name.strip(),
                        normalized_term=name.strip().lower(),
                        status="pending",
                    )
                )

    latest = db.scalar(
        select(JobVersion)
        .where(JobVersion.job_id == job.id, JobVersion.company_id == company_id)
        .order_by(JobVersion.version_no.desc())
    )
    next_ver = (latest.version_no + 1) if latest is not None else 1
    ver = JobVersion(
        job_id=job.id,
        company_id=company_id,
        version_no=next_ver,
        title=clean_title,
        description_sanitized=clean_desc,
        employment_type=employment_type,
        location=location,
        salary_min=salary_min,
        salary_max=salary_max,
        min_cgpa=min_cgpa,
        max_active_backlogs=max_active_backlogs,
        allowed_branches=allowed_branches,
        batch_year=batch_year,
        required_skills_json=resolved_req or required_skills,
        preferred_skills_json=resolved_pref or preferred_skills,
        college_ids_json=college_ids,
        status="draft",
        created_by=actor_id,
    )
    db.add(ver)
    record_audit_event(
        db,
        action="company.job.draft_saved",
        entity_type="job_opening",
        entity_id=job.id,
        actor_id=actor_id,
        organization_type="company",
        organization_id=company_id,
        new_value={"version_no": next_ver, "title": clean_title},
    )
    db.commit()
    return {"job_id": job.id, "version_id": ver.id, "version_no": ver.version_no, "status": job.status}


def publish_job_version(
    db: Session,
    *,
    company_id: str,
    job_id: str,
    version_id: str,
    actor_id: str,
) -> dict[str, Any]:
    """Publish an immutable job version and link Stage 4 placement drives for approved colleges."""
    company = db.scalar(select(Company).where(Company.id == company_id))
    if company is None or company.verification_status != "verified":
        raise AppException(
            message="Company must be verified before publishing jobs",
            code="COMPANY_UNVERIFIED",
            status_code=403,
        )
    ver = db.scalar(
        select(JobVersion).where(
            JobVersion.id == version_id,
            JobVersion.job_id == job_id,
            JobVersion.company_id == company_id,
        )
    )
    if ver is None:
        raise AppException(message="Job version not found", code="RESOURCE_NOT_FOUND", status_code=404)
    if ver.status == "published":
        raise AppException(message="Published job versions are immutable", code="RESOURCE_CONFLICT", status_code=409)

    job = db.scalar(select(JobOpening).where(JobOpening.id == job_id, JobOpening.company_id == company_id))
    assert job is not None
    job.status = "published"
    ver.status = "published"
    ver.published_at = datetime.now(UTC)

    linked_drives: list[str] = []
    for cid in ver.college_ids_json:
        grant = db.scalar(
            select(CandidateAccess).where(
                CandidateAccess.company_id == company_id,
                CandidateAccess.college_id == cid,
                CandidateAccess.status == "active",
            )
        )
        if grant is None:
            continue
        drive = db.scalar(
            select(PlacementDrive).where(
                PlacementDrive.college_id == cid,
                PlacementDrive.job_id == job.id,
            )
        )
        if drive is None:
            drive = PlacementDrive(
                college_id=cid,
                company_id=company_id,
                job_id=job.id,
                title=f"{company.name} — {ver.title}",
                description=ver.description_sanitized,
                status="open",
                created_by=actor_id,
            )
            db.add(drive)
            db.flush()
        db.add(JobCollege(job_id=job.id, company_id=company_id, college_id=cid, drive_id=drive.id))
        linked_drives.append(drive.id)

    _notify_company(
        db,
        company_id=company_id,
        notification_type="job_published",
        title=f"Published {ver.title} (v{ver.version_no})",
        detail=f"Linked to {len(linked_drives)} approved college drive(s).",
        link_href="/company/jobs",
    )
    record_audit_event(
        db,
        action="company.job.published",
        entity_type="job_version",
        entity_id=ver.id,
        actor_id=actor_id,
        organization_type="company",
        organization_id=company_id,
        new_value={"job_id": job.id, "version_no": ver.version_no, "linked_drives": len(linked_drives)},
    )
    db.commit()
    return {"job_id": job.id, "version_id": ver.id, "version_no": ver.version_no, "linked_drives": linked_drives}


# ---------------------------------------------------------------------------
# 5.3 College Relationships & Access Requests (wired to Stage 4 Approval Queue)
# ---------------------------------------------------------------------------


def list_company_college_relationships(db: Session, *, company_id: str) -> list[dict[str, Any]]:
    colleges = list(db.scalars(select(College).order_by(College.name.asc())).all())
    grants = {
        g.college_id: g
        for g in db.scalars(
            select(CandidateAccess).where(CandidateAccess.company_id == company_id)
        ).all()
    }
    pending_reqs = {
        r.college_id: r
        for r in db.scalars(
            select(ApprovalRequest).where(
                ApprovalRequest.action_type == "recruiter_access_grant",
                ApprovalRequest.subject_id == company_id,
            )
        ).all()
    }
    out: list[dict[str, Any]] = []
    now = datetime.now(UTC)
    for col in colleges:
        g = grants.get(col.id)
        req = pending_reqs.get(col.id)
        status = "not_requested"
        expires_at = None
        if g is not None:
            exp = g.expires_at.replace(tzinfo=UTC) if g.expires_at and g.expires_at.tzinfo is None else g.expires_at
            if g.status == "revoked":
                status = "revoked"
            elif exp and exp <= now:
                status = "expired"
            elif g.status == "active":
                status = "approved"
            expires_at = g.expires_at
        elif req is not None:
            status = "requested" if req.status == "pending" else req.status
        out.append(
            {
                "college_id": col.id,
                "college_name": col.name,
                "college_code": col.code,
                "relationship_status": status,
                "grant_id": g.id if g else None,
                "expires_at": expires_at,
                "decision_reason": req.decision_reason if req else None,
            }
        )
    return out


def request_college_access_grant(
    db: Session,
    *,
    company_id: str,
    college_id: str,
    actor_id: str,
    note: str | None = None,
) -> dict[str, Any]:
    """Submit an access request into the college officer's Stage 4 `approval_requests` queue."""
    company = db.scalar(select(Company).where(Company.id == company_id))
    if company is None or company.verification_status != "verified":
        raise AppException(
            message="Company must be verified before requesting college access",
            code="COMPANY_UNVERIFIED",
            status_code=403,
        )
    col = db.scalar(select(College).where(College.id == college_id))
    if col is None:
        raise AppException(message="College not found", code="RESOURCE_NOT_FOUND", status_code=404)

    req = create_approval_request(
        db,
        college_id=college_id,
        action_type="recruiter_access_grant",
        subject_type="company",
        subject_id=company_id,
        payload={"company_id": company_id, "college_id": college_id, "note": note or ""},
        evidence_refs=[company_id],
        proposed_by_type="user",
        proposed_by_id=actor_id,
    )
    record_audit_event(
        db,
        action="company.college_access.requested",
        entity_type="approval_request",
        entity_id=req.id,
        actor_id=actor_id,
        organization_type="company",
        organization_id=company_id,
        new_value={"college_id": college_id},
    )
    db.commit()
    return {"approval_request_id": req.id, "college_id": college_id, "status": "requested"}


# ---------------------------------------------------------------------------
# 5.4 Discover, CoverageStrip Proof Segments, Candidate Dossier & Access Log
# ---------------------------------------------------------------------------


def _build_candidate_proof_row(
    db: Session,
    *,
    stu: StudentProfile,
    user: User,
    college_name: str,
    dept_name: str | None,
    grant: CandidateAccess,
    req_skills: list[tuple[JobSkill, Skill]],
) -> dict[str, Any]:
    acad = db.scalar(
        select(AcademicRecord).where(
            AcademicRecord.student_id == stu.id,
            AcademicRecord.verification_status == "verified",
        )
    )
    stu_skills = {
        ss.skill_id: ss
        for ss in db.scalars(
            select(StudentSkill).where(StudentSkill.student_id == stu.id)
        ).all()
    }
    segments: list[dict[str, Any]] = []
    req_verified = 0
    req_total = 0
    latest_verified_at: str | None = None

    for js, sk in req_skills:
        req_type = "required" if js.requirement_type == "mandatory" else "preferred"
        if req_type == "required":
            req_total += 1
        ss = stu_skills.get(sk.id)
        state = ss.status if ss else "missing"
        if req_type == "required" and state == "verified":
            req_verified += 1
        evs = list(
            db.scalars(
                select(SkillEvidence).where(
                    SkillEvidence.student_id == stu.id,
                    SkillEvidence.skill_id == sk.id,
                    SkillEvidence.self_reported.is_(False),
                )
            ).all()
        )
        ver_rec = (
            db.scalar(
                select(VerificationRecord)
                .where(VerificationRecord.student_skill_id == ss.id)
                .order_by(VerificationRecord.verified_at.desc())
            )
            if ss
            else None
        )
        ver_str = ver_rec.verified_at.date().isoformat() if ver_rec and ver_rec.verified_at else None
        exp_str = ver_rec.expires_at.date().isoformat() if ver_rec and ver_rec.expires_at else None
        if ver_str and (latest_verified_at is None or ver_str > latest_verified_at):
            latest_verified_at = ver_str

        segments.append(
            {
                "skill_id": sk.id,
                "skill_name": sk.name,
                "requirement_type": req_type,
                "state": state,
                "evidence_count": len(evs),
                "verified_at": ver_str,
                "expires_at": exp_str,
                "evidence_summary": [f"{e.evidence_type}: {e.evidence_description}" for e in evs[:4]],
            }
        )

    return {
        "student_id": stu.id,
        "display_name": user.full_name,
        "college_id": stu.college_id,
        "college_name": college_name,
        "department_name": dept_name or "General",
        "student_number": stu.student_number,
        "cgpa": acad.score if acad else None,
        "active_backlogs": acad.active_backlogs if acad else None,
        "grant_id": grant.id,
        "required_verified": req_verified,
        "required_total": req_total,
        "latest_verified_at": latest_verified_at or "",
        "segments": segments,
        "match_reasons": [
            f"Granted by {college_name}",
            f"{req_verified} of {req_total} required skills verified",
        ],
    }


def discover_candidates_for_job(
    db: Session,
    *,
    company_id: str,
    job_id: str,
    min_cgpa: float | None = None,
    college_id_filter: str | None = None,
    required_skill_filter: str | None = None,
    sort_by: str = "required_verified",
) -> list[dict[str, Any]]:
    """Consent-filtered, grant-scoped candidate discovery with CoverageStrip segments (no opaque scores)."""
    job = db.scalar(select(JobOpening).where(JobOpening.id == job_id, JobOpening.company_id == company_id))
    if job is None:
        raise AppException(message="Job not found", code="RESOURCE_NOT_FOUND", status_code=404)

    now = datetime.now(UTC)
    grants = [
        g
        for g in db.scalars(
            select(CandidateAccess).where(
                CandidateAccess.company_id == company_id,
                CandidateAccess.status == "active",
            )
        ).all()
        if not (g.expires_at and (g.expires_at.replace(tzinfo=UTC) if g.expires_at.tzinfo is None else g.expires_at) <= now)
    ]
    if college_id_filter:
        grants = [g for g in grants if g.college_id == college_id_filter]
    if not grants:
        return []

    req_skills = list(
        db.execute(
            select(JobSkill, Skill)
            .join(Skill, Skill.id == JobSkill.skill_id)
            .where(JobSkill.job_id == job.id)
        ).all()
    )
    colleges = {c.id: c.name for c in db.scalars(select(College)).all()}
    depts = {d.id: d.name for d in db.scalars(select(Department)).all()}

    results: list[dict[str, Any]] = []
    seen_students: set[str] = set()

    for grant in grants:
        stmt = select(StudentProfile).where(StudentProfile.college_id == grant.college_id)
        if grant.batch_id:
            stmt = stmt.where(StudentProfile.batch_id == grant.batch_id)
        for stu in db.scalars(stmt).all():
            if stu.id in seen_students:
                continue
            consent = db.scalar(
                select(ConsentRecord)
                .where(
                    ConsentRecord.student_id == stu.id,
                    ConsentRecord.purpose == "recruiter_visibility",
                )
                .order_by(ConsentRecord.granted_at.desc())
            )
            if not consent or consent.status != "granted":
                continue

            user = db.scalar(select(User).where(User.id == stu.user_id))
            if user is None:
                continue
            row = _build_candidate_proof_row(
                db,
                stu=stu,
                user=user,
                college_name=colleges.get(stu.college_id, "Partner College"),
                dept_name=depts.get(stu.department_id or ""),
                grant=grant,
                req_skills=req_skills,
            )
            if min_cgpa is not None and (row["cgpa"] is None or float(row["cgpa"]) < min_cgpa):
                continue
            if required_skill_filter:
                hit = any(
                    s["skill_name"].lower() == required_skill_filter.lower() and s["state"] == "verified"
                    for s in row["segments"]
                )
                if not hit:
                    continue
            seen_students.add(stu.id)
            results.append(row)

    if sort_by == "cgpa":
        results.sort(key=lambda r: float(r["cgpa"] or 0.0), reverse=True)
    elif sort_by == "freshness":
        results.sort(key=lambda r: str(r["latest_verified_at"]), reverse=True)
    elif sort_by == "name":
        results.sort(key=lambda r: str(r["display_name"]).lower())
    else:
        results.sort(key=lambda r: (int(r["required_verified"]), float(r["cgpa"] or 0.0)), reverse=True)

    return results


def get_candidate_dossier(
    db: Session,
    *,
    company_id: str,
    student_id: str,
    job_id: str | None,
    actor_id: str,
) -> dict[str, Any]:
    """Return grant-scoped candidate dossier (never PII/sensitive attributes) and write access log."""
    stu = db.scalar(select(StudentProfile).where(StudentProfile.id == student_id))
    if stu is None:
        raise AppException(message="Candidate no longer available", code="RESOURCE_NOT_FOUND", status_code=404)

    grant = db.scalar(
        select(CandidateAccess).where(
            CandidateAccess.company_id == company_id,
            CandidateAccess.college_id == stu.college_id,
            CandidateAccess.status == "active",
        )
    )
    consent = db.scalar(
        select(ConsentRecord)
        .where(ConsentRecord.student_id == stu.id, ConsentRecord.purpose == "recruiter_visibility")
        .order_by(ConsentRecord.granted_at.desc())
    )
    if grant is None or not consent or consent.status != "granted":
        raise AppException(message="Candidate no longer available", code="RESOURCE_NOT_FOUND", status_code=404)

    user = db.scalar(select(User).where(User.id == stu.user_id))
    col = db.scalar(select(College).where(College.id == stu.college_id))
    dept = db.scalar(select(Department).where(Department.id == stu.department_id)) if stu.department_id else None
    acad = db.scalar(
        select(AcademicRecord).where(AcademicRecord.student_id == stu.id, AcademicRecord.verification_status == "verified")
    )
    skills = [
        {"skill_name": ss.skill.name, "state": ss.status}
        for ss in db.scalars(
            select(StudentSkill).options(joinedload(StudentSkill.skill)).where(StudentSkill.student_id == stu.id)
        ).all()
    ]
    projects = [
        {"title": p.title, "description": p.description, "technologies": p.technologies}
        for p in db.scalars(select(Project).where(Project.student_id == stu.id)).all()
    ]
    experiences = [
        {"company": e.organization, "role": e.role_title, "verified": e.is_verified}
        for e in db.scalars(select(Experience).where(Experience.student_id == stu.id)).all()
    ]

    record_audit_event(
        db,
        action="company.candidate.profile_viewed",
        entity_type="student_profile",
        entity_id=stu.id,
        actor_id=actor_id,
        organization_type="company",
        organization_id=company_id,
        new_value={"college_id": stu.college_id, "grant_id": grant.id, "job_id": job_id},
    )
    db.commit()

    return {
        "student_id": stu.id,
        "display_name": user.full_name if user else "Candidate",
        "college_name": col.name if col else "College",
        "department_name": dept.name if dept else "General",
        "cgpa": acad.score if acad else None,
        "active_backlogs": acad.active_backlogs if acad else None,
        "grant_expires_at": grant.expires_at,
        "visible_fields": ["display_name", "college_name", "department_name", "cgpa", "skills", "projects", "experiences"],
        "skills": skills,
        "projects": projects,
        "experiences": experiences,
    }


# ---------------------------------------------------------------------------
# 5.5 Shortlists & Compare Matrix + 5.6 Today / Activity / Notifications
# ---------------------------------------------------------------------------


def get_company_today(db: Session, *, company_id: str) -> dict[str, Any]:
    """Compute operational Today view from real DB rows (zero hard-coded metrics)."""
    company = db.scalar(select(Company).where(Company.id == company_id))
    jobs = list(
        db.scalars(
            select(JobOpening).where(JobOpening.company_id == company_id).order_by(JobOpening.created_at.desc())
        ).all()
    )
    grants = list(
        db.scalars(select(CandidateAccess).where(CandidateAccess.company_id == company_id)).all()
    )
    shortlists = list(
        db.scalars(select(Shortlist).where(Shortlist.company_id == company_id)).all()
    )

    needs_you: list[dict[str, str]] = []
    if company and company.verification_status != "verified":
        needs_you.append(
            {
                "id": "company-verify",
                "title": f"Company verification is {company.verification_status}",
                "detail": "Draft jobs can be saved; publishing and college access require verification.",
                "href": "/company/settings",
                "tone": "ochre",
            }
        )
    for j in jobs:
        if j.status == "draft":
            needs_you.append(
                {
                    "id": f"draft-{j.id}",
                    "title": f'Job "{j.title}" is still in draft',
                    "detail": "Review skills and publish to open discovery with partner colleges.",
                    "href": f"/company/jobs?jobId={j.id}",
                    "tone": "ochre",
                }
            )
    now = datetime.now(UTC)
    for g in grants:
        if g.expires_at:
            exp = g.expires_at if g.expires_at.tzinfo else g.expires_at.replace(tzinfo=UTC)
            days_left = (exp - now).days
            if 0 <= days_left <= 7:
                needs_you.append(
                    {
                        "id": f"grant-{g.id}",
                        "title": f"College access grant expires in {days_left}d",
                        "detail": "Request renewal before candidate discovery closes.",
                        "href": "/company/colleges",
                        "tone": "stamp",
                    }
                )

    drive_ids = [
        jc.drive_id
        for jc in db.scalars(select(JobCollege).where(JobCollege.company_id == company_id)).all()
        if jc.drive_id
    ]
    your_day = []
    if drive_ids:
        for ev in db.scalars(
            select(CalendarEvent).where(CalendarEvent.drive_id.in_(drive_ids)).order_by(CalendarEvent.start_at.asc())
        ).all():
            your_day.append(
                {
                    "id": ev.id,
                    "title": ev.title,
                    "event_type": ev.event_type,
                    "start_at": ev.start_at,
                    "location": ev.location_or_room,
                }
            )

    job_rows = []
    for j in jobs:
        col_count = len(
            list(db.scalars(select(JobCollege).where(JobCollege.job_id == j.id, JobCollege.company_id == company_id)).all())
        )
        sl_ids = [s.id for s in shortlists if s.job_id == j.id]
        sl_count = (
            len(
                list(
                    db.scalars(
                        select(ShortlistEntry).where(
                            ShortlistEntry.shortlist_id.in_(sl_ids),
                            ShortlistEntry.company_id == company_id,
                        )
                    ).all()
                )
            )
            if sl_ids
            else 0
        )
        job_rows.append(
            {
                "id": j.id,
                "title": j.title,
                "status": j.status,
                "colleges_count": col_count,
                "shortlisted_count": sl_count,
            }
        )

    return {"needs_you": needs_you, "your_day": your_day, "jobs": job_rows}

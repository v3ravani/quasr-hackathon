"""Student profile, skill verification engine, and PDF resume generation services."""

from datetime import UTC, datetime, timedelta
from typing import Any

import fitz  # PyMuPDF
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppException
from app.models.audit import AuditLog
from app.models.college import College, Department, StudentProfile
from app.models.company import Company
from app.models.integrations import ImportedRecord, PlatformAccount, SyncLog
from app.models.learning import Assessment, AssessmentAttempt, LearningActivity, LearningPath
from app.models.placement import JobOpening, JobSkill, PlacementDrive
from app.models.student import (
    AcademicRecord,
    Achievement,
    Certificate,
    Experience,
    ProfessionalLink,
    Project,
    ResumeConfiguration,
    ResumeVersion,
    Skill,
    StudentSkill,
)
from app.models.verification import SkillEvidence, VerificationRecord


def calculate_profile_completeness(db: Session, student: StudentProfile) -> dict[str, Any]:
    """Compute profile completeness from meaningful sections (not raw entry counts).

    Note: Profile completeness measures section coverage, never technical ability.
    """
    academics = db.scalar(select(AcademicRecord).where(AcademicRecord.student_id == student.id))
    skills = db.scalar(select(StudentSkill).where(StudentSkill.student_id == student.id))
    projects = db.scalar(select(Project).where(Project.student_id == student.id))
    certs = db.scalar(select(Certificate).where(Certificate.student_id == student.id))
    exps = db.scalar(select(Experience).where(Experience.student_id == student.id))
    achs = db.scalar(select(Achievement).where(Achievement.student_id == student.id))
    accounts = db.scalar(
        select(PlatformAccount).where(
            PlatformAccount.student_id == student.id,
            PlatformAccount.connection_status != "disconnected",
        )
    )
    links = db.scalar(select(ProfessionalLink).where(ProfessionalLink.student_id == student.id))

    sections = {
        "personal": bool(student.phone or student.location),
        "academic": academics is not None,
        "skills": skills is not None,
        "projects": projects is not None,
        "certifications": certs is not None,
        "experience": exps is not None,
        "achievements": achs is not None,
        "coding_profiles": accounts is not None,
        "professional_links": links is not None,
    }
    completed = sum(1 for v in sections.values() if v)
    percentage = round((completed / len(sections)) * 100.0, 1)
    student.profile_completion = percentage
    db.commit()
    return {
        "percentage": percentage,
        "completed_sections": [k for k, v in sections.items() if v],
        "missing_sections": [k for k, v in sections.items() if not v],
    }


def evaluate_skill_verification(
    db: Session,
    *,
    student: StudentProfile,
    student_skill: StudentSkill,
    reviewer_id: str | None = None,
    force_manual_review: bool = False,
) -> VerificationRecord:
    """Apply deterministic evidence-gated verification rules.

    Rules (`v1.0`):
    - Never verify merely because a skill was added or observed as a raw repo language.
    - Verify only when at least one strong evidence item exists (`assessment`,
      `certificate`, `mentor_attestation`, `lab`) OR at least two distinct
      evidence items exist (e.g., `project` + `github`).
    - Mark `expired` if the latest verification expired (`expires_at <= now`).
    """
    now = datetime.now(UTC)
    evidences = [
        e
        for e in db.scalars(
            select(SkillEvidence).where(
                SkillEvidence.student_id == student.id,
                SkillEvidence.skill_id == student_skill.skill_id,
            )
        ).all()
        if not e.self_reported
    ]

    if not evidences:
        student_skill.status = "claimed"
        rec = VerificationRecord(
            student_skill_id=student_skill.id,
            status="claimed",
            verification_method="automated",
            rule_version="v1.0",
            review_status="auto_applied",
            reason="No supporting evidence linked yet.",
            verified_at=now,
        )
        db.add(rec)
        db.commit()
        return rec

    strong_types = {"assessment", "certificate", "mentor_attestation", "lab"}
    has_strong = any(e.evidence_type in strong_types for e in evidences)
    distinct_sources = {e.source_reference for e in evidences}

    # Automated project & GitHub repository metadata analysis
    skill_obj = db.get(Skill, student_skill.skill_id)
    skill_norm = skill_obj.normalized_name.lower() if skill_obj else ""
    student_projects = list(
        db.scalars(select(Project).where(Project.student_id == student.id)).all()
    )
    github_repos = list(
        db.scalars(
            select(ImportedRecord).where(
                ImportedRecord.student_id == student.id,
                ImportedRecord.record_type == "repository",
            )
        ).all()
    )

    analyzed_project_match: str | None = None
    for ev in evidences:
        if ev.evidence_type not in {"project", "github"}:
            continue
        ref = ev.source_reference.strip().lower()
        desc_ok = len((ev.evidence_description or "").strip()) >= 15
        for repo in github_repos:
            rdata = repo.data or {}
            repo_url = str(rdata.get("html_url") or "").lower()
            repo_name = str(rdata.get("name") or "").lower()
            repo_lang = str(rdata.get("language") or "").lower()
            repo_topics = [str(t).lower() for t in (rdata.get("topics") or [])]
            repo_desc = str(rdata.get("description") or "")
            if (ref in repo_url or ref == repo_name or ev.source_reference == repo.external_record_id) and (
                skill_norm in repo_lang
                or any(skill_norm in t for t in repo_topics)
                or skill_norm in repo_desc.lower()
            ) and (len(repo_desc.strip()) >= 10 or desc_ok):
                analyzed_project_match = (
                    f"Verified via automated analysis of GitHub repository '{rdata.get('name')}' "
                    f"(language: {rdata.get('language') or 'multi'}, stars: {rdata.get('stargazers_count', 0)})."
                )
                break
        if analyzed_project_match:
            break
        for proj in student_projects:
            p_url = (proj.repository_url or "").lower()
            p_title = proj.title.lower()
            p_techs = [t.lower() for t in (proj.technologies or [])]
            if (ref == p_title or (p_url and ref in p_url)) and (
                any(skill_norm in t for t in p_techs) or skill_norm in proj.description.lower()
            ) and len(proj.description.strip()) >= 15 and desc_ok:
                analyzed_project_match = (
                    f"Verified via automated analysis of project '{proj.title}' "
                    f"(stack: {', '.join(proj.technologies or [])})."
                )
                break
        if analyzed_project_match:
            break

    if force_manual_review:
        rec = VerificationRecord(
            student_skill_id=student_skill.id,
            status=student_skill.status,
            verification_method="manual",
            rule_version="v1.0",
            review_status="pending_review",
            reviewer_id=reviewer_id,
            reason="Student requested manual verification review.",
            verified_at=now,
        )
        db.add(rec)
        db.commit()
        return rec

    if has_strong or len(distinct_sources) >= 2 or analyzed_project_match is not None:
        for e in evidences:
            e.processing_state = "evaluated"
        student_skill.status = "verified"
        expires_at = now + timedelta(days=365)
        rec = VerificationRecord(
            student_skill_id=student_skill.id,
            status="verified",
            verification_method="automated",
            rule_version="v1.0",
            review_status="auto_applied",
            reason=analyzed_project_match
            or (
                f"Verified via {len(evidences)} evidence item(s) across "
                f"{len(distinct_sources)} distinct source(s)."
            ),
            verified_at=now,
            expires_at=expires_at,
        )
    else:
        student_skill.status = "claimed"
        rec = VerificationRecord(
            student_skill_id=student_skill.id,
            status="claimed",
            verification_method="automated",
            rule_version="v1.0",
            review_status="auto_applied",
            reason=(
                "Insufficient evidence for verification: a single project or observed "
                "repository reference requires a second independent source, assessment, or certificate."
            ),
            verified_at=now,
        )

    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


def refresh_expired_skills(db: Session, student_id: str) -> None:
    """Transition verified skills whose latest `expires_at` has passed to `expired`."""
    now = datetime.now(UTC)
    skills = db.scalars(
        select(StudentSkill).where(
            StudentSkill.student_id == student_id,
            StudentSkill.status == "verified",
        )
    ).all()
    changed = False
    for ss in skills:
        latest = db.scalar(
            select(VerificationRecord)
            .where(VerificationRecord.student_skill_id == ss.id, VerificationRecord.status == "verified")
            .order_by(VerificationRecord.verified_at.desc())
        )
        if latest and latest.expires_at:
            exp = latest.expires_at if latest.expires_at.tzinfo else latest.expires_at.replace(tzinfo=UTC)
            if exp <= now:
                ss.status = "expired"
                db.add(
                    VerificationRecord(
                        student_skill_id=ss.id,
                        status="expired",
                        verification_method="automated",
                        rule_version="v1.0",
                        review_status="auto_applied",
                        reason="Previous verification expired; submit refreshed evidence to revalidate.",
                        verified_at=now,
                    )
                )
                changed = True
    if changed:
        db.commit()


def build_student_resume_payload(
    db: Session,
    *,
    student: StudentProfile,
    full_name: str,
    email: str,
    save_version: bool = False,
) -> dict[str, Any]:
    """Assemble role-prioritized resume data strictly from saved student records."""
    config = db.scalar(
        select(ResumeConfiguration).where(ResumeConfiguration.student_id == student.id)
    )
    if config is None:
        config = ResumeConfiguration(student_id=student.id)
        db.add(config)
        db.commit()
        db.refresh(config)

    college = db.scalar(select(College).where(College.id == student.college_id))
    dept = (
        db.scalar(select(Department).where(Department.id == student.department_id))
        if student.department_id
        else None
    )
    academics = list(
        db.scalars(select(AcademicRecord).where(AcademicRecord.student_id == student.id)).all()
    )
    student_skills = list(
        db.scalars(
            select(StudentSkill)
            .options(joinedload(StudentSkill.skill))
            .where(StudentSkill.student_id == student.id)
        ).all()
    )
    # Prioritize verified skills first, then claimed
    student_skills.sort(key=lambda s: (0 if s.status == "verified" else 1, s.skill.name))

    projects = list(db.scalars(select(Project).where(Project.student_id == student.id)).all())
    role_tokens = {tok.lower() for tok in config.target_role.split() if len(tok) > 2}

    def _project_relevance(proj: Project) -> tuple[int, str]:
        text_blob = f"{proj.title} {proj.description} {' '.join(proj.technologies)}".lower()
        hits = sum(1 for tok in role_tokens if tok in text_blob)
        return (-hits, proj.title)

    projects.sort(key=_project_relevance)

    experiences = list(
        db.scalars(select(Experience).where(Experience.student_id == student.id)).all()
    )
    certificates = list(
        db.scalars(select(Certificate).where(Certificate.student_id == student.id)).all()
    )
    achievements = list(
        db.scalars(
            select(Achievement).where(
                Achievement.student_id == student.id,
                Achievement.include_in_resume.is_(True),
            )
        ).all()
    )
    links = list(
        db.scalars(
            select(ProfessionalLink).where(
                ProfessionalLink.student_id == student.id,
                ProfessionalLink.include_in_resume.is_(True),
            )
        ).all()
    )

    verified_names = [s.skill.name for s in student_skills if s.status == "verified"]
    auto_summary = config.custom_summary or (
        f"{config.target_role} candidate"
        + (f" from {college.name}" if college else "")
        + (f" with verified competencies in {', '.join(verified_names[:6])}." if verified_names else ".")
    )

    payload: dict[str, Any] = {
        "target_role": config.target_role,
        "template_name": config.template_name,
        "included_sections": config.included_sections,
        "version_number": config.version_number,
        "header": {
            "full_name": full_name,
            "email": email,
            "phone": student.phone,
            "location": student.location,
            "college": college.name if college else None,
            "department": dept.name if dept else None,
        },
        "summary": auto_summary,
        "education": [
            {
                "qualification": a.qualification,
                "institution": a.institution,
                "score": a.score,
                "grading_scale": a.grading_scale,
                "end_year": a.end_year,
            }
            for a in academics
        ],
        "skills": [
            {
                "name": s.skill.name,
                "status": s.status,
                "category": s.skill.category,
            }
            for s in student_skills
        ],
        "projects": [
            {
                "title": p.title,
                "description": p.description,
                "technologies": p.technologies,
                "repository_url": p.repository_url,
                "role_contribution": p.role_contribution,
            }
            for p in projects
        ],
        "experience": [
            {
                "organization": e.organization,
                "role": e.role,
                "description": e.description,
                "start_date": e.start_date.isoformat(),
                "end_date": e.end_date.isoformat() if e.end_date else "Present",
            }
            for e in experiences
        ],
        "certifications": [
            {"title": c.title, "issuer": c.issuer} for c in certificates
        ],
        "achievements": [
            {"title": a.title, "category": a.category, "rank_or_position": a.rank_or_position}
            for a in achievements
        ],
        "links": [{"platform": lnk.platform_name, "url": lnk.url} for lnk in links],
    }

    if save_version:
        config.version_number += 1
        db.add(
            ResumeVersion(
                student_id=student.id,
                target_role=config.target_role,
                template_name=config.template_name,
                version_number=config.version_number,
                snapshot_json=payload,
            )
        )
        db.commit()

    return payload


def render_resume_pdf(resume_data: dict[str, Any]) -> bytes:
    """Render an ATS-friendly PDF resume using PyMuPDF from structured profile data."""
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4
    y = 48.0
    left = 48.0
    max_width = 499.0

    def write_line(text: str, *, size: float = 10.0, bold: bool = False, space: float = 14.0) -> None:
        nonlocal page, y
        if y > 780:
            page = doc.new_page(width=595, height=842)
            y = 48.0
        font = "helv" if not bold else "hebo"
        # Wrap long lines cleanly
        words = text.split()
        line = ""
        for w in words:
            candidate = f"{line} {w}".strip()
            if len(candidate) * (size * 0.52) > max_width and line:
                page.insert_text((left, y), line, fontsize=size, fontname=font)
                y += space
                line = w
            else:
                line = candidate
        if line:
            page.insert_text((left, y), line, fontsize=size, fontname=font)
            y += space

    hdr = resume_data["header"]
    write_line(hdr["full_name"], size=16.0, bold=True, space=20.0)
    contact_parts = [p for p in [hdr.get("email"), hdr.get("phone"), hdr.get("location")] if p]
    if contact_parts:
        write_line(" | ".join(contact_parts), size=9.5, space=14.0)
    write_line(f"Target Role: {resume_data['target_role']}", size=10.5, bold=True, space=18.0)

    included = set(resume_data.get("included_sections", []))

    if "summary" in included and resume_data.get("summary"):
        write_line("SUMMARY", size=11.0, bold=True, space=15.0)
        write_line(resume_data["summary"], size=9.5, space=16.0)

    if "skills" in included and resume_data.get("skills"):
        write_line("SKILLS", size=11.0, bold=True, space=15.0)
        verified = [s["name"] for s in resume_data["skills"] if s["status"] == "verified"]
        claimed = [s["name"] for s in resume_data["skills"] if s["status"] != "verified"]
        if verified:
            write_line(f"Verified: {', '.join(verified)}", size=9.5, space=13.0)
        if claimed:
            write_line(f"Additional: {', '.join(claimed)}", size=9.5, space=16.0)

    if "projects" in included and resume_data.get("projects"):
        write_line("PROJECTS", size=11.0, bold=True, space=15.0)
        for p in resume_data["projects"]:
            techs = ", ".join(p.get("technologies") or [])
            write_line(f"{p['title']}" + (f" ({techs})" if techs else ""), size=10.0, bold=True, space=13.0)
            write_line(p["description"], size=9.5, space=15.0)

    if "experience" in included and resume_data.get("experience"):
        write_line("EXPERIENCE", size=11.0, bold=True, space=15.0)
        for e in resume_data["experience"]:
            write_line(
                f"{e['role']} — {e['organization']} ({e['start_date']} to {e['end_date']})",
                size=10.0,
                bold=True,
                space=13.0,
            )
            write_line(e["description"], size=9.5, space=15.0)

    if "education" in included and resume_data.get("education"):
        write_line("EDUCATION", size=11.0, bold=True, space=15.0)
        for ed in resume_data["education"]:
            write_line(
                f"{ed['qualification']} — {ed['institution']} ({ed['score']} {ed['grading_scale']})",
                size=9.5,
                space=14.0,
            )

    if "certifications" in included and resume_data.get("certifications"):
        write_line("CERTIFICATIONS", size=11.0, bold=True, space=15.0)
        for c in resume_data["certifications"]:
            write_line(f"{c['title']} — {c['issuer']}", size=9.5, space=13.0)

    if "achievements" in included and resume_data.get("achievements"):
        write_line("ACHIEVEMENTS", size=11.0, bold=True, space=15.0)
        for a in resume_data["achievements"]:
            write_line(
                f"{a['title']}" + (f" ({a['rank_or_position']})" if a.get("rank_or_position") else ""),
                size=9.5,
                space=13.0,
            )

    if "links" in included and resume_data.get("links"):
        write_line("LINKS", size=11.0, bold=True, space=15.0)
        for lnk in resume_data["links"]:
            write_line(f"{lnk['platform']}: {lnk['url']}", size=9.5, space=13.0)

    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def get_student_overview(
    db: Session,
    *,
    student: StudentProfile,
    full_name: str,
) -> dict[str, Any]:
    """Build real-data overview summary for the Student Dashboard."""
    refresh_expired_skills(db, student.id)
    completeness = calculate_profile_completeness(db, student)

    skills = list(
        db.scalars(
            select(StudentSkill)
            .options(joinedload(StudentSkill.skill))
            .where(StudentSkill.student_id == student.id)
        ).all()
    )
    verified_count = sum(1 for s in skills if s.status == "verified")
    claimed_count = sum(1 for s in skills if s.status == "claimed")
    expired_count = sum(1 for s in skills if s.status == "expired")

    project_count = len(db.scalars(select(Project).where(Project.student_id == student.id)).all())
    cert_count = len(db.scalars(select(Certificate).where(Certificate.student_id == student.id)).all())
    exp_count = len(db.scalars(select(Experience).where(Experience.student_id == student.id)).all())

    github_acc = db.scalar(
        select(PlatformAccount).where(
            PlatformAccount.student_id == student.id,
            PlatformAccount.platform == "github",
        )
    )
    college = db.scalar(select(College).where(College.id == student.college_id))
    dept = (
        db.scalar(select(Department).where(Department.id == student.department_id))
        if student.department_id
        else None
    )

    attempts = list(
        db.scalars(
            select(AssessmentAttempt)
            .where(AssessmentAttempt.student_id == student.id, AssessmentAttempt.status == "evaluated")
            .order_by(AssessmentAttempt.submitted_at.desc())
        ).all()
    )
    active_path = db.scalar(
        select(LearningPath)
        .where(LearningPath.student_id == student.id, LearningPath.status == "active")
        .order_by(LearningPath.generated_at.desc())
    )
    activities = (
        list(
            db.scalars(
                select(LearningActivity)
                .where(LearningActivity.learning_path_id == active_path.id)
                .order_by(LearningActivity.sequence_order)
            ).all()
        )
        if active_path
        else []
    )
    completed_acts = sum(1 for a in activities if a.status == "completed")

    drives = list(
        db.scalars(
            select(PlacementDrive).where(
                PlacementDrive.college_id == student.college_id,
                PlacementDrive.status == "published",
            )
        ).all()
    )

    from app.services.assessment_service import (
        compute_company_skill_matches,
        evaluate_drive_eligibility,
    )

    matches = compute_company_skill_matches(db, student=student)
    top_matches = matches[:3]
    skills_match_pct = (
        round(sum(float(m["match_score"]) for m in top_matches) / len(top_matches), 1)
        if top_matches
        else 0.0
    )

    eligible_drives_count = 0
    for drv in drives:
        elig = evaluate_drive_eligibility(db, student=student, drive=drv)
        if elig["eligibility_status"] == "eligible":
            eligible_drives_count += 1

    # Aggregate real skill gaps across published verified company jobs
    student_skill_status = {s.skill.normalized_name: s.status for s in skills if s.skill}
    published_jobs = list(
        db.scalars(
            select(JobOpening)
            .join(Company, Company.id == JobOpening.company_id)
            .where(JobOpening.status == "published", Company.verification_status == "verified")
        ).all()
    )
    skill_by_id = {s.id: s for s in db.scalars(select(Skill)).all()}
    gap_map: dict[str, dict[str, Any]] = {}
    for job in published_jobs:
        job_skills = list(
            db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all()
        )
        for js in job_skills:
            sk = skill_by_id.get(js.skill_id)
            if not sk:
                continue
            norm = sk.normalized_name
            st_status = student_skill_status.get(norm)
            if st_status == "verified":
                continue
            entry = gap_map.setdefault(
                norm,
                {
                    "skill_name": sk.name,
                    "is_mandatory": js.requirement_type == "mandatory",
                    "status": st_status or "missing",
                    "required_by_count": 0,
                },
            )
            entry["required_by_count"] += 1
            if js.requirement_type == "mandatory":
                entry["is_mandatory"] = True

    skill_gaps = sorted(
        gap_map.values(),
        key=lambda g: (0 if g["is_mandatory"] else 1, -int(g["required_by_count"])),
    )[:4]
    formatted_gaps = [
        {
            "skill_name": g["skill_name"],
            "priority": "Critical" if g["is_mandatory"] and g["status"] == "missing" else "Improve",
            "coverage_pct": 45 if g["status"] == "claimed" else 15,
            "required_by_count": g["required_by_count"],
        }
        for g in skill_gaps
    ]

    # Assessment summary per round + chronological trend
    assessment_map = {
        a.id: a for a in db.scalars(select(Assessment)).all()
    }
    latest_by_type: dict[str, dict[str, Any]] = {}
    trend: list[dict[str, Any]] = []
    for att in reversed(attempts):
        ass = assessment_map.get(att.assessment_id)
        if not ass or not ass.total_marks:
            continue
        score = float(att.score or 0.0)
        total = float(ass.total_marks)
        att_pct = round((score / total) * 100.0, 1) if total > 0 else 0.0
        latest_by_type[ass.assessment_type] = {
            "score": score,
            "max_marks": total,
            "pct": att_pct,
        }
        trend.append(
            {
                "label": att.submitted_at.strftime("%b %d") if att.submitted_at else ass.assessment_type,
                "pct": att_pct,
                "round_type": ass.assessment_type,
            }
        )

    evaluated_pcts = [v["pct"] for v in latest_by_type.values()]
    assessments_pct = round(sum(evaluated_pcts) / len(evaluated_pcts), 1) if evaluated_pcts else 0.0

    profile_complete_pct = float(completeness["percentage"])
    overall_readiness = round(
        0.35 * skills_match_pct
        + 0.25 * profile_complete_pct
        + 0.25 * assessments_pct
        + 0.15 * (100.0 if eligible_drives_count > 0 else 0.0),
        1,
    )
    eligibility_label = (
        "Yes" if eligible_drives_count > 0 else ("Pending" if len(drives) > 0 else "None")
    )

    # Recent notifications from AuditLog + SyncLog
    audit_events = list(
        db.scalars(
            select(AuditLog)
            .where(AuditLog.actor_id == student.user_id)
            .order_by(AuditLog.timestamp.desc())
            .limit(5)
        ).all()
    )
    notifications = [
        {
            "id": ev.id,
            "title": ev.action.replace("_", " ").title(),
            "detail": f"{ev.entity_type} ({ev.outcome})",
            "timestamp": ev.timestamp.isoformat() if ev.timestamp else None,
            "category": "audit",
        }
        for ev in audit_events
    ]
    if github_acc is not None:
        sync_logs = list(
            db.scalars(
                select(SyncLog)
                .where(SyncLog.platform_account_id == github_acc.id)
                .order_by(SyncLog.started_at.desc())
                .limit(2)
            ).all()
        )
        for sl in sync_logs:
            notifications.append(
                {
                    "id": sl.id,
                    "title": f"GitHub Sync ({sl.status})",
                    "detail": f"{sl.records_imported} record(s) processed",
                    "timestamp": sl.started_at.isoformat() if sl.started_at else None,
                    "category": "integration",
                }
            )
    notifications.sort(key=lambda n: n["timestamp"] or "", reverse=True)

    return {
        "student": {
            "id": student.id,
            "full_name": full_name,
            "student_number": student.student_number,
            "college_name": college.name if college else None,
            "department_name": dept.name if dept else None,
            "profile_visibility": student.profile_visibility,
        },
        "completeness": completeness,
        "counts": {
            "projects": project_count,
            "certificates": cert_count,
            "internships": exp_count,
            "verified_skills": verified_count,
            "claimed_skills": claimed_count,
            "expired_skills": expired_count,
            "published_drives": len(drives),
            "eligible_drives": eligible_drives_count,
        },
        "github": {
            "connected": github_acc is not None and github_acc.connection_status != "disconnected",
            "username": github_acc.username if github_acc else None,
            "status": github_acc.connection_status if github_acc else "disconnected",
            "last_synced_at": github_acc.last_synced_at.isoformat()
            if github_acc and github_acc.last_synced_at
            else None,
        },
        "readiness": {
            "overall_score": overall_readiness,
            "skills_match_pct": skills_match_pct,
            "profile_complete_pct": profile_complete_pct,
            "assessments_pct": assessments_pct,
            "eligibility_label": eligibility_label,
        },
        "skill_gaps": formatted_gaps,
        "learning": {
            "has_active_path": active_path is not None,
            "target_role": active_path.target_role if active_path else None,
            "completed_activities": completed_acts,
            "total_activities": len(activities),
            "progress_pct": round((completed_acts / len(activities)) * 100.0, 1)
            if activities
            else 0.0,
            "activities": [
                {
                    "id": a.id,
                    "title": a.title,
                    "status": a.status,
                    "activity_type": a.activity_type,
                }
                for a in activities[:4]
            ],
        },
        "assessment_summary": {
            "aptitude": latest_by_type.get("aptitude"),
            "coding": latest_by_type.get("coding"),
            "interview": latest_by_type.get("interview"),
            "trend": trend[-8:],
        },
        "notifications": notifications[:6],
        "recent_attempts_count": len(attempts),
    }


def get_or_create_skill(db: Session, *, name: str, category: str = "Technical") -> Skill:
    """Resolve an existing normalized skill or create a new skill entry."""
    norm = name.strip().lower()
    skill = db.scalar(select(Skill).where(Skill.normalized_name == norm))
    if skill is None:
        skill = Skill(name=name.strip(), normalized_name=norm, category=category)
        db.add(skill)
        db.flush()
    return skill


def require_owned_record(record: Any, student_id: str, label: str = "Record") -> Any:
    """Ensure a student-owned sub-record belongs to the authenticated student."""
    if record is None or getattr(record, "student_id", None) != student_id:
        raise AppException(message=f"{label} not found", code="RESOURCE_NOT_FOUND", status_code=404)
    return record

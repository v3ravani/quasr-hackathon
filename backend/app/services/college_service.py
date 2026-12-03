"""Stage 4 College Platform services: institution mgmt, analytics, interventions, drives, outreach, and reports."""

import csv
import io
import re
from datetime import UTC, datetime
from typing import Any

import fitz  # PyMuPDF
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import generate_opaque_token, hash_password, normalize_email
from app.models.auth import User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.college_ops import (
    CalendarEvent,
    CandidateAccess,
    CohortIntervention,
    EmailTemplate,
    InterventionParticipant,
    OutreachCampaign,
    OutreachRecipient,
    PlacementPrediction,
    ReportSnapshot,
)
from app.models.company import Company
from app.models.placement import (
    Application,
    DriveEligibilityRule,
    EligibilityAppeal,
    JobOpening,
    JobSkill,
    PlacementDrive,
)
from app.models.student import AcademicRecord, Skill, StudentSkill
from app.services.assessment_service import evaluate_drive_eligibility
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_or_create_role
from app.services.student_seed import seed_stage3_catalog

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# ---------------------------------------------------------------------------
# Institution Structure & Bulk CSV Student Import
# ---------------------------------------------------------------------------


def list_departments(db: Session, college_id: str) -> list[Department]:
    return list(
        db.scalars(
            select(Department).where(Department.college_id == college_id).order_by(Department.name)
        ).all()
    )


def create_department(db: Session, *, college_id: str, name: str, code: str, actor_id: str) -> Department:
    norm_code = code.strip().upper()
    existing = db.scalar(
        select(Department).where(Department.college_id == college_id, Department.code == norm_code)
    )
    if existing is not None:
        raise AppException(message="Department code already exists", code="RESOURCE_CONFLICT", status_code=409)
    dept = Department(college_id=college_id, name=name.strip(), code=norm_code)
    db.add(dept)
    db.flush()
    record_audit_event(
        db,
        action="college.department.create",
        entity_type="department",
        entity_id=dept.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"code": norm_code},
    )
    db.commit()
    db.refresh(dept)
    return dept


def list_programs(db: Session, college_id: str) -> list[Program]:
    return list(db.scalars(select(Program).where(Program.college_id == college_id)).all())


def create_program(
    db: Session,
    *,
    college_id: str,
    department_id: str,
    name: str,
    degree_type: str,
    duration_years: int,
    actor_id: str,
) -> Program:
    dept = db.scalar(select(Department).where(Department.id == department_id, Department.college_id == college_id))
    if dept is None:
        raise AppException(message="Department not found in college", code="RESOURCE_NOT_FOUND", status_code=404)
    prog = Program(
        college_id=college_id,
        department_id=department_id,
        name=name.strip(),
        degree_type=degree_type.strip(),
        duration_years=duration_years,
    )
    db.add(prog)
    db.flush()
    record_audit_event(
        db,
        action="college.program.create",
        entity_type="program",
        entity_id=prog.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
    )
    db.commit()
    db.refresh(prog)
    return prog


def list_batches(db: Session, college_id: str) -> list[Batch]:
    return list(db.scalars(select(Batch).where(Batch.college_id == college_id)).all())


def create_batch(
    db: Session,
    *,
    college_id: str,
    program_id: str,
    admission_year: int,
    graduation_year: int,
    batch_name: str,
    actor_id: str,
) -> Batch:
    prog = db.scalar(select(Program).where(Program.id == program_id, Program.college_id == college_id))
    if prog is None:
        raise AppException(message="Program not found in college", code="RESOURCE_NOT_FOUND", status_code=404)
    batch = Batch(
        college_id=college_id,
        program_id=program_id,
        admission_year=admission_year,
        graduation_year=graduation_year,
        batch_name=batch_name.strip(),
    )
    db.add(batch)
    db.flush()
    record_audit_event(
        db,
        action="college.batch.create",
        entity_type="batch",
        entity_id=batch.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
    )
    db.commit()
    db.refresh(batch)
    return batch


def import_students_csv(
    db: Session,
    *,
    college_id: str,
    csv_text: str,
    actor_id: str,
) -> dict[str, Any]:
    """Import students from CSV (`full_name,email,student_number,department_code`) with duplicate checks."""
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    student_role = get_or_create_role(db, "student")
    depts = {d.code.upper(): d for d in list_departments(db, college_id)}
    created = 0
    skipped: list[dict[str, str]] = []

    for row in reader:
        email = normalize_email(row.get("email", ""))
        full_name = (row.get("full_name") or "").strip()
        student_number = (row.get("student_number") or "").strip()
        dept_code = (row.get("department_code") or "").strip().upper()
        if not email or not full_name or not student_number:
            skipped.append({"email": email or "missing", "reason": "Missing required fields"})
            continue
        if db.scalar(select(User).where(User.email == email)) is not None:
            skipped.append({"email": email, "reason": "Duplicate email"})
            continue
        if db.scalar(
            select(StudentProfile).where(
                StudentProfile.college_id == college_id,
                StudentProfile.student_number == student_number,
            )
        ) is not None:
            skipped.append({"email": email, "reason": "Duplicate student_number"})
            continue

        user = User(
            email=email,
            password_hash=hash_password(generate_opaque_token(16)),
            full_name=full_name,
            account_status="pending_verification",
            email_verified=False,
        )
        db.add(user)
        db.flush()
        db.add(UserRole(user_id=user.id, role_id=student_role.id, college_id=college_id, status="active"))
        dept = depts.get(dept_code)
        db.add(
            StudentProfile(
                user_id=user.id,
                college_id=college_id,
                department_id=dept.id if dept else None,
                student_number=student_number,
            )
        )
        created += 1

    record_audit_event(
        db,
        action="college.students.import",
        entity_type="student_profile",
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"created": created, "skipped": len(skipped)},
    )
    db.commit()
    return {"created": created, "skipped": skipped}


# ---------------------------------------------------------------------------
# Cohort Analytics, Fairness, Interventions & Reports
# ---------------------------------------------------------------------------


def compute_college_analytics_overview(db: Session, *, college_id: str) -> dict[str, Any]:
    """Compute real SQL-backed institutional KPIs, heatmap, emerging gaps, and forecast summary."""
    seed_stage3_catalog(db)
    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    depts = list_departments(db, college_id)
    dept_by_id = {d.id: d.code for d in depts}
    student_ids = [s.id for s in students]

    all_skills = list(db.scalars(select(Skill)).all())
    skill_by_id = {sk.id: sk for sk in all_skills}
    student_skills = (
        list(db.scalars(select(StudentSkill).where(StudentSkill.student_id.in_(student_ids))).all())
        if student_ids
        else []
    )
    verified_by_student: dict[str, set[str]] = {}
    for ss in student_skills:
        if ss.status == "verified":
            sk = skill_by_id.get(ss.skill_id)
            if sk:
                verified_by_student.setdefault(ss.student_id, set()).add(sk.name)

    verified_students_count = len(verified_by_student)
    verified_skill_coverage = (
        round((verified_students_count / len(students)) * 100.0, 1) if students else 0.0
    )

    drives = list(db.scalars(select(PlacementDrive).where(PlacementDrive.college_id == college_id)).all())
    drive_ids = [d.id for d in drives]
    apps = (
        list(db.scalars(select(Application).where(Application.drive_id.in_(drive_ids))).all())
        if drive_ids
        else []
    )
    offers_received = sum(1 for a in apps if a.status in {"offered", "accepted"})
    accepted_students = {a.student_id for a in apps if a.status == "accepted"}
    placement_rate = round((len(accepted_students) / len(students)) * 100.0, 1) if students else 0.0

    # Department x Top Skill coverage heatmap
    top_skill_names = ["Python", "SQL", "FastAPI", "React", "Docker", "System Design"]
    dept_codes = [d.code for d in depts] or ["GENERAL"]
    heatmap: list[dict[str, Any]] = []
    for sk_name in top_skill_names:
        dept_map: dict[str, float] = {}
        for code in dept_codes:
            cohort = [
                s for s in students if (dept_by_id.get(s.department_id or "", "GENERAL") == code)
            ]
            if not cohort:
                dept_map[code] = 0.0
            else:
                hits = sum(1 for s in cohort if sk_name in verified_by_student.get(s.id, set()))
                dept_map[code] = round((hits / len(cohort)) * 100.0, 1)
        heatmap.append({"skill": sk_name, "departments": dept_map})

    # Emerging industry skill gaps from published JobOpenings
    jobs = list(db.scalars(select(JobOpening).where(JobOpening.status == "published")).all())
    demand_counts: dict[str, int] = {}
    for job in jobs:
        for js in db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all():
            sk = skill_by_id.get(js.skill_id)
            if sk:
                demand_counts[sk.name] = demand_counts.get(sk.name, 0) + 1

    emerging_gaps: list[dict[str, Any]] = []
    for sk_name, cnt in sorted(demand_counts.items(), key=lambda x: -x[1])[:5]:
        demand_pct = round((cnt / max(1, len(jobs))) * 100.0, 1)
        hits = sum(1 for s in students if sk_name in verified_by_student.get(s.id, set()))
        cov_pct = round((hits / max(1, len(students))) * 100.0, 1) if students else 0.0
        emerging_gaps.append({"skill": sk_name, "demand_pct": demand_pct, "coverage_pct": cov_pct})

    latest_preds = list(
        db.scalars(
            select(PlacementPrediction)
            .where(PlacementPrediction.college_id == college_id)
            .order_by(PlacementPrediction.created_at.desc())
        ).all()
    )
    support_count = sum(1 for p in latest_preds if p.student_id is not None and p.review_status == "pending_review")
    cohort_pred = next((p for p in latest_preds if p.student_id is None), None)
    forecast_series = (
        [
            {"label": "Current", "historical": placement_rate},
            {"label": f"+{cohort_pred.horizon_days}d", "forecast": cohort_pred.predicted_rate_or_score},
        ]
        if cohort_pred
        else []
    )

    return {
        "kpis": {
            "students_enrolled": len(students),
            "placement_rate": placement_rate,
            "verified_skill_coverage": verified_skill_coverage,
            "offers_received": offers_received,
        },
        "departments": dept_codes,
        "heatmap": heatmap,
        "emerging_gaps": emerging_gaps,
        "forecast_series": forecast_series,
        "forecast_summary": {"support_count": support_count} if latest_preds else {},
    }


def compute_skill_distribution(db: Session, *, college_id: str, department_code: str | None = None) -> dict[str, Any]:
    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    if department_code and department_code != "all":
        dept = db.scalar(
            select(Department).where(Department.college_id == college_id, Department.code == department_code)
        )
        students = [s for s in students if dept and s.department_id == dept.id]

    all_skills = list(db.scalars(select(Skill)).all())
    skill_by_id = {sk.id: sk for sk in all_skills}
    top_skills = ["Python", "SQL", "FastAPI", "React", "Docker", "System Design"]

    student_mastery: list[dict[str, Any]] = []
    class_totals: dict[str, float] = {k: 0.0 for k in top_skills}

    for st in students[:20]:
        st_skills = list(db.scalars(select(StudentSkill).where(StudentSkill.student_id == st.id)).all())
        status_by_name = {
            skill_by_id[ss.skill_id].name: ss.status for ss in st_skills if ss.skill_id in skill_by_id
        }
        scores: dict[str, int] = {}
        for sk in top_skills:
            s_status = status_by_name.get(sk)
            val = 90 if s_status == "verified" else (45 if s_status == "claimed" else 0)
            scores[sk] = val
            class_totals[sk] += val
        student_mastery.append({"student": st.student_number, "scores": scores})

    denom = max(1, len(students[:20]))
    class_performance = [
        {"skill": sk, "avg_mastery": round(class_totals[sk] / denom, 1)} for sk in top_skills
    ]
    weakest = min(class_performance, key=lambda x: x["avg_mastery"]) if class_performance else None
    insight = (
        f"Lowest verified cohort mastery is in {weakest['skill']} ({weakest['avg_mastery']}%). "
        "Targeting this skill yields the highest eligibility uplift."
        if weakest
        else "No student skill data available yet."
    )

    return {
        "skills": top_skills,
        "student_mastery": student_mastery,
        "class_performance": class_performance,
        "growth_trajectory": [],
        "ai_insight": insight,
    }


def compute_fairness_report(db: Session, *, college_id: str) -> dict[str, Any]:
    """Compute four-fifths impact-ratio check across college departments."""
    depts = list_departments(db, college_id)
    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    drives = list(db.scalars(select(PlacementDrive).where(PlacementDrive.college_id == college_id)).all())
    drive_ids = [d.id for d in drives]
    apps = (
        list(db.scalars(select(Application).where(Application.drive_id.in_(drive_ids))).all())
        if drive_ids
        else []
    )
    placed_ids = {a.student_id for a in apps if a.status in {"offered", "accepted"}}

    rates: list[dict[str, Any]] = []
    for dept in depts:
        cohort = [s for s in students if s.department_id == dept.id]
        if not cohort:
            continue
        placed = sum(1 for s in cohort if s.id in placed_ids)
        rates.append({"department": dept.code, "students": len(cohort), "rate": round(placed / len(cohort), 3)})

    max_rate = max((r["rate"] for r in rates), default=0.0)
    for r in rates:
        ratio = round(r["rate"] / max_rate, 3) if max_rate > 0 else 1.0
        r["impact_ratio"] = ratio
        r["passes_four_fifths"] = ratio >= 0.8 or max_rate == 0.0
    return {"departments": rates}


def create_intervention(
    db: Session,
    *,
    college_id: str,
    title: str,
    skill_name: str,
    actor_id: str,
    department_id: str | None = None,
    batch_id: str | None = None,
) -> CohortIntervention:
    skill = db.scalar(select(Skill).where(Skill.normalized_name == skill_name.strip().lower()))
    if skill is None:
        skill = Skill(name=skill_name.strip(), normalized_name=skill_name.strip().lower(), category="Technical")
        db.add(skill)
        db.flush()

    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    verified_hits = 0
    for st in students:
        ss = db.scalar(
            select(StudentSkill).where(
                StudentSkill.student_id == st.id,
                StudentSkill.skill_id == skill.id,
                StudentSkill.status == "verified",
            )
        )
        if ss is not None:
            verified_hits += 1
    baseline_pct = round((verified_hits / len(students)) * 100.0, 1) if students else 0.0

    iv = CohortIntervention(
        college_id=college_id,
        department_id=department_id,
        batch_id=batch_id,
        skill_id=skill.id,
        title=title.strip(),
        baseline_verified_pct=baseline_pct,
        baseline_avg_score=0.0,
        status="active",
        created_by=actor_id,
    )
    db.add(iv)
    db.flush()
    for st in students:
        db.add(InterventionParticipant(intervention_id=iv.id, student_id=st.id, status="assigned"))
    record_audit_event(
        db,
        action="college.intervention.create",
        entity_type="cohort_intervention",
        entity_id=iv.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"skill": skill.name, "baseline_verified_pct": baseline_pct},
    )
    db.commit()
    db.refresh(iv)
    return iv


def compute_intervention_impact(db: Session, *, college_id: str, intervention_id: str) -> dict[str, Any]:
    iv = db.scalar(
        select(CohortIntervention).where(
            CohortIntervention.id == intervention_id,
            CohortIntervention.college_id == college_id,
        )
    )
    if iv is None:
        raise AppException(message="Intervention not found", code="RESOURCE_NOT_FOUND", status_code=404)
    participants = list(
        db.scalars(
            select(InterventionParticipant).where(InterventionParticipant.intervention_id == iv.id)
        ).all()
    )
    verified_now = 0
    for p in participants:
        if db.scalar(
            select(StudentSkill).where(
                StudentSkill.student_id == p.student_id,
                StudentSkill.skill_id == iv.skill_id,
                StudentSkill.status == "verified",
            )
        ):
            verified_now += 1
    current_pct = round((verified_now / len(participants)) * 100.0, 1) if participants else 0.0
    return {
        "intervention_id": iv.id,
        "title": iv.title,
        "baseline_verified_pct": iv.baseline_verified_pct,
        "current_verified_pct": current_pct,
        "delta_pct": round(current_pct - iv.baseline_verified_pct, 1),
        "participants_count": len(participants),
    }


def export_report_bytes(
    db: Session,
    *,
    college: College,
    report_type: str,
    fmt: str,
    actor_id: str,
) -> tuple[bytes, str, str]:
    overview = compute_college_analytics_overview(db, college_id=college.id)
    kpis = overview["kpis"]
    db.add(
        ReportSnapshot(
            college_id=college.id,
            report_type=report_type,
            filters={},
            summary_metrics=kpis,
            generated_by=actor_id,
        )
    )
    record_audit_event(
        db,
        action="college.report.export",
        entity_type="report_snapshot",
        actor_id=actor_id,
        organization_type="college",
        organization_id=college.id,
        new_value={"report_type": report_type, "format": fmt},
    )
    db.commit()

    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["College", "Report Type", "Students Enrolled", "Placement Rate %", "Verified Skill Coverage %", "Offers Received"])
        writer.writerow([
            college.name,
            report_type,
            kpis["students_enrolled"],
            kpis["placement_rate"],
            kpis["verified_skill_coverage"],
            kpis["offers_received"],
        ])
        return buf.getvalue().encode("utf-8"), "text/csv", f"{college.code.lower()}_{report_type}.csv"

    doc = fitz.open()
    page = doc.new_page()
    y = 50
    for line in [
        f"{college.name} ({college.code}) — Institutional Report",
        f"Report Type: {report_type}",
        f"Generated At (UTC): {datetime.now(UTC).isoformat()}",
        f"Students Enrolled: {kpis['students_enrolled']}",
        f"Placement Rate: {kpis['placement_rate']}%",
        f"Verified Skill Coverage: {kpis['verified_skill_coverage']}%",
        f"Offers Received: {kpis['offers_received']}",
    ]:
        page.insert_text((50, y), line, fontsize=11)
        y += 22
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes, "application/pdf", f"{college.code.lower()}_{report_type}.pdf"


# ---------------------------------------------------------------------------
# Placement Drives, Calendar Clash Detection & Versioned Eligibility
# ---------------------------------------------------------------------------


def create_calendar_event(
    db: Session,
    *,
    college_id: str,
    title: str,
    event_type: str,
    start_at: datetime,
    end_at: datetime,
    actor_id: str,
    drive_id: str | None = None,
    batch_id: str | None = None,
    location_or_room: str | None = None,
    status: str = "confirmed",
) -> CalendarEvent:
    if end_at <= start_at:
        raise AppException(message="end_at must be after start_at", code="VALIDATION_ERROR", status_code=422)

    if status == "confirmed":
        clashes = list(
            db.scalars(
                select(CalendarEvent).where(
                    CalendarEvent.college_id == college_id,
                    CalendarEvent.status == "confirmed",
                    CalendarEvent.start_at < end_at,
                    CalendarEvent.end_at > start_at,
                )
            ).all()
        )
        for clash in clashes:
            same_room = bool(location_or_room and clash.location_or_room == location_or_room)
            same_batch = bool(batch_id and clash.batch_id == batch_id)
            if same_room or same_batch or (not location_or_room and not batch_id):
                raise AppException(
                    message=f"Calendar clash detected with '{clash.title}'",
                    code="CALENDAR_CLASH",
                    status_code=409,
                )

    ev = CalendarEvent(
        college_id=college_id,
        drive_id=drive_id,
        batch_id=batch_id,
        event_type=event_type,
        title=title.strip(),
        location_or_room=location_or_room,
        start_at=start_at,
        end_at=end_at,
        status=status,
        created_by=actor_id,
        approved_by=actor_id if status == "confirmed" else None,
    )
    db.add(ev)
    db.flush()
    record_audit_event(
        db,
        action="college.calendar.create",
        entity_type="calendar_event",
        entity_id=ev.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"status": status, "title": ev.title},
    )
    db.commit()
    db.refresh(ev)
    return ev


def preview_or_publish_drive_rules(
    db: Session,
    *,
    college_id: str,
    drive_id: str,
    criteria: dict[str, Any],
    actor_id: str,
    publish: bool,
    change_summary: str = "Rule update",
) -> dict[str, Any]:
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)

    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())

    if not publish:
        # Dry-run preview against supplied criteria
        temp_rule = DriveEligibilityRule(drive_id=drive.id, rule_version=0, criteria=criteria)
        eligible = 0
        reason_counts: dict[str, int] = {}
        for st in students:
            res = _evaluate_against_criteria(db, student=st, criteria=temp_rule.criteria)
            if res["eligible"]:
                eligible += 1
            for rc in res["reason_codes"]:
                reason_counts[rc] = reason_counts.get(rc, 0) + 1
        return {"total_students": len(students), "eligible_count": eligible, "reason_counts": reason_counts}

    existing_rules = list(
        db.scalars(
            select(DriveEligibilityRule)
            .where(DriveEligibilityRule.drive_id == drive.id)
            .order_by(DriveEligibilityRule.rule_version.desc())
        ).all()
    )
    next_ver = (existing_rules[0].rule_version + 1) if existing_rules else 1
    new_rule = DriveEligibilityRule(
        drive_id=drive.id,
        rule_version=next_ver,
        criteria=criteria,
        created_by=actor_id,
        change_summary=change_summary,
    )
    db.add(new_rule)
    db.flush()
    record_audit_event(
        db,
        action="college.drive.rules.publish",
        entity_type="drive_eligibility_rule",
        entity_id=new_rule.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"drive_id": drive.id, "rule_version": next_ver},
    )
    db.commit()
    db.refresh(new_rule)
    return {"id": new_rule.id, "drive_id": drive.id, "rule_version": new_rule.rule_version, "criteria": new_rule.criteria}


def _evaluate_against_criteria(db: Session, *, student: StudentProfile, criteria: dict[str, Any]) -> dict[str, Any]:
    reasons: list[str] = []
    acad = db.scalar(
        select(AcademicRecord)
        .where(AcademicRecord.student_id == student.id, AcademicRecord.is_current.is_(True))
        .order_by(AcademicRecord.created_at.desc())
    )
    min_cgpa = criteria.get("min_cgpa")
    if min_cgpa is not None:
        if acad is None:
            reasons.append("ACADEMIC_DATA_MISSING")
        elif acad.score < float(min_cgpa):
            reasons.append("CGPA_BELOW_MINIMUM")

    max_backlogs = criteria.get("max_active_backlogs")
    if max_backlogs is not None and acad is not None and acad.active_backlogs > int(max_backlogs):
        reasons.append("ACTIVE_BACKLOGS_EXCEEDED")

    req_skills = [str(s).strip().lower() for s in criteria.get("required_verified_skills", [])]
    if req_skills:
        verified_rows = list(
            db.scalars(
                select(StudentSkill).where(StudentSkill.student_id == student.id, StudentSkill.status == "verified")
            ).all()
        )
        skill_names = {
            sk.normalized_name
            for sk in db.scalars(select(Skill).where(Skill.id.in_([v.skill_id for v in verified_rows]))).all()
        } if verified_rows else set()
        for req in req_skills:
            if req not in skill_names:
                reasons.append("MISSING_REQUIRED_VERIFIED_SKILL")
                break
    return {"eligible": len(reasons) == 0, "reason_codes": reasons}


def evaluate_drive_cohort(db: Session, *, college_id: str, drive_id: str) -> list[dict[str, Any]]:
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)
    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    return [
        {
            "student_id": st.id,
            "student_number": st.student_number,
            **evaluate_drive_eligibility(db, student=st, drive=drive),
        }
        for st in students
    ]


def review_drive_appeal(
    db: Session,
    *,
    college_id: str,
    drive_id: str,
    appeal_id: str,
    status: str,
    review_notes: str,
    actor_id: str,
) -> EligibilityAppeal:
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Placement drive not found", code="RESOURCE_NOT_FOUND", status_code=404)
    appeal = db.scalar(
        select(EligibilityAppeal).where(EligibilityAppeal.id == appeal_id, EligibilityAppeal.drive_id == drive_id)
    )
    if appeal is None:
        raise AppException(message="Appeal not found", code="RESOURCE_NOT_FOUND", status_code=404)
    appeal.review_status = status
    appeal.override_reason = review_notes
    appeal.reviewer_id = actor_id
    appeal.reviewed_at = datetime.now(UTC)
    record_audit_event(
        db,
        action="college.drive.appeal.review",
        entity_type="eligibility_appeal",
        entity_id=appeal.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"status": status},
    )
    db.commit()
    db.refresh(appeal)
    return appeal


# ---------------------------------------------------------------------------
# Bulk Company Outreach & Recruiter Discovery Access
# ---------------------------------------------------------------------------


def send_outreach_campaign(
    db: Session,
    *,
    college_id: str,
    name: str,
    template_id: str | None,
    recipient_emails: list[str],
    actor_id: str,
) -> dict[str, Any]:
    deduped: list[str] = []
    seen: set[str] = set()
    invalid: list[str] = []
    for raw in recipient_emails:
        em = normalize_email(raw)
        if not em:
            continue
        if not _EMAIL_RE.match(em):
            invalid.append(raw)
            continue
        if em not in seen:
            seen.add(em)
            deduped.append(em)

    if not deduped:
        raise AppException(message="No valid recipient email addresses provided", code="VALIDATION_ERROR", status_code=422)

    tpl = (
        db.scalar(select(EmailTemplate).where(EmailTemplate.id == template_id, EmailTemplate.college_id == college_id))
        if template_id
        else None
    )
    subject = tpl.subject_template if tpl else f"Campus Placement Invitation — {name}"

    campaign = OutreachCampaign(
        college_id=college_id,
        template_id=tpl.id if tpl else None,
        name=name.strip(),
        status="queued",
        total_recipients=len(deduped),
        sent_count=0,
        failed_count=0,
        created_by=actor_id,
    )
    db.add(campaign)
    db.flush()

    for em in deduped:
        db.add(
            OutreachRecipient(
                campaign_id=campaign.id,
                recipient_email=em,
                rendered_subject=subject,
                status="queued",
                error_message="Queued; external email provider not configured for live dispatch.",
            )
        )

    record_audit_event(
        db,
        action="college.outreach.queue",
        entity_type="outreach_campaign",
        entity_id=campaign.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"recipients": len(deduped), "invalid_skipped": len(invalid)},
    )
    db.commit()
    db.refresh(campaign)
    return {
        "id": campaign.id,
        "name": campaign.name,
        "status": campaign.status,
        "total_recipients": campaign.total_recipients,
        "invalid_skipped": invalid,
    }


def grant_recruiter_access(
    db: Session,
    *,
    college_id: str,
    company_id: str,
    actor_id: str,
    batch_id: str | None = None,
    drive_id: str | None = None,
) -> CandidateAccess:
    comp = db.scalar(select(Company).where(Company.id == company_id))
    if comp is None:
        raise AppException(message="Company not found", code="RESOURCE_NOT_FOUND", status_code=404)
    grant = CandidateAccess(
        college_id=college_id,
        company_id=company_id,
        batch_id=batch_id,
        drive_id=drive_id,
        granted_by=actor_id,
        status="active",
    )
    db.add(grant)
    db.flush()
    record_audit_event(
        db,
        action="college.recruiter_access.grant",
        entity_type="candidate_access",
        entity_id=grant.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"company_id": company_id},
    )
    db.commit()
    db.refresh(grant)
    return grant


def revoke_recruiter_access(db: Session, *, college_id: str, grant_id: str, actor_id: str) -> CandidateAccess:
    grant = db.scalar(
        select(CandidateAccess).where(CandidateAccess.id == grant_id, CandidateAccess.college_id == college_id)
    )
    if grant is None:
        raise AppException(message="Access grant not found", code="RESOURCE_NOT_FOUND", status_code=404)
    grant.status = "revoked"
    record_audit_event(
        db,
        action="college.recruiter_access.revoke",
        entity_type="candidate_access",
        entity_id=grant.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
    )
    db.commit()
    db.refresh(grant)
    return grant

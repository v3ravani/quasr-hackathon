"""Stage 6 end-to-end recruitment pipeline service (Student -> College TPO -> Company)."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.auth import User, UserRole
from app.models.college import StudentProfile
from app.models.company import Company, CompanyMember
from app.models.placement import (
    Application,
    ApplicationEvent,
    DriveEligibilityRule,
    PlacementDrive,
)
from app.models.stage4_ops import OfferRecord
from app.models.stage5_company import Shortlist, ShortlistEntry
from app.models.stage6_recruitment import (
    DriveRound,
    InterviewSlot,
    PlatformNotification,
    RecruitmentOffer,
)
from app.models.student import AcademicRecord, Skill, StudentSkill
from app.services.audit_service import record_audit_event


def _notify_user(
    db: Session,
    *,
    user_id: str,
    title: str,
    detail: str,
    link_href: str | None = None,
) -> None:
    db.add(
        PlatformNotification(
            user_id=user_id,
            title=title,
            detail=detail,
            link_href=link_href,
        )
    )


def _evaluate_drive_eligibility(
    db: Session, student: StudentProfile, drive: PlacementDrive
) -> tuple[bool, list[str], dict[str, Any]]:
    academics = list(
        db.scalars(
            select(AcademicRecord).where(AcademicRecord.student_id == student.id)
        ).all()
    )
    latest_cgpa = academics[-1].score if academics else None
    max_backlogs = max((a.active_backlogs for a in academics), default=0)

    rules = list(
        db.scalars(
            select(DriveEligibilityRule).where(DriveEligibilityRule.drive_id == drive.id)
        ).all()
    )
    reasons: list[str] = []
    for rule in rules:
        if rule.rule_type == "min_cgpa":
            threshold = float((rule.expected_value or {}).get("value", 0))
            if latest_cgpa is None or latest_cgpa < threshold:
                reasons.append(f"CGPA {latest_cgpa or 'N/A'} < required {threshold}")
        elif rule.rule_type == "max_backlogs":
            allowed = int((rule.expected_value or {}).get("value", 0))
            if max_backlogs > allowed:
                reasons.append(f"Active backlogs {max_backlogs} > allowed {allowed}")

    verified_skills = [
        sk.name
        for ss, sk in db.execute(
            select(StudentSkill, Skill)
            .join(Skill, Skill.id == StudentSkill.skill_id)
            .where(
                StudentSkill.student_id == student.id,
                StudentSkill.status.in_(["verified", "evidence_linked"]),
            )
        ).all()
    ]
    snapshot = {
        "student_number": student.student_number,
        "cgpa": latest_cgpa,
        "active_backlogs": max_backlogs,
        "verified_skills": verified_skills,
    }
    return len(reasons) == 0, reasons, snapshot


def apply_to_drive(
    db: Session, *, student: StudentProfile, user_id: str, drive_id: str
) -> dict[str, Any]:
    drive = db.scalar(select(PlacementDrive).where(PlacementDrive.id == drive_id))
    if drive is None or drive.college_id != student.college_id:
        raise AppException(status_code=404, code="DRIVE_NOT_FOUND", message="Placement drive not found")
    if drive.status != "published":
        raise AppException(status_code=400, code="DRIVE_NOT_PUBLISHED", message="Placement drive is not open for applications")

    existing = db.scalar(
        select(Application).where(
            Application.student_id == student.id, Application.drive_id == drive.id
        )
    )
    if existing is not None:
        raise AppException(status_code=409, code="ALREADY_APPLIED", message="You have already applied to this drive")

    eligible, reasons, snapshot = _evaluate_drive_eligibility(db, student, drive)
    if not eligible:
        raise AppException(
            status_code=400,
            code="ELIGIBILITY_FAILED",
            message=f"Not eligible for this drive: {'; '.join(reasons)}. You may submit an eligibility appeal.",
        )

    app = Application(
        student_id=student.id,
        job_id=drive.job_id,
        drive_id=drive.id,
        eligibility_rule_version=1,
        status="applied",
        eligibility_status="eligible",
        profile_snapshot=snapshot,
    )
    db.add(app)
    db.flush()

    db.add(
        ApplicationEvent(
            application_id=app.id,
            event_type="applied",
            actor_id=user_id,
            previous_status=None,
            new_status="applied",
            reason_or_notes="Student submitted application with verified snapshot.",
        )
    )
    record_audit_event(
        db,
        actor_id=user_id,
        action="recruitment.application.submitted",
        entity_type="application",
        entity_id=app.id,
        new_value={"drive_id": drive.id, "student_id": student.id},
    )
    db.commit()
    db.refresh(app)
    return {
        "id": app.id,
        "drive_id": app.drive_id,
        "status": app.status,
        "eligibility_status": app.eligibility_status,
        "applied_at": app.applied_at.isoformat(),
    }


def list_student_applications(db: Session, *, student_id: str) -> list[dict[str, Any]]:
    apps = list(
        db.scalars(
            select(Application)
            .where(Application.student_id == student_id)
            .order_by(Application.applied_at.desc())
        ).all()
    )
    out: list[dict[str, Any]] = []
    for app in apps:
        drive = db.scalar(select(PlacementDrive).where(PlacementDrive.id == app.drive_id))
        events = list(
            db.scalars(
                select(ApplicationEvent)
                .where(ApplicationEvent.application_id == app.id)
                .order_by(ApplicationEvent.created_at.asc())
            ).all()
        )
        interviews = list(
            db.scalars(
                select(InterviewSlot).where(InterviewSlot.application_id == app.id)
            ).all()
        )
        offers = list(
            db.scalars(
                select(RecruitmentOffer).where(RecruitmentOffer.application_id == app.id)
            ).all()
        )
        out.append(
            {
                "id": app.id,
                "drive_id": app.drive_id,
                "drive_title": drive.title if drive else "Campus Drive",
                "status": app.status,
                "eligibility_status": app.eligibility_status,
                "applied_at": app.applied_at.isoformat(),
                "events": [
                    {
                        "id": e.id,
                        "event_type": e.event_type,
                        "new_status": e.new_status,
                        "reason_or_notes": e.reason_or_notes,
                        "created_at": e.created_at.isoformat(),
                    }
                    for e in events
                ],
                "interviews": [
                    {
                        "id": iv.id,
                        "interviewer_name": iv.interviewer_name,
                        "scheduled_at": iv.scheduled_at.isoformat(),
                        "meeting_link": iv.meeting_link,
                        "status": iv.status,
                        "decision": iv.decision,
                    }
                    for iv in interviews
                ],
                "offers": [
                    {
                        "id": of.id,
                        "role_title": of.role_title,
                        "ctc_lpa": of.ctc_lpa,
                        "joining_date": of.joining_date,
                        "status": of.status,
                    }
                    for of in offers
                ],
            }
        )
    return out


def list_college_applications(db: Session, *, college_id: str) -> list[dict[str, Any]]:
    rows = db.execute(
        select(Application, PlacementDrive, StudentProfile, User)
        .join(PlacementDrive, PlacementDrive.id == Application.drive_id)
        .join(StudentProfile, StudentProfile.id == Application.student_id)
        .join(User, User.id == StudentProfile.user_id)
        .where(PlacementDrive.college_id == college_id)
        .order_by(Application.applied_at.desc())
    ).all()
    return [
        {
            "id": app.id,
            "drive_id": drive.id,
            "drive_title": drive.title,
            "student_id": stu.id,
            "student_name": user.full_name,
            "student_number": stu.student_number,
            "status": app.status,
            "eligibility_status": app.eligibility_status,
            "applied_at": app.applied_at.isoformat(),
        }
        for app, drive, stu, user in rows
    ]


def tpo_review_application(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    app_id: str,
    decision: str,
    notes: str | None = None,
) -> dict[str, Any]:
    row = db.execute(
        select(Application, PlacementDrive, StudentProfile)
        .join(PlacementDrive, PlacementDrive.id == Application.drive_id)
        .join(StudentProfile, StudentProfile.id == Application.student_id)
        .where(Application.id == app_id, PlacementDrive.college_id == college_id)
    ).first()
    if row is None:
        raise AppException(status_code=404, code="APPLICATION_NOT_FOUND", message="Application not found")
    app, drive, stu = row
    if decision not in ("approve", "hold"):
        raise AppException(status_code=400, code="INVALID_DECISION", message="Decision must be approve or hold")

    prev = app.status
    new_status = "tpo_approved" if decision == "approve" else "on_hold"
    app.status = new_status
    db.add(
        ApplicationEvent(
            application_id=app.id,
            event_type="tpo_review",
            actor_id=actor_id,
            previous_status=prev,
            new_status=new_status,
            reason_or_notes=notes or f"TPO marked application as {new_status}.",
        )
    )
    _notify_user(
        db,
        user_id=stu.user_id,
        title=f"Application {new_status.replace('_', ' ')}",
        detail=f"Your application for {drive.title} is now {new_status}.",
        link_href="/student/drives",
    )
    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.application.tpo_reviewed",
        entity_type="application",
        entity_id=app.id,
        new_value={"decision": decision, "new_status": new_status},
    )
    db.commit()
    return {"id": app.id, "status": app.status}


def create_drive_round(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    drive_id: str,
    round_no: int,
    title: str,
    round_type: str,
    location: str | None = None,
) -> dict[str, Any]:
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id
        )
    )
    if drive is None:
        raise AppException(status_code=404, code="DRIVE_NOT_FOUND", message="Placement drive not found")
    rnd = DriveRound(
        drive_id=drive.id,
        round_no=round_no,
        title=title.strip(),
        round_type=round_type,
        location=location,
    )
    db.add(rnd)
    db.flush()
    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.round.created",
        entity_type="drive_round",
        entity_id=rnd.id,
        new_value={"drive_id": drive.id, "round_no": round_no},
    )
    db.commit()
    return {"id": rnd.id, "drive_id": rnd.drive_id, "round_no": rnd.round_no, "title": rnd.title}


def list_company_applications(db: Session, *, company_id: str) -> list[dict[str, Any]]:
    rows = db.execute(
        select(Application, PlacementDrive, StudentProfile, User)
        .join(PlacementDrive, PlacementDrive.id == Application.drive_id)
        .join(StudentProfile, StudentProfile.id == Application.student_id)
        .join(User, User.id == StudentProfile.user_id)
        .where(
            PlacementDrive.company_id == company_id,
            Application.status != "applied",
            Application.status != "on_hold",
        )
        .order_by(Application.applied_at.desc())
    ).all()
    out: list[dict[str, Any]] = []
    for app, drive, stu, user in rows:
        interviews = list(
            db.scalars(
                select(InterviewSlot).where(InterviewSlot.application_id == app.id)
            ).all()
        )
        offers = list(
            db.scalars(
                select(RecruitmentOffer).where(RecruitmentOffer.application_id == app.id)
            ).all()
        )
        out.append(
            {
                "id": app.id,
                "drive_id": drive.id,
                "drive_title": drive.title,
                "student_id": stu.id,
                "student_name": user.full_name,
                "student_number": stu.student_number,
                "status": app.status,
                "snapshot": app.profile_snapshot,
                "interviews": [
                    {
                        "id": iv.id,
                        "interviewer_name": iv.interviewer_name,
                        "scheduled_at": iv.scheduled_at.isoformat(),
                        "status": iv.status,
                        "decision": iv.decision,
                    }
                    for iv in interviews
                ],
                "offers": [
                    {
                        "id": of.id,
                        "role_title": of.role_title,
                        "ctc_lpa": of.ctc_lpa,
                        "status": of.status,
                    }
                    for of in offers
                ],
            }
        )
    return out


def submit_shortlist_to_drive(
    db: Session,
    *,
    company_id: str,
    actor_id: str,
    shortlist_id: str,
    drive_id: str,
) -> dict[str, Any]:
    shortlist = db.scalar(
        select(Shortlist).where(Shortlist.id == shortlist_id, Shortlist.company_id == company_id)
    )
    if shortlist is None:
        raise AppException(status_code=404, code="SHORTLIST_NOT_FOUND", message="Shortlist not found")
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == drive_id, PlacementDrive.company_id == company_id
        )
    )
    if drive is None:
        raise AppException(status_code=404, code="DRIVE_NOT_FOUND", message="Drive not found for company")

    entries = list(
        db.scalars(select(ShortlistEntry).where(ShortlistEntry.shortlist_id == shortlist.id)).all()
    )
    advanced = 0
    for entry in entries:
        app = db.scalar(
            select(Application).where(
                Application.drive_id == drive.id,
                Application.student_id == entry.student_id,
                Application.status == "tpo_approved",
            )
        )
        if app is None:
            continue
        app.status = "shortlisted"
        db.add(
            ApplicationEvent(
                application_id=app.id,
                event_type="shortlisted",
                actor_id=actor_id,
                previous_status="tpo_approved",
                new_status="shortlisted",
                reason_or_notes=f"Shortlisted via {shortlist.name}.",
            )
        )
        advanced += 1

    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.shortlist.submitted",
        entity_type="shortlist",
        entity_id=shortlist.id,
        new_value={"drive_id": drive.id, "advanced_count": advanced},
    )
    db.commit()
    return {"shortlist_id": shortlist.id, "drive_id": drive.id, "advanced_count": advanced}


def schedule_interview(
    db: Session,
    *,
    company_id: str,
    actor_id: str,
    app_id: str,
    interviewer_name: str,
    scheduled_at: datetime,
    meeting_link: str | None = None,
    round_id: str | None = None,
) -> dict[str, Any]:
    row = db.execute(
        select(Application, PlacementDrive, StudentProfile)
        .join(PlacementDrive, PlacementDrive.id == Application.drive_id)
        .join(StudentProfile, StudentProfile.id == Application.student_id)
        .where(Application.id == app_id, PlacementDrive.company_id == company_id)
    ).first()
    if row is None:
        raise AppException(status_code=404, code="APPLICATION_NOT_FOUND", message="Application not found for company")
    app, drive, stu = row
    if app.status in ("applied", "on_hold"):
        raise AppException(status_code=400, code="TPO_APPROVAL_REQUIRED", message="Application requires TPO approval first")

    slot = InterviewSlot(
        application_id=app.id,
        round_id=round_id,
        company_id=company_id,
        interviewer_name=interviewer_name.strip(),
        scheduled_at=scheduled_at,
        meeting_link=meeting_link,
        status="scheduled",
    )
    db.add(slot)
    prev = app.status
    app.status = "interview_scheduled"
    db.flush()

    db.add(
        ApplicationEvent(
            application_id=app.id,
            event_type="interview_scheduled",
            actor_id=actor_id,
            previous_status=prev,
            new_status="interview_scheduled",
            reason_or_notes=f"Interview scheduled with {interviewer_name}.",
        )
    )
    _notify_user(
        db,
        user_id=stu.user_id,
        title="Interview Scheduled",
        detail=f"Interview for {drive.title} scheduled with {interviewer_name}.",
        link_href="/student/drives",
    )
    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.interview.scheduled",
        entity_type="interview_slot",
        entity_id=slot.id,
        new_value={"application_id": app.id},
    )
    db.commit()
    return {"id": slot.id, "application_id": app.id, "status": slot.status}


def record_interview_decision(
    db: Session,
    *,
    company_id: str,
    actor_id: str,
    slot_id: str,
    decision: str,
    feedback_summary: str | None = None,
) -> dict[str, Any]:
    slot = db.scalar(
        select(InterviewSlot).where(
            InterviewSlot.id == slot_id, InterviewSlot.company_id == company_id
        )
    )
    if slot is None:
        raise AppException(status_code=404, code="INTERVIEW_NOT_FOUND", message="Interview slot not found")
    if decision not in ("selected", "rejected", "next_round"):
        raise AppException(status_code=400, code="INVALID_DECISION", message="Decision must be selected, rejected, or next_round")

    slot.status = "completed"
    slot.decision = decision
    slot.feedback_summary = feedback_summary
    slot.decided_by = actor_id

    app = db.scalar(select(Application).where(Application.id == slot.application_id))
    if app is not None:
        prev = app.status
        app.status = "selected" if decision == "selected" else "rejected" if decision == "rejected" else "shortlisted"
        db.add(
            ApplicationEvent(
                application_id=app.id,
                event_type="interview_decision",
                actor_id=actor_id,
                previous_status=prev,
                new_status=app.status,
                reason_or_notes=feedback_summary or f"Interview outcome: {decision}",
            )
        )
    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.interview.decided",
        entity_type="interview_slot",
        entity_id=slot.id,
        new_value={"decision": decision},
    )
    db.commit()
    return {"id": slot.id, "decision": slot.decision, "status": slot.status}


def create_offer(
    db: Session,
    *,
    company_id: str,
    actor_id: str,
    app_id: str,
    role_title: str,
    ctc_lpa: float | None = None,
    joining_date: str | None = None,
) -> dict[str, Any]:
    row = db.execute(
        select(Application, PlacementDrive)
        .join(PlacementDrive, PlacementDrive.id == Application.drive_id)
        .where(Application.id == app_id, PlacementDrive.company_id == company_id)
    ).first()
    if row is None:
        raise AppException(status_code=404, code="APPLICATION_NOT_FOUND", message="Application not found for company")
    app, drive = row
    if app.status in ("applied", "on_hold", "rejected"):
        raise AppException(status_code=400, code="INVALID_STAGE_FOR_OFFER", message="Candidate is not eligible for an offer in current stage")

    offer = RecruitmentOffer(
        application_id=app.id,
        student_id=app.student_id,
        company_id=company_id,
        college_id=drive.college_id,
        drive_id=drive.id,
        role_title=role_title.strip(),
        ctc_lpa=ctc_lpa,
        joining_date=joining_date,
        status="pending_tpo_approval",
    )
    db.add(offer)
    prev = app.status
    app.status = "offer_pending"
    db.flush()

    db.add(
        ApplicationEvent(
            application_id=app.id,
            event_type="offer_proposed",
            actor_id=actor_id,
            previous_status=prev,
            new_status="offer_pending",
            reason_or_notes=f"Offer proposed for {role_title} awaiting TPO approval.",
        )
    )
    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.offer.proposed",
        entity_type="recruitment_offer",
        entity_id=offer.id,
        new_value={"application_id": app.id, "role_title": role_title},
    )
    db.commit()
    return {"id": offer.id, "status": offer.status, "role_title": offer.role_title}


def tpo_approve_offer(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    offer_id: str,
    approve: bool,
) -> dict[str, Any]:
    offer = db.scalar(
        select(RecruitmentOffer).where(
            RecruitmentOffer.id == offer_id, RecruitmentOffer.college_id == college_id
        )
    )
    if offer is None:
        raise AppException(status_code=404, code="OFFER_NOT_FOUND", message="Offer not found")

    app = db.scalar(select(Application).where(Application.id == offer.application_id))
    stu = db.scalar(select(StudentProfile).where(StudentProfile.id == offer.student_id))
    comp = db.scalar(select(Company).where(Company.id == offer.company_id))

    if approve:
        offer.status = "issued"
        offer.approved_by = actor_id
        offer.approved_at = datetime.now(UTC)
        if app:
            app.status = "offer_issued"
        existing_record = db.scalar(
            select(OfferRecord).where(OfferRecord.application_id == offer.application_id)
        )
        if existing_record is None:
            db.add(
                OfferRecord(
                    college_id=college_id,
                    application_id=offer.application_id,
                    student_id=offer.student_id,
                    company_name=comp.name if comp else offer.role_title,
                    role=offer.role_title,
                    ctc=offer.ctc_lpa or 0.0,
                    joining_date=offer.joining_date,
                    status="offered",
                )
            )
        if stu:
            _notify_user(
                db,
                user_id=stu.user_id,
                title="Job Offer Issued",
                detail=f"You received an offer for {offer.role_title}.",
                link_href="/student/drives",
            )
    else:
        offer.status = "rejected_by_tpo"
        if app:
            app.status = "selected"

    record_audit_event(
        db,
        actor_id=actor_id,
        action="recruitment.offer.tpo_reviewed",
        entity_type="recruitment_offer",
        entity_id=offer.id,
        new_value={"approve": approve, "status": offer.status},
    )
    db.commit()
    return {"id": offer.id, "status": offer.status}


def student_respond_offer(
    db: Session,
    *,
    student_id: str,
    user_id: str,
    offer_id: str,
    response: str,
) -> dict[str, Any]:
    offer = db.scalar(
        select(RecruitmentOffer).where(
            RecruitmentOffer.id == offer_id, RecruitmentOffer.student_id == student_id
        )
    )
    if offer is None:
        raise AppException(status_code=404, code="OFFER_NOT_FOUND", message="Offer not found")
    if offer.status not in ("issued", "accepted"):
        raise AppException(status_code=400, code="OFFER_NOT_ISSUED", message="Offer must be issued before responding")
    if response not in ("accepted", "declined", "joined"):
        raise AppException(status_code=400, code="INVALID_RESPONSE", message="Response must be accepted, declined, or joined")

    offer.status = response
    offer.responded_at = datetime.now(UTC)
    app = db.scalar(select(Application).where(Application.id == offer.application_id))
    if app:
        prev = app.status
        app.status = f"offer_{response}"
        db.add(
            ApplicationEvent(
                application_id=app.id,
                event_type="offer_response",
                actor_id=user_id,
                previous_status=prev,
                new_status=app.status,
                reason_or_notes=f"Student {response} offer.",
            )
        )
    record_audit_event(
        db,
        actor_id=user_id,
        action="recruitment.offer.responded",
        entity_type="recruitment_offer",
        entity_id=offer.id,
        new_value={"response": response},
    )
    db.commit()
    return {"id": offer.id, "status": offer.status}


def list_college_offers(db: Session, *, college_id: str) -> list[dict[str, Any]]:
    rows = db.execute(
        select(RecruitmentOffer, StudentProfile, User)
        .join(StudentProfile, StudentProfile.id == RecruitmentOffer.student_id)
        .join(User, User.id == StudentProfile.user_id)
        .where(RecruitmentOffer.college_id == college_id)
        .order_by(RecruitmentOffer.created_at.desc())
    ).all()
    return [
        {
            "id": of.id,
            "application_id": of.application_id,
            "student_id": stu.id,
            "student_name": u.full_name,
            "role_title": of.role_title,
            "ctc_lpa": of.ctc_lpa,
            "joining_date": of.joining_date,
            "status": of.status,
        }
        for of, stu, u in rows
    ]


def list_company_offers(db: Session, *, company_id: str) -> list[dict[str, Any]]:
    rows = db.execute(
        select(RecruitmentOffer, StudentProfile, User)
        .join(StudentProfile, StudentProfile.id == RecruitmentOffer.student_id)
        .join(User, User.id == StudentProfile.user_id)
        .where(RecruitmentOffer.company_id == company_id)
        .order_by(RecruitmentOffer.created_at.desc())
    ).all()
    return [
        {
            "id": of.id,
            "application_id": of.application_id,
            "student_id": stu.id,
            "student_name": u.full_name,
            "role_title": of.role_title,
            "ctc_lpa": of.ctc_lpa,
            "joining_date": of.joining_date,
            "status": of.status,
        }
        for of, stu, u in rows
    ]

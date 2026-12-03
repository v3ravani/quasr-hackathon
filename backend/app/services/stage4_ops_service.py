"""Stage 4.4-4.12 services: drive state machine, conflicts, JD profiler, predictions, mail, allocation, search, outcomes, fairness."""

import hashlib
import re
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.agents.base import sanitize_untrusted_text
from app.core.exceptions import AppException
from app.models.college import StudentProfile
from app.models.college_ops import (
    CalendarEvent,
    CandidateAccess,
    IndustryJdSource,
    IndustryJobDescription,
    OutreachCampaign,
)
from app.models.placement import Application, PlacementDrive
from app.models.stage4_core import SkillAlias, TaxonomyReviewItem
from app.models.stage4_ops import (
    CompanyContact,
    DriveAllocationProposal,
    FairnessFlag,
    InboundEmail,
    JdSkillMention,
    OfferRecord,
    RiskSuggestion,
    SkillGapAlert,
    StudentOutcome,
)
from app.models.student import AcademicRecord, ConsentRecord, Skill, StudentSkill
from app.services.audit_service import record_audit_event
from app.services.governance_service import apply_action
from app.tasks.worker import enqueue_job, register_job_handler

# ---------------------------------------------------------------------------
# 4.4 Drive State Machine, Calendar Conflicts, Shortlists & Offers
# ---------------------------------------------------------------------------

DRIVE_TRANSITIONS: dict[str, set[str]] = {
    "draft": {"rules_set", "cancelled"},
    "rules_set": {"scheduled", "cancelled"},
    "scheduled": {"registration_open", "cancelled"},
    "registration_open": {"registration_closed", "cancelled"},
    "registration_closed": {"shortlisting", "cancelled"},
    "shortlisting": {"rounds_in_progress", "cancelled"},
    "rounds_in_progress": {"offers", "cancelled"},
    "offers": {"closed", "cancelled"},
    "closed": {"cancelled"},
    "cancelled": set(),
}


def transition_drive_status(
    db: Session,
    *,
    college_id: str,
    drive_id: str,
    target_status: str,
    actor_id: str,
) -> PlacementDrive:
    """Validate and apply a drive state-machine transition with audit logging."""
    drive = db.scalar(
        select(PlacementDrive).where(PlacementDrive.id == drive_id, PlacementDrive.college_id == college_id)
    )
    if drive is None:
        raise AppException(message="Drive not found", code="RESOURCE_NOT_FOUND", status_code=404)
    allowed = DRIVE_TRANSITIONS.get(drive.status, set())
    if target_status not in allowed:
        raise AppException(
            message=f"Illegal drive transition: {drive.status} -> {target_status}",
            code="INVALID_STATE_TRANSITION",
            status_code=422,
        )
    prev = drive.status
    drive.status = target_status
    record_audit_event(
        db,
        action="college.drive.status_transition",
        entity_type="placement_drive",
        entity_id=drive.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        previous_value={"status": prev},
        new_value={"status": target_status},
    )
    db.commit()
    db.refresh(drive)
    return drive


def check_calendar_conflicts(
    db: Session,
    *,
    college_id: str,
    starts_at: datetime,
    ends_at: datetime,
    venue: str | None = None,
) -> list[dict[str, Any]]:
    """Detect venue overlaps and college blackout-date conflicts."""
    events = list(
        db.scalars(select(CalendarEvent).where(CalendarEvent.college_id == college_id)).all()
    )
    conflicts: list[dict[str, Any]] = []
    s_utc = starts_at if starts_at.tzinfo else starts_at.replace(tzinfo=UTC)
    e_utc = ends_at if ends_at.tzinfo else ends_at.replace(tzinfo=UTC)

    for ev in events:
        ev_s = ev.start_at if ev.start_at.tzinfo else ev.start_at.replace(tzinfo=UTC)
        ev_e = (
            ev.end_at
            if ev.end_at and ev.end_at.tzinfo
            else (ev.end_at.replace(tzinfo=UTC) if ev.end_at else ev_s + timedelta(hours=2))
        )
        if not (s_utc < ev_e and e_utc > ev_s):
            continue
        if ev.event_type == "blackout":
            conflicts.append({"type": "blackout_conflict", "event_id": ev.id, "title": ev.title})
        elif venue and ev.location_or_room and ev.location_or_room.strip().lower() == venue.strip().lower():
            conflicts.append({"type": "venue_overlap", "event_id": ev.id, "venue": venue})
    return conflicts


def schedule_calendar_event_checked(
    db: Session,
    *,
    college_id: str,
    title: str,
    event_type: str,
    starts_at: datetime,
    ends_at: datetime,
    venue: str | None,
    drive_id: str | None,
    actor_id: str,
    override_reason: str | None = None,
) -> CalendarEvent:
    """Create a calendar event after conflict detection (blocks unless explicit override_reason)."""
    conflicts = check_calendar_conflicts(
        db, college_id=college_id, starts_at=starts_at, ends_at=ends_at, venue=venue
    )
    if conflicts and not (override_reason and override_reason.strip()):
        raise AppException(
            message=f"Calendar conflict detected: {conflicts[0]['type']}",
            code="CALENDAR_CONFLICT",
            status_code=409,
        )
    ev = CalendarEvent(
        college_id=college_id,
        drive_id=drive_id,
        title=title,
        event_type=event_type,
        start_at=starts_at,
        end_at=ends_at,
        location_or_room=venue,
        created_by=actor_id,
    )
    db.add(ev)
    record_audit_event(
        db,
        action="college.calendar.scheduled",
        entity_type="calendar_event",
        entity_id=ev.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"conflicts_overridden": len(conflicts), "override_reason": override_reason},
    )
    db.commit()
    db.refresh(ev)
    return ev


def record_offer_with_approval(
    db: Session,
    *,
    college_id: str,
    application_id: str,
    company_name: str,
    role: str,
    ctc: float,
    actor_id: str,
) -> OfferRecord:
    """Record an official offer gated by `offer_record` approval."""
    app_row = db.scalar(select(Application).where(Application.id == application_id))
    if app_row is None:
        raise AppException(message="Application not found", code="RESOURCE_NOT_FOUND", status_code=404)
    drive = db.scalar(
        select(PlacementDrive).where(
            PlacementDrive.id == app_row.drive_id,
            PlacementDrive.college_id == college_id,
        )
    )
    if drive is None:
        raise AppException(message="Application not in college", code="RESOURCE_NOT_FOUND", status_code=404)

    apply_action(
        db,
        college_id=college_id,
        action_type="offer_record",
        subject_type="application",
        subject_id=application_id,
        payload={"application_id": application_id, "ctc": ctc, "role": role},
        actor_id=actor_id,
    )

    offer = OfferRecord(
        college_id=college_id,
        application_id=application_id,
        student_id=app_row.student_id,
        company_name=company_name,
        role=role,
        ctc=ctc,
        status="offered",
    )
    app_row.status = "offered"
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer


# ---------------------------------------------------------------------------
# 4.5 Exact Metric Dictionary Calculations
# ---------------------------------------------------------------------------


def compute_placement_rate(db: Session, *, college_id: str) -> dict[str, Any]:
    """Placement Rate = placed / (registered - opted_out_higher_studies)."""
    students = list(
        db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all()
    )
    outcomes = list(
        db.scalars(select(StudentOutcome).where(StudentOutcome.college_id == college_id)).all()
    )
    opted_out = sum(1 for o in outcomes if o.outcome_type in {"higher_studies", "opted_out"})
    placed = sum(1 for o in outcomes if o.outcome_type == "placed")
    denom = max(0, len(students) - opted_out)
    rate_pct = round((placed / denom) * 100.0, 2) if denom > 0 else 0.0
    return {
        "numerator": placed,
        "denominator": denom,
        "opted_out_count": opted_out,
        "rate_pct": rate_pct,
    }


# ---------------------------------------------------------------------------
# 4.6 Industry Skill-Gap Profiler (JD Ingestion + Deterministic Alias Extractor)
# ---------------------------------------------------------------------------


def ingest_jd_and_profile_gaps(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    company_name: str,
    role_title: str,
    raw_text: str,
    min_sample_size: int = 30,
) -> dict[str, Any]:
    """Ingest JD (sanitized), extract canonical/alias skills, and generate gap alerts."""
    safe_text = sanitize_untrusted_text(raw_text)
    content_hash = hashlib.sha256(f"{college_id}:{company_name}:{role_title}:{safe_text}".encode("utf-8")).hexdigest()

    src = db.scalar(select(IndustryJdSource).where(IndustryJdSource.college_id == college_id))
    if src is None:
        src = IndustryJdSource(college_id=college_id, name="College JD Library", source_type="officer_upload")
        db.add(src)
        db.flush()

    existing = db.scalar(
        select(IndustryJobDescription).where(IndustryJobDescription.content_hash == content_hash)
    )
    jd = existing or IndustryJobDescription(
        source_id=src.id,
        title=role_title,
        company_name=company_name,
        raw_text=safe_text,
        extracted_required_skills=[],
        content_hash=content_hash,
    )
    if existing is None:
        db.add(jd)
        db.flush()

    skills = list(db.scalars(select(Skill)).all())
    aliases = list(db.scalars(select(SkillAlias)).all())
    skill_by_id = {s.id: s for s in skills}

    matched_skill_ids: set[str] = set()
    lower_text = safe_text.lower()
    for sk in skills:
        if re.search(rf"\b{re.escape(sk.normalized_name)}\b", lower_text):
            matched_skill_ids.add(sk.id)
    for al in aliases:
        if re.search(rf"\b{re.escape(al.alias_normalized)}\b", lower_text):
            matched_skill_ids.add(al.skill_id)

    for sid in matched_skill_ids:
        db.add(
            JdSkillMention(
                college_id=college_id,
                jd_id=jd.id,
                skill_id=sid,
                requirement_level="required",
                snippet_offset=0,
            )
        )
    jd.extracted_required_skills = [skill_by_id[s].name for s in matched_skill_ids if s in skill_by_id]

    all_jds = list(
        db.scalars(
            select(IndustryJobDescription).where(IndustryJobDescription.source_id == src.id)
        ).all()
    )
    students = list(
        db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all()
    )
    alerts_created: list[str] = []

    if len(all_jds) >= min_sample_size and students:
        mentions = list(
            db.scalars(select(JdSkillMention).where(JdSkillMention.college_id == college_id)).all()
        )
        jd_counts: dict[str, set[str]] = {}
        for m in mentions:
            jd_counts.setdefault(m.skill_id, set()).add(m.jd_id)

        stu_ids = [s.id for s in students]
        verified_by_skill: dict[str, int] = {}
        for ss in db.scalars(
            select(StudentSkill).where(StudentSkill.student_id.in_(stu_ids), StudentSkill.status == "verified")
        ).all():
            verified_by_skill[ss.skill_id] = verified_by_skill.get(ss.skill_id, 0) + 1

        for sid, jd_set in jd_counts.items():
            demand_pct = round((len(jd_set) / len(all_jds)) * 100.0, 1)
            supply_pct = round((verified_by_skill.get(sid, 0) / len(students)) * 100.0, 1)
            if demand_pct >= 30.0 and supply_pct <= 15.0:
                alert = SkillGapAlert(
                    college_id=college_id,
                    skill_id=sid,
                    demand_pct=demand_pct,
                    supply_pct=supply_pct,
                    gap_pct=round(demand_pct - supply_pct, 1),
                    jd_count=len(jd_set),
                    cohort_size=len(students),
                    status="open",
                )
                db.add(alert)
                db.flush()
                alerts_created.append(alert.id)

    db.commit()
    return {
        "jd_id": jd.id,
        "content_hash": content_hash,
        "extracted_skills": jd.extracted_required_skills,
        "jd_sample_size": len(all_jds),
        "sample_sufficient": len(all_jds) >= min_sample_size,
        "alerts_created": alerts_created,
    }


# ---------------------------------------------------------------------------
# 4.7 Predictive Placement Analytics (Transparent Model + Human Gate)
# ---------------------------------------------------------------------------

PREDICTION_FEATURE_NAMES = ["verified_skill_count", "verified_cgpa"]


def generate_risk_suggestions(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
) -> dict[str, Any]:
    """Score students using transparent non-sensitive features and create invisible suggestions."""
    students = list(
        db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all()
    )
    outcomes = list(
        db.scalars(select(StudentOutcome).where(StudentOutcome.college_id == college_id)).all()
    )
    has_history = len(outcomes) >= 10
    suggestions: list[RiskSuggestion] = []
    scores: list[float] = []

    for stu in students:
        verified_count = len(
            list(
                db.scalars(
                    select(StudentSkill).where(
                        StudentSkill.student_id == stu.id, StudentSkill.status == "verified"
                    )
                ).all()
            )
        )
        acad = db.scalar(
            select(AcademicRecord).where(
                AcademicRecord.student_id == stu.id,
                AcademicRecord.verification_status == "verified",
            )
        )
        cgpa_norm = (acad.score / 10.0) * 100.0 if acad else 50.0
        skill_norm = min(100.0, verified_count * 25.0)
        readiness = round(0.5 * skill_norm + 0.5 * cgpa_norm, 1)
        scores.append(readiness)

        if readiness < 60.0:
            sug = RiskSuggestion(
                college_id=college_id,
                student_id=stu.id,
                risk_band="high" if readiness < 40 else "medium",
                readiness_score=readiness,
                factors_json=[
                    {"name": "verified_skill_count", "value": verified_count},
                    {"name": "verified_cgpa", "value": acad.score if acad else None},
                ],
                status="suggested",
            )
            db.add(sug)
            db.flush()
            suggestions.append(sug)

    mean_score = round(sum(scores) / max(1, len(scores)), 1)
    db.commit()
    return {
        "feature_names": PREDICTION_FEATURE_NAMES,
        "batch_forecast_pct": mean_score,
        "confidence": "medium" if has_history else "low",
        "label": None if has_history else "insufficient history, readiness-based estimate",
        "suggestions_created": len(suggestions),
    }


def confirm_risk_suggestion(
    db: Session,
    *,
    college_id: str,
    suggestion_id: str,
    actor_id: str,
) -> RiskSuggestion:
    """Confirm an internal suggestion through `at_risk_label_confirm` with supportive wording."""
    sug = db.scalar(
        select(RiskSuggestion).where(
            RiskSuggestion.id == suggestion_id, RiskSuggestion.college_id == college_id
        )
    )
    if sug is None:
        raise AppException(message="Suggestion not found", code="RESOURCE_NOT_FOUND", status_code=404)

    apply_action(
        db,
        college_id=college_id,
        action_type="at_risk_label_confirm",
        subject_type="risk_suggestion",
        subject_id=sug.id,
        payload={"suggestion_id": sug.id, "student_id": sug.student_id},
        actor_id=actor_id,
    )
    sug.status = "confirmed"
    sug.support_flag_text = "needs support"
    db.commit()
    db.refresh(sug)
    return sug


# ---------------------------------------------------------------------------
# 4.8 & 4.9 Bulk Mailing & Inbound Email Auto-Allocation
# ---------------------------------------------------------------------------

SENT_MAIL_LOG: list[dict[str, str]] = []


def _send_mail_job(db: Session, job: Any) -> dict[str, Any]:
    p = job.payload_json
    SENT_MAIL_LOG.append({"campaign_id": str(p["campaign_id"]), "email": str(p["email"])})
    return {"delivered": True, "email": p["email"]}


register_job_handler("send_outreach_email", _send_mail_job)


def dispatch_bulk_campaign_jobs(
    db: Session,
    *,
    college_id: str,
    campaign_id: str,
    actor_id: str,
) -> dict[str, Any]:
    """Queue idempotent per-recipient mail jobs excluding unsubscribed contacts."""
    apply_action(
        db,
        college_id=college_id,
        action_type="bulk_mail_send",
        subject_type="outreach_campaign",
        subject_id=campaign_id,
        payload={"campaign_id": campaign_id},
        actor_id=actor_id,
    )
    contacts = list(
        db.scalars(
            select(CompanyContact).where(
                CompanyContact.college_id == college_id,
                CompanyContact.unsubscribed.is_(False),
            )
        ).all()
    )
    queued_ids = []
    for c in contacts:
        j = enqueue_job(
            db,
            job_type="send_outreach_email",
            college_id=college_id,
            payload={"campaign_id": campaign_id, "contact_id": c.id, "email": c.email},
            idempotency_key=f"mail:{campaign_id}:{c.id}",
        )
        queued_ids.append(j.id)
    return {"queued_count": len(queued_ids), "job_ids": queued_ids}


def parse_inbound_email_to_proposal(
    db: Session,
    *,
    college_id: str,
    sender_email: str,
    subject: str,
    body_text: str,
) -> DriveAllocationProposal:
    """Parse untrusted inbound company email into a slot proposal (never creates a drive directly)."""
    safe_body = sanitize_untrusted_text(body_text)
    email_row = InboundEmail(
        college_id=college_id,
        sender_email=sender_email,
        subject=sanitize_untrusted_text(subject, max_len=300),
        body_text=safe_body,
        parsed_json={"company_hint": sender_email.split("@")[-1], "mode": "hybrid"},
        status="proposed",
    )
    db.add(email_row)
    db.flush()

    slot_start = datetime.now(UTC) + timedelta(days=7)
    slot_end = slot_start + timedelta(hours=3)
    conflicts = check_calendar_conflicts(
        db, college_id=college_id, starts_at=slot_start, ends_at=slot_end, venue="Main Auditorium"
    )
    proposal = DriveAllocationProposal(
        college_id=college_id,
        inbound_email_id=email_row.id,
        company_name=sender_email.split("@")[-1].split(".")[0].title(),
        proposed_slots_json=[
            {
                "starts_at": slot_start.isoformat(),
                "ends_at": slot_end.isoformat(),
                "venue": "Main Auditorium",
                "conflict_free": len(conflicts) == 0,
            }
        ],
        draft_reply="Thank you for reaching out. We propose the attached campus drive slot.",
        status="pending",
    )
    db.add(proposal)
    db.commit()
    db.refresh(proposal)
    return proposal


def confirm_allocation_proposal(
    db: Session,
    *,
    college_id: str,
    proposal_id: str,
    actor_id: str,
) -> PlacementDrive:
    """Officer confirms an allocation proposal, creating the drive and calendar event."""
    prop = db.scalar(
        select(DriveAllocationProposal).where(
            DriveAllocationProposal.id == proposal_id,
            DriveAllocationProposal.college_id == college_id,
        )
    )
    if prop is None:
        raise AppException(message="Proposal not found", code="RESOURCE_NOT_FOUND", status_code=404)

    apply_action(
        db,
        college_id=college_id,
        action_type="drive_allocation_confirm",
        subject_type="drive_allocation_proposal",
        subject_id=prop.id,
        payload={"proposal_id": prop.id},
        actor_id=actor_id,
    )

    drive = PlacementDrive(
        college_id=college_id,
        title=f"{prop.company_name} Campus Drive",
        description="Auto-allocated from confirmed company email proposal",
        status="scheduled",
        created_by=actor_id,
    )
    db.add(drive)
    db.flush()

    slot = prop.proposed_slots_json[0]
    ev = CalendarEvent(
        college_id=college_id,
        drive_id=drive.id,
        title=drive.title,
        event_type="company_visit",
        start_at=datetime.fromisoformat(str(slot["starts_at"])),
        end_at=datetime.fromisoformat(str(slot["ends_at"])),
        location_or_room=str(slot.get("venue") or "Main Auditorium"),
        created_by=actor_id,
    )
    db.add(ev)
    prop.status = "confirmed"
    prop.drive_id = drive.id
    db.commit()
    db.refresh(drive)
    return drive


# ---------------------------------------------------------------------------
# 4.10 Recruiter Authorized Candidate Search & 4.12 Fairness Check
# ---------------------------------------------------------------------------


def search_authorized_candidates(
    db: Session,
    *,
    college_id: str,
    grant_id: str,
    actor_id: str,
    required_skill: str | None = None,
) -> list[dict[str, Any]]:
    """Return consent-filtered candidates within an active grant with explicit match_reasons."""
    grant = db.scalar(
        select(CandidateAccess).where(
            CandidateAccess.id == grant_id,
            CandidateAccess.college_id == college_id,
            CandidateAccess.status == "active",
        )
    )
    if grant is None:
        return []

    students = list(
        db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all()
    )
    results: list[dict[str, Any]] = []

    for stu in students:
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

        verified = [
            ss.skill.name
            for ss in db.scalars(
                select(StudentSkill)
                .options(joinedload(StudentSkill.skill))
                .where(StudentSkill.student_id == stu.id, StudentSkill.status == "verified")
            ).all()
        ]
        if required_skill and required_skill.lower() not in [v.lower() for v in verified]:
            continue

        results.append(
            {
                "student_id": stu.id,
                "student_number": stu.student_number,
                "verified_skills": verified,
                "match_reasons": [f"Verified skill: {v}" for v in verified],
            }
        )

    record_audit_event(
        db,
        action="college.recruiter.candidate_search",
        entity_type="candidate_access",
        entity_id=grant.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"result_count": len(results)},
    )
    db.commit()
    return results


def compute_fairness_impact_ratios(
    db: Session,
    *,
    college_id: str,
    stage: str,
    group_dimension: str,
    groups: list[dict[str, Any]],
    min_group_size: int = 10,
) -> list[dict[str, Any]]:
    """Compute four-fifths impact ratios with minimum group size guard (`insufficient data` below 10)."""
    eligible_groups = [g for g in groups if int(g["total"]) >= min_group_size]
    rates = [int(g["selected"]) / int(g["total"]) for g in eligible_groups]
    highest_rate = max(rates) if rates else 0.0
    out: list[dict[str, Any]] = []

    for g in groups:
        total = int(g["total"])
        selected = int(g["selected"])
        if total < min_group_size:
            out.append(
                {
                    "group_value": g["group_value"],
                    "total": total,
                    "selected": selected,
                    "status": "insufficient_data",
                    "impact_ratio": None,
                }
            )
            continue
        rate = selected / total
        ratio = round(rate / highest_rate, 3) if highest_rate > 0 else 1.0
        flagged = ratio < 0.8
        if flagged:
            db.add(
                FairnessFlag(
                    college_id=college_id,
                    stage=stage,
                    group_dimension=group_dimension,
                    group_value=str(g["group_value"]),
                    group_rate=round(rate, 4),
                    highest_rate=round(highest_rate, 4),
                    impact_ratio=ratio,
                    group_size=total,
                    status="open",
                )
            )
        out.append(
            {
                "group_value": g["group_value"],
                "total": total,
                "selected": selected,
                "rate": round(rate, 4),
                "impact_ratio": ratio,
                "flagged_for_review": flagged,
            }
        )
    db.commit()
    return out

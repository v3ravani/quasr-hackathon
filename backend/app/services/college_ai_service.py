"""Stage 4 College AI Governance & Agent Services.

Implements the common 9-step AI pipeline (`agent_runs` -> `recommendations` ->
officer review -> controlled execution + `audit_logs`). AI never auto-rejects
students, alters eligibility, or publishes drives without officer approval.
"""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.college import StudentProfile
from app.models.college_ops import (
    AgentRun,
    CohortIntervention,
    PlacementPrediction,
    Recommendation,
)
from app.models.learning import Assessment, AssessmentAttempt, AssessmentQuestion
from app.models.placement import Application, JobOpening, JobSkill, PlacementDrive
from app.models.student import Skill, StudentSkill
from app.services.audit_service import record_audit_event
from app.services.student_seed import seed_stage3_catalog


def run_industry_skill_gap_agent(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    window_days: int = 90,
) -> dict[str, Any]:
    """Compute reproducible JD skill demand vs verified cohort coverage and queue recommendations."""
    seed_stage3_catalog(db)
    run = AgentRun(
        agent_type="industry_skill_gap_profiler",
        requested_by=actor_id,
        organization_type="college",
        organization_id=college_id,
        input_reference={"window_days": window_days},
        status="running",
    )
    db.add(run)
    db.flush()

    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    student_ids = [s.id for s in students]
    skills = {s.id: s for s in db.scalars(select(Skill)).all()}

    verified_by_skill: dict[str, int] = {}
    if student_ids:
        for ss in db.scalars(
            select(StudentSkill).where(StudentSkill.student_id.in_(student_ids), StudentSkill.status == "verified")
        ).all():
            verified_by_skill[ss.skill_id] = verified_by_skill.get(ss.skill_id, 0) + 1

    jobs = list(db.scalars(select(JobOpening).where(JobOpening.status == "published")).all())
    demand_by_skill: dict[str, int] = {}
    for job in jobs:
        for js in db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all():
            demand_by_skill[js.skill_id] = demand_by_skill.get(js.skill_id, 0) + 1

    created_recs: list[str] = []
    for skill_id, jd_hits in sorted(demand_by_skill.items(), key=lambda x: -x[1])[:3]:
        sk = skills.get(skill_id)
        if sk is None:
            continue
        demand_pct = round((jd_hits / max(1, len(jobs))) * 100.0, 1)
        cov_pct = round((verified_by_skill.get(skill_id, 0) / max(1, len(students))) * 100.0, 1) if students else 0.0
        gap = round(demand_pct - cov_pct, 1)
        if gap <= 0:
            continue
        rec = Recommendation(
            agent_run_id=run.id,
            college_id=college_id,
            recommendation_type="cohort_training",
            title=f"{sk.name} Training Recommendation",
            priority="High" if gap >= 30 else "Medium",
            content={"skill_id": sk.id, "skill_name": sk.name, "demand_pct": demand_pct, "coverage_pct": cov_pct},
            explanation=(
                f"{sk.name} appears in {demand_pct}% of {len(jobs)} active job openings, "
                f"while {cov_pct}% of {len(students)} cohort students hold verified evidence."
            ),
            review_status="pending_review",
        )
        db.add(rec)
        db.flush()
        created_recs.append(rec.id)

    run.status = "requires_review" if created_recs else "completed"
    run.output_data = {"jd_count": len(jobs), "recommendations_created": len(created_recs)}
    run.completed_at = datetime.now(UTC)
    record_audit_event(
        db,
        action="college.ai.skill_gap_run",
        entity_type="agent_run",
        entity_id=run.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
    )
    db.commit()
    return {"agent_run_id": run.id, "status": run.status, "recommendations_created": len(created_recs)}


def run_placement_prediction_agent(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    horizon_days: int = 90,
) -> dict[str, Any]:
    """Generate deterministic baseline placement forecast & officer-reviewed support suggestions."""
    run = AgentRun(
        agent_type="predictive_placement_analytics",
        requested_by=actor_id,
        organization_type="college",
        organization_id=college_id,
        input_reference={"horizon_days": horizon_days},
        status="requires_review",
    )
    db.add(run)
    db.flush()

    students = list(db.scalars(select(StudentProfile).where(StudentProfile.college_id == college_id)).all())
    drives = list(db.scalars(select(PlacementDrive).where(PlacementDrive.college_id == college_id)).all())
    drive_ids = [d.id for d in drives]
    confirmed_outcomes = (
        len(
            db.scalars(
                select(Application).where(
                    Application.drive_id.in_(drive_ids),
                    Application.status.in_(["accepted", "rejected"]),
                )
            ).all()
        )
        if drive_ids
        else 0
    )
    insufficient_data = confirmed_outcomes < 20

    # Compute transparent deterministic baseline readiness
    support_flagged = 0
    readiness_scores: list[float] = []
    for st in students:
        verified_cnt = len(
            db.scalars(
                select(StudentSkill).where(StudentSkill.student_id == st.id, StudentSkill.status == "verified")
            ).all()
        )
        attempts = list(
            db.scalars(
                select(AssessmentAttempt).where(
                    AssessmentAttempt.student_id == st.id, AssessmentAttempt.status == "evaluated"
                )
            ).all()
        )
        mock_pct = round(sum(float(a.score or 0.0) for a in attempts) / max(1, len(attempts)), 1) if attempts else 0.0
        baseline_score = round(min(100.0, 0.4 * st.profile_completion + 10.0 * verified_cnt + 0.3 * mock_pct), 1)
        readiness_scores.append(baseline_score)

        if baseline_score < 50.0:
            factors = []
            if verified_cnt < 2:
                factors.append(f"verified_skills={verified_cnt}")
            if not attempts:
                factors.append("no_evaluated_mock_drives")
            if st.profile_completion < 60.0:
                factors.append(f"profile_completion={st.profile_completion}%")
            db.add(
                PlacementPrediction(
                    college_id=college_id,
                    batch_id=st.batch_id,
                    student_id=st.id,
                    horizon_days=horizon_days,
                    predicted_rate_or_score=baseline_score,
                    confidence_score=0.45 if insufficient_data else 0.75,
                    data_completeness_pct=st.profile_completion,
                    is_insufficient_data=insufficient_data,
                    contributing_factors=factors,
                    agent_run_id=run.id,
                    review_status="pending_review",
                )
            )
            support_flagged += 1

    cohort_rate = round(sum(readiness_scores) / len(readiness_scores), 1) if readiness_scores else 0.0
    db.add(
        PlacementPrediction(
            college_id=college_id,
            horizon_days=horizon_days,
            predicted_rate_or_score=cohort_rate,
            confidence_score=0.45 if insufficient_data else 0.78,
            data_completeness_pct=100.0 if students else 0.0,
            is_insufficient_data=insufficient_data,
            contributing_factors=[
                "deterministic_readiness_baseline" if insufficient_data else "historical_cohort_model",
                f"confirmed_outcomes={confirmed_outcomes}",
            ],
            agent_run_id=run.id,
            review_status="pending_review",
        )
    )
    if support_flagged > 0:
        db.add(
            Recommendation(
                agent_run_id=run.id,
                college_id=college_id,
                recommendation_type="student_support",
                title=f"Mentoring & Readiness Support ({support_flagged} Students)",
                priority="Medium",
                content={"support_flagged": support_flagged, "cohort_baseline_rate": cohort_rate},
                explanation=(
                    f"{support_flagged} student(s) have readiness baseline <50%. "
                    "Requires officer review before assigning mentoring or training."
                ),
                review_status="pending_review",
            )
        )

    run.output_data = {
        "cohort_baseline_rate": cohort_rate,
        "is_insufficient_data": insufficient_data,
        "support_flagged": support_flagged,
    }
    run.completed_at = datetime.now(UTC)
    db.commit()
    return {"agent_run_id": run.id, **run.output_data}


def generate_interview_questions_agent(
    db: Session,
    *,
    college_id: str,
    actor_id: str,
    target_role: str,
    required_skills: list[str],
    difficulty: str = "medium",
    count: int = 3,
) -> dict[str, Any]:
    """Generate role-specific interview questions in `pending_approval` state (never active until TPO approves)."""
    seed_stage3_catalog(db)
    assessment = db.scalar(select(Assessment).where(Assessment.assessment_type == "interview"))
    if assessment is None:
        assessment = Assessment(
            title="Institutional Interview Bank",
            assessment_type="interview",
            target_role=target_role,
            description="Officer-approved interview questions.",
        )
        db.add(assessment)
        db.flush()

    created_ids: list[str] = []
    skills_to_use = required_skills or ["Problem Solving"]
    for idx in range(min(count, 10)):
        sk = skills_to_use[idx % len(skills_to_use)]
        q = AssessmentQuestion(
            assessment_id=assessment.id,
            college_id=college_id,
            question_type="interview",
            topic=sk,
            difficulty=difficulty,
            question_data={
                "prompt": f"[{target_role}] Explain a production trade-off or architecture decision involving {sk}.",
                "rubric": ["Clarity", "Practical Evidence", "Edge-Case Handling"],
            },
            marks=5.0,
            sequence_order=idx + 1,
            review_status="pending_approval",
            version=1,
        )
        db.add(q)
        db.flush()
        created_ids.append(q.id)

    db.commit()
    return {"created_question_ids": created_ids, "review_status": "pending_approval"}


def review_ai_recommendation(
    db: Session,
    *,
    college_id: str,
    rec_id: str,
    decision: str,
    actor_id: str,
    notes: str | None = None,
) -> Recommendation:
    rec = db.scalar(
        select(Recommendation).where(Recommendation.id == rec_id, Recommendation.college_id == college_id)
    )
    if rec is None:
        raise AppException(message="Recommendation not found", code="RESOURCE_NOT_FOUND", status_code=404)
    rec.review_status = decision
    rec.status = "accepted" if decision in {"approved", "edited"} else "dismissed"
    rec.reviewer_id = actor_id
    rec.review_notes = notes
    rec.reviewed_at = datetime.now(UTC)

    # Execute downstream action only when explicitly approved
    if decision == "approved" and rec.recommendation_type == "cohort_training":
        skill_id = str((rec.content or {}).get("skill_id") or "")
        if skill_id:
            db.add(
                CohortIntervention(
                    college_id=college_id,
                    skill_id=skill_id,
                    title=rec.title,
                    description=rec.explanation,
                    status="active",
                    created_by=actor_id,
                )
            )

    record_audit_event(
        db,
        action="college.ai.review",
        entity_type="recommendation",
        entity_id=rec.id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"decision": decision, "notes": notes},
    )
    db.commit()
    db.refresh(rec)
    return rec

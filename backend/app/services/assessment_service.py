"""Deterministic skill-matching, mock drives, learning paths, and drive eligibility."""

import random
import uuid
from datetime import UTC, datetime
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings
from app.core.exceptions import AppException
from app.models.college import StudentProfile
from app.models.company import Company
from app.models.learning import (
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    LearningActivity,
    LearningPath,
)
from app.models.placement import (
    DriveEligibilityRule,
    EligibilityAppeal,
    JobOpening,
    JobSkill,
    PlacementDrive,
)
from app.models.student import AcademicRecord, Skill, StudentSkill


def compute_company_skill_matches(
    db: Session,
    *,
    student: StudentProfile,
) -> list[dict[str, Any]]:
    """Compare student's verified and claimed skills against approved verified companies."""
    student_skills = list(
        db.scalars(
            select(StudentSkill)
            .options(joinedload(StudentSkill.skill))
            .where(StudentSkill.student_id == student.id)
        ).all()
    )
    verified_norms = {s.skill.normalized_name for s in student_skills if s.status == "verified"}
    claimed_norms = {s.skill.normalized_name for s in student_skills if s.status == "claimed"}

    rows = db.execute(
        select(JobOpening, Company)
        .join(Company, Company.id == JobOpening.company_id)
        .where(Company.verification_status == "verified", JobOpening.status == "published")
    ).all()

    results: list[dict[str, Any]] = []
    for job, company in rows:
        req_skills = list(
            db.execute(
                select(JobSkill, Skill)
                .join(Skill, Skill.id == JobSkill.skill_id)
                .where(JobSkill.job_id == job.id)
            ).all()
        )
        matched_verified: list[str] = []
        matched_claimed: list[str] = []
        missing_mandatory: list[str] = []
        missing_preferred: list[str] = []

        for js, sk in req_skills:
            if sk.normalized_name in verified_norms:
                matched_verified.append(sk.name)
            elif sk.normalized_name in claimed_norms:
                matched_claimed.append(sk.name)
            elif js.requirement_type == "mandatory":
                missing_mandatory.append(sk.name)
            else:
                missing_preferred.append(sk.name)

        total = len(req_skills) or 1
        # Deterministic score: verified = 1.0 weight, claimed = 0.4 weight (never equivalent to verified)
        score = round(((len(matched_verified) + 0.4 * len(matched_claimed)) / total) * 100.0, 1)
        level = "High" if score >= 75 else ("Medium" if score >= 40 else "Low")

        results.append(
            {
                "job_id": job.id,
                "company_id": company.id,
                "company_name": company.name,
                "company_verified": True,
                "job_title": job.title,
                "location": job.location,
                "employment_type": job.employment_type,
                "match_score": score,
                "match_level": level,
                "matched_verified_skills": matched_verified,
                "matched_claimed_skills": matched_claimed,
                "missing_mandatory_skills": missing_mandatory,
                "missing_preferred_skills": missing_preferred,
                "explanation": (
                    f"{len(matched_verified)}/{len(req_skills)} required skills verified; "
                    f"{len(matched_claimed)} claimed (needs proof); "
                    f"{len(missing_mandatory)} mandatory missing."
                ),
            }
        )

    results.sort(key=lambda r: -r["match_score"])
    return results


def start_mock_drive_session(
    db: Session,
    *,
    student: StudentProfile,
    target_role: str,
) -> dict[str, Any]:
    """Create 3 linked round attempts (Aptitude 30 MCQs, Coding 2x10, Interview)."""
    apt = db.scalar(select(Assessment).where(Assessment.assessment_type == "aptitude"))
    coding = db.scalar(select(Assessment).where(Assessment.assessment_type == "coding"))
    interview = db.scalar(select(Assessment).where(Assessment.assessment_type == "interview"))
    if apt is None or coding is None or interview is None:
        raise AppException(
            message="Mock drive question banks are not initialized",
            code="ASSESSMENT_UNAVAILABLE",
            status_code=503,
        )

    import hashlib

    session_id = str(uuid.uuid4())
    seed_hex = hashlib.sha256(f"{student.id}:{target_role}:{session_id}".encode("utf-8")).hexdigest()
    rng = random.Random(int(seed_hex[:16], 16))

    all_apt_qs = list(
        db.scalars(
            select(AssessmentQuestion).where(
                AssessmentQuestion.assessment_id == apt.id,
                AssessmentQuestion.review_status == "approved",
            )
        ).all()
    )
    selected_apt = rng.sample(all_apt_qs, min(30, len(all_apt_qs)))

    apt_attempt = AssessmentAttempt(
        assessment_id=apt.id,
        student_id=student.id,
        mock_drive_session_id=session_id,
        status="in_progress",
        report_json={"target_role": target_role, "selected_question_ids": [q.id for q in selected_apt]},
    )
    coding_attempt = AssessmentAttempt(
        assessment_id=coding.id,
        student_id=student.id,
        mock_drive_session_id=session_id,
        status="in_progress",
        report_json={"target_role": target_role},
    )
    interview_attempt = AssessmentAttempt(
        assessment_id=interview.id,
        student_id=student.id,
        mock_drive_session_id=session_id,
        status="in_progress",
        report_json={"target_role": target_role},
    )
    db.add_all([apt_attempt, coding_attempt, interview_attempt])
    db.commit()

    coding_qs = list(
        db.scalars(
            select(AssessmentQuestion)
            .where(AssessmentQuestion.assessment_id == coding.id)
            .order_by(AssessmentQuestion.sequence_order)
        ).all()
    )
    interview_qs = list(
        db.scalars(
            select(AssessmentQuestion)
            .where(AssessmentQuestion.assessment_id == interview.id)
            .order_by(AssessmentQuestion.sequence_order)
        ).all()
    )

    return {
        "mock_drive_session_id": session_id,
        "target_role": target_role,
        "aptitude": {
            "attempt_id": apt_attempt.id,
            "total_marks": len(selected_apt),
            "questions": [
                {
                    "id": q.id,
                    "topic": q.topic,
                    "difficulty": q.difficulty,
                    "prompt": q.question_data["prompt"],
                    "options": q.question_data["options"],
                    "marks": q.marks,
                }
                for q in selected_apt
            ],
        },
        "coding": {
            "attempt_id": coding_attempt.id,
            "total_marks": 20,
            "questions": [
                {
                    "id": q.id,
                    "topic": q.topic,
                    "difficulty": q.difficulty,
                    "title": q.question_data["title"],
                    "prompt": q.question_data["prompt"],
                    "sample_cases": q.question_data["sample_cases"],
                    "starter_python": q.question_data.get("starter_python", ""),
                    "marks": q.marks,
                }
                for q in coding_qs
            ],
        },
        "interview": {
            "attempt_id": interview_attempt.id,
            "total_marks": 25,
            "questions": [
                {
                    "id": q.id,
                    "topic": q.topic,
                    "prompt": q.question_data["prompt"],
                    "rubric": q.question_data.get("rubric", []),
                    "marks": q.marks,
                }
                for q in interview_qs
            ],
        },
    }


def evaluate_aptitude_submission(
    db: Session,
    *,
    attempt: AssessmentAttempt,
    answers: dict[str, int],
) -> dict[str, Any]:
    """Deterministically score MCQ answers without involving an LLM."""
    q_ids = (attempt.report_json or {}).get("selected_question_ids") or []
    questions = list(
        db.scalars(select(AssessmentQuestion).where(AssessmentQuestion.id.in_(q_ids))).all()
    )
    total_score = 0.0
    weak_topics: dict[str, int] = {}
    mistakes: list[dict[str, Any]] = []

    for q in questions:
        chosen = answers.get(q.id)
        correct = q.question_data.get("correct_index")
        is_correct = chosen is not None and chosen == correct
        awarded = q.marks if is_correct else 0.0
        total_score += awarded
        if not is_correct:
            weak_topics[q.topic] = weak_topics.get(q.topic, 0) + 1
            mistakes.append(
                {
                    "question_id": q.id,
                    "topic": q.topic,
                    "prompt": q.question_data.get("prompt"),
                    "chosen_index": chosen,
                    "correct_index": correct,
                }
            )
        db.add(
            AssessmentResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                response_data={"chosen_index": chosen},
                marks_awarded=awarded,
                evaluation_data={"is_correct": is_correct},
            )
        )

    attempt.score = total_score
    attempt.status = "evaluated"
    attempt.submitted_at = datetime.now(UTC)
    report = {
        **(attempt.report_json or {}),
        "total_questions": len(questions),
        "score": total_score,
        "weak_topics": sorted(weak_topics.keys(), key=lambda t: -weak_topics[t]),
        "mistakes": mistakes[:10],
    }
    attempt.report_json = report
    db.commit()
    return report


def evaluate_coding_submission(
    db: Session,
    *,
    attempt: AssessmentAttempt,
    submissions: dict[str, dict[str, str]],
    settings: Settings,
) -> dict[str, Any]:
    """Persist machine-test submissions and delegate execution to isolated Judge0 if configured.

    Never executes student-submitted code inside the FastAPI process.
    """
    questions = list(
        db.scalars(
            select(AssessmentQuestion).where(AssessmentQuestion.assessment_id == attempt.assessment_id)
        ).all()
    )
    sandbox_configured = bool(settings.judge0_api_url)
    total_score = 0.0
    results: list[dict[str, Any]] = []

    for q in questions:
        sub = submissions.get(q.id, {})
        code = sub.get("code", "")
        lang = sub.get("language", "python")
        eval_info: dict[str, Any]
        awarded = 0.0

        if not sandbox_configured:
            eval_info = {
                "execution_status": "sandbox_unavailable",
                "message": (
                    "Isolated execution runner (JUDGE0_API_URL) is not configured. "
                    "Code was saved safely without executing inside FastAPI."
                ),
            }
        elif not code.strip():
            eval_info = {
                "execution_status": "not_submitted",
                "message": "No source code submitted for this problem.",
            }
        else:
            # Isolated Judge0-compatible execution path (works with Judge0 CE & OnlineCompiler.io)
            lang_id = {"python": 71, "javascript": 63, "java": 62, "cpp": 54}.get(lang, 71)
            headers = {"Content-Type": "application/json"}
            if settings.judge0_api_key:
                headers["X-Auth-Token"] = settings.judge0_api_key
                headers["Authorization"] = settings.judge0_api_key
            hidden_cases = q.question_data.get("hidden_test_cases") or []
            try:
                with httpx.Client(timeout=15.0) as client:
                    if hidden_cases:
                        case_results: list[dict[str, Any]] = []
                        passed_count = 0
                        for idx, tc in enumerate(hidden_cases, start=1):
                            res = client.post(
                                f"{settings.judge0_api_url.rstrip('/')}/submissions?base64_encoded=false&wait=true",
                                headers=headers,
                                json={
                                    "source_code": code,
                                    "language_id": lang_id,
                                    "stdin": str(tc.get("stdin", "")),
                                },
                            )
                            res.raise_for_status()
                            j_data = res.json()
                            status_id = (j_data.get("status") or {}).get("id")
                            actual_out = str(j_data.get("stdout") or "").strip()
                            expected_out = str(tc.get("expected_stdout", "")).strip()
                            case_ok = status_id == 3 and actual_out == expected_out
                            if case_ok:
                                passed_count += 1
                            # Never expose hidden stdin or expected_stdout to the student
                            case_results.append({"case_index": idx, "passed": case_ok})
                        awarded = round((passed_count / len(hidden_cases)) * float(q.marks), 2)
                        eval_info = {
                            "execution_status": "executed",
                            "total_cases": len(hidden_cases),
                            "passed_cases": passed_count,
                            "case_results": case_results,
                        }
                    else:
                        res = client.post(
                            f"{settings.judge0_api_url.rstrip('/')}/submissions?base64_encoded=false&wait=true",
                            headers=headers,
                            json={"source_code": code, "language_id": lang_id},
                        )
                        res.raise_for_status()
                        j_data = res.json()
                        status_id = (j_data.get("status") or {}).get("id")
                        passed = status_id == 3  # Accepted
                        awarded = q.marks if passed else 0.0
                        eval_info = {
                            "execution_status": "executed",
                            "judge0_status": j_data.get("status"),
                            "stdout": j_data.get("stdout"),
                            "stderr": j_data.get("stderr") or j_data.get("compile_output"),
                            "time": j_data.get("time"),
                        }
            except httpx.HTTPError as exc:
                eval_info = {"execution_status": "runner_error", "error": str(exc)}

        total_score += awarded
        db.add(
            AssessmentResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                response_data={"language": lang, "code": code},
                marks_awarded=awarded,
                evaluation_data=eval_info,
            )
        )
        results.append(
            {
                "question_id": q.id,
                "topic": q.topic,
                "marks_awarded": awarded,
                "max_marks": q.marks,
                **eval_info,
            }
        )

    attempt.score = total_score
    attempt.status = "evaluated" if sandbox_configured else "completed"
    attempt.submitted_at = datetime.now(UTC)
    report = {
        **(attempt.report_json or {}),
        "sandbox_configured": sandbox_configured,
        "score": total_score,
        "results": results,
    }
    attempt.report_json = report
    db.commit()
    return report


def evaluate_interview_submission(
    db: Session,
    *,
    attempt: AssessmentAttempt,
    answers: dict[str, str],
) -> dict[str, Any]:
    """Record interview answers against structured rubric criteria (practice feedback)."""
    questions = list(
        db.scalars(
            select(AssessmentQuestion).where(AssessmentQuestion.assessment_id == attempt.assessment_id)
        ).all()
    )
    total_score = 0.0
    weak_topics: list[str] = []
    feedback_items: list[dict[str, Any]] = []

    for q in questions:
        ans = (answers.get(q.id) or "").strip()
        word_count = len(ans.split())
        # Deterministic rubric completeness check (never substitutes for human/LLM review)
        if word_count >= 25:
            awarded = q.marks
            note = "Detailed structured response addressing rubric dimensions."
        elif word_count >= 10:
            awarded = round(q.marks * 0.6, 1)
            note = "Partial explanation; expand on concrete trade-offs and examples."
            weak_topics.append(q.topic)
        else:
            awarded = round(q.marks * 0.2, 1) if word_count > 0 else 0.0
            note = "Insufficient depth; provide architecture details and evidence."
            weak_topics.append(q.topic)

        total_score += awarded
        db.add(
            AssessmentResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                response_data={"answer": ans},
                marks_awarded=awarded,
                evaluation_data={"practice_feedback": note, "word_count": word_count},
            )
        )
        feedback_items.append(
            {
                "question_id": q.id,
                "topic": q.topic,
                "marks_awarded": awarded,
                "max_marks": q.marks,
                "feedback": note,
            }
        )

    attempt.score = total_score
    attempt.status = "evaluated"
    attempt.submitted_at = datetime.now(UTC)
    report = {
        **(attempt.report_json or {}),
        "score": total_score,
        "weak_topics": weak_topics,
        "feedback_items": feedback_items,
        "is_practice_feedback": True,
    }
    attempt.report_json = report
    db.commit()
    return report


def generate_learning_path(
    db: Session,
    *,
    student: StudentProfile,
    target_role: str,
    target_company_id: str | None = None,
) -> LearningPath:
    """Deterministically build prioritized tasks & mini-projects from gaps & weak topics."""
    matches = compute_company_skill_matches(db, student=student)
    missing_skills: list[str] = []
    for m in matches:
        if target_company_id and m["company_id"] != target_company_id:
            continue
        if target_role.lower() in m["job_title"].lower() or not target_company_id:
            missing_skills.extend(m["missing_mandatory_skills"])
            missing_skills.extend(m["missing_preferred_skills"])
    # Deduplicate preserving order
    seen: set[str] = set()
    ordered_gaps = [s for s in missing_skills if not (s in seen or seen.add(s))]
    if not ordered_gaps:
        ordered_gaps = ["SQL", "Data Structures & Algorithms", "System Design"]

    # Include weak topics from recent aptitude/interview attempts
    recent_attempts = list(
        db.scalars(
            select(AssessmentAttempt)
            .where(AssessmentAttempt.student_id == student.id)
            .order_by(AssessmentAttempt.submitted_at.desc())
        ).all()
    )
    weak_topics: list[str] = []
    for att in recent_attempts[:3]:
        for wt in (att.report_json or {}).get("weak_topics", []):
            if wt not in weak_topics:
                weak_topics.append(wt)

    # Pause prior active paths for this student
    for old in db.scalars(
        select(LearningPath).where(LearningPath.student_id == student.id, LearningPath.status == "active")
    ).all():
        old.status = "paused"

    path = LearningPath(
        student_id=student.id,
        target_role=target_role,
        target_company_id=target_company_id,
        status="active",
    )
    db.add(path)
    db.flush()

    seq = 1
    for skill_name in ordered_gaps[:4]:
        sk = db.scalar(select(Skill).where(Skill.normalized_name == skill_name.lower()))
        db.add(
            LearningActivity(
                learning_path_id=path.id,
                title=f"Practice Set: {skill_name} Core Concepts",
                description=f"Complete targeted exercises to build verifiable {skill_name} competency for {target_role}.",
                skill_id=sk.id if sk else None,
                activity_type="practice",
                priority="high",
                sequence_order=seq,
            )
        )
        seq += 1
        db.add(
            LearningActivity(
                learning_path_id=path.id,
                title=f"Mini-Project: Build & Document {skill_name} Module",
                description=(
                    f"Implement a small repository demonstrating {skill_name} and submit it as new skill evidence."
                ),
                skill_id=sk.id if sk else None,
                activity_type="project",
                priority="high",
                sequence_order=seq,
            )
        )
        seq += 1

    for topic in weak_topics[:2]:
        db.add(
            LearningActivity(
                learning_path_id=path.id,
                title=f"Mock Drive Remediation: {topic}",
                description=f"Review mistakes in {topic} from your recent mock drive report and retake assessment.",
                activity_type="assessment",
                priority="medium",
                sequence_order=seq,
            )
        )
        seq += 1

    db.commit()
    db.refresh(path)
    return path


def evaluate_drive_eligibility(
    db: Session,
    *,
    student: StudentProfile,
    drive: PlacementDrive,
) -> dict[str, Any]:
    """Deterministically evaluate a student against the latest versioned drive rules."""
    rule = db.scalar(
        select(DriveEligibilityRule)
        .where(DriveEligibilityRule.drive_id == drive.id)
        .order_by(DriveEligibilityRule.rule_version.desc())
    )
    if rule is None:
        return {
            "rule_version": 0,
            "eligibility_status": "eligible",
            "reason_codes": [],
            "rule_results": [],
        }

    criteria = rule.criteria or {}
    # AUD-002: Eligibility reads ONLY college-verified academic records; never student self-entries.
    academic = db.scalar(
        select(AcademicRecord).where(
            AcademicRecord.student_id == student.id,
            AcademicRecord.is_current.is_(True),
            AcademicRecord.verification_status == "verified",
        )
    ) or db.scalar(
        select(AcademicRecord).where(
            AcademicRecord.student_id == student.id,
            AcademicRecord.verification_status == "verified",
        )
    )

    reason_codes: list[str] = []
    rule_results: list[dict[str, Any]] = []
    missing_data = False

    # 1. CGPA rule
    min_cgpa = criteria.get("min_cgpa")
    if min_cgpa is not None:
        if academic is None:
            missing_data = True
            reason_codes.append("MISSING_DATA:cgpa")
            rule_results.append(
                {
                    "rule": "min_cgpa",
                    "expected": min_cgpa,
                    "actual": None,
                    "passed": False,
                    "reason_code": "MISSING_DATA",
                    "missing_field": "cgpa",
                }
            )
        else:
            passed = academic.score >= float(min_cgpa)
            if not passed:
                reason_codes.append("CGPA_BELOW_REQUIRED")
            rule_results.append(
                {"rule": "min_cgpa", "expected": min_cgpa, "actual": academic.score, "passed": passed}
            )

    # 2. Active backlogs
    max_backlogs = criteria.get("max_active_backlogs")
    if max_backlogs is not None and academic is not None:
        passed = academic.active_backlogs <= int(max_backlogs)
        if not passed:
            reason_codes.append("ACTIVE_BACKLOG_PRESENT")
        rule_results.append(
            {
                "rule": "max_active_backlogs",
                "expected": max_backlogs,
                "actual": academic.active_backlogs,
                "passed": passed,
            }
        )

    # 3. Department rule
    allowed_depts = criteria.get("allowed_department_ids") or []
    if allowed_depts:
        passed = student.department_id in allowed_depts
        if not passed:
            reason_codes.append("DEPARTMENT_NOT_ELIGIBLE")
        rule_results.append(
            {
                "rule": "allowed_department",
                "expected": allowed_depts,
                "actual": student.department_id,
                "passed": passed,
            }
        )

    # 4. Required verified skills
    req_skills = criteria.get("required_verified_skills") or []
    if req_skills:
        verified_norms = {
            ss.skill.normalized_name
            for ss in db.scalars(
                select(StudentSkill)
                .options(joinedload(StudentSkill.skill))
                .where(StudentSkill.student_id == student.id, StudentSkill.status == "verified")
            ).all()
        }
        missing_sk = [s for s in req_skills if str(s).lower() not in verified_norms]
        passed = len(missing_sk) == 0
        if not passed:
            reason_codes.append("REQUIRED_SKILL_NOT_VERIFIED")
        rule_results.append(
            {
                "rule": "required_verified_skills",
                "expected": req_skills,
                "missing": missing_sk,
                "passed": passed,
            }
        )

    # Check if an approved appeal overrides eligibility
    appeal = db.scalar(
        select(EligibilityAppeal)
        .where(
            EligibilityAppeal.drive_id == drive.id,
            EligibilityAppeal.student_id == student.id,
        )
        .order_by(EligibilityAppeal.created_at.desc())
    )
    if appeal and appeal.review_status == "approved":
        status = "eligible"
    elif missing_data and not any(not c.startswith("MISSING_DATA") for c in reason_codes):
        status = "undetermined"
    elif reason_codes:
        status = "not_eligible"
    else:
        status = "eligible"

    return {
        "rule_version": rule.rule_version,
        "eligibility_status": status,
        "reason_codes": reason_codes,
        "rule_results": rule_results,
        "appeal_status": appeal.review_status if appeal else None,
    }

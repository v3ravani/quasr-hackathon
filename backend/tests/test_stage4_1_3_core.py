"""Sub-stages 4.1-4.3 tests: staged CSV import, 5-state skills, seeded blueprints, hidden tests, eligibility DSL."""

from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings
from app.core.database import Base, build_engine, ensure_sqlite_audit_triggers, get_db
from app.core.exceptions import AppException
from app.core.security import hash_password
from app.main import app
from app.models.auth import User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.learning import Assessment, AssessmentAttempt, AssessmentQuestion
from app.models.placement import EligibilityAppeal, PlacementDrive
from app.models.stage4_core import DriveBlueprint, EligibilityResultRecord, SkillAlias
from app.models.student import AcademicRecord, Skill, StudentSkill
from app.models.verification import SkillEvidence, VerificationRecord
from app.services.assessment_service import evaluate_coding_submission
from app.services.auth_service import get_or_create_role
from app.services.governance_service import create_approval_request, decide_approval_request
from app.services.stage4_core_service import (
    confirm_student_csv_import,
    create_eligibility_rule_version,
    decide_eligibility_appeal_with_override,
    evaluate_and_store_eligibility,
    resolve_skill_by_name_or_alias,
    run_skill_expiry_sweep,
    sample_blueprint_for_student,
    stage_student_csv_import,
    transition_skill_state,
)
from app.services.student_profile_service import evaluate_skill_verification
from app.tasks.worker import run_pending_jobs


def _setup(tmp_path: Path):
    engine = build_engine(f"sqlite:///{tmp_path / 's413.db'}")
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_audit_triggers(engine)
    SessionCls = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override():
        db = SessionCls()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override
    return SessionCls, TestClient(app)


def _seed_college(db, code: str = "T1"):
    col = College(name=f"College {code}", code=code, email=f"admin@{code.lower()}.edu", status="active")
    db.add(col)
    db.flush()
    dept = Department(college_id=col.id, name="Computer Science", code="CSE")
    db.add(dept)
    db.flush()
    tpo = User(
        email=f"tpo@{code.lower()}.edu",
        password_hash=hash_password("StrongPass123!"),
        full_name="TPO Officer",
        email_verified=True,
        account_status="active",
    )
    db.add(tpo)
    db.flush()
    role = get_or_create_role(db, "tpo")
    db.add(UserRole(user_id=tpo.id, role_id=role.id, college_id=col.id))
    db.commit()
    return col, dept, tpo


def test_staged_csv_import_and_idempotency(tmp_path: Path) -> None:
    SessionCls, _ = _setup(tmp_path)
    try:
        with SessionCls() as db:
            col, _, tpo = _seed_college(db)
            csv_text = (
                "full_name,email,roll_number,department_code,cgpa,active_backlogs,location\n"
                "=CMD(),alice@t1.edu,R001,CSE,8.7,0,Pune\n"
                "Bob,bad-email,R002,CSE,8.1,0,Delhi\n"
                "Charlie,charlie@t1.edu,R003,UNKNOWN,7.9,0,Mumbai\n"
                "Alice Dup,alice2@t1.edu,R001,CSE,8.5,0,Pune\n"
            )
            dry = stage_student_csv_import(db, college_id=col.id, actor_id=tpo.id, csv_text=csv_text)
            assert dry["total_rows"] == 4
            assert dry["create_count"] == 1
            assert dry["reject_count"] == 3
            assert dry["errors"][0]["roll_number"] == "R002"

            confirm_student_csv_import(db, college_id=col.id, actor_id=tpo.id, batch_id=dry["batch_id"])
            jobs = run_pending_jobs(db)
            assert jobs[0].status == "completed"
            assert jobs[0].result_json == {"created": 1, "updated": 0, "rejected": 3}

            # Re-confirming is idempotent and creates 0 duplicates
            res2 = confirm_student_csv_import(db, college_id=col.id, actor_id=tpo.id, batch_id=dry["batch_id"])
            assert res2["job_id"] == jobs[0].id
            assert len(db.scalars(select(StudentProfile).where(StudentProfile.college_id == col.id)).all()) == 1
    finally:
        app.dependency_overrides.clear()


def test_5state_skill_lifecycle_self_reported_exclusion_and_expiry_sweep(tmp_path: Path) -> None:
    SessionCls, _ = _setup(tmp_path)
    try:
        with SessionCls() as db:
            col, _, tpo = _seed_college(db)
            u = User(
                email="stu@t1.edu",
                password_hash=hash_password("StrongPass123!"),
                full_name="Stu",
                email_verified=True,
                account_status="active",
            )
            db.add(u)
            db.flush()
            sp = StudentProfile(user_id=u.id, college_id=col.id, student_number="S1")
            db.add(sp)
            sk = Skill(name="Kubernetes", normalized_name="kubernetes")
            db.add(sk)
            db.flush()
            db.add(SkillAlias(skill_id=sk.id, alias_name="k8s", alias_normalized="k8s"))
            ss = StudentSkill(student_id=sp.id, skill_id=sk.id, status="claimed")
            db.add(ss)
            db.flush()

            assert resolve_skill_by_name_or_alias(db, "k8s").id == sk.id

            # Self-reported evidence must NEVER verify a skill
            db.add(
                SkillEvidence(
                    student_id=sp.id,
                    skill_id=sk.id,
                    evidence_type="self_reported",
                    source_reference="https://leetcode.com/u/stu",
                    evidence_description="Handle linked",
                    self_reported=True,
                )
            )
            db.flush()
            ver = evaluate_skill_verification(db, student=sp, student_skill=ss)
            assert ver.status == "claimed"

            # Valid 5-state transition: claimed -> observed -> evidence_linked -> verified
            transition_skill_state(db, student_skill=ss, new_status="observed", actor_id=None, reason="Repo")
            transition_skill_state(db, student_skill=ss, new_status="evidence_linked", actor_id=None, reason="Lab")
            v_rec = transition_skill_state(db, student_skill=ss, new_status="verified", actor_id=tpo.id, reason="Mentor")
            v_rec.expires_at = datetime.now(UTC) - timedelta(days=1)
            db.commit()

            # Scheduled expiry sweep marks it expired
            sweep = run_skill_expiry_sweep(db)
            assert sweep["expired_count"] == 1
            db.refresh(ss)
            assert ss.status == "expired"
    finally:
        app.dependency_overrides.clear()


def test_seeded_blueprints_and_hidden_testcase_grading(tmp_path: Path) -> None:
    SessionCls, _ = _setup(tmp_path)
    try:
        with SessionCls() as db:
            col, _, _ = _seed_college(db)
            apt = Assessment(title="Apt", assessment_type="aptitude", description="d", total_marks=5)
            code = Assessment(title="Code", assessment_type="coding", description="d", total_marks=10)
            db.add_all([apt, code])
            db.flush()
            for i in range(6):
                db.add(
                    AssessmentQuestion(
                        assessment_id=apt.id,
                        question_type="aptitude_mcq",
                        question_data={"prompt": f"Q{i}", "options": ["A", "B"], "correct": "A"},
                        review_status="approved",
                    )
                )
            cq = AssessmentQuestion(
                assessment_id=code.id,
                question_type="coding",
                marks=10.0,
                question_data={
                    "title": "Sum",
                    "prompt": "Add two numbers",
                    "hidden_test_cases": [
                        {"stdin": "2 3", "expected_stdout": "5"},
                        {"stdin": "10 20", "expected_stdout": "30"},
                    ],
                },
                review_status="approved",
            )
            db.add(cq)
            bp = DriveBlueprint(college_id=col.id, name="BP1", aptitude_count=3, coding_count=1, interview_count=1)
            db.add(bp)
            u1 = User(email="s1@t1.edu", password_hash="x", full_name="S1", email_verified=True, account_status="active")
            u2 = User(email="s2@t1.edu", password_hash="x", full_name="S2", email_verified=True, account_status="active")
            db.add_all([u1, u2])
            db.flush()
            s1 = StudentProfile(user_id=u1.id, college_id=col.id, student_number="1")
            s2 = StudentProfile(user_id=u2.id, college_id=col.id, student_number="2")
            db.add_all([s1, s2])
            db.flush()
            att1 = AssessmentAttempt(assessment_id=code.id, student_id=s1.id, status="in_progress")
            att2 = AssessmentAttempt(assessment_id=code.id, student_id=s2.id, status="in_progress")
            db.add_all([att1, att2])
            db.flush()

            inst1 = sample_blueprint_for_student(db, college_id=col.id, student_id=s1.id, blueprint_id=bp.id, attempt_id=att1.id)
            inst2 = sample_blueprint_for_student(db, college_id=col.id, student_id=s2.id, blueprint_id=bp.id, attempt_id=att2.id)
            assert len(inst1.question_refs) == 4
            assert inst1.seed_hex != inst2.seed_hex

            # Hidden test cases: 1 passes, 1 fails -> 5.0/10, and hidden stdin/expected_stdout never leaked
            r1 = MagicMock(status_code=200)
            r1.json.return_value = {"status": {"id": 3}, "stdout": "5\n"}
            r2 = MagicMock(status_code=200)
            r2.json.return_value = {"status": {"id": 3}, "stdout": "999\n"}
            settings = Settings(judge0_api_url="https://mock.judge0", judge0_api_key="k")
            with patch("app.services.assessment_service.httpx.Client") as mock_cli:
                mock_cli.return_value.__enter__.return_value.post.side_effect = [r1, r2]
                out = evaluate_coding_submission(
                    db,
                    attempt=att1,
                    submissions={cq.id: {"language": "python", "code": "print(5)"}},
                    settings=settings,
                )
            assert out["score"] == 5.0
            res_str = str(out)
            assert "10 20" not in res_str
            assert "expected_stdout" not in res_str
    finally:
        app.dependency_overrides.clear()


def test_versioned_eligibility_dsl_publish_and_appeal_override(tmp_path: Path) -> None:
    SessionCls, client = _setup(tmp_path)
    try:
        with SessionCls() as db:
            col, dept, tpo = _seed_college(db)
            su = User(email="el@t1.edu", password_hash="x", full_name="El", email_verified=True, account_status="active")
            db.add(su)
            db.flush()
            sp = StudentProfile(user_id=su.id, college_id=col.id, department_id=dept.id, student_number="E1")
            db.add(sp)
            db.flush()
            # Verified CGPA 7.5 (below 8.0)
            db.add(
                AcademicRecord(
                    student_id=sp.id,
                    qualification="BTech",
                    institution="T1",
                    score=7.5,
                    active_backlogs=0,
                    is_current=True,
                    verification_status="verified",
                    verified_by=tpo.id,
                )
            )
            drive = PlacementDrive(college_id=col.id, title="D1", description="Desc", status="open", created_by=tpo.id)
            db.add(drive)
            db.flush()

            v1 = create_eligibility_rule_version(
                db,
                college_id=col.id,
                drive_id=drive.id,
                rules_json={"all": [{"field": "cgpa", "op": ">=", "value": 8.0}]},
                actor_id=tpo.id,
            )
            assert v1.version_no == 1

            # Publishing without approval raises APPROVAL_REQUIRED
            with pytest.raises(AppException) as exc:
                evaluate_and_store_eligibility(db, college_id=col.id, drive_id=drive.id, rule_version=v1, publish_now=True, actor_id=tpo.id)
            assert exc.value.code == "APPROVAL_REQUIRED"

            # Approve and publish
            req = create_approval_request(
                db,
                college_id=col.id,
                action_type="eligibility_results_publish",
                subject_type="eligibility_rule_version",
                subject_id=v1.id,
                payload={"drive_id": drive.id, "rule_version_id": v1.id},
            )
            db.commit()
            client.post("/api/v1/auth/login", json={"email": "tpo@t1.edu", "password": "StrongPass123!"})
            csrf = client.cookies.get("placement_csrf") or ""
            assert client.post(
                f"/api/v1/college/approvals/{req.id}/decide",
                json={"decision": "approved"},
                headers={"X-CSRF-Token": csrf},
            ).status_code == 200

            rows = evaluate_and_store_eligibility(db, college_id=col.id, drive_id=drive.id, rule_version=v1, publish_now=True, actor_id=tpo.id)
            assert rows[0].result == "NOT_ELIGIBLE"
            assert rows[0].status == "published"

            # Appeal override
            appeal = EligibilityAppeal(
                drive_id=drive.id,
                student_id=sp.id,
                rule_version=1,
                automated_status="NOT_ELIGIBLE",
                appeal_reason="Rounding exception",
            )
            db.add(appeal)
            db.flush()
            app_req = create_approval_request(
                db,
                college_id=col.id,
                action_type="eligibility_appeal_decision",
                subject_type="eligibility_appeal",
                subject_id=appeal.id,
                payload={"appeal_id": appeal.id, "decision": "approved"},
            )
            db.commit()
            assert client.post(
                f"/api/v1/college/approvals/{app_req.id}/decide",
                json={"decision": "approved"},
                headers={"X-CSRF-Token": csrf},
            ).status_code == 200

            decide_eligibility_appeal_with_override(
                db,
                college_id=col.id,
                appeal_id=appeal.id,
                decision="approved",
                reason="Dean approved rounding",
                actor_id=tpo.id,
            )
            all_res = list(db.scalars(select(EligibilityResultRecord).where(EligibilityResultRecord.student_id == sp.id)).all())
            assert len(all_res) == 2
            assert any(r.status == "override" and r.result == "ELIGIBLE" for r in all_res)
    finally:
        app.dependency_overrides.clear()

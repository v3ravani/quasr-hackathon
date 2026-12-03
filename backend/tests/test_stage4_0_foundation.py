"""Sub-stage 4.0 cross-cutting foundation tests (WAL, verified academics, audit chain, approvals, jobs, RBAC)."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.exc import DatabaseError
from sqlalchemy.orm import sessionmaker

from app.agents.base import sanitize_untrusted_text
from app.core.database import Base, build_engine, ensure_sqlite_audit_triggers, get_db
from app.core.exceptions import AppException
from app.core.privacy import sanitize_spreadsheet_cell, suppress_small_cell
from app.core.security import hash_password
from app.main import app
from app.models.audit import AuditLog
from app.models.auth import Role, User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.placement import DriveEligibilityRule, PlacementDrive
from app.models.student import AcademicRecord
from app.repositories.tenant_repository import enable_tenant_query_guard
from app.services.assessment_service import evaluate_drive_eligibility
from app.services.audit_service import record_audit_event, verify_audit_chain
from app.services.auth_service import get_or_create_role
from app.services.governance_service import (
    apply_action,
    create_approval_request,
    decide_approval_request,
)
from app.tasks.worker import enqueue_job, register_job_handler, run_pending_jobs


def _setup_test_app(tmp_path: Path):
    db_file = tmp_path / "stage4_0.db"
    engine = build_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_audit_triggers(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    enable_tenant_query_guard(TestingSession)

    def override_get_db():
        db = TestingSession()
        db.info["tenant_guard"] = True
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return engine, TestingSession, TestClient(app)


def _seed_college_and_officer(db, *, code: str, email: str, dept_id: str | None = None):
    col = College(name=f"College {code}", code=code, email=f"admin@{code.lower()}.edu", status="active")
    db.add(col)
    db.flush()
    user = User(
        email=email,
        password_hash=hash_password("StrongPass123!"),
        full_name=f"Officer {code}",
        email_verified=True,
        account_status="active",
    )
    db.add(user)
    db.flush()
    role: Role = get_or_create_role(db, "tpo")
    db.add(UserRole(user_id=user.id, role_id=role.id, college_id=col.id, department_id=dept_id))
    db.commit()
    return col, user


def test_sqlite_wal_and_busy_timeout_active(tmp_path: Path) -> None:
    db_file = tmp_path / "pragmas.db"
    engine = build_engine(f"sqlite:///{db_file}")
    with engine.connect() as conn:
        fk = conn.execute(text("PRAGMA foreign_keys;")).scalar()
        jm = conn.execute(text("PRAGMA journal_mode;")).scalar()
        bt = conn.execute(text("PRAGMA busy_timeout;")).scalar()
    assert fk == 1
    assert str(jm).lower() == "wal"
    assert bt == 5000


def test_verified_academic_records_required_for_eligibility(tmp_path: Path) -> None:
    _, TestingSession, client = _setup_test_app(tmp_path)
    try:
        with TestingSession() as db:
            col, officer = _seed_college_and_officer(db, code="C1", email="tpo1@c1.edu")
            stu_user = User(
                email="stu1@c1.edu",
                password_hash=hash_password("StrongPass123!"),
                full_name="Student One",
                email_verified=True,
                account_status="active",
            )
            db.add(stu_user)
            db.flush()
            stu_role = get_or_create_role(db, "student")
            db.add(UserRole(user_id=stu_user.id, role_id=stu_role.id, college_id=col.id))
            student = StudentProfile(user_id=stu_user.id, college_id=col.id, student_number="S001")
            db.add(student)
            db.flush()
            # Student self-entered unverified CGPA 9.5
            rec = AcademicRecord(
                student_id=student.id,
                qualification="B.Tech",
                institution="College C1",
                score=9.5,
                is_current=True,
                record_source="student",
                verification_status="pending",
            )
            db.add(rec)
            drive = PlacementDrive(
                college_id=col.id,
                title="Acme Drive",
                description="Backend campus drive",
                status="open",
                created_by=officer.id,
            )
            db.add(drive)
            db.flush()
            db.add(DriveEligibilityRule(drive_id=drive.id, rule_version=1, criteria={"min_cgpa": 8.0}))
            db.commit()

            # Must return undetermined because record is unverified
            res_unverified = evaluate_drive_eligibility(db, student=student, drive=drive)
            assert res_unverified["eligibility_status"] == "undetermined"
            assert "MISSING_DATA:cgpa" in res_unverified["reason_codes"]

            # Login as officer and verify the academic record
            login_res = client.post("/api/v1/auth/login", json={"email": "tpo1@c1.edu", "password": "StrongPass123!"})
            assert login_res.status_code == 200
            csrf = client.cookies.get("placement_csrf") or ""
            ver_res = client.patch(
                f"/api/v1/college/students/{student.id}/academic-records/{rec.id}/verify",
                json={"decision": "verified"},
                headers={"X-CSRF-Token": csrf},
            )
            assert ver_res.status_code == 200
            assert ver_res.json()["data"]["verification_status"] == "verified"

            db.expire_all()
            res_verified = evaluate_drive_eligibility(db, student=student, drive=drive)
            assert res_verified["eligibility_status"] == "eligible"
    finally:
        app.dependency_overrides.clear()


def test_audit_hash_chain_immutability_and_tamper_detection(tmp_path: Path) -> None:
    engine, TestingSession, _ = _setup_test_app(tmp_path)
    try:
        with TestingSession() as db:
            col, officer = _seed_college_and_officer(db, code="AUD", email="tpo@aud.edu")
            record_audit_event(
                db,
                action="test.event.1",
                entity_type="college",
                entity_id=col.id,
                actor_id=officer.id,
                organization_type="college",
                organization_id=col.id,
            )
            record_audit_event(
                db,
                action="test.event.2",
                entity_type="college",
                entity_id=col.id,
                actor_id=officer.id,
                organization_type="college",
                organization_id=col.id,
            )
            db.commit()
            assert verify_audit_chain(db, organization_id=col.id)["valid"] is True

        # Trigger blocks direct UPDATE / DELETE
        with engine.begin() as conn:
            with pytest.raises(DatabaseError):
                conn.execute(text("UPDATE audit_logs SET action='tampered' WHERE seq=1"))
            with pytest.raises(DatabaseError):
                conn.execute(text("DELETE FROM audit_logs WHERE seq=1"))

        # Drop trigger in test to simulate disk tampering and confirm verify_audit_chain catches it
        with engine.begin() as conn:
            conn.execute(text("DROP TRIGGER trg_audit_logs_no_update"))
            conn.execute(text("UPDATE audit_logs SET action='tampered' WHERE seq=2"))

        with TestingSession() as db:
            res = verify_audit_chain(db, organization_id=col.id)
            assert res["valid"] is False
            assert res["first_broken_seq"] == 2
    finally:
        app.dependency_overrides.clear()


def test_approval_gate_blocks_bypass_and_requires_matching_hash(tmp_path: Path) -> None:
    _, TestingSession, client = _setup_test_app(tmp_path)
    try:
        with TestingSession() as db:
            col, officer = _seed_college_and_officer(db, code="GOV", email="tpo@gov.edu")
            payload = {"student_id": "stu-1", "ctc": 1200000}

            # Direct service call without approval must raise 403 APPROVAL_REQUIRED
            with pytest.raises(AppException) as exc:
                apply_action(
                    db,
                    college_id=col.id,
                    action_type="offer_record",
                    subject_type="application",
                    subject_id="app-1",
                    payload=payload,
                    actor_id=officer.id,
                )
            assert exc.value.code == "APPROVAL_REQUIRED"

            req = create_approval_request(
                db,
                college_id=col.id,
                action_type="offer_record",
                subject_type="application",
                subject_id="app-1",
                payload=payload,
                evidence_refs=["ev-1"],
                proposed_by_type="agent",
                proposed_by_id=None,
            )
            db.commit()

            # Cross-tenant isolation: College B officer gets 404 on College A approval
            col_b, _ = _seed_college_and_officer(db, code="GOVB", email="tpo@govb.edu")
            client.post("/api/v1/auth/login", json={"email": "tpo@govb.edu", "password": "StrongPass123!"})
            csrf_b = client.cookies.get("placement_csrf") or ""
            cross = client.post(
                f"/api/v1/college/approvals/{req.id}/decide",
                json={"decision": "approved"},
                headers={"X-CSRF-Token": csrf_b},
            )
            assert cross.status_code == 404

            # College A officer approves exact payload
            client.post("/api/v1/auth/login", json={"email": "tpo@gov.edu", "password": "StrongPass123!"})
            csrf_a = client.cookies.get("placement_csrf") or ""
            ok = client.post(
                f"/api/v1/college/approvals/{req.id}/decide",
                json={"decision": "approved"},
                headers={"X-CSRF-Token": csrf_a},
            )
            assert ok.status_code == 200

            # Tampered payload still blocked
            with pytest.raises(AppException):
                apply_action(
                    db,
                    college_id=col.id,
                    action_type="offer_record",
                    subject_type="application",
                    subject_id="app-1",
                    payload={"student_id": "stu-1", "ctc": 9999999},
                    actor_id=officer.id,
                )

            # Exact payload succeeds
            approved = apply_action(
                db,
                college_id=col.id,
                action_type="offer_record",
                subject_type="application",
                subject_id="app-1",
                payload=payload,
                actor_id=officer.id,
            )
            assert approved is not None and approved.id == req.id
    finally:
        app.dependency_overrides.clear()


def test_tenant_query_guard_jobs_and_privacy_helpers(tmp_path: Path) -> None:
    _, TestingSession, _ = _setup_test_app(tmp_path)
    try:
        with TestingSession() as db:
            db.info["tenant_guard"] = True
            # Unscoped query on PlacementDrive must raise RuntimeError
            with pytest.raises(RuntimeError, match="Unscoped tenant SELECT"):
                db.scalars(select(PlacementDrive)).all()

            col, _ = _seed_college_and_officer(db, code="JOB", email="tpo@job.edu")
            attempts = {"n": 0}

            def flaky_handler(_session, _job):
                attempts["n"] += 1
                if attempts["n"] == 1:
                    raise ValueError("transient error")
                return {"ok": True}

            register_job_handler("test_flaky", flaky_handler)
            j1 = enqueue_job(db, job_type="test_flaky", college_id=col.id, payload={"a": 1}, idempotency_key="k1")
            j2 = enqueue_job(db, job_type="test_flaky", college_id=col.id, payload={"a": 1}, idempotency_key="k1")
            assert j1.id == j2.id

            # First run fails and requeues with backoff
            run_pending_jobs(db)
            db.refresh(j1)
            assert j1.status == "queued"
            assert j1.attempts == 1

            # Force run_after to past and re-run
            j1.run_after = j1.created_at
            db.commit()
            run_pending_jobs(db)
            db.refresh(j1)
            assert j1.status == "completed"
            assert j1.result_json == {"ok": True}

        assert suppress_small_cell(3)["suppressed"] is True
        assert suppress_small_cell(5)["suppressed"] is False
        assert sanitize_spreadsheet_cell("=CMD()").startswith("'")
        assert "\x00" not in sanitize_untrusted_text("hello\x00world")
    finally:
        app.dependency_overrides.clear()

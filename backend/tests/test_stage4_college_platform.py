"""Stage 4 College Platform tests: structure, analytics, interventions, eligibility, outreach, AI queue & isolation."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, build_engine, get_db
from app.core.rbac import seed_canonical_roles
from app.core.security import hash_password, login_rate_limiter
from app.main import app
from app.models.auth import Role, User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.company import Company
from app.models.placement import EligibilityAppeal, PlacementDrive
from app.services.student_seed import seed_stage3_catalog


@pytest.fixture()
def stage4_env(tmp_path: Path):
    """Isolated file-backed SQLite DB with two colleges, TPOs, student, and company."""
    login_rate_limiter.reset()
    db_file = tmp_path / "stage4_test.db"
    engine = build_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: Settings(database_url=f"sqlite:///{db_file}")

    with TestingSession() as db:
        seed_canonical_roles(db)
        c1 = College(name="Tech University", code="TECHU", email="tpo@techu.edu", status="active")
        c2 = College(name="Other College", code="OTHER", email="tpo@other.edu", status="active")
        db.add_all([c1, c2])
        db.flush()

        dept = Department(college_id=c1.id, name="Computer Science", code="CSE")
        db.add(dept)
        db.flush()

        seed_stage3_catalog(db)

        tpo_role = db.query(Role).filter(Role.name == "college_admin").one()
        st_role = db.query(Role).filter(Role.name == "student").one()

        tpo1 = User(
            email="tpo1@techu.edu",
            password_hash=hash_password("StrongPass123!"),
            full_name="Priya Sharma",
            account_status="active",
            email_verified=True,
        )
        tpo2 = User(
            email="tpo2@other.edu",
            password_hash=hash_password("StrongPass123!"),
            full_name="Other TPO",
            account_status="active",
            email_verified=True,
        )
        stu_user = User(
            email="stu1@techu.edu",
            password_hash=hash_password("StrongPass123!"),
            full_name="Rahul Jain",
            account_status="active",
            email_verified=True,
        )
        db.add_all([tpo1, tpo2, stu_user])
        db.flush()

        db.add(UserRole(user_id=tpo1.id, role_id=tpo_role.id, college_id=c1.id, status="active"))
        db.add(UserRole(user_id=tpo2.id, role_id=tpo_role.id, college_id=c2.id, status="active"))
        db.add(UserRole(user_id=stu_user.id, role_id=st_role.id, college_id=c1.id, status="active"))

        sp = StudentProfile(
            user_id=stu_user.id,
            college_id=c1.id,
            department_id=dept.id,
            student_number="TECHU-01",
            profile_completion=70.0,
        )
        db.add(sp)
        db.flush()

        comp = Company(name="Acme Corp", verification_status="verified")
        db.add(comp)
        db.flush()

        drv = PlacementDrive(
            college_id=c1.id,
            company_id=comp.id,
            title="Acme 2027 Drive",
            description="Campus drive for 2027 batch",
            status="published",
        )
        db.add(drv)
        db.flush()

        ap = EligibilityAppeal(
            drive_id=drv.id,
            student_id=sp.id,
            rule_version=1,
            automated_status="not_eligible",
            appeal_reason="Grade update pending verification",
            review_status="pending",
        )
        db.add(ap)
        db.commit()
        ids = (c1.id, c2.id, dept.id, comp.id, drv.id, ap.id)

    client = TestClient(app)
    yield client, TestingSession, ids
    app.dependency_overrides.clear()


def _login(client: TestClient, email: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": "StrongPass123!"})
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_college_structure_csv_import_analytics_interventions_and_exports(stage4_env) -> None:
    """Verify dept/program/batch, CSV import deduplication, cohort analytics, interventions, and PDF/CSV exports."""
    client, _, (c1_id, _, dept_id, _, _, _) = stage4_env
    csrf = _login(client, "tpo1@techu.edu")
    h = {"X-CSRF-Token": csrf}

    # Program & Batch
    prog = client.post(
        "/api/v1/college/programs",
        json={"department_id": dept_id, "name": "B.Tech CSE", "degree_type": "B.Tech", "duration_years": 4},
        headers=h,
    )
    assert prog.status_code == 201
    prog_id = prog.json()["data"]["id"]

    batch = client.post(
        "/api/v1/college/batches",
        json={"program_id": prog_id, "admission_year": 2023, "graduation_year": 2027, "batch_name": "2027"},
        headers=h,
    )
    assert batch.status_code == 201

    # Bulk CSV student import (1 new + 1 duplicate student_number)
    csv_text = "full_name,email,student_number,department_code\nAsha Rao,asha@techu.edu,TECHU-02,CSE\nDup Stu,dup@techu.edu,TECHU-01,CSE\n"
    imp = client.post("/api/v1/college/students/import", json={"csv_text": csv_text}, headers=h)
    assert imp.status_code == 201
    assert imp.json()["data"]["created"] == 1
    assert len(imp.json()["data"]["skipped"]) == 1

    # Analytics overview & skill distribution & fairness
    ov = client.get("/api/v1/college/analytics/overview")
    assert ov.status_code == 200
    assert ov.json()["data"]["kpis"]["students_enrolled"] == 2
    assert len(ov.json()["data"]["heatmap"]) >= 1

    sk = client.get("/api/v1/college/analytics/skills?department=CSE")
    assert sk.status_code == 200
    assert len(sk.json()["data"]["student_mastery"]) == 2

    fair = client.get("/api/v1/college/analytics/fairness")
    assert fair.status_code == 200

    # Intervention + Before/After impact
    iv = client.post(
        "/api/v1/college/interventions",
        json={"title": "SQL Cohort Bootcamp", "skill_name": "SQL"},
        headers=h,
    )
    assert iv.status_code == 201
    iv_id = iv.json()["data"]["id"]
    impact = client.get(f"/api/v1/college/interventions/{iv_id}/impact")
    assert impact.status_code == 200
    assert impact.json()["data"]["participants_count"] == 2

    # Exports (CSV & PDF)
    csv_exp = client.get("/api/v1/college/analytics/reports/naac_nirf/export?format=csv")
    assert csv_exp.status_code == 200
    assert b"Tech University" in csv_exp.content

    pdf_exp = client.get("/api/v1/college/analytics/reports/naac_nirf/export?format=pdf")
    assert pdf_exp.status_code == 200
    assert pdf_exp.content.startswith(b"%PDF")

    # Cross-college isolation check
    _login(client, "tpo2@other.edu")
    other_ov = client.get("/api/v1/college/analytics/overview")
    assert other_ov.status_code == 200
    assert other_ov.json()["data"]["kpis"]["students_enrolled"] == 0
    assert c1_id is not None


def test_calendar_eligibility_outreach_recruiter_access_and_ai_queue(stage4_env) -> None:
    """Verify calendar clash detection, immutable rule versions, appeals, outreach, recruiter access, and AI queue."""
    client, _, (_, _, _, comp_id, drv_id, appeal_id) = stage4_env
    csrf = _login(client, "tpo1@techu.edu")
    h = {"X-CSRF-Token": csrf}

    # Calendar clash detection
    ev1 = client.post(
        "/api/v1/college/calendar",
        json={
            "title": "Acme PPT",
            "event_type": "ppt",
            "start_at": "2027-02-10T10:00:00Z",
            "end_at": "2027-02-10T12:00:00Z",
            "location_or_room": "Auditorium A",
        },
        headers=h,
    )
    assert ev1.status_code == 201

    clash = client.post(
        "/api/v1/college/calendar",
        json={
            "title": "Conflicting Visit",
            "event_type": "company_visit",
            "start_at": "2027-02-10T11:00:00Z",
            "end_at": "2027-02-10T13:00:00Z",
            "location_or_room": "Auditorium A",
        },
        headers=h,
    )
    assert clash.status_code == 409

    # Immutable eligibility rule preview + publish + evaluate + appeal review
    prev = client.post(
        f"/api/v1/college/drives/{drv_id}/rules/preview",
        json={"min_cgpa": 7.5, "required_verified_skills": ["python"]},
        headers=h,
    )
    assert prev.status_code == 200
    assert prev.json()["data"]["total_students"] == 1

    pub = client.post(
        f"/api/v1/college/drives/{drv_id}/rules",
        json={"min_cgpa": 7.5, "required_verified_skills": ["python"], "change_summary": "v1"},
        headers=h,
    )
    assert pub.status_code == 201
    assert pub.json()["data"]["rule_version"] == 1

    ev_res = client.post(f"/api/v1/college/drives/{drv_id}/evaluate", headers=h)
    assert ev_res.status_code == 200
    assert len(ev_res.json()["data"]) == 1

    ap_res = client.post(
        f"/api/v1/college/drives/{drv_id}/appeals/{appeal_id}/review",
        json={"status": "approved", "review_notes": "Verified transcript offline."},
        headers=h,
    )
    assert ap_res.status_code == 200
    assert ap_res.json()["data"]["status"] == "approved"

    # Mock drive AI question generation & approval gate
    q_gen = client.post(
        "/api/v1/college/mock-drives/questions/generate",
        json={"target_role": "Backend Developer", "required_skills": ["Python"], "count": 2},
        headers=h,
    )
    assert q_gen.status_code == 201
    qid = q_gen.json()["data"]["created_question_ids"][0]
    q_app = client.post(
        f"/api/v1/college/mock-drives/questions/{qid}/approve",
        json={"approved": True},
        headers=h,
    )
    assert q_app.status_code == 200
    assert q_app.json()["data"]["review_status"] == "approved"

    # Bulk outreach deduplication
    out = client.post(
        "/api/v1/college/company-invitations",
        json={
            "name": "Spring Drive Invite",
            "recipient_emails": ["hr@acme.com", "HR@ACME.COM", "invalid-email", "talent@beta.io"],
        },
        headers=h,
    )
    assert out.status_code == 201
    assert out.json()["data"]["total_recipients"] == 2
    assert out.json()["data"]["invalid_skipped"] == ["invalid-email"]

    # Recruiter discovery access grant & revoke
    grant = client.post("/api/v1/college/recruiter-access", json={"company_id": comp_id}, headers=h)
    assert grant.status_code == 201
    gid = grant.json()["data"]["id"]
    rev = client.delete(f"/api/v1/college/recruiter-access/{gid}", headers=h)
    assert rev.status_code == 200
    assert rev.json()["data"]["status"] == "revoked"

    # Industry skill-gap agent + Predictive analytics + AI approval queue + Audit logs
    sg = client.post("/api/v1/college/intelligence/skill-gap", json={"window_days": 90}, headers=h)
    assert sg.status_code == 200
    assert sg.json()["data"]["recommendations_created"] >= 1

    pred = client.post("/api/v1/college/intelligence/placement-prediction", json={"horizon_days": 90}, headers=h)
    assert pred.status_code == 200
    assert pred.json()["data"]["is_insufficient_data"] is True

    queue = client.get("/api/v1/college/ai-queue").json()["data"]
    assert len(queue) >= 1
    dec = client.post(
        f"/api/v1/college/ai-queue/{queue[0]['id']}/review",
        json={"decision": "approved", "notes": "Approved for CSE 2027"},
        headers=h,
    )
    assert dec.status_code == 200
    assert dec.json()["data"]["review_status"] == "approved"

    audit = client.get("/api/v1/audit/logs")
    assert audit.status_code == 200
    assert len(audit.json()["data"]) >= 3

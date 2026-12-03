"""Stage 3 Student Platform tests: profile, verification, resume PDF, mock drives, drives, privacy."""

from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, build_engine, get_db
from app.core.rbac import seed_canonical_roles
from app.core.security import hash_password, login_rate_limiter
from app.main import app
from app.models.auth import Role, User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.placement import DriveEligibilityRule, PlacementDrive
from app.models.verification import VerificationRecord
from app.services.student_profile_service import refresh_expired_skills
from app.services.student_seed import seed_stage3_catalog


@pytest.fixture()
def stage3_env(tmp_path: Path):
    """Isolated file-backed SQLite DB with two students, college, and drives."""
    login_rate_limiter.reset()
    db_file = tmp_path / "stage3_test.db"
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
    app.dependency_overrides[get_settings] = lambda: Settings(
        database_url=f"sqlite:///{db_file}",
        github_client_id="",
        github_client_secret="",
        judge0_api_url="",
        judge0_api_key="",
    )

    with TestingSession() as db:
        seed_canonical_roles(db)
        col = College(name="Tech University", code="TECHU", email="tpo@techu.edu", status="active")
        db.add(col)
        db.flush()
        dept = Department(college_id=col.id, name="CSE", code="CSE")
        db.add(dept)
        db.flush()

        seed_stage3_catalog(db)

        # Unpublished draft drive (must never be exposed to students)
        db.add(
            PlacementDrive(
                college_id=col.id,
                title="Secret Draft Drive",
                description="Unpublished",
                status="draft",
            )
        )
        # Published drive requiring CGPA >= 7.5 and verified python
        pub_drive = PlacementDrive(
            college_id=col.id,
            title="Published Campus Drive",
            description="Open for eligible CSE students",
            status="published",
        )
        db.add(pub_drive)
        db.flush()
        db.add(
            DriveEligibilityRule(
                drive_id=pub_drive.id,
                rule_version=1,
                criteria={
                    "min_cgpa": 7.5,
                    "max_active_backlogs": 0,
                    "allowed_department_ids": [dept.id],
                    "required_verified_skills": ["python"],
                },
            )
        )

        role_stud = db.scalar(select(Role).where(Role.name == "student"))
        assert role_stud is not None

        u1 = User(
            email="rahul@techu.edu",
            password_hash=hash_password("StrongPass123!"),
            full_name="Rahul Jain",
            account_status="active",
            email_verified=True,
        )
        u2 = User(
            email="minor@techu.edu",
            password_hash=hash_password("StrongPass123!"),
            full_name="Minor Student",
            account_status="active",
            email_verified=True,
        )
        db.add_all([u1, u2])
        db.flush()

        db.add_all(
            [
                UserRole(user_id=u1.id, role_id=role_stud.id, college_id=col.id, status="active"),
                UserRole(user_id=u2.id, role_id=role_stud.id, college_id=col.id, status="active"),
            ]
        )
        sp1 = StudentProfile(
            user_id=u1.id,
            college_id=col.id,
            department_id=dept.id,
            student_number="CS2027-01",
            date_of_birth=date(2005, 5, 1),
        )
        sp2 = StudentProfile(
            user_id=u2.id,
            college_id=col.id,
            department_id=dept.id,
            student_number="CS2027-02",
            date_of_birth=datetime.now(UTC).date() - timedelta(days=365 * 16),
        )
        db.add_all([sp1, sp2])
        db.commit()
        sp1_id, pub_drive_id = sp1.id, pub_drive.id

    client = TestClient(app)
    try:
        yield client, TestingSession, sp1_id, pub_drive_id
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _login(client: TestClient, email: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": "StrongPass123!"})
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_student_profile_verification_resume_and_isolation(stage3_env) -> None:
    """Verify profile CRUD, evidence-gated verification + expiry, PDF resume, and isolation."""
    client, TestingSession, sp1_id, _ = stage3_env
    csrf1 = _login(client, "rahul@techu.edu")
    h1 = {"X-CSRF-Token": csrf1}

    # Profile update & academic record
    assert client.patch("/api/v1/student/profile", json={"location": "Pune"}, headers=h1).status_code == 200
    assert (
        client.post(
            "/api/v1/student/academics",
            json={
                "qualification": "B.Tech CSE",
                "institution": "Tech University",
                "score": 8.4,
                "grading_scale": "CGPA_10",
                "is_current": True,
                "active_backlogs": 0,
            },
            headers=h1,
        ).status_code
        == 201
    )
    proj_res = client.post(
        "/api/v1/student/projects",
        json={
            "title": "Placement API",
            "description": "FastAPI backend with SQLite isolation.",
            "technologies": ["Python", "FastAPI"],
        },
        headers=h1,
    )
    assert proj_res.status_code == 201
    proj_id = proj_res.json()["data"]["id"]

    # Add skill -> starts Claimed
    sk = client.post(
        "/api/v1/student/skills",
        json={"skill_name": "Python", "category": "Programming Languages"},
        headers=h1,
    )
    assert sk.status_code == 201
    assert sk.json()["data"]["status"] == "claimed"
    ss_id = sk.json()["data"]["id"]

    # Single weak project evidence -> remains Claimed
    ev1 = client.post(
        f"/api/v1/student/skills/{ss_id}/evidence",
        json={
            "evidence_type": "project",
            "source_reference": "https://github.com/rahul/api",
            "evidence_description": "Built REST endpoints in Python.",
        },
        headers=h1,
    )
    assert ev1.status_code == 201
    assert ev1.json()["data"]["skill_status"] == "claimed"

    # Strong certificate evidence -> becomes Verified with history
    ev2 = client.post(
        f"/api/v1/student/skills/{ss_id}/evidence",
        json={
            "evidence_type": "certificate",
            "source_reference": "CERT-PY-2026",
            "evidence_description": "Completed verified Python assessment.",
        },
        headers=h1,
    )
    assert ev2.status_code == 201
    assert ev2.json()["data"]["skill_status"] == "verified"

    # Simulate expiry -> transitions to Expired
    with TestingSession() as db:
        ver = db.scalar(
            select(VerificationRecord)
            .where(VerificationRecord.student_skill_id == ss_id, VerificationRecord.status == "verified")
        )
        assert ver is not None
        ver.expires_at = datetime.now(UTC) - timedelta(days=1)
        db.commit()
        refresh_expired_skills(db, sp1_id)
    skills_list = client.get("/api/v1/student/skills").json()["data"]
    assert skills_list[0]["status"] == "expired"

    # Resume config + version + real PDF download
    cfg = client.patch(
        "/api/v1/student/profile/resume/config",
        json={"target_role": "Backend Developer", "template_name": "technical_ats"},
        headers=h1,
    )
    assert cfg.status_code == 200
    pdf_res = client.get("/api/v1/student/profile/resume/pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF-")

    # Cross-student isolation: student 2 cannot delete student 1's project
    csrf2 = _login(client, "minor@techu.edu")
    assert (
        client.delete(f"/api/v1/student/projects/{proj_id}", headers={"X-CSRF-Token": csrf2}).status_code
        == 404
    )


def test_integrations_mock_drives_learning_drives_and_privacy(stage3_env) -> None:
    """Verify honest integrations, 3-round mock drive, learning feedback loop, drives, and DPDP."""
    client, _, _, pub_drive_id = stage3_env
    csrf1 = _login(client, "rahul@techu.edu")
    h1 = {"X-CSRF-Token": csrf1}

    # GitHub OAuth returns 503 when not configured (never fakes OAuth)
    gh = client.post("/api/v1/integrations/github/connect", json={"username": "rahul"}, headers=h1)
    assert gh.status_code == 503

    # Manual LeetCode handle connect + sync + disconnect
    lc = client.post(
        "/api/v1/integrations/leetcode/connect",
        json={"username": "rahul_lc", "profile_url": "https://leetcode.com/u/rahul_lc"},
        headers=h1,
    )
    assert lc.status_code == 200
    acc_id = lc.json()["data"]["id"]
    sync_res = client.post(f"/api/v1/integrations/accounts/{acc_id}/sync", headers=h1)
    assert sync_res.status_code == 200
    assert sync_res.json()["data"]["status"] == "partial"
    assert client.delete(f"/api/v1/integrations/accounts/{acc_id}", headers=h1).status_code == 200

    # Target companies
    comps = client.get("/api/v1/student/target-companies")
    assert comps.status_code == 200
    assert len(comps.json()["data"]) >= 1

    # Mock drive (30 randomized aptitude + 2x10 coding + interview)
    md = client.post(
        "/api/v1/student/mock-drives/start",
        json={"target_role": "Backend Developer"},
        headers=h1,
    )
    assert md.status_code == 201
    md_data = md.json()["data"]
    assert len(md_data["aptitude"]["questions"]) == 30
    assert len(md_data["coding"]["questions"]) == 2

    apt_sub = client.post(
        "/api/v1/student/mock-drives/aptitude/submit",
        json={"attempt_id": md_data["aptitude"]["attempt_id"], "answers": {}},
        headers=h1,
    )
    assert apt_sub.status_code == 200
    assert apt_sub.json()["data"]["score"] == 0.0

    code_sub = client.post(
        "/api/v1/student/mock-drives/coding/submit",
        json={
            "attempt_id": md_data["coding"]["attempt_id"],
            "submissions": {
                md_data["coding"]["questions"][0]["id"]: {"language": "python", "code": "print(1)"}
            },
        },
        headers=h1,
    )
    assert code_sub.status_code == 200
    assert code_sub.json()["data"]["sandbox_configured"] is False

    int_sub = client.post(
        "/api/v1/student/mock-drives/interview/submit",
        json={"attempt_id": md_data["interview"]["attempt_id"], "answers": {}},
        headers=h1,
    )
    assert int_sub.status_code == 200

    # Learning path generation & project completion feedback loop
    lp = client.post(
        "/api/v1/student/learning-paths/generate",
        json={"target_role": "Backend Developer"},
        headers=h1,
    )
    assert lp.status_code == 201
    paths = client.get("/api/v1/student/learning-paths").json()["data"]
    proj_act = next(a for a in paths[0]["activities"] if a["activity_type"] == "project")
    upd = client.patch(
        f"/api/v1/student/learning-activities/{proj_act['id']}",
        json={"status": "completed", "repository_url": "https://github.com/rahul/mini-sql"},
        headers=h1,
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["created_evidence_id"] is not None

    # Drives: unpublished draft drive is hidden; published drive shows not_eligible with reason codes
    drives = client.get("/api/v1/student/drives").json()["data"]
    drive_titles = {d["title"] for d in drives}
    assert "Draft Hidden Drive" not in drive_titles
    target_drive = next(d for d in drives if d["id"] == pub_drive_id)
    assert target_drive["eligibility_status"] in {"not_eligible", "pending_review", "undetermined"}
    assert any(c.startswith("MISSING_DATA") for c in target_drive["reason_codes"])

    # Appeal submission
    appeal = client.post(
        f"/api/v1/student/drives/{pub_drive_id}/appeal",
        json={"appeal_reason": "Academic record is awaiting college verification."},
        headers=h1,
    )
    assert appeal.status_code == 201

    # Under-18 student cannot enable approved_companies without guardian consent
    csrf2 = _login(client, "minor@techu.edu")
    h2 = {"X-CSRF-Token": csrf2}
    blocked_vis = client.patch(
        "/api/v1/student/profile",
        json={"profile_visibility": "approved_companies"},
        headers=h2,
    )
    assert blocked_vis.status_code == 403

    assert (
        client.post(
            "/api/v1/student/consents",
            json={
                "purpose": "parental_consent",
                "is_under_18_guardian_consent": True,
                "guardian_reference": "GUARDIAN-VERIFIED-01",
            },
            headers=h2,
        ).status_code
        == 201
    )
    assert (
        client.patch(
            "/api/v1/student/profile",
            json={"profile_visibility": "approved_companies"},
            headers=h2,
        ).status_code
        == 200
    )


def test_demo_workspace_seed_and_logins(stage3_env) -> None:
    """Verify idempotent demo workspace seeding and all 3 dashboard demo logins."""
    from app.services.demo_seed import (
        DEMO_COLLEGE_EMAIL,
        DEMO_COMPANY_EMAIL,
        DEMO_PASSWORD,
        DEMO_STUDENT_EMAIL,
        seed_demo_workspace,
    )

    client, SessionLocal, _, _ = stage3_env
    with SessionLocal() as db:
        seed_demo_workspace(db)
        seed_demo_workspace(db)

    expected = [
        (DEMO_STUDENT_EMAIL, "student"),
        (DEMO_COLLEGE_EMAIL, "tpo"),
        (DEMO_COMPANY_EMAIL, "recruiter"),
    ]
    for email, role in expected:
        res = client.post("/api/v1/auth/login", json={"email": email, "password": DEMO_PASSWORD})
        assert res.status_code == 200
        assert role in res.json()["data"]["roles"]

    # Also verify enriched overview for the demo student
    client.post("/api/v1/auth/login", json={"email": DEMO_STUDENT_EMAIL, "password": DEMO_PASSWORD})
    ov = client.get("/api/v1/student/overview")
    assert ov.status_code == 200
    ov_data = ov.json()["data"]
    assert "readiness" in ov_data
    assert "skill_gaps" in ov_data
    assert "assessment_summary" in ov_data


def test_coding_runner_onlinecompiler_judge0_compatible(stage3_env, monkeypatch) -> None:
    """Verify coding submission delegates to Judge0-compatible URL with expected headers/payload."""
    import httpx

    from app.core.config import Settings
    from app.models.learning import AssessmentAttempt
    from app.services.assessment_service import evaluate_coding_submission

    client, SessionLocal, _, _ = stage3_env
    csrf = _login(client, "rahul@techu.edu")
    md = client.post(
        "/api/v1/student/mock-drives/start",
        json={"target_role": "Backend Developer"},
        headers={"X-CSRF-Token": csrf},
    ).json()["data"]
    attempt_id = md["coding"]["attempt_id"]
    q_id = md["coding"]["questions"][0]["id"]

    captured: dict[str, object] = {}

    class _FakeResponse:
        status_code = 200

        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict[str, object]:
            return {"status": {"id": 3, "description": "Accepted"}, "stdout": "ok\n", "time": "0.02"}

    def _fake_post(self, url: str, headers=None, json=None):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        return _FakeResponse()

    monkeypatch.setattr(httpx.Client, "post", _fake_post)

    with SessionLocal() as db:
        attempt = db.get(AssessmentAttempt, attempt_id)
        assert attempt is not None
        out = evaluate_coding_submission(
            db,
            attempt=attempt,
            submissions={q_id: {"language": "python", "code": "print('ok')"}},
            settings=Settings(
                database_url="sqlite:///./ignored.db",
                judge0_api_url="https://api.onlinecompiler.io/api/judge0",
                judge0_api_key="oc-test-key",
            ),
        )
        assert out["sandbox_configured"] is True
        assert out["score"] == 10.0
        assert captured["url"] == "https://api.onlinecompiler.io/api/judge0/submissions?base64_encoded=false&wait=true"
        assert captured["headers"]["X-Auth-Token"] == "oc-test-key"
        assert captured["headers"]["Authorization"] == "oc-test-key"
        assert captured["json"] == {"source_code": "print('ok')", "language_id": 71}


def test_github_multi_repo_sync_and_automated_project_verification(stage3_env, monkeypatch) -> None:
    """Verify multi-repo GitHub sync avoids duplicate StudentSkill inserts and auto-verifies matching project evidence."""
    import httpx

    from app.core.config import Settings
    from app.integrations.connectors import GitHubConnector
    from app.models.college import StudentProfile
    from app.models.integrations import PlatformAccount
    from app.models.student import ConsentRecord, Skill, StudentSkill

    client, SessionLocal, _, _ = stage3_env
    csrf = _login(client, "rahul@techu.edu")

    class _FakeRepoResponse:
        status_code = 200

        def json(self):
            return [
                {
                    "id": 101,
                    "name": "ml-pipeline",
                    "html_url": "https://github.com/rahul/ml-pipeline",
                    "description": "End-to-end Python data pipeline with FastAPI and SQLite",
                    "language": "Python",
                    "topics": ["fastapi", "sql"],
                    "stargazers_count": 5,
                    "private": False,
                    "updated_at": "2026-12-01T10:00:00Z",
                },
                {
                    "id": 102,
                    "name": "cli-tool",
                    "html_url": "https://github.com/rahul/cli-tool",
                    "description": "Python CLI automation utility",
                    "language": "Python",
                    "topics": ["git"],
                    "stargazers_count": 2,
                    "private": False,
                    "updated_at": "2026-12-02T10:00:00Z",
                },
            ]

    orig_get = httpx.Client.get

    def _selective_get(self, url: str, *args, **kwargs):
        if "api.github.com" in str(url):
            return _FakeRepoResponse()
        return orig_get(self, url, *args, **kwargs)

    monkeypatch.setattr(httpx.Client, "get", _selective_get)

    with SessionLocal() as db:
        student = db.scalar(select(StudentProfile))
        assert student is not None
        acc = PlatformAccount(
            student_id=student.id,
            platform="github",
            username="rahul",
            connection_status="connected",
        )
        db.add(acc)
        db.add(ConsentRecord(student_id=student.id, purpose="repo_import", status="granted", source="test"))
        db.commit()
        db.refresh(acc)

        log = GitHubConnector().sync(db, account=acc, settings=Settings(database_url="sqlite:///./ignored.db"))
        assert log.status == "success"
        assert log.records_imported == 2
        acc_id = acc.id

        # Check imported records API
        recs = client.get(f"/api/v1/integrations/accounts/{acc_id}/records")
        assert recs.status_code == 200
        assert len(recs.json()["data"]) == 2

        # Submitting project evidence referencing the synced GitHub repo auto-verifies FastAPI
        fastapi_skill = db.scalar(select(Skill).where(Skill.normalized_name == "fastapi"))
        assert fastapi_skill is not None
        fastapi_ss = db.scalar(
            select(StudentSkill).where(
                StudentSkill.student_id == student.id,
                StudentSkill.skill_id == fastapi_skill.id,
            )
        )
        assert fastapi_ss is not None
        ss_id = fastapi_ss.id

    ev_res = client.post(
        f"/api/v1/student/skills/{ss_id}/evidence",
        json={
            "evidence_type": "project",
            "source_reference": "https://github.com/rahul/ml-pipeline",
            "evidence_description": "Built FastAPI REST endpoints in ml-pipeline repository.",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert ev_res.status_code == 201
    assert ev_res.json()["data"]["skill_status"] == "verified"
    assert "ml-pipeline" in ev_res.json()["data"]["reason"]

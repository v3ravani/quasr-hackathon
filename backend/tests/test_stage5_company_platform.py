"""Stage 5 Company Platform backend tests: onboarding, verification, jobs, grants, discover, consent, shortlists, isolation."""

from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, build_engine, ensure_sqlite_audit_triggers, get_db
from app.core.security import hash_password
from app.main import app
from app.models.audit import AuditLog
from app.models.auth import User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.college_ops import CandidateAccess
from app.models.governance import ApprovalRequest
from app.models.student import AcademicRecord, ConsentRecord, Skill, StudentSkill
from app.services.auth_service import get_or_create_role


def _setup(tmp_path: Path):
    engine = build_engine(f"sqlite:///{tmp_path / 'stage5.db'}")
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


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return client.cookies.get("placement_csrf") or ""


def test_company_onboarding_verification_jobs_discover_consent_and_isolation(tmp_path: Path) -> None:
    SessionCls, client = _setup(tmp_path)
    try:
        with SessionCls() as db:
            # Seed college, TPO, student with verified Python skill + consent, and taxonomy
            col = College(name="VCET", code="VCET", email="tpo@vcet.edu", status="active")
            db.add(col)
            db.flush()
            dept = Department(college_id=col.id, name="CSE", code="CSE")
            db.add(dept)
            tpo = User(
                email="tpo@vcet.edu",
                password_hash=hash_password("StrongPass123!"),
                full_name="TPO VCET",
                email_verified=True,
                account_status="active",
            )
            stu_u = User(
                email="aarav@vcet.edu",
                password_hash=hash_password("StrongPass123!"),
                full_name="Aarav Sharma",
                email_verified=True,
                account_status="active",
            )
            db.add_all([tpo, stu_u])
            db.flush()
            db.add(UserRole(user_id=tpo.id, role_id=get_or_create_role(db, "tpo").id, college_id=col.id))
            db.add(UserRole(user_id=stu_u.id, role_id=get_or_create_role(db, "student").id, college_id=col.id))
            sp = StudentProfile(user_id=stu_u.id, college_id=col.id, department_id=dept.id, student_number="V001")
            db.add(sp)
            db.flush()
            db.add(
                AcademicRecord(
                    student_id=sp.id,
                    qualification="B.Tech",
                    institution="VCET",
                    score=8.6,
                    active_backlogs=0,
                    is_current=True,
                    verification_status="verified",
                    verified_by=tpo.id,
                )
            )
            py = Skill(name="Python", normalized_name="python")
            pg = Skill(name="PostgreSQL", normalized_name="postgresql")
            db.add_all([py, pg])
            db.flush()
            db.add(StudentSkill(student_id=sp.id, skill_id=py.id, status="verified"))
            db.add(StudentSkill(student_id=sp.id, skill_id=pg.id, status="claimed"))
            consent = ConsentRecord(student_id=sp.id, purpose="recruiter_visibility", status="granted")
            db.add(consent)
            db.commit()
            col_id, sp_id, tpo_id = col.id, sp.id, tpo.id

        # 1. Register Company A (pending verification)
        reg = client.post(
            "/api/v1/company/register",
            json={
                "company_name": "TechNova Systems",
                "industry": "Software",
                "website": "https://technova.example",
                "size_band": "51-200",
                "hiring_regions": ["Bengaluru"],
                "admin_name": "Priya Nair",
                "admin_email": "priya@technova.example",
                "password": "StrongPass123!",
            },
        )
        assert reg.status_code == 201
        comp_a_id = reg.json()["data"]["company_id"]

        csrf_a = _login(client, "priya@technova.example", "StrongPass123!")
        h_a = {"X-CSRF-Token": csrf_a}

        # Unverified company can save draft job, but cannot publish or request college access
        draft = client.post(
            "/api/v1/company/jobs",
            json={
                "title": "Backend Developer",
                "description": "Build reliable FastAPI and PostgreSQL services.",
                "required_skills": ["Python", "PostgreSQL"],
                "college_ids": [col_id],
            },
            headers=h_a,
        )
        assert draft.status_code == 201
        job_id = draft.json()["data"]["job_id"]
        ver_id = draft.json()["data"]["version_id"]

        pub_fail = client.post(f"/api/v1/company/jobs/{job_id}/versions/{ver_id}/publish", headers=h_a)
        assert pub_fail.status_code == 403
        req_fail = client.post(f"/api/v1/company/colleges/{col_id}/request-access", json={}, headers=h_a)
        assert req_fail.status_code == 403

        # 2. Platform admin verifies Company A
        csrf_tpo = _login(client, "tpo@vcet.edu", "StrongPass123!")
        ver_res = client.post(
            f"/api/v1/company/admin/{comp_a_id}/verify",
            json={"decision": "verified"},
            headers={"X-CSRF-Token": csrf_tpo},
        )
        assert ver_res.status_code == 200

        # 3. Company A invites a recruiter & accepts token; last admin guard prevents removing Priya
        csrf_a = _login(client, "priya@technova.example", "StrongPass123!")
        h_a = {"X-CSRF-Token": csrf_a}
        inv = client.post(
            "/api/v1/company/invitations",
            json={"email": "rec@technova.example", "role": "recruiter"},
            headers=h_a,
        )
        assert inv.status_code == 201
        acc = client.post(
            "/api/v1/company/invitations/accept",
            json={"token": inv.json()["data"]["token"], "full_name": "Rohan Recruiter", "password": "StrongPass123!"},
        )
        assert acc.status_code == 200

        members = client.get("/api/v1/company/members").json()["data"]
        priya_member = next(m for m in members if m["email"] == "priya@technova.example")
        del_last = client.delete(f"/api/v1/company/members/{priya_member['id']}", headers=h_a)
        assert del_last.status_code == 422

        # 4. Company A requests college access -> appears in VCET's Stage 4 approval queue -> TPO approves + grants access
        req_ok = client.post(
            f"/api/v1/company/colleges/{col_id}/request-access",
            json={"note": "2027 batch hiring"},
            headers=h_a,
        )
        assert req_ok.status_code == 201
        app_id = req_ok.json()["data"]["approval_request_id"]

        csrf_tpo = _login(client, "tpo@vcet.edu", "StrongPass123!")
        assert client.post(
            f"/api/v1/college/approvals/{app_id}/decide",
            json={"decision": "approved"},
            headers={"X-CSRF-Token": csrf_tpo},
        ).status_code == 200
        with SessionCls() as db:
            db.add(CandidateAccess(college_id=col_id, company_id=comp_a_id, granted_by=tpo_id))
            db.commit()

        # 5. Company A publishes job -> links VCET drive -> Discover shows Aarav with CoverageStrip segments
        csrf_a = _login(client, "priya@technova.example", "StrongPass123!")
        h_a = {"X-CSRF-Token": csrf_a}
        pub_ok = client.post(f"/api/v1/company/jobs/{job_id}/versions/{ver_id}/publish", headers=h_a)
        assert pub_ok.status_code == 200
        assert len(pub_ok.json()["data"]["linked_drives"]) == 1

        disc = client.get(f"/api/v1/company/discover?job_id={job_id}")
        assert disc.status_code == 200
        rows = disc.json()["data"]
        assert len(rows) == 1
        assert rows[0]["required_verified"] == 1
        assert "email" not in rows[0] and "gender" not in rows[0]

        # Dossier view writes access audit log
        dos = client.get(f"/api/v1/company/discover/{sp_id}?job_id={job_id}")
        assert dos.status_code == 200
        with SessionCls() as db:
            logs = list(
                db.scalars(
                    select(AuditLog).where(
                        AuditLog.organization_id == comp_a_id,
                        AuditLog.action == "company.candidate.profile_viewed",
                    )
                ).all()
            )
            assert len(logs) == 1

        # 6. Shortlist + private note + Cross-tenant isolation (Company B gets 404)
        sl = client.post("/api/v1/company/shortlists", json={"job_id": job_id, "name": "Top Backend"}, headers=h_a)
        assert sl.status_code == 201
        sl_id = sl.json()["data"]["id"]
        ent = client.post(
            f"/api/v1/company/shortlists/{sl_id}/entries",
            json={"student_id": sp_id, "note": "Strong Python evidence"},
            headers=h_a,
        )
        assert ent.status_code == 201
        ent_id = ent.json()["data"]["id"]

        # Consent withdrawal removes candidate immediately
        with SessionCls() as db:
            c_row = db.scalar(select(ConsentRecord).where(ConsentRecord.student_id == sp_id))
            c_row.status = "withdrawn"
            db.commit()
        assert client.get(f"/api/v1/company/discover?job_id={job_id}").json()["data"] == []
        assert client.get(f"/api/v1/company/discover/{sp_id}").status_code == 404

        # Register Company B & confirm cross-tenant 404 on Company A's shortlist note
        client.post(
            "/api/v1/company/register",
            json={
                "company_name": "Other Corp",
                "admin_name": "Other Admin",
                "admin_email": "admin@other.example",
                "password": "StrongPass123!",
            },
        )
        csrf_b = _login(client, "admin@other.example", "StrongPass123!")
        cross = client.patch(
            f"/api/v1/company/shortlists/{sl_id}/entries/{ent_id}",
            json={"note": "Hacked"},
            headers={"X-CSRF-Token": csrf_b},
        )
        assert cross.status_code == 404
    finally:
        app.dependency_overrides.clear()

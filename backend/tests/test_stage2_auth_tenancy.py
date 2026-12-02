"""Stage 2 automated security tests for Authentication, CSRF, RBAC, and Multi-Tenancy."""

from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import Base, build_engine, get_db
from app.core.rbac import normalize_role_name, seed_canonical_roles
from app.core.security import hash_password, hash_token, login_rate_limiter
from app.main import app
from app.models.auth import AuthToken, Role, SessionRecord, User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.company import Company, CompanyMember


@pytest.fixture()
def test_env(tmp_path: Path):
    """Provide an isolated file-backed SQLite DB and FastAPI TestClient per test."""
    login_rate_limiter.reset()
    db_file = tmp_path / "stage2_test.db"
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
    with TestingSession() as db:
        seed_canonical_roles(db)

    client = TestClient(app)
    try:
        yield client, TestingSession
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _create_active_user(
    db: Session,
    *,
    email: str,
    password: str = "StrongPass123!",
    full_name: str = "Test User",
    status: str = "active",
) -> User:
    user = User(
        email=email.lower(),
        password_hash=hash_password(password),
        full_name=full_name,
        account_status=status,
        email_verified=(status == "active"),
    )
    db.add(user)
    db.flush()
    return user


def _assign_role(
    db: Session,
    *,
    user: User,
    role_name: str,
    college_id: str | None = None,
    department_id: str | None = None,
    batch_id: str | None = None,
    company_id: str | None = None,
    status: str = "active",
) -> UserRole:
    canonical = normalize_role_name(role_name)
    role = db.scalar(select(Role).where(Role.name == canonical))
    assert role is not None
    ur = UserRole(
        user_id=user.id,
        role_id=role.id,
        college_id=college_id,
        department_id=department_id,
        batch_id=batch_id,
        company_id=company_id,
        status=status,
    )
    db.add(ur)
    db.flush()
    return ur


def _login(client: TestClient, email: str, password: str = "StrongPass123!") -> tuple[dict, str]:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    csrf_token = res.json()["data"]["csrf_token"]
    return res.json(), csrf_token


def test_registration_verification_login_logout_lifecycle(test_env) -> None:
    """Verify registration -> pending status -> email verify -> login -> /me -> logout -> revoked."""
    client, TestingSession = test_env

    # Register
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alice Student",
            "email": "Alice@Example.com",
            "password": "StrongPass123!",
            "account_type": "student",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["data"]["account_status"] == "pending_verification"

    # Cannot login before verification
    early_login = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "StrongPass123!"},
    )
    assert early_login.status_code == 403

    # Verify email using token stored in auth_tokens
    with TestingSession() as db:
        user = db.scalar(select(User).where(User.email == "alice@example.com"))
        assert user is not None
        # Verify user has no auto-granted college/company roles
        assert db.scalars(select(UserRole).where(UserRole.user_id == user.id)).all() == []
        # Create a known verification token to simulate email link
        raw_tok = "verify-token-example-1234567890"
        db.add(
            AuthToken(
                user_id=user.id,
                token_type="email_verification",
                token_hash=hash_token(raw_tok),
                expires_at=datetime.now(UTC) + timedelta(hours=1),
            )
        )
        db.commit()

    ver = client.post("/api/v1/auth/verify-email", json={"token": raw_tok})
    assert ver.status_code == 200
    assert ver.json()["data"]["account_status"] == "active"

    # Reusing single-use token fails
    assert client.post("/api/v1/auth/verify-email", json={"token": raw_tok}).status_code == 400

    # Login succeeds and sets HTTP-only session cookie
    login_data, csrf = _login(client, "alice@example.com")
    assert login_data["data"]["email"] == "alice@example.com"
    assert "placement_session" in client.cookies

    # /me returns user
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    csrf = me.json()["data"]["csrf_token"]

    # Logout without CSRF fails (403)
    assert client.post("/api/v1/auth/logout").status_code == 403

    # Logout with valid CSRF succeeds and revokes session
    saved_session_cookie = client.cookies.get("placement_session")
    out = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    assert out.status_code == 200

    # Reusing revoked session cookie fails
    client.cookies.set("placement_session", saved_session_cookie)
    assert client.get("/api/v1/auth/me").status_code == 401


def test_session_expiry_rotation_and_password_reset(test_env) -> None:
    """Verify session rotation invalidates old token, expired sessions fail, and reset revokes all."""
    client, TestingSession = test_env
    with TestingSession() as db:
        user = _create_active_user(db, email="bob@example.com")
        db.commit()
        user_id = user.id

    _, csrf = _login(client, "bob@example.com")
    old_cookie = client.cookies.get("placement_session")

    # Refresh rotates token
    ref = client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": csrf})
    assert ref.status_code == 200
    new_cookie = client.cookies.get("placement_session")
    assert new_cookie != old_cookie

    # Old rotated token no longer authorizes
    client.cookies.set("placement_session", old_cookie)
    assert client.get("/api/v1/auth/me").status_code == 401

    # Restore valid session, then expire it in DB
    client.cookies.set("placement_session", new_cookie)
    with TestingSession() as db:
        rec = db.scalar(select(SessionRecord).where(SessionRecord.user_id == user_id))
        assert rec is not None
        rec.expires_at = datetime.now(UTC) - timedelta(minutes=1)
        db.commit()
    assert client.get("/api/v1/auth/me").status_code == 401

    # Forgot + reset password revokes all active sessions
    _, _ = _login(client, "bob@example.com")
    assert client.post("/api/v1/auth/forgot-password", json={"email": "bob@example.com"}).status_code == 200
    assert (
        client.post("/api/v1/auth/forgot-password", json={"email": "nonexistent@example.com"}).status_code
        == 200
    )

    with TestingSession() as db:
        raw_reset = "reset-token-example-1234567890"
        db.add(
            AuthToken(
                user_id=user_id,
                token_type="password_reset",
                token_hash=hash_token(raw_reset),
                expires_at=datetime.now(UTC) + timedelta(minutes=15),
            )
        )
        db.commit()

    reset_res = client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_reset, "new_password": "NewStrongPassword456!"},
    )
    assert reset_res.status_code == 200
    # Existing session was revoked by password reset
    assert client.get("/api/v1/auth/me").status_code == 401
    # New password works
    _login(client, "bob@example.com", "NewStrongPassword456!")


def test_login_rate_limiting_and_suspended_account(test_env) -> None:
    """Verify suspended accounts are blocked and repeated failed logins hit 429."""
    client, TestingSession = test_env
    with TestingSession() as db:
        _create_active_user(db, email="suspended@example.com", status="suspended")
        _create_active_user(db, email="ratelimit@example.com", status="active")
        db.commit()

    susp = client.post(
        "/api/v1/auth/login",
        json={"email": "suspended@example.com", "password": "StrongPass123!"},
    )
    assert susp.status_code == 403

    for _ in range(10):
        r = client.post(
            "/api/v1/auth/login",
            json={"email": "ratelimit@example.com", "password": "WrongPassword"},
        )
        assert r.status_code == 401
    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "ratelimit@example.com", "password": "WrongPassword"},
    )
    assert blocked.status_code == 429


def test_multi_tenancy_and_scoped_rbac_isolation(test_env) -> None:
    """Verify strict isolation across 2 colleges, 2 companies, dept/batch scopes, and students."""
    client, TestingSession = test_env
    with TestingSession() as db:
        col_a = College(name="College A", code="COLA", email="admin@cola.edu", status="active")
        col_b = College(name="College B", code="COLB", email="admin@colb.edu", status="active")
        db.add_all([col_a, col_b])
        db.flush()

        dept_cs_a = Department(college_id=col_a.id, name="CSE", code="CSE")
        dept_ece_a = Department(college_id=col_a.id, name="ECE", code="ECE")
        dept_cs_b = Department(college_id=col_b.id, name="CSE", code="CSE")
        db.add_all([dept_cs_a, dept_ece_a, dept_cs_b])
        db.flush()

        prog_a = Program(
            college_id=col_a.id,
            department_id=dept_cs_a.id,
            name="B.Tech CSE",
            degree_type="B.Tech",
            duration_years=4,
        )
        db.add(prog_a)
        db.flush()

        batch_2027 = Batch(
            college_id=col_a.id,
            program_id=prog_a.id,
            admission_year=2023,
            graduation_year=2027,
            batch_name="2027",
        )
        db.add(batch_2027)
        db.flush()

        # Users
        admin_a = _create_active_user(db, email="admin_a@cola.edu")
        faculty_cs_a = _create_active_user(db, email="faculty_cs@cola.edu")
        viewer_a = _create_active_user(db, email="viewer_a@cola.edu")
        disabled_tpo_a = _create_active_user(db, email="disabled_tpo@cola.edu")
        admin_b = _create_active_user(db, email="admin_b@colb.edu")
        student_a1_user = _create_active_user(db, email="stud_a1@cola.edu")
        student_a2_user = _create_active_user(db, email="stud_a2@cola.edu")
        student_b1_user = _create_active_user(db, email="stud_b1@colb.edu")

        _assign_role(db, user=admin_a, role_name="college_admin", college_id=col_a.id)
        _assign_role(
            db,
            user=faculty_cs_a,
            role_name="faculty",
            college_id=col_a.id,
            department_id=dept_cs_a.id,
            batch_id=batch_2027.id,
        )
        _assign_role(db, user=viewer_a, role_name="analyst", college_id=col_a.id)  # alias -> college_viewer
        _assign_role(
            db,
            user=disabled_tpo_a,
            role_name="placement_officer",  # alias -> tpo
            college_id=col_a.id,
            status="disabled",
        )
        _assign_role(db, user=admin_b, role_name="college_admin", college_id=col_b.id)
        _assign_role(db, user=student_a1_user, role_name="student", college_id=col_a.id)
        _assign_role(db, user=student_a2_user, role_name="student", college_id=col_a.id)
        _assign_role(db, user=student_b1_user, role_name="student", college_id=col_b.id)

        stud_a1 = StudentProfile(
            user_id=student_a1_user.id,
            college_id=col_a.id,
            department_id=dept_cs_a.id,
            batch_id=batch_2027.id,
            student_number="A001",
        )
        stud_a2 = StudentProfile(
            user_id=student_a2_user.id,
            college_id=col_a.id,
            department_id=dept_ece_a.id,
            student_number="A002",
        )
        stud_b1 = StudentProfile(
            user_id=student_b1_user.id,
            college_id=col_b.id,
            department_id=dept_cs_b.id,
            student_number="B001",
        )
        db.add_all([stud_a1, stud_a2, stud_b1])

        # Companies
        comp_a = Company(name="Acme Corp", verification_status="verified")
        comp_b = Company(name="Beta Inc", verification_status="verified")
        db.add_all([comp_a, comp_b])
        db.flush()

        comp_admin_a = _create_active_user(db, email="rec_a@acme.com")
        comp_viewer_a = _create_active_user(db, email="view_a@acme.com")
        comp_admin_b = _create_active_user(db, email="rec_b@beta.com")

        _assign_role(db, user=comp_admin_a, role_name="company_admin", company_id=comp_a.id)
        _assign_role(db, user=comp_viewer_a, role_name="viewer", company_id=comp_a.id)  # alias -> company_viewer
        _assign_role(db, user=comp_admin_b, role_name="company_admin", company_id=comp_b.id)

        db.add_all(
            [
                CompanyMember(company_id=comp_a.id, user_id=comp_admin_a.id, role="company_admin", status="active"),
                CompanyMember(company_id=comp_a.id, user_id=comp_viewer_a.id, role="company_viewer", status="active"),
                CompanyMember(company_id=comp_b.id, user_id=comp_admin_b.id, role="company_admin", status="active"),
            ]
        )
        db.commit()
        stud_a1_id, stud_a2_id, stud_b1_id = stud_a1.id, stud_a2.id, stud_b1.id

    # 1. College A Admin sees College A students, never College B student
    _, csrf_a = _login(client, "admin_a@cola.edu")
    list_a = client.get("/api/v1/college/students")
    assert list_a.status_code == 200
    ids_a = {s["id"] for s in list_a.json()["data"]}
    assert ids_a == {stud_a1_id, stud_a2_id}
    assert client.get(f"/api/v1/college/students/{stud_b1_id}").status_code == 404
    assert (
        client.patch(
            f"/api/v1/college/students/{stud_b1_id}",
            json={"location": "Tampered"},
            headers={"X-CSRF-Token": csrf_a},
        ).status_code
        == 404
    )
    # Cross-domain denied
    assert client.get("/api/v1/company/profile").status_code == 403

    # 2. Faculty scoped to CSE + Batch 2027 sees only stud_a1, not ECE stud_a2 or College B stud_b1
    _login(client, "faculty_cs@cola.edu")
    fac_list = client.get("/api/v1/college/students")
    assert fac_list.status_code == 200
    assert [s["id"] for s in fac_list.json()["data"]] == [stud_a1_id]
    assert client.get(f"/api/v1/college/students/{stud_a2_id}").status_code == 404

    # 3. College Viewer (read-only) cannot read student directory or invite staff
    _, csrf_v = _login(client, "viewer_a@cola.edu")
    assert client.get("/api/v1/college/profile").status_code == 200
    assert (
        client.post(
            "/api/v1/college/staff/invite",
            json={"email": "x@cola.edu", "full_name": "X", "role": "faculty"},
            headers={"X-CSRF-Token": csrf_v},
        ).status_code
        == 403
    )

    # 4. Disabled role assignment grants zero permissions
    _login(client, "disabled_tpo@cola.edu")
    assert client.get("/api/v1/college/profile").status_code == 403

    # 5. Student only accesses own profile, cannot access college or company endpoints
    _login(client, "stud_a1@cola.edu")
    sp = client.get("/api/v1/student/profile")
    assert sp.status_code == 200
    assert sp.json()["data"]["id"] == stud_a1_id
    assert client.get("/api/v1/college/students").status_code == 403
    assert client.get("/api/v1/company/profile").status_code == 403

    # 6. Company A Admin vs Company B Admin isolation + Company Viewer read-only
    _, csrf_ca = _login(client, "rec_a@acme.com")
    inv = client.post(
        "/api/v1/company/members/invite",
        json={"email": "new_rec@acme.com", "full_name": "New Recruiter", "role": "recruiter"},
        headers={"X-CSRF-Token": csrf_ca},
    )
    assert inv.status_code == 201
    comp_a_member_id = inv.json()["data"]["id"]

    # Company B cannot see or modify Company A member
    _, csrf_cb = _login(client, "rec_b@beta.com")
    members_b = client.get("/api/v1/company/members")
    assert members_b.status_code == 200
    assert all(m["id"] != comp_a_member_id for m in members_b.json()["data"])
    assert (
        client.patch(
            f"/api/v1/company/members/{comp_a_member_id}",
            json={"status": "disabled"},
            headers={"X-CSRF-Token": csrf_cb},
        ).status_code
        == 404
    )

    # Company Viewer cannot invite
    _, csrf_cv = _login(client, "view_a@acme.com")
    assert client.get("/api/v1/company/profile").status_code == 200
    assert (
        client.post(
            "/api/v1/company/members/invite",
            json={"email": "nope@acme.com", "full_name": "Nope", "role": "recruiter"},
            headers={"X-CSRF-Token": csrf_cv},
        ).status_code
        == 403
    )

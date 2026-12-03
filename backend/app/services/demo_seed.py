"""Idempotent prototype demo accounts and sample workspace seeding.

Creates three verified demo accounts (Student, College T&P Officer, Company
Recruiter) in development mode so evaluators can sign in with one click using
the standard FastAPI HTTP-only cookie + CSRF authentication flow.
"""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.rbac import seed_canonical_roles
from app.core.security import hash_password
from app.models.auth import Role, User, UserRole
from app.models.college import Batch, College, Department, Program, StudentProfile
from app.models.company import Company, CompanyMember
from app.models.student import AcademicRecord, Project, Skill, StudentSkill
from app.models.verification import SkillEvidence, VerificationRecord
from app.services.student_seed import seed_stage3_catalog

DEMO_PASSWORD = "DemoPassword123!"

DEMO_STUDENT_EMAIL = "student.demo@techu.edu"
DEMO_COLLEGE_EMAIL = "college.demo@techu.edu"
DEMO_COMPANY_EMAIL = "company.demo@cloudscale.io"


def _get_or_create_user(db: Session, *, email: str, full_name: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            password_hash=hash_password(DEMO_PASSWORD),
            full_name=full_name,
            account_status="active",
            email_verified=True,
        )
        db.add(user)
        db.flush()
    return user


def _ensure_user_role(
    db: Session,
    *,
    user_id: str,
    role_name: str,
    college_id: str | None = None,
    company_id: str | None = None,
) -> None:
    role = db.scalar(select(Role).where(Role.name == role_name))
    if role is None:
        return
    existing = db.scalar(
        select(UserRole).where(
            UserRole.user_id == user_id,
            UserRole.role_id == role.id,
            UserRole.college_id == college_id,
            UserRole.company_id == company_id,
        )
    )
    if existing is None:
        db.add(
            UserRole(
                user_id=user_id,
                role_id=role.id,
                college_id=college_id,
                company_id=company_id,
                status="active",
            )
        )
        db.flush()


def seed_demo_workspace(db: Session) -> None:
    """Idempotently seed demo tenants, Stage 3 catalog, and 3 demo accounts."""
    seed_canonical_roles(db)

    college = db.scalar(select(College).where(College.code == "TECHU"))
    if college is None:
        college = College(
            name="Tech University",
            code="TECHU",
            email="placement@techu.edu",
            status="active",
        )
        db.add(college)
        db.flush()

    dept = db.scalar(
        select(Department).where(Department.college_id == college.id, Department.code == "CSE")
    )
    if dept is None:
        dept = Department(college_id=college.id, name="Computer Science & Engineering", code="CSE")
        db.add(dept)
        db.flush()

    program = db.scalar(
        select(Program).where(Program.college_id == college.id, Program.department_id == dept.id)
    )
    if program is None:
        program = Program(
            college_id=college.id,
            department_id=dept.id,
            name="B.Tech Computer Science",
            degree_type="B.Tech",
            duration_years=4,
        )
        db.add(program)
        db.flush()

    batch = db.scalar(
        select(Batch).where(Batch.college_id == college.id, Batch.program_id == program.id)
    )
    if batch is None:
        batch = Batch(
            college_id=college.id,
            program_id=program.id,
            admission_year=2023,
            graduation_year=2027,
            batch_name="2027",
        )
        db.add(batch)
        db.flush()

    company = db.scalar(select(Company).where(Company.name == "CloudScale Systems"))
    if company is None:
        company = Company(
            name="CloudScale Systems",
            industry="Cloud & Backend Infrastructure",
            website="https://cloudscale.example.com",
            headquarters="Bengaluru, India",
            verification_status="verified",
        )
        db.add(company)
        db.flush()

    seed_stage3_catalog(db)

    # 1. Demo Student
    student_user = _get_or_create_user(db, email=DEMO_STUDENT_EMAIL, full_name="Rahul Jain")
    _ensure_user_role(db, user_id=student_user.id, role_name="student", college_id=college.id)

    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == student_user.id))
    if profile is None:
        profile = StudentProfile(
            user_id=student_user.id,
            college_id=college.id,
            department_id=dept.id,
            program_id=program.id,
            batch_id=batch.id,
            student_number="TECHU-2027-DEMO",
            date_of_birth=date(2004, 5, 15),
            phone="+91-9876543210",
            location="Bengaluru, India",
            profile_visibility="college_only",
            profile_completion=55.0,
        )
        db.add(profile)
        db.flush()

        db.add(
            AcademicRecord(
                student_id=profile.id,
                qualification="B.Tech Computer Science",
                institution="Tech University",
                score=8.65,
                grading_scale="CGPA_10",
                start_year=2023,
                end_year=2027,
                is_current=True,
                active_backlogs=0,
                record_source="college",
                verification_status="verified",
            )
        )
        proj = Project(
            student_id=profile.id,
            title="Distributed Placement Queue",
            description="Async job scheduler built with Python, FastAPI, and SQLite.",
            repository_url="https://github.com/rahul-demo/placement-queue",
            technologies=["Python", "FastAPI", "SQL"],
        )
        db.add(proj)
        db.flush()

        python_skill = db.scalar(select(Skill).where(Skill.normalized_name == "python"))
        if python_skill is not None:
            ss = StudentSkill(
                student_id=profile.id,
                skill_id=python_skill.id,
                proficiency="advanced",
                status="verified",
                source="student",
            )
            db.add(ss)
            db.flush()
            ev = SkillEvidence(
                student_id=profile.id,
                skill_id=python_skill.id,
                evidence_type="project",
                source_reference=proj.repository_url or proj.title,
                evidence_description="Verified Python + FastAPI project implementation",
                processing_state="evidence_linked",
            )
            db.add(ev)
            db.flush()
            db.add(
                VerificationRecord(
                    student_skill_id=ss.id,
                    status="verified",
                    verification_method="project_evidence",
                    reason="Linked verified project evidence",
                )
            )

    # 2. Demo College / T&P Officer
    college_user = _get_or_create_user(
        db,
        email=DEMO_COLLEGE_EMAIL,
        full_name="Dr. Meera Nair (T&P)",
    )
    _ensure_user_role(db, user_id=college_user.id, role_name="tpo", college_id=college.id)

    # 3. Demo Company Recruiter
    company_user = _get_or_create_user(
        db,
        email=DEMO_COMPANY_EMAIL,
        full_name="Arjun Mehta (Recruiter)",
    )
    _ensure_user_role(db, user_id=company_user.id, role_name="recruiter", company_id=company.id)
    existing_member = db.scalar(
        select(CompanyMember).where(
            CompanyMember.company_id == company.id,
            CompanyMember.user_id == company_user.id,
        )
    )
    if existing_member is None:
        db.add(
            CompanyMember(
                company_id=company.id,
                user_id=company_user.id,
                role="recruiter",
                status="active",
            )
        )

    db.commit()

"""Dev-only Stage 5 seed script calling real services (refuses to run in production)."""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.auth import User, UserRole
from app.models.college import College, Department, StudentProfile
from app.models.college_ops import CandidateAccess
from app.models.student import AcademicRecord, ConsentRecord, Skill, StudentSkill
from app.models.verification import SkillEvidence, VerificationRecord
from app.services.auth_service import get_or_create_role
from app.services.stage5_company_service import (
    publish_job_version,
    register_company_with_admin,
    save_draft_job,
    verify_company_by_admin,
)


def main() -> int:
    settings = get_settings()
    if settings.app_env.lower() == "production" or os.getenv("APP_ENV", "").lower() == "production":
        print("Refusing to run seed_dev.py in production.", file=sys.stderr)
        return 1

    db = SessionLocal()
    try:
        col = College(name="VCET Engineering", code="VCET-DEV", email="tpo@vcet.dev", status="active")
        db.add(col)
        db.flush()
        dept = Department(college_id=col.id, name="Computer Science", code="CSE")
        db.add(dept)
        tpo = User(
            email="tpo@vcet.dev",
            password_hash=hash_password("DevSeedPass123!"),
            full_name="Dr. K. Rao",
            email_verified=True,
            account_status="active",
        )
        db.add(tpo)
        db.flush()
        db.add(UserRole(user_id=tpo.id, role_id=get_or_create_role(db, "tpo").id, college_id=col.id))

        skills = []
        for sname in ["Python", "PostgreSQL", "FastAPI", "Docker"]:
            sk = Skill(name=sname, normalized_name=sname.lower())
            db.add(sk)
            skills.append(sk)
        db.flush()

        for idx, (name, cgpa) in enumerate([("Aarav Sharma", 8.6), ("Meera Iyer", 8.9)], start=1):
            su = User(
                email=f"dev_stu_{idx}@vcet.dev",
                password_hash=hash_password("DevSeedPass123!"),
                full_name=name,
                email_verified=True,
                account_status="active",
            )
            db.add(su)
            db.flush()
            db.add(UserRole(user_id=su.id, role_id=get_or_create_role(db, "student").id, college_id=col.id))
            sp = StudentProfile(user_id=su.id, college_id=col.id, department_id=dept.id, student_number=f"DEV{idx:03d}")
            db.add(sp)
            db.flush()
            db.add(
                AcademicRecord(
                    student_id=sp.id,
                    qualification="B.Tech CSE",
                    institution="VCET Engineering",
                    score=cgpa,
                    active_backlogs=0,
                    is_current=True,
                    verification_status="verified",
                    verified_by=tpo.id,
                )
            )
            db.add(ConsentRecord(student_id=sp.id, purpose="recruiter_visibility", status="granted"))
            ss = StudentSkill(student_id=sp.id, skill_id=skills[0].id, status="verified")
            db.add(ss)
            db.flush()
            db.add(
                SkillEvidence(
                    student_id=sp.id,
                    skill_id=skills[0].id,
                    evidence_type="assessment",
                    source_reference="mock-drive",
                    evidence_description="Machine test 18/20",
                )
            )
            db.add(VerificationRecord(student_skill_id=ss.id, status="verified", verification_method="policy_engine", reason="Assessment"))

        db.commit()

        comp = register_company_with_admin(
            db,
            company_name="TechNova Systems",
            industry="Cloud Software",
            website="https://technova.dev",
            size_band="51-200",
            hiring_regions=["Bengaluru"],
            admin_name="Priya Nair",
            admin_email="priya@technova.dev",
            password="DevSeedPass123!",
        )
        verify_company_by_admin(
            db, company_id=comp["company_id"], decision="verified", reason="Dev seed", reviewer_id=tpo.id
        )
        db.add(CandidateAccess(college_id=col.id, company_id=comp["company_id"], granted_by=tpo.id))
        db.commit()

        draft = save_draft_job(
            db,
            company_id=comp["company_id"],
            actor_id=comp["user_id"],
            job_id=None,
            title="Backend Developer, 2027 batch",
            description="Build reliable FastAPI and PostgreSQL services.",
            employment_type="full_time",
            location="Bengaluru",
            salary_min=12.0,
            salary_max=16.0,
            min_cgpa=7.5,
            max_active_backlogs=0,
            allowed_branches=["CSE"],
            batch_year=2027,
            required_skills=["Python", "PostgreSQL", "FastAPI"],
            preferred_skills=["Docker"],
            college_ids=[col.id],
        )
        publish_job_version(
            db,
            company_id=comp["company_id"],
            job_id=draft["job_id"],
            version_id=draft["version_id"],
            actor_id=comp["user_id"],
        )
        print("Stage 5 dev seed complete.")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())


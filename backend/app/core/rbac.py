"""Canonical RBAC roles, aliases, and permission mappings.

Implements the canonical role matrix defined in
`docs/platform/authentication-and-multi-tenancy.md` (Stage 0 resolution S0-003).
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.auth import Role

CANONICAL_ROLES: dict[str, str] = {
    "student": "Student belonging to a single college tenant",
    "university_admin": "University-level oversight across member colleges",
    "college_admin": "Full college-level administration",
    "tpo": "Training and Placement Officer",
    "placement_coordinator": "College placement drive and candidate coordination",
    "faculty": "Assigned academic and student cohort insights",
    "mentor": "Faculty mentor assigned to support students and attest skills",
    "college_viewer": "Read-only college reports and analytics",
    "company_admin": "Company account and team management",
    "recruitment_manager": "Company job openings, shortlists, and campaign oversight",
    "recruiter": "Job and recruitment management",
    "hiring_manager": "Candidate review and interview decisions",
    "interviewer": "Assigned interviews and feedback submission",
    "company_viewer": "Read-only authorized recruitment information",
}

ROLE_ALIASES: dict[str, str] = {
    "placement_officer": "tpo",
    "analyst": "college_viewer",
    "read_only_staff": "college_viewer",
    "viewer": "company_viewer",
    "read_only_member": "company_viewer",
}

ROLE_PERMISSIONS: dict[str, set[str]] = {
    "student": {
        "student:profile:read",
        "student:profile:write",
    },
    "university_admin": {
        "college:read",
        "college:students:read",
        "college:analytics:read",
        "college:audit:read",
    },
    "college_admin": {
        "college:read",
        "college:write",
        "college:students:read",
        "college:students:write",
        "college:staff:manage",
        "college:analytics:read",
        "college:drives:manage",
        "college:outreach:manage",
        "college:ai:review",
        "college:audit:read",
        "college:fairness:read",
    },
    "tpo": {
        "college:read",
        "college:students:read",
        "college:students:write",
        "college:analytics:read",
        "college:drives:manage",
        "college:outreach:manage",
        "college:ai:review",
        "college:audit:read",
        "college:fairness:read",
    },
    "placement_coordinator": {
        "college:read",
        "college:students:read",
        "college:drives:manage",
        "college:outreach:manage",
    },
    "faculty": {
        "college:read",
        "college:students:read",
        "college:analytics:read",
    },
    "mentor": {
        "college:read",
        "college:students:read",
        "college:skills:attest",
    },
    "college_viewer": {
        "college:read",
        "college:analytics:read",
    },
    "company_admin": {
        "company:read",
        "company:write",
        "company:members:manage",
        "company:jobs:manage",
        "company:discover:read",
        "company:shortlists:manage",
        "company:colleges:manage",
    },
    "recruitment_manager": {
        "company:read",
        "company:jobs:manage",
        "company:discover:read",
        "company:shortlists:manage",
        "company:colleges:manage",
    },
    "recruiter": {
        "company:read",
        "company:jobs:manage",
        "company:discover:read",
        "company:shortlists:manage",
        "company:colleges:manage",
    },
    "hiring_manager": {
        "company:read",
        "company:discover:read",
        "company:shortlists:manage",
    },
    "interviewer": {
        "company:read",
        "company:discover:read",
    },
    "company_viewer": {
        "company:read",
        "company:discover:read",
    },
}


def normalize_role_name(role_name: str) -> str:
    """Normalize display/alias role names to canonical RBAC role names."""
    key = role_name.strip().lower()
    return ROLE_ALIASES.get(key, key)


def seed_canonical_roles(db: Session) -> None:
    """Ensure all canonical roles exist in the `roles` table (idempotent)."""
    existing = {r.name for r in db.scalars(select(Role)).all()}
    added = False
    for name, description in CANONICAL_ROLES.items():
        if name not in existing:
            db.add(Role(name=name, description=description))
            added = True
    if added:
        db.commit()

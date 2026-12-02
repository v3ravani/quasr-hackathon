"""Student-scoped API endpoints for Stage 2 RBAC and privacy verification."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.tenancy import AuthenticatedContext, require_permissions
from app.repositories.tenant_repository import get_own_student_profile
from app.schemas.common import SuccessResponse

router = APIRouter(prefix="/student", tags=["student"])


@router.get("/profile", response_model=SuccessResponse[dict[str, object]])
def get_student_profile(
    ctx: Annotated[AuthenticatedContext, Depends(require_permissions("student:profile:read"))],
    db: Annotated[Session, Depends(get_db)],
) -> SuccessResponse[dict[str, object]]:
    """Return only the authenticated student's own profile."""
    profile = get_own_student_profile(db, ctx)
    return SuccessResponse(
        message="Student profile retrieved",
        data={
            "id": profile.id,
            "user_id": profile.user_id,
            "college_id": profile.college_id,
            "department_id": profile.department_id,
            "batch_id": profile.batch_id,
            "student_number": profile.student_number,
            "profile_visibility": profile.profile_visibility,
        },
    )

"""Version 1 API router."""

from fastapi import APIRouter

from app.api.v1.ai_agents import router as ai_agents_router
from app.api.v1.audit import router as audit_router
from app.api.v1.auth import router as auth_router
from app.api.v1.college import router as college_router
from app.api.v1.company import router as company_router
from app.api.v1.governance import router as governance_router
from app.api.v1.stage4_core import router as stage4_core_router
from app.api.v1.stage4_ops import router as stage4_ops_router
from app.api.v1.stage5_company import router as stage5_company_router
from app.api.v1.stage6_recruitment import router as stage6_recruitment_router
from app.api.v1.health import router as health_router
from app.api.v1.integrations import router as integrations_router
from app.api.v1.student import router as student_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(student_router)
api_v1_router.include_router(integrations_router)
api_v1_router.include_router(college_router)
api_v1_router.include_router(governance_router)
api_v1_router.include_router(stage4_core_router)
api_v1_router.include_router(stage4_ops_router)
api_v1_router.include_router(stage5_company_router)
api_v1_router.include_router(stage6_recruitment_router)
api_v1_router.include_router(ai_agents_router)
api_v1_router.include_router(company_router)
api_v1_router.include_router(audit_router)

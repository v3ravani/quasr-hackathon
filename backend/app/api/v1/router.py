"""Version 1 API router."""

from fastapi import APIRouter

from app.api.v1.audit import router as audit_router
from app.api.v1.auth import router as auth_router
from app.api.v1.college import router as college_router
from app.api.v1.company import router as company_router
from app.api.v1.health import router as health_router
from app.api.v1.integrations import router as integrations_router
from app.api.v1.student import router as student_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(student_router)
api_v1_router.include_router(integrations_router)
api_v1_router.include_router(college_router)
api_v1_router.include_router(company_router)
api_v1_router.include_router(audit_router)

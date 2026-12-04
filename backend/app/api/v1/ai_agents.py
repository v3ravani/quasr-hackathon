"""Stage 7 AI Agent Orchestration & Evaluation API endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.schemas.common import SuccessResponse
from app.core.tenancy import AuthenticatedContext, get_current_context, require_permissions
from app.repositories.tenant_repository import (
    require_college_tenant,
    require_company_tenant,
    require_student_profile,
)
from app.services.ai_agent_orchestrator import (
    list_agent_runs,
    run_ai_evaluation_suite,
    run_college_industry_agent,
    run_college_prediction_agent,
    run_company_candidate_explanation_agent,
    run_company_jd_analyzer_agent,
    run_student_assessment_feedback_agent,
    run_student_skill_gap_agent,
)

router = APIRouter(prefix="/ai", tags=["Stage 7 AI Agents"])


class JdAnalyzeRequest(BaseModel):
    job_description: str = Field(min_length=5, max_length=5000)


class CandidateExplainRequest(BaseModel):
    job_id: str


@router.post("/student/skill-gap")
def student_skill_gap_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("student:profile:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    student = require_student_profile(db, context)
    return SuccessResponse(
        message="Student skill-gap agent completed",
        data=run_student_skill_gap_agent(db, student=student, actor_id=context.user.id),
    )


@router.post("/student/assessment-feedback")
def student_assessment_feedback_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("student:profile:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    student = require_student_profile(db, context)
    return SuccessResponse(
        message="Student assessment feedback agent completed",
        data=run_student_assessment_feedback_agent(db, student=student, actor_id=context.user.id),
    )


@router.post("/college/industry-gap")
def college_industry_gap_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("college:analytics:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    return SuccessResponse(
        message="College industry skill-gap agent completed",
        data=run_college_industry_agent(db, college_id=college_id, actor_id=context.user.id),
    )


@router.post("/college/predictive-analytics")
def college_predictive_endpoint(
    context: AuthenticatedContext = Depends(require_permissions("college:analytics:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = require_college_tenant(context)
    return SuccessResponse(
        message="College predictive analytics agent completed",
        data=run_college_prediction_agent(db, college_id=college_id, actor_id=context.user.id),
    )


@router.post("/company/jd-analyze")
def company_jd_analyze_endpoint(
    payload: JdAnalyzeRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:jobs:manage")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    return SuccessResponse(
        message="Company JD analyzer agent completed",
        data=run_company_jd_analyzer_agent(
            db,
            company_id=company_id,
            actor_id=context.user.id,
            job_description=payload.job_description,
        ),
    )


@router.post("/company/candidate-explanation")
def company_candidate_explanation_endpoint(
    payload: CandidateExplainRequest,
    context: AuthenticatedContext = Depends(require_permissions("company:discover:read")),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    company_id = require_company_tenant(context)
    return SuccessResponse(
        message="Company candidate explanation agent completed",
        data=run_company_candidate_explanation_agent(
            db, company_id=company_id, actor_id=context.user.id, job_id=payload.job_id
        ),
    )


@router.get("/runs")
def list_ai_runs_endpoint(
    context: AuthenticatedContext = Depends(get_current_context),
    db: Session = Depends(get_db),
) -> SuccessResponse:
    college_id, _, _ = context.college_scope()
    if context.primary_company_id:
        runs = list_agent_runs(db, org_type="company", org_id=context.primary_company_id)
    elif college_id:
        runs = list_agent_runs(db, org_type="college", org_id=college_id)
    else:
        student = require_student_profile(db, context)
        runs = list_agent_runs(db, org_type="student", org_id=student.id)
    return SuccessResponse(message="AI agent runs", data=runs)


@router.post("/evaluate")
def evaluate_ai_endpoint(
    context: AuthenticatedContext = Depends(get_current_context),
) -> SuccessResponse:
    return SuccessResponse(message="AI evaluation suite", data=run_ai_evaluation_suite())

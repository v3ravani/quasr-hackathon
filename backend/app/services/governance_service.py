"""Service-layer human-in-the-loop approval gate (`apply_action`) for candidacy-affecting actions."""

import hashlib
import json
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.tenancy import AuthenticatedContext, authorize
from app.models.governance import ApprovalRequest, CandidacyAffectingAction
from app.services.audit_service import record_audit_event

DEFAULT_CANDIDACY_ACTIONS: list[tuple[str, str, str]] = [
    ("eligibility_results_publish", "Publish drive eligibility results to students", "college:drives:manage"),
    ("at_risk_label_confirm", "Confirm internal student support flag", "college:ai:review"),
    ("shortlist_publish", "Publish drive shortlist to students", "college:drives:manage"),
    ("drive_allocation_confirm", "Confirm auto-allocated placement drive & calendar", "college:drives:manage"),
    ("bulk_mail_send", "Send bulk outreach campaign to companies", "college:outreach:manage"),
    ("eligibility_appeal_decision", "Decide student eligibility appeal", "college:drives:manage"),
    ("offer_record", "Record official job offer for student", "college:drives:manage"),
    ("recruiter_access_grant", "Grant recruiter discovery access to cohort", "college:drives:manage"),
    ("mentor_assignment", "Assign faculty mentor to student", "college:students:write"),
]


def ensure_candidacy_action_policies(db: Session) -> None:
    """Seed canonical candidacy-affecting action policies if missing."""
    existing = {r.action_type for r in db.scalars(select(CandidacyAffectingAction)).all()}
    for action_type, desc, perm in DEFAULT_CANDIDACY_ACTIONS:
        if action_type not in existing:
            db.add(
                CandidacyAffectingAction(
                    action_type=action_type,
                    description=desc,
                    requires_approval=True,
                    required_permission=perm,
                )
            )
    db.flush()


def compute_payload_hash(payload: dict[str, Any]) -> str:
    """Compute deterministic SHA-256 digest of a canonical JSON payload."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def create_approval_request(
    db: Session,
    *,
    college_id: str,
    action_type: str,
    subject_type: str,
    subject_id: str,
    payload: dict[str, Any],
    evidence_refs: list[str] | None = None,
    proposed_by_type: str = "agent",
    proposed_by_id: str | None = None,
) -> ApprovalRequest:
    """Create a pending human approval request bound to an exact payload hash."""
    ensure_candidacy_action_policies(db)
    req = ApprovalRequest(
        college_id=college_id,
        action_type=action_type,
        subject_type=subject_type,
        subject_id=subject_id,
        payload_json=payload,
        payload_hash=compute_payload_hash(payload),
        evidence_refs=evidence_refs or [],
        proposed_by_type=proposed_by_type,
        proposed_by_id=proposed_by_id,
        status="pending",
    )
    db.add(req)
    db.flush()
    record_audit_event(
        db,
        action="governance.approval.request",
        entity_type="approval_request",
        entity_id=req.id,
        actor_id=proposed_by_id,
        actor_type=proposed_by_type,
        organization_type="college",
        organization_id=college_id,
        new_value={"action_type": action_type, "subject_id": subject_id, "payload_hash": req.payload_hash},
    )
    return req


def decide_approval_request(
    db: Session,
    *,
    approval_id: str,
    ctx: AuthenticatedContext,
    decision: str,
    decision_reason: str | None = None,
) -> ApprovalRequest:
    """Approve or reject a pending approval request after RBAC & tenant verification."""
    ensure_candidacy_action_policies(db)
    college_id, _, _ = ctx.college_scope()
    req = db.scalar(
        select(ApprovalRequest).where(
            ApprovalRequest.id == approval_id,
            ApprovalRequest.college_id == college_id,
        )
    )
    if req is None:
        raise AppException(message="Approval request not found", code="RESOURCE_NOT_FOUND", status_code=404)

    policy = db.scalar(
        select(CandidacyAffectingAction).where(CandidacyAffectingAction.action_type == req.action_type)
    )
    required_perm = policy.required_permission if policy else "college:ai:review"
    authorize(ctx, required_perm, req)

    if req.status != "pending":
        raise AppException(message="Approval request already decided", code="RESOURCE_CONFLICT", status_code=409)
    if decision not in {"approved", "rejected"}:
        raise AppException(message="Invalid decision", code="VALIDATION_ERROR", status_code=422)
    if decision == "rejected" and not (decision_reason and decision_reason.strip()):
        raise AppException(
            message="Rejection requires a decision_reason",
            code="VALIDATION_ERROR",
            status_code=422,
        )

    req.status = decision
    req.reviewer_id = ctx.user.id
    req.decision_reason = decision_reason
    req.decided_at = datetime.now(UTC)

    record_audit_event(
        db,
        action=f"governance.approval.{decision}",
        entity_type="approval_request",
        entity_id=req.id,
        actor_id=ctx.user.id,
        organization_type="college",
        organization_id=req.college_id,
        new_value={"status": decision, "reason": decision_reason},
    )
    db.commit()
    db.refresh(req)
    return req


def apply_action(
    db: Session,
    *,
    college_id: str,
    action_type: str,
    subject_type: str,
    subject_id: str,
    payload: dict[str, Any],
    actor_id: str | None = None,
) -> ApprovalRequest | None:
    """Enforce in the service layer that candidacy-affecting actions have an approved request
    matching the exact `payload_hash`. Raises 403 `APPROVAL_REQUIRED` otherwise.
    """
    ensure_candidacy_action_policies(db)
    policy = db.scalar(
        select(CandidacyAffectingAction).where(CandidacyAffectingAction.action_type == action_type)
    )
    if policy is None or not policy.requires_approval:
        return None

    expected_hash = compute_payload_hash(payload)
    approved = db.scalar(
        select(ApprovalRequest).where(
            ApprovalRequest.college_id == college_id,
            ApprovalRequest.action_type == action_type,
            ApprovalRequest.subject_type == subject_type,
            ApprovalRequest.subject_id == subject_id,
            ApprovalRequest.payload_hash == expected_hash,
            ApprovalRequest.status == "approved",
        )
    )
    if approved is None:
        raise AppException(
            message=f"Action '{action_type}' requires an approved request matching the payload hash",
            code="APPROVAL_REQUIRED",
            status_code=403,
        )

    record_audit_event(
        db,
        action=f"governance.action.applied.{action_type}",
        entity_type=subject_type,
        entity_id=subject_id,
        actor_id=actor_id,
        organization_type="college",
        organization_id=college_id,
        new_value={"approval_id": approved.id, "payload_hash": expected_hash},
    )
    return approved

"""DB-backed background job queue and worker loop with retries and idempotency."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.governance import Job

JobHandler = Callable[[Session, Job], dict[str, Any]]
_JOB_HANDLERS: dict[str, JobHandler] = {}


def register_job_handler(job_type: str, handler: JobHandler) -> None:
    """Register a handler function for a `job_type`."""
    _JOB_HANDLERS[job_type] = handler


def enqueue_job(
    db: Session,
    *,
    job_type: str,
    college_id: str | None,
    payload: dict[str, Any],
    idempotency_key: str | None = None,
    max_attempts: int = 3,
) -> Job:
    """Enqueue a background job, returning any existing job for the same `idempotency_key`."""
    if idempotency_key:
        existing = db.scalar(select(Job).where(Job.idempotency_key == idempotency_key))
        if existing is not None:
            return existing

    job = Job(
        job_type=job_type,
        college_id=college_id,
        payload_json=payload,
        status="queued",
        attempts=0,
        max_attempts=max_attempts,
        idempotency_key=idempotency_key,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def run_pending_jobs(
    db: Session,
    *,
    worker_id: str = "worker-1",
    max_per_tenant: int = 2,
    limit: int = 10,
) -> list[Job]:
    """Execute due queued jobs with per-tenant concurrency cap and exponential backoff."""
    now = datetime.now(UTC)
    due = list(
        db.scalars(
            select(Job)
            .where(Job.status == "queued", Job.run_after <= now)
            .order_by(Job.created_at.asc())
            .limit(limit * 2)
        ).all()
    )

    processed: list[Job] = []
    tenant_counts: dict[str, int] = {}

    for job in due:
        if len(processed) >= limit:
            break
        tkey = job.college_id or "global"
        if tenant_counts.get(tkey, 0) >= max_per_tenant:
            continue

        handler = _JOB_HANDLERS.get(job.job_type)
        if handler is None:
            job.status = "failed"
            job.error = f"No handler registered for job_type={job.job_type}"
            db.commit()
            processed.append(job)
            continue

        job.status = "running"
        job.locked_by = worker_id
        job.attempts += 1
        db.commit()
        tenant_counts[tkey] = tenant_counts.get(tkey, 0) + 1

        try:
            result = handler(db, job)
            job.status = "completed"
            job.result_json = result
            job.error = None
        except Exception as exc:  # noqa: BLE001
            job.error = str(exc)
            if job.attempts < job.max_attempts:
                job.status = "queued"
                job.run_after = datetime.now(UTC) + timedelta(seconds=2**job.attempts)
            else:
                job.status = "failed"
        finally:
            job.locked_by = None
            db.commit()
            db.refresh(job)
            processed.append(job)

    return processed

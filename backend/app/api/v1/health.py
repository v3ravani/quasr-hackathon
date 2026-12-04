"""Health-check endpoint verifying API and SQLite database connectivity."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import check_database_connection, get_db
from app.schemas.common import HealthData, SuccessResponse

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=SuccessResponse[HealthData], include_in_schema=False)
@router.get("/", response_model=SuccessResponse[HealthData])
def get_health(
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> SuccessResponse[HealthData]:
    """Return service and database health status."""
    try:
        check_database_connection(db)
        fk_enabled = False
        if settings.database_url.startswith("sqlite"):
            fk_row = db.execute(text("PRAGMA foreign_keys;")).scalar()
            fk_enabled = bool(fk_row)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database connectivity check failed") from exc

    return SuccessResponse(
        message="Service is healthy",
        data=HealthData(
            status="ok",
            service=settings.app_name,
            environment=settings.app_env,
            database="connected",
            foreign_keys_enabled=fk_enabled,
        ),
    )

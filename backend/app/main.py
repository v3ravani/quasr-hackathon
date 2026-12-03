"""FastAPI application entry point for the Agentic Placement Intelligence Platform."""

import logging
import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401
from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine, ensure_sqlite_audit_triggers
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, request_id_ctx
from app.services.demo_seed import seed_demo_workspace

settings = get_settings()
configure_logging(debug=settings.debug)
logger = logging.getLogger(__name__)


_db_bootstrapped = False


def _bootstrap_runtime_db() -> None:
    """Ensure SQLite tables and demo workspace exist on ephemeral serverless cold starts."""
    global _db_bootstrapped
    if _db_bootstrapped:
        return
    if os.environ.get("VERCEL") == "1":
        os.makedirs(settings.upload_dir, exist_ok=True)
        Base.metadata.create_all(bind=engine)
        if settings.database_url.startswith("sqlite"):
            ensure_sqlite_audit_triggers(engine)
    if settings.app_env.lower() == "development" or os.environ.get("VERCEL") == "1":
        db = SessionLocal()
        try:
            seed_demo_workspace(db)
            logger.info("Demo accounts and Stage 3 catalog verified/seeded")
        except Exception:
            logger.exception("Failed to seed development demo workspace")
            db.rollback()
        finally:
            db.close()
    _db_bootstrapped = True


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Log application startup, seed development demo accounts, and log shutdown."""
    logger.info("Starting %s in %s mode", settings.app_name, settings.app_env)
    _bootstrap_runtime_db()
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application."""
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID", "X-CSRF-Token"],
    )

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next) -> Response:
        if not _db_bootstrapped:
            _bootstrap_runtime_db()
        req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        token = request_id_ctx.set(req_id)
        try:
            response: Response = await call_next(request)
            response.headers["X-Request-ID"] = req_id
            return response
        finally:
            request_id_ctx.reset(token)

    register_exception_handlers(app)
    app.include_router(api_v1_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()

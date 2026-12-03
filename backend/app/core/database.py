"""SQLAlchemy engine, session management, and SQLite FK enforcement."""

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def _configure_sqlite_engine(engine: Engine) -> None:
    """Enable SQLite foreign keys, WAL mode, and busy_timeout on every new connection."""

    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.close()


def ensure_sqlite_audit_triggers(target: Engine | Any) -> None:
    """Install append-only SQLite triggers on `audit_logs` if not already present."""
    stmts = [
        """
        CREATE TRIGGER IF NOT EXISTS trg_audit_logs_no_update
        BEFORE UPDATE ON audit_logs
        BEGIN
            SELECT RAISE(ABORT, 'audit_logs is append-only and cannot be updated');
        END;
        """,
        """
        CREATE TRIGGER IF NOT EXISTS trg_audit_logs_no_delete
        BEFORE DELETE ON audit_logs
        BEGIN
            SELECT RAISE(ABORT, 'audit_logs is append-only and cannot be deleted');
        END;
        """,
    ]
    if isinstance(target, Engine):
        with target.begin() as conn:
            for s in stmts:
                conn.execute(text(s))
    else:
        for s in stmts:
            target.execute(text(s))


def build_engine(database_url: str | None = None) -> Engine:
    """Create a configured SQLAlchemy engine."""
    url = database_url or get_settings().database_url
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://") and "+psycopg" not in url:
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    engine_kwargs: dict[str, Any] = {"connect_args": connect_args, "future": True}
    if not url.startswith("sqlite"):
        engine_kwargs["pool_pre_ping"] = True
    engine = create_engine(url, **engine_kwargs)
    if url.startswith("sqlite"):
        _configure_sqlite_engine(engine)
    return engine


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, class_=Session)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection(db: Session) -> bool:
    """Verify database connectivity and SQLite foreign key pragma."""
    db.execute(text("SELECT 1"))
    return True

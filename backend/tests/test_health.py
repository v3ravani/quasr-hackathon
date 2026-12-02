"""Stage 1 backend foundation tests."""

from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings
from app.core.database import build_engine, get_db
from app.main import app


def test_health_endpoint_with_file_backed_sqlite(tmp_path: Path) -> None:
    """Health endpoint returns standard success envelope and verifies SQLite FK pragma."""
    db_file = tmp_path / "test_stage1.db"
    test_engine = build_engine(f"sqlite:///{db_file}")
    TestingSessionLocal = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        client = TestClient(app)
        response = client.get("/api/v1/health/")
        assert response.status_code == 200
        payload = response.json()
        assert payload["success"] is True
        assert payload["message"] == "Service is healthy"
        assert payload["data"]["status"] == "ok"
        assert payload["data"]["database"] == "connected"
        assert payload["data"]["foreign_keys_enabled"] is True
        assert "X-Request-ID" in response.headers
    finally:
        app.dependency_overrides.clear()
        test_engine.dispose()


def test_sqlite_foreign_keys_enforced(tmp_path: Path) -> None:
    """Verify PRAGMA foreign_keys is enabled on every SQLite connection."""
    db_file = tmp_path / "fk_check.db"
    test_engine = build_engine(f"sqlite:///{db_file}")
    try:
        with test_engine.connect() as conn:
            result = conn.execute(text("PRAGMA foreign_keys;")).scalar()
            assert result == 1
    finally:
        test_engine.dispose()


def test_standard_error_envelope_on_404() -> None:
    """Unknown routes return the standardized error response envelope."""
    client = TestClient(app)
    response = client.get("/api/v1/nonexistent-endpoint")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "RESOURCE_NOT_FOUND"


def test_settings_rejects_empty_database_url() -> None:
    """Configuration validation rejects empty DATABASE_URL."""
    try:
        Settings(database_url="   ")
        assert False, "Expected ValueError for empty DATABASE_URL"
    except ValueError:
        pass

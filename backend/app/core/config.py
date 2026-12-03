"""Application configuration loaded from environment variables.

Centralizes database, CORS, session cookie, CSRF, and rate-limit settings so
security-sensitive defaults are consistent across all backend modules.
"""

import os
from functools import lru_cache
from typing import Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized backend settings loaded from environment or `.env`."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Agentic Placement Intelligence Platform"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./placement_platform.db"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    auth_secret: str = "dev-placeholder-change-me"

    # Session and cookie configuration (FastAPI is the single session authority)
    session_cookie_name: str = "placement_session"
    csrf_cookie_name: str = "placement_csrf"
    session_ttl_minutes: int = 60 * 24  # 24 hours
    cookie_secure: bool | None = None
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    # Token TTLs
    email_verification_ttl_minutes: int = 60 * 24
    password_reset_ttl_minutes: int = 30
    org_invitation_ttl_minutes: int = 60 * 72

    # Rate limiting for authentication endpoints
    login_rate_limit_attempts: int = 10
    login_rate_limit_window_seconds: int = 60

    # External integrations (Stage 3+ / Stage 7+)
    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://localhost:8000/api/v1/integrations/github/callback"
    judge0_api_url: str = ""
    judge0_api_key: str = ""
    upload_dir: str = "./uploads"

    gemini_api_key: str = ""
    frontend_url: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"

    # Stage 4 governance, privacy, and outreach settings
    require_platform_admin_approval: bool = False
    min_cohort_size: int = 5
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    imap_host: str = ""
    imap_port: int = 993

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        """Ensure DATABASE_URL is non-empty."""
        if not value or not value.strip():
            raise ValueError("DATABASE_URL must not be empty")
        return value.strip()

    @model_validator(mode="after")
    def apply_vercel_tmp_paths(self) -> "Settings":
        """Use writable /tmp storage when running in Vercel serverless."""
        if os.environ.get("VERCEL") == "1":
            if self.database_url == "sqlite:///./placement_platform.db":
                self.database_url = "sqlite:////tmp/placement_platform.db"
            if self.upload_dir == "./uploads":
                self.upload_dir = "/tmp/uploads"
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        """Return parsed list of allowed CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def effective_cookie_secure(self) -> bool:
        """Use Secure cookies in production unless explicitly overridden."""
        if self.cookie_secure is not None:
            return self.cookie_secure
        return self.app_env.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()

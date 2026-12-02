"""Standardized API response and error schemas."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ErrorDetail(BaseModel):
    """Machine-readable error detail."""

    code: str
    details: dict[str, Any] = {}


class ErrorResponse(BaseModel):
    """Standard error response envelope."""

    success: bool = False
    message: str
    error: ErrorDetail


class SuccessResponse(BaseModel, Generic[T]):
    """Standard success response envelope."""

    success: bool = True
    message: str
    data: T


class HealthData(BaseModel):
    """Health check payload."""

    status: str
    service: str
    environment: str
    database: str
    foreign_keys_enabled: bool

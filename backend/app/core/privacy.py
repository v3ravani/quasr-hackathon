"""Privacy, small-cell suppression, spreadsheet sanitization, and explainability schemas."""

from datetime import UTC, datetime
from typing import Any

from pydantic import BaseModel, Field


def suppress_small_cell(count: int, *, min_size: int = 5) -> dict[str, Any]:
    """Suppress cohort counts below `min_size` to prevent individual re-identification."""
    if 0 < count < min_size:
        return {"suppressed": True, "count": None, "reason": f"Suppressed (< {min_size} students)"}
    return {"suppressed": False, "count": count, "reason": None}


def sanitize_spreadsheet_cell(value: Any) -> str:
    """Neutralize CSV/Excel formula injection (`=`, `+`, `-`, `@`) on display/export."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


class ExplainabilityFactor(BaseModel):
    """Single contributing factor in an explainable score or recommendation."""

    name: str
    weight_or_contribution: float
    evidence_ref: str | None = None


class ExplainabilityPayload(BaseModel):
    """Standard explainability contract attached to scores, predictions, and matches."""

    value: float | str
    factors: list[ExplainabilityFactor] = Field(default_factory=list)
    confidence: str = "medium"
    plain_language: str
    reason_codes: list[str] = Field(default_factory=list)
    rule_or_model_version: str = "v1.0"
    generated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

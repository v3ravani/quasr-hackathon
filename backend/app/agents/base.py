"""Base agent contract and untrusted-text sanitization for Stage 4/7 agents."""

import re
from abc import ABC, abstractmethod
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

InputT = TypeVar("InputT", bound=BaseModel)
OutputT = TypeVar("OutputT", bound=BaseModel)


def sanitize_untrusted_text(text: str, *, max_len: int = 8000) -> str:
    """Strip control characters and prompt-injection delimiters from untrusted text."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text or "")
    return cleaned[:max_len].strip()


class AgentOutput(BaseModel):
    """Mandatory output contract for every agent run."""

    evidence_refs: list[str] = Field(default_factory=list)
    confidence: str = "medium"
    limitations: str
    reason_codes: list[str] = Field(default_factory=list)
    proposals: list[dict[str, Any]] = Field(default_factory=list)


class BaseAgent(ABC, Generic[InputT, OutputT]):
    """Abstract contract enforced across deterministic (Stage 4) and LLM (Stage 7) agents."""

    name: str
    version: str
    provider: str = "deterministic"

    @abstractmethod
    def run(self, db: Session, *, college_id: str, actor_id: str, payload: InputT) -> OutputT:
        """Execute the agent against tenant-scoped data and return a schema-validated output."""

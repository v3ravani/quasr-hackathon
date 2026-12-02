"""Stage 1 initial baseline migration.

Revision ID: 0001_initial_baseline
Revises:
Create Date: 2026-12-02

"""
from typing import Sequence, Union

# revision identifiers, used by Alembic.
revision: str = "0001_initial_baseline"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Baseline revision establishing Alembic tracking for Stage 1."""
    pass


def downgrade() -> None:
    """Revert baseline revision."""
    pass

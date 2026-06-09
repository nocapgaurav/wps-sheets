"""add clipped_rows / clipped_cols to sheets_sheet

Adds ``clipped_rows`` and ``clipped_cols`` integer columns so the
"Freeze First Row/Column" layout state survives reloads. Both default to 0.
Without these columns, ``freeze_rows`` / ``freeze_cols`` alone don't capture
the visually-clipped leading rows/cols that the FE collapses to zero
width/height when the user freezes from a scrolled position.

Revision ID: a1b2c3d4e5f7
Revises: f3a4b5c6d7e8
Create Date: 2026-06-03 12:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f7"
down_revision: Union[str, None] = "f3a4b5c6d7e8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_sheet"
_COLUMNS = ("clipped_rows", "clipped_cols")


def upgrade() -> None:
    with op.batch_alter_table(_TABLE) as batch:
        for col in _COLUMNS:
            batch.add_column(
                sa.Column(col, sa.Integer(), nullable=False, server_default="0")
            )


def downgrade() -> None:
    with op.batch_alter_table(_TABLE) as batch:
        for col in _COLUMNS:
            batch.drop_column(col)

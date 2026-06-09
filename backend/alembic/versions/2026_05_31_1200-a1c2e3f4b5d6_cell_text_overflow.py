"""cell text_overflow mode

Adds ``text_overflow`` to ``sheets_cell_format`` so the WPS Wrap dropdown's
three modes (Overflow / Wrap / Truncate) can be persisted. ``wrap`` (bool) is
kept for backward-compat and stays in sync (``wrap == (mode == 'wrap')``);
``text_overflow`` is what distinguishes Overflow from Truncate (both wrap=0).

NULL is treated as "overflow" (the WPS default) by the renderer.

Revision ID: a1c2e3f4b5d6
Revises: e7cd198245a6
Create Date: 2026-05-31 12:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1c2e3f4b5d6"
down_revision: Union[str, None] = "65dc59d188d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_cell_format"


def upgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.add_column(
            sa.Column("text_overflow", sa.String(length=16), nullable=True)
        )


def downgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.drop_column("text_overflow")

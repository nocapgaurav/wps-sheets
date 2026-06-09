"""cell per-edge border colours

Adds ``border_color_top/right/bottom/left`` to ``sheets_cell_format`` so a single
cell can carry a different colour on each edge (e.g. a coloured outer-frame edge
plus a black inner gridline edge — needed by Format-as-Table styles). NULL on any
edge falls back to ``border_color``, then black, at render time.

Revision ID: f3a4b5c6d7e8
Revises: e1f2a3b4c5d6
Create Date: 2026-06-02 17:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f3a4b5c6d7e8"
down_revision: Union[str, None] = "e1f2a3b4c5d6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_cell_format"
_COLUMNS = (
    "border_color_top",
    "border_color_right",
    "border_color_bottom",
    "border_color_left",
)


def upgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        for name in _COLUMNS:
            batch_op.add_column(sa.Column(name, sa.String(length=16), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        for name in _COLUMNS:
            batch_op.drop_column(name)

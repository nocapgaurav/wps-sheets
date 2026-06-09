"""add default_column_width_px to sheets_sheet

Adds the sheet-wide "Standard Column Width" default. Columns without an
explicit override in ``sheets_column_width`` render at this width. Defaults to
70 (the historical FE ``DEFAULT_COL_WIDTH`` constant) so existing sheets are
visually unchanged until a standard width is applied.

Revision ID: b2c3d4e5f6a8
Revises: a1b2c3d4e5f7
Create Date: 2026-06-03 15:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b2c3d4e5f6a8"
down_revision: Union[str, None] = "a1b2c3d4e5f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_sheet"
_COLUMN = "default_column_width_px"


def upgrade() -> None:
    with op.batch_alter_table(_TABLE) as batch:
        batch.add_column(
            sa.Column(_COLUMN, sa.Integer(), nullable=False, server_default="70")
        )


def downgrade() -> None:
    with op.batch_alter_table(_TABLE) as batch:
        batch.drop_column(_COLUMN)

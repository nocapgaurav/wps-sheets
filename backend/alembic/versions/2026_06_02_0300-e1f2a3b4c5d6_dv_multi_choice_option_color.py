"""Add multi_choice / option_color / option_colors to sheets_data_validation

Backs the WPS Data Validation dialog's "Multi-Choice" and "Option Color"
toggles plus the per-option color list.

Revision ID: e1f2a3b4c5d6
Revises: 4c5da4001243
Create Date: 2026-06-02 03:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e1f2a3b4c5d6"
down_revision: Union[str, None] = "4c5da4001243"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_TABLE = "sheets_data_validation"


def upgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "option_colors_json",
                sa.Text(),
                server_default=sa.text("'[]'"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "multi_choice",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "option_color",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.drop_column("option_color")
        batch_op.drop_column("multi_choice")
        batch_op.drop_column("option_colors_json")

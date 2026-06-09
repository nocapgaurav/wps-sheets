"""add allow_type/operator/formula1/formula2 to data validation

Adds ms_excel-parity validation fields to sheets_data_validation so rules can
express whole-number / decimal / date / time / text-length / custom conditions
in addition to the existing list drop-down. Existing rows backfill to the
list path (allow_type='list'), leaving the working drop-down validation intact.

Revision ID: c3d4e5f6a8b9
Revises: b2c3d4e5f6a8
Create Date: 2026-06-03 21:00:00
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c3d4e5f6a8b9"
down_revision: Union[str, None] = "b2c3d4e5f6a8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "sheets_data_validation",
        sa.Column(
            "allow_type",
            sa.String(length=16),
            nullable=False,
            server_default="list",
        ),
    )
    op.add_column(
        "sheets_data_validation",
        sa.Column(
            "operator",
            sa.String(length=16),
            nullable=False,
            server_default="between",
        ),
    )
    op.add_column(
        "sheets_data_validation",
        sa.Column(
            "formula1",
            sa.Text(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "sheets_data_validation",
        sa.Column(
            "formula2",
            sa.Text(),
            nullable=False,
            server_default="",
        ),
    )


def downgrade() -> None:
    op.drop_column("sheets_data_validation", "formula2")
    op.drop_column("sheets_data_validation", "formula1")
    op.drop_column("sheets_data_validation", "operator")
    op.drop_column("sheets_data_validation", "allow_type")

"""add source_sheet_id to sheets_pivot_table

Revision ID: aed37f618e05
Revises: 7b7dc07b8f95
Create Date: 2026-06-01 16:10:00.740898

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'aed37f618e05'
down_revision: Union[str, None] = "7b7dc07b8f95"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Nullable FK to the sheet holding the pivot's SOURCE data. NULL ⇒ the
    # source lives on the same sheet as the pivot (the common case).
    with op.batch_alter_table("sheets_pivot_table") as batch_op:
        batch_op.add_column(
            sa.Column("source_sheet_id", sa.Integer(), nullable=True)
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_pivot_table") as batch_op:
        batch_op.drop_column("source_sheet_id")


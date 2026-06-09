"""add_hyperlinks

Covers: hyperlinks

Revision ID: d3e4f5a6b7c8
Revises: c2d3e4f5a6b7
Create Date: 2026-05-26 19:00:00.000000

FK creation order
-----------------
  Pre-existing: sheets
  1. hyperlinks — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  hyperlinks
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d3e4f5a6b7c8"
down_revision: Union[str, None] = "c2d3e4f5a6b7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. hyperlinks (FK → sheets) ───────────────────────────────────────────
    op.create_table(
        "sheets_hyperlink",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("col", sa.Integer(), nullable=False),
        sa.Column("url", sa.String(length=2048), nullable=False),
        sa.Column(
            "label",
            sa.String(length=512),
            server_default=sa.text("''"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_hyperlink", schema=None) as batch_op:
        # Single-column index on sheet_id (FK fast-lookup)
        batch_op.create_index("ix_sheets_hyperlink_sheet_id", ["sheet_id"], unique=False)
        # Composite unique index: one hyperlink per cell (sheet_id, row, col)
        batch_op.create_index(
            "ix_sheets_hyperlink_sheet_id_row_col",
            ["sheet_id", "row", "col"],
            unique=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_hyperlink", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_hyperlink_sheet_id_row_col")
        batch_op.drop_index("ix_sheets_hyperlink_sheet_id")
    op.drop_table("sheets_hyperlink")

"""add_checkboxes

Covers: checkboxes

Revision ID: c9d4e5f6a7b8
Revises: b7f3e2a9c841
Create Date: 2026-05-26 12:00:00.000000

FK creation order
-----------------
  Pre-existing: sheets
  1. checkboxes — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  checkboxes
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c9d4e5f6a7b8"
down_revision: Union[str, None] = "5cb2c0865a96"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. checkboxes (FK → sheets) ──────────────────────────────────────────
    op.create_table(
        "sheets_checkbox",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("col", sa.Integer(), nullable=False),
        sa.Column(
            "value",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "style",
            sa.String(length=16),
            server_default=sa.text("'default'"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_checkbox", schema=None) as batch_op:
        # Single-column index on sheet_id (FK fast-lookup)
        batch_op.create_index("ix_sheets_checkbox_sheet_id", ["sheet_id"], unique=False)
        # Composite unique index: one checkbox per cell (sheet_id, row, col)
        batch_op.create_index(
            "ix_sheets_checkbox_sheet_id_row_col",
            ["sheet_id", "row", "col"],
            unique=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_checkbox", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_checkbox_sheet_id_row_col")
        batch_op.drop_index("ix_sheets_checkbox_sheet_id")
    op.drop_table("sheets_checkbox")

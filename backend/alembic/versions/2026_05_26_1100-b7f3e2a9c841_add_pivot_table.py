"""add_pivot_table

Covers: pivot_tables

Revision ID: b7f3e2a9c841
Revises: a1b2c3d4e5f6
Create Date: 2026-05-26 11:00:00.000000

FK creation order
-----------------
  Pre-existing: sheets
  1. pivot_tables — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  pivot_tables
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b7f3e2a9c841"
down_revision: Union[str, None] = "a1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. pivot_tables (FK → sheets) ────────────────────────────────────────
    op.create_table(
        "pivot_tables",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        # Anchor position (1-based)
        sa.Column("anchor_row", sa.Integer(), nullable=False),
        sa.Column("anchor_col", sa.Integer(), nullable=False),
        # Source range in A1 notation
        sa.Column("source_range", sa.String(length=255), nullable=False),
        # JSON array columns — default to empty array literal
        sa.Column(
            "rows_json",
            sa.Text(),
            server_default=sa.text("'[]'"),
            nullable=False,
        ),
        sa.Column(
            "cols_json",
            sa.Text(),
            server_default=sa.text("'[]'"),
            nullable=False,
        ),
        sa.Column(
            "values_json",
            sa.Text(),
            server_default=sa.text("'[]'"),
            nullable=False,
        ),
        sa.Column(
            "filters_json",
            sa.Text(),
            server_default=sa.text("'[]'"),
            nullable=False,
        ),
        # Layout style
        sa.Column(
            "layout",
            sa.String(length=16),
            server_default=sa.text("'compact'"),
            nullable=False,
        ),
        # Grand-total flags
        sa.Column(
            "show_grand_total_rows",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "show_grand_total_cols",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("pivot_tables", schema=None) as batch_op:
        batch_op.create_index("ix_pivot_tables_sheet_id", ["sheet_id"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("pivot_tables", schema=None) as batch_op:
        batch_op.drop_index("ix_pivot_tables_sheet_id")
    op.drop_table("pivot_tables")

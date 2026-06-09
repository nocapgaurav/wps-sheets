"""sheets filter state — persisted AutoFilter range + per-column allowed values

Adds two tables so the active AutoFilter survives page reload / cross-tab sync:

  sheets_filter_range   — 0..1 row per sheet (the AutoFilter region)
  sheets_column_filter  — 0..N rows per sheet (one per filtered column)

Revision ID: d9e0f1a2b3c4
Revises: c7d8e9f0a1b2
Create Date: 2026-06-03 16:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "d9e0f1a2b3c4"
down_revision: Union[str, None] = "c7d8e9f0a1b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "sheets_filter_range",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "sheet_id",
            sa.Integer(),
            sa.ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("start_row", sa.Integer(), nullable=False),
        sa.Column("end_row", sa.Integer(), nullable=False),
        sa.Column("start_col", sa.Integer(), nullable=False),
        sa.Column("end_col", sa.Integer(), nullable=False),
        sa.Column(
            "include_blank_rows",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("sheet_id", name="uq_sheets_filter_range_sheet"),
    )
    op.create_index(
        "ix_sheets_filter_range_sheet_id",
        "sheets_filter_range",
        ["sheet_id"],
    )

    op.create_table(
        "sheets_column_filter",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "sheet_id",
            sa.Integer(),
            sa.ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("col_idx", sa.Integer(), nullable=False),
        # JSON array of strings, stored as TEXT (mirrors the cell rich_runs
        # convention — readable, indexable in Python, no JSON column type used).
        sa.Column("allowed_values_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint(
            "sheet_id", "col_idx", name="uq_sheets_column_filter_sheet_col"
        ),
    )
    op.create_index(
        "ix_sheets_column_filter_sheet_id",
        "sheets_column_filter",
        ["sheet_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_sheets_column_filter_sheet_id", table_name="sheets_column_filter")
    op.drop_table("sheets_column_filter")
    op.drop_index("ix_sheets_filter_range_sheet_id", table_name="sheets_filter_range")
    op.drop_table("sheets_filter_range")

"""Merge heads (charts ∪ pivot display) and add sheets_data_validation

Revision ID: c4f8b2e1a9d3
Revises: e7a2c1d8b3f4, d8a1b4f3e210
Create Date: 2026-05-30 02:00:00.000000

Merges the two alembic heads that resulted from the main-sheets sync into
insert-k:
  - e7a2c1d8b3f4 (sheets_chart)               ← insert-k branch
  - d8a1b4f3e210 (pivot_display_settings)     ← main-sheets branch

…and adds the new `sheets_data_validation` table that backs the cell-level
drop-down list rules (Data ribbon → Data Validation pill).

The table mirrors how `sheets_checkbox` is shaped — one row per validated
cell, addressed by (sheet_id, row, col) with a UNIQUE composite index so
each cell has at most one rule.
"""

from typing import Union

import sqlalchemy as sa
from alembic import op


# revision identifiers, used by Alembic.
revision: str = "c4f8b2e1a9d3"
down_revision: Union[str, None] = "e7cd198245a6"
branch_labels: Union[str, None] = None
depends_on: Union[str, None] = None


def upgrade() -> None:
    op.create_table(
        "sheets_data_validation",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "sheet_id",
            sa.Integer(),
            sa.ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("col", sa.Integer(), nullable=False),
        sa.Column(
            "rule_type",
            sa.String(length=16),
            nullable=False,
            server_default=sa.text("'list'"),
        ),
        sa.Column(
            "options_json",
            sa.Text(),
            nullable=False,
            server_default=sa.text("'[]'"),
        ),
        sa.Column(
            "source",
            sa.String(length=16),
            nullable=False,
            server_default=sa.text("'manual'"),
        ),
        sa.Column(
            "ignore_blank",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("1"),
        ),
        sa.Column(
            "alert_style",
            sa.String(length=16),
            nullable=False,
            server_default=sa.text("'reject'"),
        ),
        sa.Column(
            "alert_title",
            sa.String(length=32),
            nullable=False,
            server_default=sa.text("'Error Message'"),
        ),
        sa.Column(
            "alert_message",
            sa.String(length=225),
            nullable=False,
            server_default=sa.text("'Please enter a value from the Drop-Down List'"),
        ),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
    )

    op.create_index(
        "ix_sheets_data_validation_sheet_id",
        "sheets_data_validation",
        ["sheet_id"],
    )

    op.create_index(
        "ix_sheets_data_validation_sheet_id_row_col",
        "sheets_data_validation",
        ["sheet_id", "row", "col"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_sheets_data_validation_sheet_id_row_col",
        table_name="sheets_data_validation",
    )
    op.drop_index(
        "ix_sheets_data_validation_sheet_id", table_name="sheets_data_validation"
    )
    op.drop_table("sheets_data_validation")

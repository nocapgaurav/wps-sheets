"""add_workbook_sheet_cell_tables

Covers: workbooks, sheets, cell_formats, cells, merged_ranges.

Revision ID: d2706ceadb63
Revises: 2673896ab494
Create Date: 2026-05-25 15:30:00.000000

FK creation order (dependency chain, leaf-last):
  1. cell_formats   — no FKs
  2. workbooks      — no FKs into the new tables
  3. sheets         — FK → workbooks
  4. cells          — FK → sheets, cell_formats
  5. merged_ranges  — FK → sheets

Drop order (reverse):
  merged_ranges → cells → sheets → workbooks → cell_formats
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d2706ceadb63"
down_revision: Union[str, None] = "cbdb8e673252"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. cell_formats (no FKs) ──────────────────────────────────────────
    op.create_table(
        "cell_formats",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("font_family", sa.String(length=128), nullable=True),
        sa.Column("font_size", sa.Integer(), nullable=True),
        sa.Column("bold", sa.Boolean(), server_default=sa.text("0"), nullable=False),
        sa.Column("italic", sa.Boolean(), server_default=sa.text("0"), nullable=False),
        sa.Column(
            "underline", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "strikethrough", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column("text_color", sa.String(length=16), nullable=True),
        sa.Column("fill_color", sa.String(length=16), nullable=True),
        sa.Column("h_align", sa.String(length=16), nullable=True),
        sa.Column("v_align", sa.String(length=16), nullable=True),
        sa.Column("wrap", sa.Boolean(), server_default=sa.text("0"), nullable=False),
        sa.Column("number_format", sa.String(length=32), nullable=True),
        sa.Column("number_format_pattern", sa.String(length=128), nullable=True),
        sa.Column("border_top", sa.String(length=16), nullable=True),
        sa.Column("border_right", sa.String(length=16), nullable=True),
        sa.Column("border_bottom", sa.String(length=16), nullable=True),
        sa.Column("border_left", sa.String(length=16), nullable=True),
        sa.Column("border_color", sa.String(length=16), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )

    # ── 2. workbooks (no FKs into new tables) ─────────────────────────────
    op.create_table(
        "workbooks",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=512), nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column(
            "app_type",
            sa.String(length=8),
            server_default=sa.text("'et'"),
            nullable=False,
        ),
        sa.Column("thumbnail_url", sa.String(length=1024), nullable=True),
        sa.Column(
            "starred", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "is_template", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column("template_category", sa.String(length=128), nullable=True),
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
        sa.Column("last_opened_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("workbooks", schema=None) as batch_op:
        # Single-column index: owner_user_id
        batch_op.create_index(
            "ix_workbooks_owner_user_id", ["owner_user_id"], unique=False
        )
        # Composite index from spec.yaml: [owner_user_id, updated_at]
        batch_op.create_index(
            "ix_workbooks_owner_user_id_updated_at",
            ["owner_user_id", "updated_at"],
            unique=False,
        )
        # Single-column index: starred
        batch_op.create_index("ix_workbooks_starred", ["starred"], unique=False)

    # ── 3. sheets (FK → workbooks) ────────────────────────────────────────
    op.create_table(
        "sheets",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("workbook_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("index", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("tab_color", sa.String(length=16), nullable=True),
        sa.Column(
            "hidden", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "protected", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "view_zoom", sa.Integer(), server_default=sa.text("100"), nullable=False
        ),
        sa.Column(
            "view_grid_lines",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "view_headings",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "freeze_rows", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "freeze_cols", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["workbook_id"],
            ["workbooks.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets", schema=None) as batch_op:
        # workbook_id single-col index (covers FK lookups)
        batch_op.create_index("ix_sheets_workbook_id", ["workbook_id"], unique=False)
        # Composite index from spec.yaml: [workbook_id, index]
        batch_op.create_index(
            "ix_sheets_workbook_id_index", ["workbook_id", "index"], unique=False
        )

    # ── 4. cells (FK → sheets, cell_formats) ──────────────────────────────
    op.create_table(
        "cells",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("col", sa.Integer(), nullable=False),
        sa.Column("value", sa.Text(), nullable=True),
        sa.Column("formula", sa.Text(), nullable=True),
        sa.Column(
            "data_type",
            sa.String(length=16),
            server_default="blank",
            nullable=False,
        ),
        sa.Column("computed_value", sa.Text(), nullable=True),
        sa.Column("format_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["format_id"],
            ["cell_formats.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["sheet_id"],
            ["sheets.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        # UNIQUE composite from spec.yaml: [sheet_id, row, col]
        sa.UniqueConstraint("sheet_id", "row", "col", name="uq_cells_sheet_row_col"),
    )
    with op.batch_alter_table("cells", schema=None) as batch_op:
        # Composite index from spec.yaml (also backs the unique constraint)
        batch_op.create_index(
            "ix_cells_sheet_id_row_col", ["sheet_id", "row", "col"], unique=False
        )

    # ── 5. merged_ranges (FK → sheets) ────────────────────────────────────
    op.create_table(
        "merged_ranges",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("top_row", sa.Integer(), nullable=False),
        sa.Column("left_col", sa.Integer(), nullable=False),
        sa.Column("bottom_row", sa.Integer(), nullable=False),
        sa.Column("right_col", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["sheet_id"],
            ["sheets.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("merged_ranges", schema=None) as batch_op:
        # Single-column index from spec.yaml: [sheet_id]
        batch_op.create_index(
            "ix_merged_ranges_sheet_id", ["sheet_id"], unique=False
        )


def downgrade() -> None:
    # Drop in reverse dependency order
    with op.batch_alter_table("merged_ranges", schema=None) as batch_op:
        batch_op.drop_index("ix_merged_ranges_sheet_id")
    op.drop_table("merged_ranges")

    with op.batch_alter_table("cells", schema=None) as batch_op:
        batch_op.drop_index("ix_cells_sheet_id_row_col")
    op.drop_table("cells")

    with op.batch_alter_table("sheets", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_workbook_id_index")
        batch_op.drop_index("ix_sheets_workbook_id")
    op.drop_table("sheets")

    with op.batch_alter_table("workbooks", schema=None) as batch_op:
        batch_op.drop_index("ix_workbooks_starred")
        batch_op.drop_index("ix_workbooks_owner_user_id_updated_at")
        batch_op.drop_index("ix_workbooks_owner_user_id")
    op.drop_table("workbooks")

    op.drop_table("cell_formats")

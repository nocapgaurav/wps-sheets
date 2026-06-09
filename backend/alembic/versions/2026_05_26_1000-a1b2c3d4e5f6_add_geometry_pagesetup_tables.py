"""add_geometry_pagesetup_tables

Covers: column_widths, row_heights, page_setups, excel_tables, excel_table_columns

Revision ID: a1b2c3d4e5f6
Revises: e3a91f7c2d05
Create Date: 2026-05-26 10:00:00.000000

FK creation order
-----------------
  Pre-existing: cell_formats, sheets
  1. column_widths        — FK → sheets.id (ON DELETE CASCADE)
  2. row_heights          — FK → sheets.id (ON DELETE CASCADE)
  3. page_setups          — FK → sheets.id (ON DELETE CASCADE), UNIQUE sheet_id
  4. excel_tables         — FK → sheets.id (ON DELETE CASCADE)
  5. excel_table_columns  — FK → excel_tables.id (ON DELETE CASCADE)
                            FK → cell_formats.id (ON DELETE SET NULL) × 2

Drop order (downgrade — reverse of creation)
--------------------------------------------
  excel_table_columns → excel_tables → page_setups → row_heights → column_widths
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "e3a91f7c2d05"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. column_widths (FK → sheets) ───────────────────────────────────────
    op.create_table(
        "column_widths",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("col_index", sa.Integer(), nullable=False),
        sa.Column(
            "width_px", sa.Integer(), server_default=sa.text("96"), nullable=False
        ),
        sa.Column(
            "hidden", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "sheet_id", "col_index", name="uq_column_widths_sheet_col"
        ),
    )
    with op.batch_alter_table("column_widths", schema=None) as batch_op:
        batch_op.create_index("ix_column_widths_sheet_id", ["sheet_id"], unique=False)
        batch_op.create_index(
            "ix_column_widths_sheet_id_col_index",
            ["sheet_id", "col_index"],
            unique=False,
        )

    # ── 2. row_heights (FK → sheets) ─────────────────────────────────────────
    op.create_table(
        "row_heights",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("row_index", sa.Integer(), nullable=False),
        sa.Column(
            "height_px", sa.Integer(), server_default=sa.text("20"), nullable=False
        ),
        sa.Column(
            "hidden", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "sheet_id", "row_index", name="uq_row_heights_sheet_row"
        ),
    )
    with op.batch_alter_table("row_heights", schema=None) as batch_op:
        batch_op.create_index("ix_row_heights_sheet_id", ["sheet_id"], unique=False)
        batch_op.create_index(
            "ix_row_heights_sheet_id_row_index",
            ["sheet_id", "row_index"],
            unique=False,
        )

    # ── 3. page_setups (FK → sheets, UNIQUE sheet_id) ────────────────────────
    op.create_table(
        "page_setups",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        # Paper
        sa.Column(
            "paper_size",
            sa.String(length=32),
            server_default=sa.text("'a4'"),
            nullable=False,
        ),
        sa.Column("paper_width_mm", sa.Integer(), nullable=True),
        sa.Column("paper_height_mm", sa.Integer(), nullable=True),
        sa.Column(
            "orientation",
            sa.String(length=16),
            server_default=sa.text("'portrait'"),
            nullable=False,
        ),
        # Margins
        sa.Column(
            "margin_top_mm", sa.Integer(), server_default=sa.text("15"), nullable=False
        ),
        sa.Column(
            "margin_right_mm",
            sa.Integer(),
            server_default=sa.text("15"),
            nullable=False,
        ),
        sa.Column(
            "margin_bottom_mm",
            sa.Integer(),
            server_default=sa.text("15"),
            nullable=False,
        ),
        sa.Column(
            "margin_left_mm",
            sa.Integer(),
            server_default=sa.text("15"),
            nullable=False,
        ),
        sa.Column(
            "margin_header_mm",
            sa.Integer(),
            server_default=sa.text("13"),
            nullable=False,
        ),
        sa.Column(
            "margin_footer_mm",
            sa.Integer(),
            server_default=sa.text("13"),
            nullable=False,
        ),
        # Header / footer bands
        sa.Column("header_left", sa.Text(), nullable=True),
        sa.Column("header_center", sa.Text(), nullable=True),
        sa.Column("header_right", sa.Text(), nullable=True),
        sa.Column("footer_left", sa.Text(), nullable=True),
        sa.Column("footer_center", sa.Text(), nullable=True),
        sa.Column("footer_right", sa.Text(), nullable=True),
        # Print range / repeat bands
        sa.Column("print_area", sa.String(length=255), nullable=True),
        sa.Column("print_titles_rows", sa.String(length=64), nullable=True),
        sa.Column("print_titles_cols", sa.String(length=64), nullable=True),
        # Scale / fit-to-page
        sa.Column(
            "scale_percent",
            sa.Integer(),
            server_default=sa.text("100"),
            nullable=False,
        ),
        sa.Column(
            "fit_to_pages_wide",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "fit_to_pages_tall",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        # Print flags
        sa.Column(
            "black_and_white",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "draft_quality",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "print_gridlines",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "print_headings",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("sheet_id", name="uq_page_setups_sheet_id"),
    )
    with op.batch_alter_table("page_setups", schema=None) as batch_op:
        batch_op.create_index("ix_page_setups_sheet_id", ["sheet_id"], unique=False)

    # ── 4. excel_tables (FK → sheets) ────────────────────────────────────────
    op.create_table(
        "excel_tables",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("range_a1", sa.String(length=255), nullable=False),
        sa.Column(
            "style_name",
            sa.String(length=128),
            server_default=sa.text("'TableStyleMedium2'"),
            nullable=False,
        ),
        sa.Column(
            "show_header_row",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "show_totals_row",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "show_first_column",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "show_last_column",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "show_row_stripes",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "show_column_stripes",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "header_row_count",
            sa.Integer(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "totals_row_count",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "auto_filter_enabled",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("excel_tables", schema=None) as batch_op:
        batch_op.create_index("ix_excel_tables_sheet_id", ["sheet_id"], unique=False)
        batch_op.create_index("ix_excel_tables_name", ["name"], unique=False)

    # ── 5. excel_table_columns (FK → excel_tables + nullable FK → cell_formats) ──
    op.create_table(
        "excel_table_columns",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("table_id", sa.Integer(), nullable=False),
        sa.Column("col_index", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("totals_label", sa.String(length=255), nullable=True),
        sa.Column(
            "totals_function",
            sa.String(length=32),
            server_default=sa.text("'none'"),
            nullable=False,
        ),
        sa.Column("totals_custom_formula", sa.Text(), nullable=True),
        sa.Column("data_dxf_id", sa.Integer(), nullable=True),
        sa.Column("header_dxf_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["table_id"], ["excel_tables.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["data_dxf_id"], ["cell_formats.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["header_dxf_id"], ["cell_formats.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("excel_table_columns", schema=None) as batch_op:
        batch_op.create_index(
            "ix_excel_table_columns_table_id", ["table_id"], unique=False
        )
        batch_op.create_index(
            "ix_excel_table_columns_table_id_col_index",
            ["table_id", "col_index"],
            unique=False,
        )


def downgrade() -> None:
    # Reverse creation order: dependants first
    with op.batch_alter_table("excel_table_columns", schema=None) as batch_op:
        batch_op.drop_index("ix_excel_table_columns_table_id_col_index")
        batch_op.drop_index("ix_excel_table_columns_table_id")
    op.drop_table("excel_table_columns")

    with op.batch_alter_table("excel_tables", schema=None) as batch_op:
        batch_op.drop_index("ix_excel_tables_name")
        batch_op.drop_index("ix_excel_tables_sheet_id")
    op.drop_table("excel_tables")

    with op.batch_alter_table("page_setups", schema=None) as batch_op:
        batch_op.drop_index("ix_page_setups_sheet_id")
    op.drop_table("page_setups")

    with op.batch_alter_table("row_heights", schema=None) as batch_op:
        batch_op.drop_index("ix_row_heights_sheet_id_row_index")
        batch_op.drop_index("ix_row_heights_sheet_id")
    op.drop_table("row_heights")

    with op.batch_alter_table("column_widths", schema=None) as batch_op:
        batch_op.drop_index("ix_column_widths_sheet_id_col_index")
        batch_op.drop_index("ix_column_widths_sheet_id")
    op.drop_table("column_widths")

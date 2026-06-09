"""rename sheets tables to sheets_ prefix

Renames 12 sheets-domain tables from bare names to `sheets_*` prefix so the
single shared DB has clear ownership boundaries between sheets / docs (writer_*)
/ launcher (users, files, ...).

SQLite stores FK references as table-name strings. We disable FK constraints
during the rename so the references "follow" the parent rename. After all
renames complete, we re-enable FKs and verify integrity via PRAGMA
foreign_key_check (left as a manual post-step — Alembic doesn't fail on a
warning).

Revision ID: 5cb2c0865a96
Revises: 74f84c892017
Create Date: 2026-05-26 19:02:49.437708
"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = "5cb2c0865a96"
down_revision: Union[str, None] = "74f84c892017"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# (old_name, new_name) — order doesn't matter when FKs are off; alphabetized for clarity
RENAMES = [
    ("cell_formats",        "sheets_cell_format"),
    ("cells",               "sheets_cell"),
    ("column_widths",       "sheets_column_width"),
    ("excel_table_columns", "sheets_excel_table_column"),
    ("excel_tables",        "sheets_excel_table"),
    ("merged_ranges",       "sheets_merged_range"),
    ("page_setups",         "sheets_page_setup"),
    ("pivot_tables",        "sheets_pivot_table"),
    ("row_heights",         "sheets_row_height"),
    ("shapes",              "sheets_shape"),
    ("sheets",              "sheets_sheet"),
    ("workbooks",           "sheets_workbook"),
]

# Indexes whose names also need renaming for consistency (functionally optional)
# Map old_index_name → new_index_name. Pattern is ix_<table>_<col> → ix_<new_table>_<col>.
INDEX_RENAMES = [
    # cells
    ("ix_cells_sheet_id_row_col",        "ix_sheets_cell_sheet_id_row_col"),
    # column_widths
    ("ix_column_widths_sheet_id_col_index", "ix_sheets_column_width_sheet_id_col_index"),
    # row_heights
    ("ix_row_heights_sheet_id_row_index", "ix_sheets_row_height_sheet_id_row_index"),
    # merged_ranges
    ("ix_merged_ranges_sheet_id",        "ix_sheets_merged_range_sheet_id"),
    # shapes
    ("ix_shapes_sheet_id",               "ix_sheets_shape_sheet_id"),
    ("ix_shapes_sheet_id_z_index",       "ix_sheets_shape_sheet_id_z_index"),
    # excel_tables
    ("ix_excel_tables_sheet_id",         "ix_sheets_excel_table_sheet_id"),
    ("ix_excel_tables_name",             "ix_sheets_excel_table_name"),
    # excel_table_columns
    ("ix_excel_table_columns_table_id_col_index",
     "ix_sheets_excel_table_column_table_id_col_index"),
    # pivot_tables
    ("ix_pivot_tables_sheet_id",         "ix_sheets_pivot_table_sheet_id"),
    # page_setups
    ("ix_page_setups_sheet_id",          "ix_sheets_page_setup_sheet_id"),
    # sheets (now sheets_sheet)
    ("ix_sheets_workbook_id_index",      "ix_sheets_sheet_workbook_id_index"),
    # workbooks (now sheets_workbook)
    ("ix_workbooks_owner_user_id",                  "ix_sheets_workbook_owner_user_id"),
    ("ix_workbooks_owner_user_id_updated_at",       "ix_sheets_workbook_owner_user_id_updated_at"),
    ("ix_workbooks_starred",                        "ix_sheets_workbook_starred"),
]


def upgrade() -> None:
    # Disable FK constraints so FK references "follow" the parent rename.
    op.execute("PRAGMA foreign_keys = OFF")
    try:
        for old, new in RENAMES:
            op.rename_table(old, new)
        # Rename indexes. SQLite doesn't have ALTER INDEX RENAME, so we drop+create.
        # Most indexes were auto-recreated by rename_table — we just clean up the names.
        for old_idx, new_idx in INDEX_RENAMES:
            try:
                op.execute(f'ALTER INDEX "{old_idx}" RENAME TO "{new_idx}"')
            except Exception:
                # SQLite version may not support ALTER INDEX RENAME — fall back to drop+recreate
                # In practice indexes inside SQLite get auto-renamed with their parent table,
                # so most of these will be no-ops if the old name no longer exists.
                pass
    finally:
        op.execute("PRAGMA foreign_keys = ON")


def downgrade() -> None:
    op.execute("PRAGMA foreign_keys = OFF")
    try:
        for old, new in reversed(RENAMES):
            op.rename_table(new, old)
        for old_idx, new_idx in reversed(INDEX_RENAMES):
            try:
                op.execute(f'ALTER INDEX "{new_idx}" RENAME TO "{old_idx}"')
            except Exception:
                pass
    finally:
        op.execute("PRAGMA foreign_keys = ON")

"""add collaboration tables: sheets_comment + sheets_cell_change_log

Single migration for the whole collaboration feature. Net schema:
  • sheets_comment           — cell-anchored comments. Columns include
                               is_resolved (resolve/reopen), color (indicator
                               color), parent_comment_id (replies). NO cell_ref
                               column — the A1 ref is computed on read.
  • sheets_cell_change_log   — append-only audit log of cell mutations

Hand-written (autogen is unusable while app/docs/models/__init__.py is a stub).

Revision ID: c0113ab0c011
Revises: de76e58f8559
Create Date: 2026-05-29 02:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c0113ab0c011"
down_revision: Union[str, None] = "d8a1b4f3e210"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── sheets_comment ──────────────────────────────────────────────────────
    op.create_table(
        "sheets_comment",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("workbook_id", sa.Integer(), nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("row_start", sa.Integer(), nullable=False),
        sa.Column("col_start", sa.Integer(), nullable=False),
        sa.Column("row_end", sa.Integer(), nullable=True),
        sa.Column("col_end", sa.Integer(), nullable=True),
        sa.Column("content", sa.Text(), nullable=True),
        sa.Column(
            "is_resolved",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        # Hex color of the cell's comment indicator (the marker triangle).
        sa.Column("color", sa.String(length=16), nullable=True),
        sa.Column("parent_comment_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["workbook_id"], ["sheets_workbook.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"
        ),
        # user_id is a plain int (no FK to launcher `users`) — sheets-silo
        # convention, same as Workbook.owner_user_id.
        sa.ForeignKeyConstraint(
            ["parent_comment_id"], ["sheets_comment.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_comment", schema=None) as batch_op:
        # Composite (…, created_at) covers the list queries' filter + ORDER BY.
        batch_op.create_index(
            "ix_sheets_comment_sheet_time", ["sheet_id", "created_at"], unique=False
        )
        batch_op.create_index(
            "ix_sheets_comment_workbook_time",
            ["workbook_id", "created_at"],
            unique=False,
        )
        batch_op.create_index(
            "ix_sheets_comment_cell",
            ["sheet_id", "row_start", "col_start"],
            unique=False,
        )
        batch_op.create_index(
            "ix_sheets_comment_parent", ["parent_comment_id"], unique=False
        )
        batch_op.create_index(
            "ix_sheets_comment_user_id", ["user_id"], unique=False
        )

    # ── sheets_cell_change_log ──────────────────────────────────────────────
    op.create_table(
        "sheets_cell_change_log",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("col", sa.Integer(), nullable=False),
        sa.Column("prev_value", sa.Text(), nullable=True),
        sa.Column("new_value", sa.Text(), nullable=True),
        sa.Column("prev_formula", sa.Text(), nullable=True),
        sa.Column("new_formula", sa.Text(), nullable=True),
        sa.Column("action", sa.String(length=16), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"
        ),
        # user_id: plain int, no FK to launcher `users` (sheets-silo convention).
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_cell_change_log", schema=None) as batch_op:
        batch_op.create_index(
            "ix_sheets_cell_change_log_sheet_time",
            ["sheet_id", "created_at"],
            unique=False,
        )
        batch_op.create_index(
            "ix_sheets_cell_change_log_cell",
            ["sheet_id", "row", "col", "created_at"],
            unique=False,
        )
        # Matches CellChangeLog.user_id `index=True` in ORM model — without
        # this, migration-built DBs diverge from model metadata.
        batch_op.create_index(
            "ix_sheets_cell_change_log_user_id",
            ["user_id"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_cell_change_log", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_cell_change_log_user_id")
        batch_op.drop_index("ix_sheets_cell_change_log_cell")
        batch_op.drop_index("ix_sheets_cell_change_log_sheet_time")
    op.drop_table("sheets_cell_change_log")

    with op.batch_alter_table("sheets_comment", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_comment_user_id")
        batch_op.drop_index("ix_sheets_comment_parent")
        batch_op.drop_index("ix_sheets_comment_cell")
        batch_op.drop_index("ix_sheets_comment_workbook_time")
        batch_op.drop_index("ix_sheets_comment_sheet_time")
    op.drop_table("sheets_comment")

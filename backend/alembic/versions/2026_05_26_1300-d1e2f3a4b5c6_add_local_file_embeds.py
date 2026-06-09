"""add_local_file_embeds

Covers: local_file_embeds

Revision ID: d1e2f3a4b5c6
Revises: c9d4e5f6a7b8
Create Date: 2026-05-26 13:00:00.000000

FK creation order
-----------------
  Pre-existing: sheets
  1. local_file_embeds — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  local_file_embeds
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d1e2f3a4b5c6"
down_revision: Union[str, None] = "c9d4e5f6a7b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. local_file_embeds (FK → sheets) ───────────────────────────────────
    op.create_table(
        "sheets_local_file_embed",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("anchor_row", sa.Integer(), nullable=False),
        sa.Column("anchor_col", sa.Integer(), nullable=False),
        sa.Column("file_name", sa.String(length=512), nullable=False),
        sa.Column("file_url", sa.String(length=2048), nullable=False),
        sa.Column(
            "file_size",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "mime_type",
            sa.String(length=128),
            server_default=sa.text("''"),
            nullable=False,
        ),
        sa.Column(
            "icon_url",
            sa.String(length=2048),
            server_default=sa.text("''"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_local_file_embed", schema=None) as batch_op:
        # Single-column index on sheet_id (FK fast-lookup)
        batch_op.create_index(
            "ix_sheets_local_file_embed_sheet_id", ["sheet_id"], unique=False
        )
        # Composite index from spec.yaml: [sheet_id, anchor_row, anchor_col]
        batch_op.create_index(
            "ix_sheets_local_file_embed_sheet_id_anchor_row_anchor_col",
            ["sheet_id", "anchor_row", "anchor_col"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_local_file_embed", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_local_file_embed_sheet_id_anchor_row_anchor_col")
        batch_op.drop_index("ix_sheets_local_file_embed_sheet_id")
    op.drop_table("sheets_local_file_embed")

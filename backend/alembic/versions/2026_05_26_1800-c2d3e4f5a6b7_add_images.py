"""add_images

Covers: images

Revision ID: c2d3e4f5a6b7
Revises: b1c2d3e4f5a6
Create Date: 2026-05-26 18:00:00.000000

FK creation order
-----------------
  Pre-existing: sheets
  1. images — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  images
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c2d3e4f5a6b7"
down_revision: Union[str, None] = "b1c2d3e4f5a6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. images (FK → sheets) ───────────────────────────────────────────────
    op.create_table(
        "sheets_image",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        sa.Column("anchor_row", sa.Integer(), nullable=False),
        sa.Column("anchor_col", sa.Integer(), nullable=False),
        sa.Column("width_px", sa.Integer(), nullable=False),
        sa.Column("height_px", sa.Integer(), nullable=False),
        sa.Column("src_url", sa.String(length=2048), nullable=False),
        sa.Column(
            "alt_text",
            sa.String(length=512),
            server_default=sa.text("''"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["sheet_id"], ["sheets_sheet.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_image", schema=None) as batch_op:
        # Single-column index on sheet_id (FK fast-lookup)
        batch_op.create_index("ix_sheets_image_sheet_id", ["sheet_id"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("sheets_image", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_image_sheet_id")
    op.drop_table("sheets_image")

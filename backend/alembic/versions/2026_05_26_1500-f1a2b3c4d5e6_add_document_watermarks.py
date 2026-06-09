"""add_document_watermarks

Covers: document_watermarks

Revision ID: f1a2b3c4d5e6
Revises: e5f6a7b8c9d0
Create Date: 2026-05-26 15:00:00.000000

Table creation order
--------------------
  Pre-existing: workbooks (FK target)
  1. document_watermarks — workbook_id FK → workbooks.id

Drop order (downgrade — reverse of creation)
--------------------------------------------
  document_watermarks
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f1a2b3c4d5e6"
down_revision: Union[str, None] = "e5f6a7b8c9d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. document_watermarks ────────────────────────────────────────────────
    op.create_table(
        "sheets_document_watermark",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        # FK → workbooks.id; CASCADE so watermark is removed with its workbook
        sa.Column("workbook_id", sa.Integer(), nullable=False),
        # kind: 'text' | 'image'
        sa.Column(
            "kind",
            sa.String(length=16),
            server_default=sa.text("'text'"),
            nullable=False,
        ),
        # Text-kind fields (nullable for image-kind)
        sa.Column("text", sa.String(length=512), nullable=True),
        sa.Column("font_family", sa.String(length=128), nullable=True),
        sa.Column("font_size", sa.Integer(), nullable=True),
        sa.Column("font_color", sa.String(length=32), nullable=True),
        sa.Column("font_bold", sa.Boolean(), nullable=True),
        sa.Column("font_italic", sa.Boolean(), nullable=True),
        # Shared layout fields
        sa.Column(
            "opacity",
            sa.Integer(),
            server_default=sa.text("100"),
            nullable=False,
        ),
        sa.Column(
            "rotation_deg",
            sa.Integer(),
            server_default=sa.text("45"),
            nullable=False,
        ),
        sa.Column(
            "layout",
            sa.String(length=64),
            server_default=sa.text("'diagonal'"),
            nullable=False,
        ),
        # Image-kind fields (nullable for text-kind)
        sa.Column("image_url", sa.String(length=1024), nullable=True),
        sa.Column("image_scale_percent", sa.Integer(), nullable=True),
        # Timestamps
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
        # Constraints
        sa.ForeignKeyConstraint(
            ["workbook_id"],
            ["sheets_workbook.id"],
            name="fk_document_watermarks_workbook_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        # One watermark per workbook (1-to-1 semantic)
        sa.UniqueConstraint(
            "workbook_id", name="uq_document_watermarks_workbook_id"
        ),
    )

    with op.batch_alter_table("sheets_document_watermark", schema=None) as batch_op:
        # Named index on workbook_id per spec.yaml indexes: [workbook_id]
        # The UniqueConstraint already enforces uniqueness; the explicit index
        # ensures the name is stable and visible to EXPLAIN.
        batch_op.create_index(
            "ix_sheets_document_watermark_workbook_id",
            ["workbook_id"],
            unique=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_document_watermark", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_document_watermark_workbook_id")
    op.drop_table("sheets_document_watermark")

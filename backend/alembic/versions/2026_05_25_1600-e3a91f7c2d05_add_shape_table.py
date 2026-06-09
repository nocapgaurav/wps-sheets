"""add_shape_table

Covers: shapes

Revision ID: e3a91f7c2d05
Revises: d2706ceadb63
Create Date: 2026-05-25 16:00:00.000000

FK creation order:
  1. shapes — FK → sheets.id (ON DELETE CASCADE)

Drop order (downgrade):
  shapes
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e3a91f7c2d05"
down_revision: Union[str, None] = "d2706ceadb63"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── shapes (FK → sheets) ──────────────────────────────────────────────
    op.create_table(
        "shapes",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("sheet_id", sa.Integer(), nullable=False),
        # Anchor + offset
        sa.Column("anchor_row", sa.Integer(), nullable=False),
        sa.Column("anchor_col", sa.Integer(), nullable=False),
        sa.Column(
            "offset_x_px", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "offset_y_px", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        # Dimensions
        sa.Column("width_px", sa.Integer(), nullable=False),
        sa.Column("height_px", sa.Integer(), nullable=False),
        # Kind + freeform path
        sa.Column("kind", sa.String(length=64), nullable=False),
        sa.Column("path_json", sa.Text(), nullable=True),
        # Fill
        sa.Column("fill_color", sa.String(length=16), nullable=True),
        sa.Column(
            "fill_opacity",
            sa.Integer(),
            server_default=sa.text("100"),
            nullable=False,
        ),
        # Stroke
        sa.Column("stroke_color", sa.String(length=16), nullable=False),
        sa.Column("stroke_width_px", sa.Integer(), nullable=False),
        sa.Column(
            "stroke_style",
            sa.String(length=16),
            server_default=sa.text("'solid'"),
            nullable=False,
        ),
        # Transform
        sa.Column(
            "rotation_deg",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "z_index", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        # In-shape text
        sa.Column("text", sa.Text(), nullable=True),
        sa.Column("text_color", sa.String(length=16), nullable=True),
        sa.Column("font_family", sa.String(length=128), nullable=True),
        sa.Column("font_size", sa.Integer(), nullable=True),
        sa.Column(
            "font_bold", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "font_italic", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column("text_align", sa.String(length=16), nullable=True),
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
        # FK + PK constraints
        sa.ForeignKeyConstraint(
            ["sheet_id"],
            ["sheets.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("shapes", schema=None) as batch_op:
        # Single-column index on sheet_id (covers FK lookups)
        batch_op.create_index("ix_shapes_sheet_id", ["sheet_id"], unique=False)
        # Composite index from spec.yaml: [sheet_id, z_index]
        batch_op.create_index(
            "ix_shapes_sheet_id_z_index",
            ["sheet_id", "z_index"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("shapes", schema=None) as batch_op:
        batch_op.drop_index("ix_shapes_sheet_id_z_index")
        batch_op.drop_index("ix_shapes_sheet_id")
    op.drop_table("shapes")

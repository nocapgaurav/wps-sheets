"""add_dashboards

Covers: dashboards

Revision ID: a8b9c0d1e2f3
Revises: f1a2b3c4d5e6
Create Date: 2026-05-26 16:00:00.000000

Table creation order
--------------------
  Pre-existing: workbooks (FK target)
  1. dashboards — workbook_id FK → workbooks.id (CASCADE)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  dashboards

Notes
-----
- Multiple dashboards per workbook are permitted; NO UniqueConstraint on
  workbook_id (this is NOT a 1-to-1 relation like document_watermarks).
- layout is TEXT (JSON-as-string), default '{}'.
- theme is String(16), default 'light'.
- created_by_user_id is a plain Integer cross-silo ref; no DB-level FK
  constraint into users.
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a8b9c0d1e2f3"
down_revision: Union[str, None] = "f1a2b3c4d5e6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. dashboards ─────────────────────────────────────────────────────────
    op.create_table(
        "sheets_dashboard",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        # FK → workbooks.id; CASCADE removes dashboards when workbook is deleted
        sa.Column("workbook_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=512), nullable=False),
        # JSON-as-string layout descriptor; default empty JSON object
        sa.Column(
            "layout",
            sa.Text(),
            server_default=sa.text("'{}'"),
            nullable=False,
        ),
        # Enum-ish theme: 'light' | 'dark' | 'auto'
        sa.Column(
            "theme",
            sa.String(length=16),
            server_default=sa.text("'light'"),
            nullable=False,
        ),
        sa.Column(
            "width_px",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "height_px",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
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
        # Cross-silo user FK — plain integer, no DB-level FK constraint
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        # Constraints
        sa.ForeignKeyConstraint(
            ["workbook_id"],
            ["sheets_workbook.id"],
            name="fk_dashboards_workbook_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("sheets_dashboard", schema=None) as batch_op:
        # Named non-unique index on workbook_id per spec.yaml indexes: [workbook_id]
        # Multiple dashboards per workbook are valid — no uniqueness here.
        batch_op.create_index(
            "ix_sheets_dashboard_workbook_id",
            ["workbook_id"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_dashboard", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_dashboard_workbook_id")
    op.drop_table("sheets_dashboard")

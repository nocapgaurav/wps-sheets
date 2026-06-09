"""add_dashboard_charts

Covers: dashboard_charts

Revision ID: b1c2d3e4f5a6
Revises: a8b9c0d1e2f3
Create Date: 2026-05-26 17:00:00.000000

Table creation order
--------------------
  Pre-existing: sheets_dashboard (FK target for dashboard_id)
  1. sheets_dashboard_chart

Drop order (downgrade — reverse of creation)
--------------------------------------------
  sheets_dashboard_chart

Notes
-----
- dashboard_id FK uses CASCADE so removing a Dashboard auto-removes all its
  chart slots.
- chart_id is a plain Integer (no FK) — there is no standalone chart table
  in this silo; see app/sheets/models/dashboard_chart.py.
- chart_id is nullable to represent the "add chart" placeholder state
  documented in spec.yaml.
- Composite index ix_dashboard_charts_dashboard_id_slot_index on
  (dashboard_id, slot_index) is NOT unique; business logic should prevent
  duplicate slot_index values per dashboard, but we do not over-constrain at
  the DB level.
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b1c2d3e4f5a6"
down_revision: Union[str, None] = "a8b9c0d1e2f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. dashboard_charts ───────────────────────────────────────────────────
    op.create_table(
        "sheets_dashboard_chart",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        # FK → sheets_dashboard.id; CASCADE removes slots when dashboard is deleted
        sa.Column("dashboard_id", sa.Integer(), nullable=False),
        # Plain int reference (no FK) — no standalone chart table in this silo.
        # Nullable — empty slots have no chart yet.
        sa.Column("chart_id", sa.Integer(), nullable=True),
        # Ordering index within the dashboard canvas
        sa.Column("slot_index", sa.Integer(), nullable=False, server_default=sa.text("0")),
        # Pixel geometry
        sa.Column("x_px", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("y_px", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("width_px", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("height_px", sa.Integer(), nullable=False, server_default=sa.text("0")),
        # Constraints
        sa.ForeignKeyConstraint(
            ["dashboard_id"],
            ["sheets_dashboard.id"],
            name="fk_dashboard_charts_dashboard_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("sheets_dashboard_chart", schema=None) as batch_op:
        # Composite non-unique index per spec.yaml: [dashboard_id, slot_index]
        batch_op.create_index(
            "ix_sheets_dashboard_chart_dashboard_id_slot_index",
            ["dashboard_id", "slot_index"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_dashboard_chart", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_dashboard_chart_dashboard_id_slot_index")
    op.drop_table("sheets_dashboard_chart")

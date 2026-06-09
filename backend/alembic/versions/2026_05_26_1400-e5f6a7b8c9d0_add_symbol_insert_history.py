"""add_symbol_insert_history

Covers: symbol_insert_history

Revision ID: e5f6a7b8c9d0
Revises: d1e2f3a4b5c6
Create Date: 2026-05-26 14:00:00.000000

Table creation order
--------------------
  Pre-existing: (none — this table is user-scoped, no FK into sheets silo)
  1. symbol_insert_history — plain user_id integer (cross-silo, no DB-level FK constraint)

Drop order (downgrade — reverse of creation)
--------------------------------------------
  symbol_insert_history
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e5f6a7b8c9d0"
down_revision: Union[str, None] = "d1e2f3a4b5c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. symbol_insert_history (user-scoped, no sheet FK) ──────────────────
    op.create_table(
        "sheets_symbol_insert_history",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        # Cross-silo user FK — plain integer, no DB-level FK constraint
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("codepoint", sa.String(length=32), nullable=False),
        sa.Column(
            "font_family",
            sa.String(length=128),
            server_default=sa.text("''"),
            nullable=False,
        ),
        sa.Column(
            "used_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "use_count",
            sa.Integer(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("sheets_symbol_insert_history", schema=None) as batch_op:
        # Composite index 1 from spec.yaml: [user_id, used_at]
        # Powers ORDER BY used_at DESC queries for the "Recently used" row
        batch_op.create_index(
            "ix_sheets_symbol_insert_history_user_id_used_at",
            ["user_id", "used_at"],
            unique=False,
        )
        # Composite index 2 from spec.yaml: [user_id, codepoint]
        # Powers upsert lookup to find an existing row and bump use_count.
        # Must be unique — the upsert in symbol_insert_history_service depends
        # on (user_id, codepoint) being a unique key.
        batch_op.create_index(
            "ix_sheets_symbol_insert_history_user_id_codepoint",
            ["user_id", "codepoint"],
            unique=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("sheets_symbol_insert_history", schema=None) as batch_op:
        batch_op.drop_index("ix_sheets_symbol_insert_history_user_id_codepoint")
        batch_op.drop_index("ix_sheets_symbol_insert_history_user_id_used_at")
    op.drop_table("sheets_symbol_insert_history")

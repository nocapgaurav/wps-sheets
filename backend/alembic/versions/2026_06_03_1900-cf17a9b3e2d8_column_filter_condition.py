"""sheets column filter — add condition_json for "By Condition" filters

Adds a nullable ``condition_json`` TEXT column to ``sheets_column_filter`` so a
column can persist a re-evaluatable condition (operator + value(s) + And/Or
joiner + optional second condition) instead of a frozen value snapshot — rl_excel
parity. NULL means the column uses the plain "By Item" allowed-values filter.

Revision ID: cf17a9b3e2d8
Revises: d9e0f1a2b3c4
Create Date: 2026-06-03 19:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "cf17a9b3e2d8"
down_revision: Union[str, None] = "d9e0f1a2b3c4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "sheets_column_filter",
        sa.Column("condition_json", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("sheets_column_filter", "condition_json")

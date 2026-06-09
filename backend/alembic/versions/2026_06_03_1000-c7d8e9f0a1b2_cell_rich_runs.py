"""cell rich-text runs

Adds ``rich_runs`` (JSON array, stored as TEXT) to ``sheets_cell`` so a cell can
carry per-segment text styling — e.g. a different font applied only to the
letters typed after a change. NULL for plain single-style cells (the common
path); the plain ``value`` always mirrors the concatenated run text.

Revision ID: c7d8e9f0a1b2
Revises: a1b2c3d4e5f7
Create Date: 2026-06-03 10:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c7d8e9f0a1b2"
down_revision: Union[str, None] = "a1b2c3d4e5f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_cell"


def upgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.add_column(sa.Column("rich_runs", sa.Text(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.drop_column("rich_runs")

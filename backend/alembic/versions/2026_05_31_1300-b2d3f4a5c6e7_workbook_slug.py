"""workbook public slug

Adds ``slug`` to ``sheets_workbook`` — a short base62 token used in the URL
(/sheets/<slug>) instead of the sequential numeric id. Existing rows are
backfilled with unique slugs before the unique index is created. The numeric
id still resolves in the GET endpoint for backward compatibility.

Revision ID: b2d3f4a5c6e7
Revises: a1c2e3f4b5d6
Create Date: 2026-05-31 13:00:00.000000
"""

from __future__ import annotations

import secrets
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b2d3f4a5c6e7"
down_revision: Union[str, None] = "a1c2e3f4b5d6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLE = "sheets_workbook"
_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
_LEN = 11


def _gen(existing: set[str]) -> str:
    while True:
        s = "".join(secrets.choice(_ALPHABET) for _ in range(_LEN))
        if s not in existing:
            existing.add(s)
            return s


def upgrade() -> None:
    op.add_column(_TABLE, sa.Column("slug", sa.String(length=16), nullable=True))

    # Backfill unique slugs for existing rows.
    bind = op.get_bind()
    rows = bind.execute(sa.text(f"SELECT id FROM {_TABLE}")).fetchall()
    used: set[str] = set()
    for (row_id,) in rows:
        bind.execute(
            sa.text(f"UPDATE {_TABLE} SET slug = :slug WHERE id = :id"),
            {"slug": _gen(used), "id": row_id},
        )

    op.create_index(
        "ix_sheets_workbook_slug", _TABLE, ["slug"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_sheets_workbook_slug", table_name=_TABLE)
    op.drop_column(_TABLE, "slug")

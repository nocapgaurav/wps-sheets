"""ORM model for SymbolInsertHistory — per-user recently-used symbols cache.

Storage shape
-------------
- user_id     : Integer — cross-silo FK to users.id; stored as plain int with no
                relationship object (same convention as LocalFileEmbed.created_by_user_id).
- codepoint   : String — the Unicode codepoint string (e.g. "U+00A9" or "©").
- font_family : String — the font family the symbol was inserted from
                (e.g. "Symbol", "Wingdings").
- used_at     : DateTime — when the symbol was most recently used; used for
                "Recently used" row ordering in the Insert → Symbol dialog.
- use_count   : Integer — total number of times this symbol has been inserted
                by this user; used to sort within a recency bucket.

Wire shape divergence
---------------------
No denormalisation needed. The wire shape mirrors the storage shape 1:1,
except used_at is serialised to ISO-8601 strings by Pydantic.

This entity is NOT sheet-scoped (no sheet_id FK). It is user-scoped.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Index, Integer, String
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class SymbolInsertHistory(Base):
    """Per-user recently-used symbols for the Insert → Symbol dialog.

    Columns
    -------
    id          : surrogate PK
    user_id     : int FK to users.id — cross-silo, stored as plain int
    codepoint   : Unicode codepoint string (e.g. "U+00A9")
    font_family : font family name the symbol belongs to
    used_at     : timestamp of last use (server default CURRENT_TIMESTAMP)
    use_count   : cumulative use count, default 1

    Indexes (from spec.yaml)
    -------
    ix_symbol_insert_history_user_id_used_at   : composite (user_id, used_at)
    ix_symbol_insert_history_user_id_codepoint : composite (user_id, codepoint)
    """

    __tablename__ = "sheets_symbol_insert_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Cross-silo FK — stored as plain int, no ORM relationship object
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)

    codepoint: Mapped[str] = mapped_column(String(32), nullable=False)

    font_family: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
        server_default=sa_text("''"),
    )

    used_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )

    use_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        server_default=sa_text("1"),
    )


# Composite indexes from spec.yaml
# Index 1: [user_id, used_at] — powers ORDER BY used_at DESC for "Recently used" query
_idx_sheets_symbol_insert_history_user_id_used_at = Index(
    "ix_sheets_symbol_insert_history_user_id_used_at",
    SymbolInsertHistory.__table__.c.user_id,
    SymbolInsertHistory.__table__.c.used_at,
)

# Index 2: [user_id, codepoint] — powers upsert lookup (find existing row to bump count).
# unique=True matches the migration; the upsert logic relies on at most one row per (user, codepoint).
_idx_sheets_symbol_insert_history_user_id_codepoint = Index(
    "ix_sheets_symbol_insert_history_user_id_codepoint",
    SymbolInsertHistory.__table__.c.user_id,
    SymbolInsertHistory.__table__.c.codepoint,
    unique=True,
)

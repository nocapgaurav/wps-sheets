"""ORM model for Dashboard — a named canvas pinning Charts/PivotTables per workbook.

Storage shape
-------------
- layout             : TEXT — JSON-serialised layout descriptor, stored as raw
                       string (mirrors the rows_json/cols_json pattern in pivot_table.py).
- theme              : String(16) — enum-ish: 'light' | 'dark' | 'auto'.
- width_px / height_px : Integer — canvas dimensions in pixels.
- created_by_user_id : Integer — cross-silo FK to users.id; plain int, no ORM
                       relationship (per project convention for cross-silo refs).

Wire shape divergence
---------------------
Storage and wire shapes are intentionally aligned here; the `layout` column
ships as a plain string on the wire — callers parse JSON as needed.

Multiple dashboards per workbook are allowed (NOT 1-to-1); the spec.yaml
index is a plain non-unique Index on workbook_id.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.dashboard_chart import DashboardChart
    from app.sheets.models.workbook import Workbook


class Dashboard(Base):
    """A Dashboard canvas scoped to one Workbook.

    Columns
    -------
    id                  : surrogate PK
    workbook_id         : FK → workbooks.id (CASCADE delete)
    name                : user-visible dashboard name
    layout              : JSON-as-string slot layout descriptor
    theme               : 'light' | 'dark' | 'auto'  (String 16)
    width_px            : canvas width in pixels
    height_px           : canvas height in pixels
    created_at          : creation timestamp (server-side default)
    updated_at          : last-write timestamp (server-side default)
    created_by_user_id  : int FK to users.id — cross-silo, stored as plain int

    Indexes
    -------
    ix_dashboards_workbook_id : single-column index on workbook_id (spec.yaml)
    """

    __tablename__ = "sheets_dashboard"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    workbook_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_workbook.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    name: Mapped[str] = mapped_column(String(512), nullable=False)

    # JSON-as-string layout — empty JSON object by default
    layout: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=sa_text("'{}'")
    )

    # Enum-ish theme: 'light' | 'dark' | 'auto'
    theme: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default=sa_text("'light'")
    )

    width_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )
    height_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )

    # Cross-silo FK — stored as plain int, no ORM relationship object
    created_by_user_id: Mapped[int] = mapped_column(Integer, nullable=False)

    # Relationships
    workbook: Mapped[Workbook] = relationship(
        "Workbook", back_populates="dashboards"
    )

    charts: Mapped[list[DashboardChart]] = relationship(
        "DashboardChart",
        back_populates="dashboard",
        cascade="all, delete-orphan",
        order_by="DashboardChart.slot_index",
    )


# Single-column index from spec.yaml: [workbook_id]
# NOT unique — multiple dashboards are allowed per workbook.
_idx_dashboards_workbook_id = Index(
    "ix_sheets_dashboard_workbook_id",
    Dashboard.__table__.c.workbook_id,
)

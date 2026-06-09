"""ORM model for DashboardChart — a slot inside a Dashboard canvas.

Storage shape
-------------
- dashboard_id : Integer FK → sheets_dashboard.id (CASCADE delete).  Removing
                 a Dashboard cascades all its slots away automatically.
- chart_id     : plain Integer (no FK) — there is no standalone chart table
                 in this silo; stored as a bare int reference.  Nullable to
                 support the "add chart" placeholder state (spec.yaml comment:
                 "chart_id is nullable — empty slots render an 'add chart'
                 placeholder").
- slot_index   : Integer ordering hint within the dashboard.  Not unique at
                 the DB level — business logic should prevent duplicates but
                 we do not over-constrain at the schema layer (per instruction).
- x_px / y_px  : Integer pixel offsets from the dashboard canvas origin.
- width_px / height_px : Integer pixel dimensions of the slot.

Wire shape divergence
---------------------
Storage and wire shapes are intentionally aligned here; no computed fields
or URL resolution is required for this entity.

Indexes (spec.yaml)
-------------------
ix_dashboard_charts_dashboard_id_slot_index :
    Composite non-unique index on (dashboard_id, slot_index).
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, Index, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.dashboard import Dashboard


class DashboardChart(Base):
    """A positioned slot on a Dashboard canvas.

    Columns
    -------
    id            : surrogate PK
    dashboard_id  : FK → sheets_dashboard.id (CASCADE delete)
    chart_id      : plain Integer (no FK) — nullable
    slot_index    : ordering index within the dashboard
    x_px          : horizontal pixel offset from canvas origin
    y_px          : vertical pixel offset from canvas origin
    width_px      : slot width in pixels
    height_px     : slot height in pixels

    Indexes
    -------
    ix_dashboard_charts_dashboard_id_slot_index : composite (dashboard_id, slot_index)
    """

    __tablename__ = "sheets_dashboard_chart"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    dashboard_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_dashboard.id", ondelete="CASCADE"),
        nullable=False,
        index=False,  # Covered by the composite index below
    )

    # Nullable — empty slots have no chart yet.
    # No FK: there is no standalone chart table in this silo; stored as a
    # plain int reference (same cross-silo-plain-int pattern used in dashboard.py).
    chart_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )

    slot_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    x_px: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    y_px: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    width_px: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    height_px: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Relationship back to Dashboard (populated via back_populates)
    dashboard: Mapped[Dashboard] = relationship(
        "Dashboard",
        back_populates="charts",
    )


# Composite non-unique index per spec.yaml: [dashboard_id, slot_index]
_idx_dashboard_charts_composite = Index(
    "ix_sheets_dashboard_chart_dashboard_id_slot_index",
    DashboardChart.__table__.c.dashboard_id,
    DashboardChart.__table__.c.slot_index,
)

"""ORM model for PivotTable — a pivot report anchored inside a Sheet.

Storage shape
-------------
- rows_json / cols_json / values_json / filters_json : TEXT, JSON-serialised
  arrays.  Stored as raw strings; callers parse with json.loads() as needed.
- anchor_row / anchor_col : 1-based cell position where the pivot output begins.
- layout : TEXT enum ("compact" | "outline" | "tabular"), default "compact".
- show_grand_total_rows / show_grand_total_cols : BOOLEAN flags, default TRUE.

Wire shape divergence
---------------------
JSON array columns are exposed on the wire as plain `str` (not parsed to
list[dict]).  Typed sub-shapes (PivotRowConfig, PivotValueConfig, …) live in
the Pydantic schema layer — the model has no awareness of them.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, Text
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class PivotTable(Base):
    """A pivot-table report placed on a Sheet.

    Columns
    -------
    id                    : surrogate PK
    sheet_id              : FK → sheets.id (ON DELETE CASCADE)
    anchor_row            : 1-based row where the pivot output begins
    anchor_col            : 1-based column where the pivot output begins
    source_range          : A1-notation range, e.g. "Sheet1!A1:D100"
    rows_json             : JSON array of {field, sort, show_subtotals}
    cols_json             : JSON array of {field, sort, show_subtotals}
    values_json           : JSON array of {field, summarize_by, show_as}
    filters_json          : JSON array of {field, include_values}
    layout                : "compact" | "outline" | "tabular"
    show_grand_total_rows : show grand-total row at the bottom
    show_grand_total_cols : show grand-total column on the right

    Indexes
    -------
    ix_pivot_tables_sheet_id : single-column index on sheet_id (spec.yaml)
    """

    __tablename__ = "sheets_pivot_table"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Anchor position (1-based)
    anchor_row: Mapped[int] = mapped_column(Integer, nullable=False)
    anchor_col: Mapped[int] = mapped_column(Integer, nullable=False)

    # Source range in A1 notation
    source_range: Mapped[str] = mapped_column(String(255), nullable=False)

    # Sheet that holds the SOURCE data. NULL ⇒ same sheet as the pivot
    # (the common case). Set when a pivot is created on a NEW worksheet (WPS
    # "New Worksheet" option) while its data lives on another sheet, so the
    # renderer/builder know which sheet's cells to aggregate. Plain Integer
    # (not an ORM ForeignKey) to avoid an ambiguous second join path on the
    # existing `sheet` relationship — referential cleanup isn't needed since a
    # deleted source sheet simply leaves the pivot showing no data.
    source_sheet_id: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # JSON payload columns — stored as TEXT, default to empty array literal
    rows_json: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=sa_text("'[]'")
    )
    cols_json: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=sa_text("'[]'")
    )
    values_json: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=sa_text("'[]'")
    )
    filters_json: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=sa_text("'[]'")
    )

    # Layout style
    layout: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default=sa_text("'compact'")
    )

    # Grand-total flags
    show_grand_total_rows: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    show_grand_total_cols: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )

    # Display-tab settings — every UI control from the Display tab persists here.
    # All have safe defaults so existing rows continue to load via Alembic
    # server_default migrations.
    theme_color_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )
    show_subtotals: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    show_row_headers: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    show_column_headers: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    item_label_repeat: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    show_expand_collapse: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    insert_blank_row: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    empty_cell_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )
    empty_cell_text: Mapped[str] = mapped_column(
        String(64), nullable=False, server_default=sa_text("''")
    )
    error_value_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    error_value_text: Mapped[str] = mapped_column(
        String(64), nullable=False, server_default=sa_text("''")
    )
    autofit_column_width: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    preserve_cell_formatting: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("1")
    )

    # Relationship
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="pivot_tables")


# Single-column index from spec.yaml: [sheet_id]
_idx_pivot_tables_sheet_id = Index(
    "ix_sheets_pivot_table_sheet_id",
    PivotTable.__table__.c.sheet_id,
)

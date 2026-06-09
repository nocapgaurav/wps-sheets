"""ORM model for SheetsDataValidation — per-cell drop-down list rule.

Storage shape
-------------
- sheet_id / row / col   : addresses the cell the rule applies to.
                           Unique composite index (sheet_id, row, col).
- rule_type              : "list" only for now (other types — number,
                           date, custom — added later).
- options_json           : JSON-encoded list[str] of allowed values.
- source                 : "manual" | "reference" — manual stores the
                           literal list, reference stores an A1 range
                           reference (kept in `source_range` for v2).
- ignore_blank           : whether blank cells satisfy the rule.
- alert_style            : "reject" | "warning" | "info"
- alert_title            : title of the error pop-up (≤32 chars per WPS)
- alert_message          : body of the error pop-up (≤225 chars per WPS)
- created_at / updated_at: CURRENT_TIMESTAMP server defaults

Wire shape divergence
---------------------
options_json is a TEXT column in SQLite (JSON-encoded string). The
Pydantic layer exposes it as `options: list[str]`. Storage uses TEXT
for SQLite portability — no JSON1 dependency.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class SheetsDataValidation(Base):
    """A cell-level data-validation rule (drop-down list).

    Columns
    -------
    id              : surrogate PK
    sheet_id        : FK → sheets_sheet.id (CASCADE delete)
    row / col       : 1-based cell address
    rule_type       : 'list' (only type for v1)
    options_json    : JSON string list of allowed values
    source          : 'manual' | 'reference'
    ignore_blank    : whether blank input is allowed
    alert_style     : 'reject' | 'warning' | 'info'
    alert_title     : error popup title
    alert_message   : error popup body
    created_at / updated_at : timestamps
    """

    __tablename__ = "sheets_data_validation"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    row: Mapped[int] = mapped_column(Integer, nullable=False)
    col: Mapped[int] = mapped_column(Integer, nullable=False)

    rule_type: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'list'"),
    )

    # ms_excel-parity validation discriminator. "list" keeps the existing
    # options_json drop-down path; the other types use operator + formula1/2:
    #   any | whole | decimal | list | date | time | text_length | custom
    allow_type: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'list'"),
    )

    # Comparison operator for whole/decimal/date/time/text_length:
    #   between | not_between | equal | not_equal | greater | less |
    #   greater_equal | less_equal
    operator: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'between'"),
    )

    # Comparison operands: literal value, cell ref ("A1"), or — for custom —
    # a formula in formula1. formula2 is the upper bound for between/not_between.
    formula1: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        server_default=sa_text("''"),
    )
    formula2: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        server_default=sa_text("''"),
    )

    options_json: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        server_default=sa_text("'[]'"),
    )

    # Parallel JSON list of per-option hex colors (e.g. ["#ffd5d5", ...]) used
    # when `option_color` is enabled. Empty list ⇒ auto-assign at render time.
    option_colors_json: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        server_default=sa_text("'[]'"),
    )

    # Allow the cell to hold MULTIPLE selected options (comma-joined) instead
    # of a single value — the WPS "Multi-Choice" toggle.
    multi_choice: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=sa_text("0"),
    )

    # Render each option with a colored chip in the picker — the WPS
    # "Option Color" toggle.
    option_color: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=sa_text("0"),
    )

    source: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'manual'"),
    )

    ignore_blank: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=sa_text("1"),
    )

    alert_style: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'reject'"),
    )

    alert_title: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        server_default=sa_text("'Error Message'"),
    )

    alert_message: Mapped[str] = mapped_column(
        String(225),
        nullable=False,
        server_default=sa_text("'Please enter a value from the Drop-Down List'"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )

    sheet: Mapped[Sheet] = relationship(
        "Sheet", back_populates="data_validations"
    )


_idx_data_validation_sheet_row_col = Index(
    "ix_sheets_data_validation_sheet_id_row_col",
    SheetsDataValidation.__table__.c.sheet_id,
    SheetsDataValidation.__table__.c.row,
    SheetsDataValidation.__table__.c.col,
    unique=True,
)

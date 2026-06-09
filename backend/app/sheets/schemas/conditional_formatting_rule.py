"""Pydantic schemas for the ConditionalFormattingRule entity.

Wire shape contract
-------------------
- ConditionalFormattingRuleCreate : POST /api/sheets/sheets/{sheet_id}/conditional-formatting
- ConditionalFormattingRuleUpdate : PATCH /api/sheets/conditional-formatting/{rule_id}
- ConditionalFormattingRuleOut     : full resource returned by every write + GET
- ConditionalFormattingRuleList    : paginated list  { items, total, page }
- ReorderRequest                   : PUT  …/reorder

Storage vs wire divergence
--------------------------
`values` and `format_style` are stored as TEXT (JSON) but exposed as a parsed
list / object on the wire. The Out schema's validators deserialize on read.
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class DataBarStyle(BaseModel):
    """Per-cell data-bar geometry/style (mirrors frontend DataBarStyle)."""

    model_config = ConfigDict(extra="allow")

    width: float = Field(..., description="0..1 ratio of bar width")
    color: str = Field(..., description="Bar fill color (hex)")
    gradient: bool = Field(..., description="Gradient vs solid fill")
    negative: bool = Field(..., description="Whether the value is negative")
    negativeColor: Optional[str] = Field(None, description="Negative-bar color (hex)")
    axisPosition: Optional[float] = Field(
        None, description="0..1 zero-axis position when range spans negatives"
    )


class IconSetStyle(BaseModel):
    """Per-cell icon-set selection (mirrors frontend IconSetStyle)."""

    model_config = ConfigDict(extra="allow")

    setId: str = Field(..., description="Icon set identifier")
    iconIndex: int = Field(..., description="Which icon (0 = best)")
    showIconOnly: bool = Field(..., description="Hide value, show icon only")
    reversed: bool = Field(..., description="Reverse icon order")


class ConditionalFormatStyle(BaseModel):
    """Format applied when a rule matches. Keys mirror the frontend Cell format."""

    model_config = ConfigDict(extra="allow")

    bg: Optional[str] = Field(None, description="Background fill color (hex)")
    fc: Optional[str] = Field(None, description="Font color (hex)")
    bl: Optional[bool] = Field(None, description="Bold")
    it: Optional[bool] = Field(None, description="Italic")
    ul: Optional[bool] = Field(None, description="Underline")
    cl: Optional[bool] = Field(None, description="Strikethrough")
    dataBar: Optional[DataBarStyle] = Field(None, description="Data-bar style")
    iconSet: Optional[IconSetStyle] = Field(None, description="Icon-set style")
    colorScaleId: Optional[str] = Field(None, description="Color-scale preset id")


class ConditionalFormattingRuleCreate(BaseModel):
    """Payload accepted when creating a rule."""

    rule_type: str = Field(..., description="cellIs|top10|dataBar|colorScale|iconSet|formula")
    operator: Optional[str] = Field(None, description="Per-type operator")
    values: Optional[list[str]] = Field(None, description="Comparison values")
    ranges: str = Field(..., description="Target range(s) in A1 notation")
    format_style: ConditionalFormatStyle = Field(
        default_factory=ConditionalFormatStyle, description="Format applied on match"
    )
    priority: Optional[int] = Field(None, description="Lower = higher precedence")
    stop_if_true: bool = Field(False, description="Stop lower-priority rules on match")


class ConditionalFormattingRuleUpdate(BaseModel):
    """Partial-update payload; all fields optional."""

    rule_type: Optional[str] = None
    operator: Optional[str] = None
    values: Optional[list[str]] = None
    ranges: Optional[str] = None
    format_style: Optional[ConditionalFormatStyle] = None
    priority: Optional[int] = None
    stop_if_true: Optional[bool] = None
    enabled: Optional[bool] = None


class ConditionalFormattingRuleOut(BaseModel):
    """Full rule resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    rule_type: str
    operator: Optional[str]
    values: Optional[list[str]]
    ranges: str
    format_style: ConditionalFormatStyle
    priority: int
    stop_if_true: bool
    enabled: bool
    created_at: datetime
    updated_at: datetime

    @field_validator("values", mode="before")
    @classmethod
    def _deserialize_values(cls, v: Any) -> Optional[list[str]]:
        # Defensive: DB may have malformed JSON from a partial write or a
        # legacy import. Return None rather than 500-ing the whole response.
        if v is None:
            return None
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
            except (ValueError, TypeError):
                return None
            if not isinstance(parsed, list):
                return None
            return [str(x) for x in parsed]
        if isinstance(v, list):
            return [str(x) for x in v]
        return None

    @field_validator("format_style", mode="before")
    @classmethod
    def _deserialize_format_style(cls, v: Any) -> Any:
        # Stored as JSON text in DB; tolerate bad JSON / non-dict shapes by
        # falling back to an empty dict instead of raising.
        if isinstance(v, str):
            if not v:
                return {}
            try:
                parsed = json.loads(v)
            except (ValueError, TypeError):
                return {}
            return parsed if isinstance(parsed, dict) else {}
        if isinstance(v, dict):
            return v
        return {}


class ConditionalFormattingRuleList(BaseModel):
    """Paginated list of rules."""

    items: list[ConditionalFormattingRuleOut]
    total: int
    page: int


class ReorderRequest(BaseModel):
    """Ordered rule IDs (first = highest priority)."""

    rule_ids: list[int] = Field(..., description="Rule IDs in desired priority order")

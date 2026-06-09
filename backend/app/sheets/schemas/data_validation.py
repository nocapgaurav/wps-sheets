"""Pydantic wire schemas for SheetsDataValidation (cell-level drop-down rule)."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator
import json


RuleType = Literal["list"]
Source = Literal["manual", "reference"]
AlertStyle = Literal["reject", "warning", "info"]
# ms_excel-parity validation discriminator + comparison operator.
AllowType = Literal[
    "any", "whole", "decimal", "list", "date", "time", "text_length", "custom"
]
DVOperator = Literal[
    "between", "not_between", "equal", "not_equal",
    "greater", "less", "greater_equal", "less_equal",
]


class DataValidationBase(BaseModel):
    row: int = Field(..., ge=1)
    col: int = Field(..., ge=1)
    rule_type: RuleType = "list"
    # ms_excel-parity fields. allow_type="list" keeps the options[] drop-down
    # path; other types use operator + formula1/formula2.
    allow_type: AllowType = "list"
    operator: DVOperator = "between"
    formula1: str = Field("", max_length=255)
    formula2: str = Field("", max_length=255)
    options: list[str] = Field(default_factory=list)
    option_colors: list[str] = Field(default_factory=list)
    multi_choice: bool = False
    option_color: bool = False
    source: Source = "manual"
    ignore_blank: bool = True
    alert_style: AlertStyle = "reject"
    alert_title: str = Field("Error Message", max_length=32)
    alert_message: str = Field(
        "Please enter a value from the Drop-Down List",
        max_length=225,
    )


class DataValidationCreate(DataValidationBase):
    sheet_id: int = Field(..., ge=1)


class DataValidationUpdate(BaseModel):
    allow_type: AllowType | None = None
    operator: DVOperator | None = None
    formula1: str | None = Field(None, max_length=255)
    formula2: str | None = Field(None, max_length=255)
    options: list[str] | None = None
    option_colors: list[str] | None = None
    multi_choice: bool | None = None
    option_color: bool | None = None
    source: Source | None = None
    ignore_blank: bool | None = None
    alert_style: AlertStyle | None = None
    alert_title: str | None = Field(None, max_length=32)
    alert_message: str | None = Field(None, max_length=225)


class DataValidationResponse(DataValidationBase):
    id: int
    sheet_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    # ORM stores options / option_colors as JSON-encoded TEXT — decode on read.
    @field_validator("options", "option_colors", mode="before")
    @classmethod
    def _decode_options(cls, v: object) -> list[str]:
        if isinstance(v, list):
            return [str(x) for x in v]
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                return [str(x) for x in parsed] if isinstance(parsed, list) else []
            except json.JSONDecodeError:
                return []
        return []

    @field_serializer("created_at", "updated_at")
    def _ser_dt(self, dt: datetime) -> str:
        return dt.isoformat()


class DataValidationList(BaseModel):
    items: list[DataValidationResponse]
    total: int
    page: int = 1


class DataValidationDeleteResponse(BaseModel):
    deleted: bool = True
    id: int


# The DB column is `options_json` (TEXT). Use this helper to convert
# wire `options: list[str]` → DB string and back.
def options_to_json(options: list[str]) -> str:
    return json.dumps([str(o) for o in options])


def options_from_json(blob: str) -> list[str]:
    try:
        parsed = json.loads(blob)
        return [str(x) for x in parsed] if isinstance(parsed, list) else []
    except json.JSONDecodeError:
        return []

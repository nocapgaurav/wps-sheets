"""pivot_display_settings

Adds the full set of Display-tab columns to ``sheets_pivot_table`` so that
every control in the WPS Fields/Display panel can be persisted server-side.

Revision ID: d8a1b4f3e210
Revises: 14e9dc9066a6
Create Date: 2026-05-29 05:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d8a1b4f3e210"
down_revision: Union[str, None] = "de76e58f8559"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_TABLE = "sheets_pivot_table"


def upgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "theme_color_index",
                sa.Integer(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "show_subtotals",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "show_row_headers",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "show_column_headers",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "item_label_repeat",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "show_expand_collapse",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "insert_blank_row",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "empty_cell_enabled",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "empty_cell_text",
                sa.String(length=64),
                server_default=sa.text("''"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "error_value_enabled",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "error_value_text",
                sa.String(length=64),
                server_default=sa.text("''"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "autofit_column_width",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "preserve_cell_formatting",
                sa.Boolean(),
                server_default=sa.text("1"),
                nullable=False,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table(_TABLE, schema=None) as batch_op:
        for col in (
            "preserve_cell_formatting",
            "autofit_column_width",
            "error_value_text",
            "error_value_enabled",
            "empty_cell_text",
            "empty_cell_enabled",
            "insert_blank_row",
            "show_expand_collapse",
            "item_label_repeat",
            "show_column_headers",
            "show_row_headers",
            "show_subtotals",
            "theme_color_index",
        ):
            batch_op.drop_column(col)

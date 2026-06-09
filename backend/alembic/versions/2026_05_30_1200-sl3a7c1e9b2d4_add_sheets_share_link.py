"""add sheets_share_link table

Per-workbook Share popover settings: is_active master toggle, access_scope,
permission, expiry, the four Advanced-Settings toggles, link_token, created_by.
One row per workbook (unique index on workbook_id).

Revision ID: sl3a7c1e9b2d4
Revises: dv29b2d4f6a8c0
Create Date: 2026-05-30 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "sl3a7c1e9b2d4"
down_revision: Union[str, None] = "c0113ab0c011"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "sheets_share_link",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("workbook_id", sa.Integer(), nullable=False),
        sa.Column(
            "is_active", sa.Boolean(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "access_scope",
            sa.Text(),
            server_default=sa.text("'everyone'"),
            nullable=False,
        ),
        sa.Column(
            "permission",
            sa.Text(),
            server_default=sa.text("'edit'"),
            nullable=False,
        ),
        sa.Column(
            "expiry", sa.Text(), server_default=sa.text("'never'"), nullable=False
        ),
        sa.Column(
            "allow_recent_visitors",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "allow_viewer_download",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "allow_request_edit",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "allow_add_delete_sheets",
            sa.Boolean(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column("link_token", sa.String(length=64), nullable=False),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["workbook_id"], ["sheets_workbook.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_sheets_share_link_workbook_id",
        "sheets_share_link",
        ["workbook_id"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_sheets_share_link_workbook_id", table_name="sheets_share_link"
    )
    op.drop_table("sheets_share_link")

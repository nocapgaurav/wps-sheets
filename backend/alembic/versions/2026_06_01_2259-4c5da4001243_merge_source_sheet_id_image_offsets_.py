"""merge source_sheet_id + image_offsets heads

Revision ID: 4c5da4001243
Revises: img_offset_a1b2c3d4, aed37f618e05
Create Date: 2026-06-01 22:59:26.242870

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4c5da4001243'
down_revision: Union[str, None] = "img_offset_a1b2c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


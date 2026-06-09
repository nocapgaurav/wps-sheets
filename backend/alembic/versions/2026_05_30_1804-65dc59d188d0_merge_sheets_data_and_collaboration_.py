"""merge sheets-data and collaboration heads

Revision ID: 65dc59d188d0
Revises: c4f8b2e1a9d3, e7cd198245a6
Create Date: 2026-05-30 18:04:06.965881

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '65dc59d188d0'
down_revision: Union[str, None] = "c4f8b2e1a9d3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


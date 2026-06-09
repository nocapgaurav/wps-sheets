"""merge slug + sheets-data/collab heads

Revision ID: 7b7dc07b8f95
Revises: 65dc59d188d0, b2d3f4a5c6e7
Create Date: 2026-06-01 12:00:45.119171

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7b7dc07b8f95'
down_revision: Union[str, None] = "b2d3f4a5c6e7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


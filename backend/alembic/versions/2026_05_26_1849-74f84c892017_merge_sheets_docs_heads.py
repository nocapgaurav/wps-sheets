"""merge sheets + docs heads

Revision ID: 74f84c892017
Revises: b7f3e2a9c841, cbdb8e673252
Create Date: 2026-05-26 18:49:22.083411

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '74f84c892017'
down_revision: Union[str, None] = "b7f3e2a9c841"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


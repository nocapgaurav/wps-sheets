"""merge sheets ours (col-width/dv) + incoming (richtext/filter) heads

Revision ID: a9fecee20e77
Revises: c3d4e5f6a8b9, cf17a9b3e2d8
Create Date: 2026-06-04 01:25:48.859836

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9fecee20e77'
down_revision: Union[str, None] = ('c3d4e5f6a8b9', 'cf17a9b3e2d8')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


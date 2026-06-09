"""merge sheets/collaboration heads after main-sheets merge

Revision ID: e7cd198245a6
Revises: e7a2c1d8b3f4, d8a1b4f3e210, sl3a7c1e9b2d4
Create Date: 2026-05-30 13:01:35.638379

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e7cd198245a6'
down_revision: Union[str, None] = "sl3a7c1e9b2d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


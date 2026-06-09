"""add offset_x_px / offset_y_px to sheets_image

"Place over cells" images float freely over the grid. Persist their pixel
displacement from the anchor cell so a dragged image stays where the user
dropped it instead of snapping back to the anchor cell on refetch/reload.

Revision ID: img_offset_a1b2c3d4
Revises: 65dc59d188d0
Create Date: 2026-06-01 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "img_offset_a1b2c3d4"
down_revision: Union[str, None] = "aed37f618e05"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "sheets_image",
        sa.Column(
            "offset_x_px", sa.Integer(), server_default="0", nullable=False
        ),
    )
    op.add_column(
        "sheets_image",
        sa.Column(
            "offset_y_px", sa.Integer(), server_default="0", nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_column("sheets_image", "offset_y_px")
    op.drop_column("sheets_image", "offset_x_px")

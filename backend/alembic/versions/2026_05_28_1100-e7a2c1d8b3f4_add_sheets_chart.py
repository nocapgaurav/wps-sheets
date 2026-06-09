"""add sheets_chart table

Revision ID: e7a2c1d8b3f4
Revises: 14e9dc9066a6
Create Date: 2026-05-28 11:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e7a2c1d8b3f4'
down_revision: Union[str, None] = "14e9dc9066a6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'sheets_chart',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('sheet_id', sa.Integer(), nullable=False),
        sa.Column('anchor_row', sa.Integer(), nullable=False),
        sa.Column('anchor_col', sa.Integer(), nullable=False),
        sa.Column('offset_x_px', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('offset_y_px', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('width_px', sa.Integer(), nullable=False),
        sa.Column('height_px', sa.Integer(), nullable=False),
        sa.Column('chart_type', sa.String(length=32), nullable=False),
        sa.Column('chart_subtype', sa.String(length=64), nullable=True),
        sa.Column('title', sa.String(length=255), nullable=True),
        sa.Column('data_range', sa.String(length=255), nullable=True),
        sa.Column('series_json', sa.Text(), nullable=True),
        sa.Column('z_index', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['sheet_id'], ['sheets_sheet.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    with op.batch_alter_table('sheets_chart', schema=None) as batch_op:
        batch_op.create_index('ix_sheets_chart_sheet_id', ['sheet_id'], unique=False)
        batch_op.create_index('ix_sheets_chart_sheet_id_z_index', ['sheet_id', 'z_index'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('sheets_chart', schema=None) as batch_op:
        batch_op.drop_index('ix_sheets_chart_sheet_id_z_index')
        batch_op.drop_index('ix_sheets_chart_sheet_id')
    op.drop_table('sheets_chart')

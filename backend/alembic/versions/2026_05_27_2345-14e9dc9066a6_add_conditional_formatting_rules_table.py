"""add conditional_formatting_rules table

Revision ID: 14e9dc9066a6
Revises: b7f3e2a9c841
Create Date: 2026-05-27 23:45:45.589739

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '14e9dc9066a6'
# Rebased on top of main-sheets' latest head (add_hyperlinks: d3e4f5a6b7c8) so
# the chain stays linear after the merge. Table uses the sheets_* prefix
# convention introduced by 5cb2c0865a96 (rename) earlier in the chain.
down_revision: Union[str, None] = "d3e4f5a6b7c8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('sheets_conditional_formatting_rules',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('sheet_id', sa.Integer(), nullable=False),
    sa.Column('rule_type', sa.Text(), nullable=False),
    sa.Column('operator', sa.Text(), nullable=True),
    sa.Column('values', sa.Text(), nullable=True),
    sa.Column('ranges', sa.Text(), nullable=False),
    sa.Column('format_style', sa.Text(), server_default=sa.text("'{}'"), nullable=False),
    sa.Column('priority', sa.Integer(), server_default=sa.text('1'), nullable=False),
    sa.Column('stop_if_true', sa.Boolean(), server_default=sa.text('0'), nullable=False),
    sa.Column('enabled', sa.Boolean(), server_default=sa.text('1'), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.Column('updated_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['sheet_id'], ['sheets_sheet.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('sheets_conditional_formatting_rules', schema=None) as batch_op:
        batch_op.create_index('ix_sheets_cf_rules_sheet_id', ['sheet_id'], unique=False)
        batch_op.create_index('ix_sheets_cf_rules_sheet_priority', ['sheet_id', 'priority'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('sheets_conditional_formatting_rules', schema=None) as batch_op:
        batch_op.drop_index('ix_sheets_cf_rules_sheet_priority')
        batch_op.drop_index('ix_sheets_cf_rules_sheet_id')

    op.drop_table('sheets_conditional_formatting_rules')


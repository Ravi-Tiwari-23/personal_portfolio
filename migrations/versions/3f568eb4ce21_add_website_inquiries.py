"""Add optional website inquiry details to the existing message inbox."""

from alembic import op
import sqlalchemy as sa

revision = "3f568eb4ce21"
down_revision = "c91a7f4d2b63"
branch_labels = None
depends_on = None

FIELDS = {"project_type": 32, "business": 160, "existing_url": 500, "budget": 80, "timeline": 24}


def upgrade():
    with op.batch_alter_table("contact_messages") as batch:
        for name, length in FIELDS.items():
            batch.add_column(sa.Column(name, sa.String(length), nullable=True))


def downgrade():
    with op.batch_alter_table("contact_messages") as batch:
        for name in reversed(FIELDS):
            batch.drop_column(name)

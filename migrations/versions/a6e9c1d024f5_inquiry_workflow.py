"""Add private follow-up fields to the existing inbox."""

from alembic import op
import sqlalchemy as sa

revision = "a6e9c1d024f5"
down_revision = "3f568eb4ce21"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "contact_messages",
        sa.Column("inquiry_status", sa.String(24), nullable=False, server_default="new"),
    )
    op.add_column("contact_messages", sa.Column("followup_notes", sa.Text()))


def downgrade():
    with op.batch_alter_table("contact_messages") as batch:
        batch.drop_column("followup_notes")
        batch.drop_column("inquiry_status")

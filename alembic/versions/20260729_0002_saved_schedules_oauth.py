"""saved schedules oauth

Revision ID: 20260729_0002
Revises: 20260729_0001
Create Date: 2026-07-29
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "20260729_0002"
down_revision: Union[str, None] = "20260729_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("user", sa.Column("google_sub", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column("user", sa.Column("email", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column("user", sa.Column("display_name", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.create_index("ix_user_google_sub", "user", ["google_sub"], unique=True)
    op.create_index("ix_user_email", "user", ["email"], unique=False)
    op.create_table(
        "savedschedule",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("owner_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_savedschedule_owner_id", "savedschedule", ["owner_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_savedschedule_owner_id", table_name="savedschedule")
    op.drop_table("savedschedule")
    op.drop_index("ix_user_email", table_name="user")
    op.drop_index("ix_user_google_sub", table_name="user")
    op.drop_column("user", "display_name")
    op.drop_column("user", "email")
    op.drop_column("user", "google_sub")

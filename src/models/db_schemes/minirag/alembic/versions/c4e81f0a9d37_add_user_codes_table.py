"""add user_codes table and users.token_version

Revision ID: c4e81f0a9d37
Revises: af6d4c830b21
Create Date: 2026-12-24 18:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "c4e81f0a9d37"
down_revision: Union[str, Sequence[str], None] = "af6d4c830b21"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Move codes out of users and add a token version."""
    op.create_table(
        "user_codes",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("purpose", sa.String(length=32), nullable=False),
        sa.Column("code_hash", sa.String(length=64), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "purpose", name="user_codes_user_id_purpose_key"),
    )
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), server_default="0", nullable=False),
    )
    # Never written by any release.
    op.drop_column("users", "code_expire_at")
    op.drop_column("users", "code")


def downgrade() -> None:
    """Put the code columns back on users."""
    op.add_column("users", sa.Column("code", sa.String(length=5), nullable=True))
    op.add_column(
        "users",
        sa.Column("code_expire_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.drop_column("users", "token_version")
    op.drop_table("user_codes")

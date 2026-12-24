"""add owner_id to projects

Revision ID: e92b6d3c1f58
Revises: c4e81f0a9d37
Create Date: 2026-12-24 20:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "e92b6d3c1f58"
down_revision: Union[str, Sequence[str], None] = "c4e81f0a9d37"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Give each project an owner.

    Nullable, because older projects have none. Nobody can open those until an
    owner is set by hand.
    """
    op.add_column("projects", sa.Column("owner_id", sa.Integer(), nullable=True))
    op.create_foreign_key("projects_owner_id_fkey", "projects", "users", ["owner_id"], ["id"])
    op.create_index("index_project_owner_id", "projects", ["owner_id"])


def downgrade() -> None:
    """Remove the owner from projects."""
    op.drop_index("index_project_owner_id", table_name="projects")
    op.drop_constraint("projects_owner_id_fkey", "projects", type_="foreignkey")
    op.drop_column("projects", "owner_id")

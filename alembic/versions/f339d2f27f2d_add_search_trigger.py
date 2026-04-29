"""Add search trigger

Revision ID: f339d2f27f2d
Revises: e40dc19acc81
Create Date: 2026-04-28 22:29:16.434206

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f339d2f27f2d'
down_revision: Union[str, None] = 'e40dc19acc81'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
        ON products FOR EACH ROW EXECUTE FUNCTION
        tsvector_update_trigger(search_vector, 'pg_catalog.english', name, description);
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER tsvectorupdate ON products")

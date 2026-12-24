from .minirag_base import SQLAlchemyBase
from sqlalchemy import DateTime, ForeignKey, Index, Integer, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
import uuid


class Project(SQLAlchemyBase):

    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_uuid: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), default=uuid.uuid4, unique=True, nullable=False)

    # Empty only on projects older than this column. Nobody can open those.
    owner_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # relationship
    assets: Mapped[list["Asset"]] = relationship(back_populates="project")
    chunks: Mapped[list["DataChunk"]] = relationship(back_populates="project")

    # index
    __table_args__ = (
        Index("index_project_owner_id", "owner_id"),
    )

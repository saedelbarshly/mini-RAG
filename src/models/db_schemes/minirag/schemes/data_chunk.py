from .minirag_base import SQLAlchemyBase
from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from pydantic import BaseModel
from datetime import datetime
import uuid


class DataChunk(SQLAlchemyBase):

    __tablename__ = "chunks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    chunk_uuid: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), default=uuid.uuid4, unique=True, nullable=False)

    chunk_text: Mapped[str] = mapped_column(String, nullable=False)
    chunk_order: Mapped[int] = mapped_column(Integer, nullable=False)
    chunk_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    chunk_project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False)
    chunk_asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # relationship
    project: Mapped["Project"] = relationship(back_populates="chunks")
    asset: Mapped["Asset"] = relationship(back_populates="chunks")

    # index
    __table_args__ = (
        Index("index_chunk_project_id", "chunk_project_id"),
        Index("index_chunk_asset_id", "chunk_asset_id"),
    )


class RetrievedDocument(BaseModel):
    text: str
    score: float

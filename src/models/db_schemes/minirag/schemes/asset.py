from .minirag_base import SQLAlchemyBase
from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
import uuid


class Asset(SQLAlchemyBase):

    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    asset_uuid: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), default=uuid.uuid4, unique=True, nullable=False)

    asset_type: Mapped[str] = mapped_column(String, nullable=False)
    asset_name: Mapped[str] = mapped_column(String, nullable=False)
    asset_size: Mapped[int] = mapped_column(Integer, nullable=False)
    asset_config: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    asset_project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # relationship
    project: Mapped["Project"] = relationship(back_populates="assets")
    chunks: Mapped[list["DataChunk"]] = relationship(back_populates="asset")

    # index
    __table_args__ = (
        Index("index_asset_project_id", "asset_project_id"),
        Index("index_asset_type", "asset_type"),
    )

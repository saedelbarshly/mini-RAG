from .minirag_base import SQLAlchemyBase
from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime


class UserCode(SQLAlchemyBase):
    """The last code sent to a user for one purpose. Only its hash is stored."""

    __tablename__ = "user_codes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    purpose: Mapped[str] = mapped_column(String(32), nullable=False)
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # A new code replaces the old one, so there is one row per user and purpose.
    __table_args__ = (
        UniqueConstraint("user_id", "purpose", name="user_codes_user_id_purpose_key"),
    )

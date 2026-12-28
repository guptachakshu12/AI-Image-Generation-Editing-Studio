from datetime import datetime

from sqlalchemy import (
    Integer,
    String,
    Text,
    DateTime,
    JSON,
    ForeignKey,
    func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class GenerationHistory(Base):
    __tablename__ = "generation_history"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
        index=True
    )

    prompt: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    negative_prompt: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    provider: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    model: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    generation_type: Mapped[str] = mapped_column(
        String(50),
        default="text-to-image"
    )

    style: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    aspect_ratio: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    quality: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )

    seed: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    batch_size: Mapped[int] = mapped_column(
        Integer,
        default=1
    )

    parameters: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="pending"
    )

    error_message: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    user = relationship(
        "User",
        back_populates="generation_history"
    )

    images = relationship(
        "Image",
        back_populates="generation_history"
    )
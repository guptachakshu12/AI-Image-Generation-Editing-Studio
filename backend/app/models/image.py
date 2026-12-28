
from datetime import datetime

from sqlalchemy import (
    String,
    Integer,
    Float,
    DateTime,
    Text,
    JSON,
    ForeignKey,
    func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Image(Base):
    __tablename__ = "images"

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

    filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    file_path: Mapped[str] = mapped_column(
        String(500),
        nullable=False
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

    width: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    height: Mapped[int | None] = mapped_column(
        Integer,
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

    strength: Mapped[float | None] = mapped_column(
        Float,
        nullable=True
    )

    generation_parameters: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    generation_history_id: Mapped[int | None] = mapped_column(
        ForeignKey("generation_history.id"),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    user = relationship(
        "User",
        back_populates="images"
    )

    collections = relationship(
        "Collection",
        secondary="collection_images",
        back_populates="images"
    )

    generation_history = relationship(
        "GenerationHistory",
        back_populates="images"
    )

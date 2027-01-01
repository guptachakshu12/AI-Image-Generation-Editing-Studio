
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class GenerationRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    negative_prompt: str | None = None

    style: str = "realistic"
    aspect_ratio: Literal["1:1", "16:9", "9:16"] = "1:1"
    quality: Literal["standard", "high"] = "standard"

    batch_size: int = Field(default=1, ge=1, le=4)
    seed: int | None = None


class GenerationResponse(BaseModel):
    id: int
    prompt: str
    negative_prompt: str | None = None

    provider: str | None = None
    model: str | None = None

    style: str
    aspect_ratio: str
    quality: str

    batch_size: int
    seed: int | None = None
    status: str

    created_at: datetime

    cached: bool = False
    cached_images: list["CachedSeedImage"] | None = None


class CachedSeedImage(BaseModel):
    id: int
    url: str
    width: int | None
    height: int | None
    style: str
    prompt: str


class GenerationStatusResponse(BaseModel):
    id: int
    status: str
    error_message: str | None = None

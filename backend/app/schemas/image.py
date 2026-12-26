
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ImageBase(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    negative_prompt: str | None = None
    style: str | None = None
    aspect_ratio: str = "1:1"
    quality: str = "standard"


class ImageCreate(ImageBase):
    filename: str
    file_path: str
    provider: str | None = None
    model: str | None = None
    generation_type: str = "text-to-image"
    width: int | None = None
    height: int | None = None
    seed: int | None = None
    strength: float | None = None
    generation_parameters: dict | None = None


class ImageResponse(ImageBase):
    id: int
    filename: str
    file_path: str
    provider: str | None = None
    model: str | None = None
    generation_type: str
    width: int | None = None
    height: int | None = None
    seed: int | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

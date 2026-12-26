
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CollectionBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: str | None = None


class CollectionCreate(CollectionBase):
    pass


class CollectionUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=150)
    description: str | None = None


class CollectionResponse(CollectionBase):
    id: int
    created_at: datetime
    image_ids: list[int] = []

    model_config = ConfigDict(from_attributes=True)

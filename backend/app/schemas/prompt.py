
from pydantic import BaseModel, Field


class PromptEnhanceRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    style: str | None = None
    creativity: float = Field(default=0.7, ge=0, le=1)


class PromptEnhanceResponse(BaseModel):
    original_prompt: str
    enhanced_prompt: str
    suggestions: list[str] = []

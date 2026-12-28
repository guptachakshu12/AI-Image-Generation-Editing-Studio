
from fastapi import APIRouter, HTTPException, Depends

from app.schemas.prompt import (
    PromptEnhanceRequest,
    PromptEnhanceResponse
)
from app.services.gemini_service import gemini_service
from app.core.dependencies import get_current_user
from app.models import User


router = APIRouter(
    prefix="/api",
    tags=["Prompt Enhancer"]
)


@router.post(
    "/prompt/enhance",
    response_model=PromptEnhanceResponse
)
async def enhance_prompt(
    request: PromptEnhanceRequest,
    current_user: User = Depends(get_current_user)
):
    try:
        enhanced_prompt = await gemini_service.enhance_prompt(
            prompt=request.prompt,
            style=request.style,
            creativity=request.creativity
        )

        return PromptEnhanceResponse(
            original_prompt=request.prompt,
            enhanced_prompt=enhanced_prompt,
            suggestions=[]
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Prompt enhancement failed: {str(error)}"
        )

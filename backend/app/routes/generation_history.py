
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models import GenerationHistory, User
from app.core.dependencies import get_current_user


router = APIRouter(
    prefix="/api/history",
    tags=["Generation History"]
)


@router.get("/")
async def get_generation_history(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(GenerationHistory)
        .options(selectinload(GenerationHistory.images))
        .where(GenerationHistory.user_id == current_user.id)
        .order_by(GenerationHistory.created_at.desc())
        .limit(limit)
        .offset(offset)
    )

    histories = result.scalars().all()

    return {
        "success": True,
        "total": len(histories),
        "history": [
            {
                "id": item.id,
                "prompt": item.prompt,
                "negative_prompt": item.negative_prompt,
                "provider": item.provider,
                "model": item.model,
                "generation_type": item.generation_type,
                "style": item.style,
                "aspect_ratio": item.aspect_ratio,
                "quality": item.quality,
                "seed": item.seed,
                "batch_size": item.batch_size,
                "status": item.status,
                "error_message": item.error_message,
                "parameters": item.parameters,
                "created_at": item.created_at,
                "completed_at": item.completed_at,
                "images": [
                    {
                        "id": image.id,
                        "filename": image.filename,
                        "url": f"/api/gallery/{image.id}/file",
                        "width": image.width,
                        "height": image.height
                    }
                    for image in item.images
                ]
            }
            for item in histories
        ]
    }


@router.get("/{history_id}")
async def get_generation_history_detail(
    history_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(GenerationHistory)
        .options(selectinload(GenerationHistory.images))
        .where(
            GenerationHistory.id == history_id,
            GenerationHistory.user_id == current_user.id
        )
    )

    item = result.scalar_one_or_none()

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Generation history not found."
        )

    return {
        "success": True,
        "history": {
            "id": item.id,
            "prompt": item.prompt,
            "negative_prompt": item.negative_prompt,
            "provider": item.provider,
            "model": item.model,
            "generation_type": item.generation_type,
            "style": item.style,
            "aspect_ratio": item.aspect_ratio,
            "quality": item.quality,
            "seed": item.seed,
            "batch_size": item.batch_size,
            "status": item.status,
            "error_message": item.error_message,
            "parameters": item.parameters,
            "created_at": item.created_at,
            "completed_at": item.completed_at,
            "images": [
                {
                    "id": image.id,
                    "filename": image.filename,
                    "url": f"/api/gallery/{image.id}/file",
                    "width": image.width,
                    "height": image.height
                }
                for image in item.images
            
            ]
        }
    }

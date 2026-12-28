from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pathlib import Path
from app.core.config import settings

from app.database.session import get_db
from app.models import Image


router = APIRouter(prefix="/api/gallery", tags=["Gallery"])


@router.get("/")
async def get_gallery(
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Image).order_by(Image.created_at.desc())
    )

    images = result.scalars().all()

    return {
        "success": True,
        "total": len(images),
        "images": [
            {
                "id": image.id,
                "filename": image.filename,
                "url": f"/generated/{image.filename}",
                "prompt": image.prompt,
                "style": image.style,
                "aspect_ratio": image.aspect_ratio,
                "width": image.width,
                "height": image.height,
                "provider": image.provider,
                "seed": image.seed,
                "created_at": image.created_at
            }
            for image in images
        ]
    }


@router.get("/{image_id}")
async def get_image_details(
    image_id: int,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Image).where(Image.id == image_id)
    )

    image = result.scalar_one_or_none()

    if image is None:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    return {
        "success": True,
        "image": {
            "id": image.id,
            "filename": image.filename,
            "url": f"/generated/{image.filename}",
            "prompt": image.prompt,
            "negative_prompt": image.negative_prompt,
            "style": image.style,
            "aspect_ratio": image.aspect_ratio,
            "width": image.width,
            "height": image.height,
            "quality": image.quality,
            "provider": image.provider,
            "model": image.model,
            "seed": image.seed,
            "generation_parameters": image.generation_parameters,
            "created_at": image.created_at
        }
    }

    
@router.delete("/{image_id}")
async def delete_image(
    image_id: int,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Image).where(Image.id == image_id)
    )

    image = result.scalar_one_or_none()

    if image is None:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    file_path = Path(image.file_path)

    if file_path.exists():
        file_path.unlink()

    await db.delete(image)
    await db.commit()

    return {
        "success": True,
        "message": "Image deleted successfully",
        "image_id": image_id
    }
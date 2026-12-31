
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models import Image, User


router = APIRouter(prefix="/api/gallery", tags=["Gallery"])


@router.get("/")
async def get_gallery(
    search: str | None = Query(default=None, max_length=200),
    style: str | None = Query(default=None),
    generation_type: str | None = Query(default=None),
    provider: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Image).where(Image.user_id == current_user.id)
    count_query = select(func.count(Image.id)).where(
        Image.user_id == current_user.id
    )

    if search:
        condition = Image.prompt.ilike(f"%{search}%")
        query = query.where(condition)
        count_query = count_query.where(condition)

    if style:
        condition = Image.style == style
        query = query.where(condition)
        count_query = count_query.where(condition)

    if generation_type:
        condition = Image.generation_type == generation_type
        query = query.where(condition)
        count_query = count_query.where(condition)

    if provider:
        condition = Image.provider == provider
        query = query.where(condition)
        count_query = count_query.where(condition)

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    result = await db.execute(
        query.order_by(Image.created_at.desc())
        .limit(limit)
        .offset(offset)
    )

    images = result.scalars().all()

    return {
        "success": True,
        "total": total,
        "limit": limit,
        "offset": offset,
        "images": [
            {
                "id": image.id,
                "filename": image.filename,
                "url": f"/api/gallery/{image.id}/file",
                "prompt": image.prompt,
                "style": image.style,
                "generation_type": image.generation_type,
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


@router.get("/{image_id}/file")
async def get_image_file(
    image_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Image).where(
            Image.id == image_id,
            Image.user_id == current_user.id
        )
    )

    image = result.scalar_one_or_none()

    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")

    generated_dir = Path(settings.GENERATED_DIR).resolve()
    file_path = Path(image.file_path).resolve()

    if not file_path.is_relative_to(generated_dir):
        raise HTTPException(status_code=403, detail="Invalid image path")

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image file not found")

    # No media_type: FileResponse infers it from the real file extension,
    # so JPEG bytes are served as image/jpeg and PNG as image/png.
    return FileResponse(
        path=file_path,
        filename=image.filename
    )


@router.get("/{image_id}")
async def get_image_details(
    image_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Image).where(
            Image.id == image_id,
            Image.user_id == current_user.id
        )
    )

    image = result.scalar_one_or_none()

    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")

    return {
        "success": True,
        "image": {
            "id": image.id,
            "filename": image.filename,
            "url": f"/api/gallery/{image.id}/file",
            "prompt": image.prompt,
            "negative_prompt": image.negative_prompt,
            "style": image.style,
            "generation_type": image.generation_type,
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
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Image).where(
            Image.id == image_id,
            Image.user_id == current_user.id
        )
    )

    image = result.scalar_one_or_none()

    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")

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

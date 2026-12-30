
from io import BytesIO

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from PIL import Image as PILImage, UnidentifiedImageError
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models import Image, User
from app.core.dependencies import get_current_user
from app.services.background_removal_service import (
    background_removal_service
)

router = APIRouter(
    prefix="/api/edit",
    tags=["Background Removal"]
)


@router.post("/remove-background")
async def remove_background(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_types = ["image/jpeg", "image/png", "image/webp"]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP image."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(400, "Uploaded image is empty.")

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(400, "Image must be under 10 MB.")

    try:
        with PILImage.open(BytesIO(image_bytes)) as source:
            source.load()
            width, height = source.size
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Invalid image file.")

    try:
        result = await background_removal_service.remove_background(
            image_bytes
        )

        new_image = Image(
            filename=result["filename"],
            file_path=result["file_path"],
            prompt="Background removal",
            provider="rembg",
            model=result["model"],
            generation_type="background-removal",
            width=result["width"],
            height=result["height"],
            user_id=current_user.id,
            generation_parameters={
                "output_format": "PNG",
                "transparent_background": True
            }
        )

        db.add(new_image)
        await db.commit()
        await db.refresh(new_image)

        return {
            "success": True,
            "message": "Background removed successfully.",
            "image": {
                "id": new_image.id,
                "filename": new_image.filename,
                "url": f"/api/gallery/{new_image.id}/file",
                "generation_type": new_image.generation_type,
                "width": new_image.width,
                "height": new_image.height
            }
        }

    except Exception as error:
        await db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Background removal failed: {str(error)}"
        )

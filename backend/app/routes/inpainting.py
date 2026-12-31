
import uuid
from io import BytesIO
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from PIL import Image as PILImage, ImageOps, UnidentifiedImageError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.session import get_db
from app.models import Image, User
from app.core.dependencies import get_current_user
from app.services.inpainting_service import inpainting_service

router = APIRouter(prefix="/api/edit", tags=["Inpainting"])


@router.post("/inpaint")
async def inpaint_image(
    prompt: str = Form(..., min_length=1, max_length=2000),
    image: UploadFile = File(...),
    mask: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_types = ["image/jpeg", "image/png", "image/webp"]

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Image must be JPG, PNG, or WebP."
        )

    if mask.content_type != "image/png":
        raise HTTPException(
            status_code=400,
            detail="Mask must be a PNG file."
        )

    image_bytes = await image.read()
    mask_bytes = await mask.read()

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(400, "Image must be under 10 MB.")

    if len(mask_bytes) > 10 * 1024 * 1024:
        raise HTTPException(400, "Mask must be under 10 MB.")

    try:
        with PILImage.open(BytesIO(image_bytes)) as source:
            source.load()
            source = ImageOps.exif_transpose(source)
            original = source.convert("RGB")

        with PILImage.open(BytesIO(mask_bytes)) as source_mask:
            source_mask.load()
            mask_image = source_mask.convert("L")

    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Invalid image or mask file.")

    if original.size != mask_image.size:
        raise HTTPException(
            400,
            "Image and mask must have the same dimensions."
        )

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    image_filename = f"{uuid.uuid4()}.jpg"
    mask_filename = f"{uuid.uuid4()}_mask.png"

    image_path = upload_dir / image_filename
    mask_path = upload_dir / mask_filename

    original.save(image_path, format="JPEG", quality=95)
    mask_image.save(mask_path, format="PNG")

    try:
        result = await inpainting_service.inpaint(
            image_path=str(image_path),
            mask_path=str(mask_path),
            prompt=prompt
        )

        with PILImage.open(result["file_path"]) as output:
            width, height = output.size

        new_image = Image(
            filename=result["filename"],
            file_path=result["file_path"],
            prompt=prompt,
            provider="Free.ai",
            model="Qwen Image Edit",
            generation_type="inpainting",
            width=width,
            height=height,
            user_id=current_user.id,
            generation_parameters={
                "source_image": image_filename,
                "mask_image": mask_filename
            }
        )

        db.add(new_image)
        await db.commit()
        await db.refresh(new_image)

        return {
            "success": True,
            "message": "Image inpainted successfully.",
            "image": {
                "id": new_image.id,
                "filename": new_image.filename,
                "url": f"/api/gallery/{new_image.id}/file",
                "prompt": new_image.prompt,
                "generation_type": new_image.generation_type,
                "width": new_image.width,
                "height": new_image.height
            }
        }

    except Exception as error:
        await db.rollback()
        raise HTTPException(
            status_code=502,
            detail=f"Inpainting failed: {str(error)}"
        )

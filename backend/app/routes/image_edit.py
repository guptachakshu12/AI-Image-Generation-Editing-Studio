
import io
import uuid
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form
)
from sqlalchemy.ext.asyncio import AsyncSession
from PIL import Image as PILImage, ImageOps

from app.database.session import get_db
from app.core.config import settings
from app.models import Image, User
from app.core.dependencies import get_current_user
from app.services.image_edit_service import image_edit_service


router = APIRouter(
    prefix="/api",
    tags=["Image Editing"]
)


@router.post("/edit/image-to-image")
async def edit_image(
    prompt: str = Form(...),
    strength: float = Form(0.7, ge=0.1, le=1.0),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not prompt.strip() or len(prompt) > 2048:
        raise HTTPException(
            status_code=400,
            detail="Prompt must contain 1 to 2048 characters."
        )

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must not exceed 10 MB."
        )

    try:
        with PILImage.open(io.BytesIO(content)) as image:
            image = ImageOps.exif_transpose(image)
            image = image.convert("RGB")

            upload_dir = Path(settings.UPLOAD_DIR)
            upload_dir.mkdir(parents=True, exist_ok=True)

            input_filename = f"{uuid.uuid4()}.jpg"
            input_path = upload_dir / input_filename

            image.save(input_path, format="JPEG")

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is not a valid image."
        )

    try:
        edited_image = await image_edit_service.edit_image(
            image_path=str(input_path),
            prompt=prompt,
            strength=strength
        )

        image_record = Image(
            filename=edited_image["filename"],
            file_path=edited_image["file_path"],
            prompt=prompt,
            provider="Cloudflare Workers AI",
            model=image_edit_service.MODEL,
            generation_type="image-to-image",
            width=edited_image["width"],
            height=edited_image["height"],
            strength=strength,
            user_id=current_user.id,
            generation_parameters={
                "reference_image": input_filename,
                "model": image_edit_service.MODEL
            }
        )

        db.add(image_record)
        await db.commit()
        await db.refresh(image_record)

        return {
            "success": True,
            "message": "Image edited successfully",
            "image": {
                "id": image_record.id,
                "filename": image_record.filename,
                "url": f"/api/gallery/{image_record.id}/file",
                "prompt": image_record.prompt,
                "generation_type": image_record.generation_type,
                "width": image_record.width,
                "height": image_record.height,
                "strength": image_record.strength
            }
        }

    except Exception as error:
        await db.rollback()

        raise HTTPException(
            status_code=502,
            detail=f"Image editing failed: {str(error)}"
        )

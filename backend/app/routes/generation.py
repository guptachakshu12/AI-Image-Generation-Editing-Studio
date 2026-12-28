
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user

from app.database.session import get_db
from app.models import Image, GenerationHistory, User
from app.schemas.generation import GenerationRequest, GenerationResponse
from app.services.replicate_service import cloudflare_service
from app.core.config import settings


router = APIRouter(prefix="/api", tags=["Generation"])


ASPECT_RATIOS = {
    "1:1": (1024, 1024),
    "16:9": (1024, 576),
    "9:16": (576, 1024)
}


STYLE_PRESETS = {
    "realistic": "photorealistic, highly detailed, realistic lighting",
    "cinematic": "cinematic composition, dramatic lighting, film color grading",
    "anime": "anime illustration, detailed anime artwork",
    "digital-art": "high quality digital art, detailed digital illustration",
    "watercolor": "watercolor painting, soft brush strokes, artistic texture",
    "oil-painting": "traditional oil painting, rich brush strokes, textured canvas",
    "3d-render": "high quality 3D render, realistic materials, detailed lighting",
    "pixel-art": "pixel art style, crisp pixels, retro game aesthetic",
    "fantasy": "fantasy concept art, magical atmosphere, intricate details",
    "photography": "professional photography, sharp focus, natural lighting"
}


@router.post("/generate", response_model=GenerationResponse)
async def generate_image(
    request: GenerationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if request.aspect_ratio not in ASPECT_RATIOS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported aspect ratio."
        )

    if request.batch_size < 1 or request.batch_size > 4:
        raise HTTPException(
            status_code=400,
            detail="Batch size must be between 1 and 4."
        )

    width, height = ASPECT_RATIOS[request.aspect_ratio]

    style_modifier = STYLE_PRESETS.get(
        request.style,
        STYLE_PRESETS["realistic"]
    )

    enhanced_prompt = f"{request.prompt}, {style_modifier}"

    history = GenerationHistory(
        user_id=current_user.id,
        prompt=request.prompt,
        negative_prompt=request.negative_prompt,
        provider="Cloudflare Workers AI",
        model=settings.CLOUDFLARE_MODEL,
        generation_type="text-to-image",
        style=request.style,
        aspect_ratio=request.aspect_ratio,
        quality=request.quality,
        seed=request.seed,
        batch_size=request.batch_size,
        parameters={
            "width": width,
            "height": height,
            "style_modifier": style_modifier,
            "provider_steps": 4 if request.quality == "standard" else 8
        },
        status="processing"
    )

    db.add(history)
    await db.commit()
    await db.refresh(history)

    try:
        generated_images = await cloudflare_service.generate_images(
            prompt=enhanced_prompt,
            negative_prompt=request.negative_prompt,
            width=width,
            height=height,
            batch_size=request.batch_size,
            seed=request.seed,
            quality=request.quality
        )

        for generated_image in generated_images:
            image = Image(
                user_id=current_user.id,
                filename=generated_image["filename"],
                file_path=generated_image["file_path"],
                prompt=request.prompt,
                negative_prompt=request.negative_prompt,
                provider="Cloudflare Workers AI",
                model=settings.CLOUDFLARE_MODEL,
                generation_type="text-to-image",
                style=request.style,
                aspect_ratio=request.aspect_ratio,
                width=generated_image["width"],
                height=generated_image["height"],
                quality=request.quality,
                seed=request.seed,
                generation_parameters={
                    "batch_size": request.batch_size,
                    "style_modifier": style_modifier,
                    "provider_steps": 4 if request.quality == "standard" else 8
                },
                generation_history_id=history.id
            )

            db.add(image)

        history.status = "completed"
        history.completed_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(history)

        return GenerationResponse(
            id=history.id,
            prompt=history.prompt,
            negative_prompt=history.negative_prompt,
            provider=history.provider,
            model=history.model,
            style=history.style,
            aspect_ratio=history.aspect_ratio,
            quality=history.quality,
            batch_size=history.batch_size,
            seed=history.seed,
            status=history.status,
            created_at=history.created_at
        )

    except Exception as error:
        await db.rollback()

        # Reload the history record after rollback.
        history = await db.get(GenerationHistory, history.id)

        if history is not None:
            history.status = "failed"
            history.error_message = str(error)
            history.completed_at = datetime.now(timezone.utc)
            await db.commit()

        raise HTTPException(
            status_code=502,
            detail=f"Image generation failed: {str(error)}"
        )


from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user

from app.database.session import get_db
from app.models import Image, GenerationHistory, User
from app.schemas.generation import (
    CachedSeedImage,
    GenerationRequest,
    GenerationResponse,
)
from app.services.replicate_service import cloudflare_service
from app.services.seed_cache import (
    find_cached_image,
    normalize_negative,
    normalize_prompt,
    resolve_seed,
)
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

    prompt = normalize_prompt(request.prompt)

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail="Prompt must contain 1 to 2048 characters."
        )

    negative_prompt = normalize_negative(request.negative_prompt)
    seed = resolve_seed(request.seed)

    # Seed reuse is per single image: a repeat returns the saved picture
    # instead of generating again. Batches always generate fresh.
    if request.batch_size == 1:
        cached = await find_cached_image(
            db,
            user_id=current_user.id,
            prompt=prompt,
            negative_prompt=negative_prompt,
            style=request.style,
            aspect_ratio=request.aspect_ratio,
            quality=request.quality,
            seed=seed,
            model=settings.CLOUDFLARE_MODEL,
        )

        if cached is not None:
            history = GenerationHistory(
                user_id=current_user.id,
                prompt=prompt,
                negative_prompt=negative_prompt,
                provider="Cloudflare Workers AI",
                model=settings.CLOUDFLARE_MODEL,
                generation_type="text-to-image",
                style=request.style,
                aspect_ratio=request.aspect_ratio,
                quality=request.quality,
                seed=seed,
                batch_size=1,
                parameters={
                    "width": width,
                    "height": height,
                    "seed_reused": True,
                    "reused_image_id": cached.id,
                },
                status="completed",
            )

            db.add(history)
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
                batch_size=1,
                seed=seed,
                status=history.status,
                created_at=history.created_at,
                cached=True,
                cached_images=[
                    CachedSeedImage(
                        id=cached.id,
                        url=f"/api/gallery/{cached.id}/file",
                        width=cached.width,
                        height=cached.height,
                        style=cached.style,
                        prompt=cached.prompt,
                    )
                ],
            )

    style_modifier = STYLE_PRESETS.get(
        request.style,
        STYLE_PRESETS["realistic"]
    )

    enhanced_prompt = f"{prompt}, {style_modifier}"

    history = GenerationHistory(
        user_id=current_user.id,
        prompt=prompt,
        negative_prompt=negative_prompt,
        provider="Cloudflare Workers AI",
        model=settings.CLOUDFLARE_MODEL,
        generation_type="text-to-image",
        style=request.style,
        aspect_ratio=request.aspect_ratio,
        quality=request.quality,
        seed=seed,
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
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            batch_size=request.batch_size,
            seed=seed,
            quality=request.quality
        )

        for generated_image in generated_images:
            image = Image(
                user_id=current_user.id,
                filename=generated_image["filename"],
                file_path=generated_image["file_path"],
                prompt=prompt,
                negative_prompt=negative_prompt,
                provider="Cloudflare Workers AI",
                model=settings.CLOUDFLARE_MODEL,
                generation_type="text-to-image",
                style=request.style,
                aspect_ratio=request.aspect_ratio,
                width=generated_image["width"],
                height=generated_image["height"],
                quality=request.quality,
                seed=seed,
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
            created_at=history.created_at,
            cached=False,
            cached_images=None,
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

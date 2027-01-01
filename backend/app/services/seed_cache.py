"""Seed reuse for text-to-image: same seed + identical settings returns the
saved picture instead of generating again.

The model endpoint rejects seed, so determinism comes from our own
gallery: the first generation is filed under its seed, and an exact
repeat (same user, prompt, negative prompt, style, ratio, quality,
model, seed) is served back from disk. Anything else generates fresh.
"""

from __future__ import annotations

import random
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Image


def normalize_prompt(value: str | None) -> str:
    """Strip surrounding whitespace; matching stays case-sensitive."""
    return (value or "").strip()


def normalize_negative(value: str | None) -> str | None:
    """Blank exclusions become None so NULL rows match NULL lookups."""
    text = (value or "").strip()
    return text or None


def resolve_seed(seed: int | None) -> int:
    """Blank seed means a fresh random one, saved with the image."""
    if seed is None:
        return random.randint(0, 999_999_999)
    return int(seed)


async def find_cached_image(
    session: AsyncSession,
    *,
    user_id: int,
    prompt: str,
    negative_prompt: str | None,
    style: str,
    aspect_ratio: str,
    quality: str,
    seed: int,
    model: str | None,
) -> Image | None:
    """Newest matching image of this user, or None.

    A database row alone is not enough: the file must still exist, so a
    deleted gallery image naturally falls through to fresh generation.
    """
    stmt = (
        select(Image)
        .where(
            Image.user_id == user_id,
            Image.prompt == prompt,
            Image.negative_prompt == negative_prompt,
            Image.style == style,
            Image.aspect_ratio == aspect_ratio,
            Image.quality == quality,
            Image.seed == seed,
            Image.model == model,
            Image.generation_type == "text-to-image",
        )
        .order_by(Image.id.desc())
        .limit(1)
    )
    image = (await session.execute(stmt)).scalar_one_or_none()

    if image is None:
        return None

    if not Path(image.file_path).is_file():
        return None

    return image

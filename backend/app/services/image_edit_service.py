import base64
import uuid
from io import BytesIO
from pathlib import Path

import httpx
from PIL import Image as PILImage

from app.core.config import settings


def apply_strength(
    source: PILImage.Image, edit: PILImage.Image, strength: float
) -> PILImage.Image:
    """Blend the AI edit with the user's own photo by strength.

    The edit model ignores strength, so the slider is honored here:
    0.0 returns the original photo, 1.0 the full edit, anything between
    a mix. Output keeps the edit's frame; out-of-range values clamp.
    """
    alpha = min(max(float(strength), 0.0), 1.0)
    base = source.convert("RGB").resize(
        edit.size, PILImage.Resampling.LANCZOS
    )
    return PILImage.blend(base, edit.convert("RGB"), alpha)


class CloudflareImageEditService:

    MODEL = "@cf/black-forest-labs/flux-2-klein-4b"

    async def edit_image(
        self,
        image_path: str,
        prompt: str,
        strength: float = 0.7
    ):
        if not settings.CLOUDFLARE_ACCOUNT_ID:
            raise ValueError("Cloudflare Account ID is missing.")

        if not settings.CLOUDFLARE_API_TOKEN:
            raise ValueError("Cloudflare API token is missing.")

        if not prompt or len(prompt) > 2048:
            raise ValueError("Prompt must contain 1 to 2048 characters.")

        input_path = Path(image_path)

        if not input_path.exists():
            raise FileNotFoundError("Reference image not found.")

        # Prepare the reference image (kept for the strength blend below).
        with PILImage.open(input_path) as image:
            source_image = image.convert("RGB")
            source_image.thumbnail((511, 511))

            import io
            buffer = io.BytesIO()
            source_image.save(buffer, format="JPEG")
            image_bytes = buffer.getvalue()

        url = (
            "https://api.cloudflare.com/client/v4/accounts/"
            f"{settings.CLOUDFLARE_ACCOUNT_ID}/ai/run/"
            f"{self.MODEL}"
        )

        data = {
            "prompt": prompt,
            "width": "1024",
            "height": "1024"
        }

        files = {
            "input_image_0": (
                "reference.jpg",
                image_bytes,
                "image/jpeg"
            )
        }

        print("\n[Cloudflare] Starting image editing...")
        print("[Cloudflare] Model:", self.MODEL)

        async with httpx.AsyncClient(timeout=180.0) as client:
            response = await client.post(
                url,
                headers={
                    "Authorization": (
                        f"Bearer {settings.CLOUDFLARE_API_TOKEN}"
                    )
                },
                data=data,
                files=files
            )

        if response.status_code != 200:
            raise RuntimeError(
                f"Cloudflare API error ({response.status_code}): "
                f"{response.text[:1000]}"
            )

        result = response.json()

        if not result.get("success"):
            raise RuntimeError(
                f"Image editing failed: {result.get('errors')}"
            )

        image_base64 = result.get("result", {}).get("image")

        if not image_base64:
            raise RuntimeError("No edited image returned.")

        image_bytes = base64.b64decode(
            image_base64,
            validate=True
        )

        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        with PILImage.open(BytesIO(image_bytes)) as output_image:
            output_image = apply_strength(
                source_image, output_image.convert("RGB"), strength
            )
            width, height = output_image.size

            output_buffer = BytesIO()
            output_image.save(
                output_buffer,
                format="PNG",
                optimize=True
            )
            processed_bytes = output_buffer.getvalue()

        filename = f"{uuid.uuid4()}.png"
        output_path = output_dir / filename

        output_path.write_bytes(processed_bytes)

        print("[Cloudflare] Edited image saved:", filename)

        return {
            "filename": filename,
            "file_path": str(output_path),
            "width": width,
            "height": height
        }


image_edit_service = CloudflareImageEditService()
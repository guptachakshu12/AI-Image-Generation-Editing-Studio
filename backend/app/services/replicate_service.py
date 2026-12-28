
import base64
import uuid
from io import BytesIO
from pathlib import Path

import httpx
from PIL import Image as PILImage, ImageOps

from app.core.config import settings


class CloudflareService:

    QUALITY_STEPS = {
        "standard": 4,
        "high": 8
    }

    async def generate_images(
        self,
        prompt: str,
        negative_prompt: str | None = None,
        width: int = 1024,
        height: int = 1024,
        batch_size: int = 1,
        seed: int | None = None,
        quality: str = "standard"
    ):
        if not settings.CLOUDFLARE_ACCOUNT_ID:
            raise ValueError("Cloudflare Account ID is missing.")

        if not settings.CLOUDFLARE_API_TOKEN:
            raise ValueError("Cloudflare API token is missing.")

        if not prompt or len(prompt) > 2048:
            raise ValueError("Prompt must contain 1 to 2048 characters.")

        if batch_size < 1 or batch_size > 4:
            raise ValueError("Batch size must be between 1 and 4.")

        if quality not in self.QUALITY_STEPS:
            raise ValueError("Quality must be standard or high.")

        if width <= 0 or height <= 0:
            raise ValueError("Image dimensions must be positive.")

        steps = self.QUALITY_STEPS[quality]

        url = (
            "https://api.cloudflare.com/client/v4/accounts/"
            f"{settings.CLOUDFLARE_ACCOUNT_ID}/ai/run/"
            f"{settings.CLOUDFLARE_MODEL}"
        )

        payload = {
            "prompt": prompt,
            "steps": steps
        }

        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        generated_images = []

        print(f"\n[Cloudflare] Generating {batch_size} image(s)...")
        print("[Cloudflare] Model:", settings.CLOUDFLARE_MODEL)
        print("[Cloudflare] Quality:", quality, f"({steps} steps)")
        print(f"[Cloudflare] Output dimensions: {width}x{height}")

        async with httpx.AsyncClient(timeout=180.0) as client:

            for index in range(batch_size):

                print(
                    f"[Cloudflare] Generating image "
                    f"{index + 1}/{batch_size}..."
                )

                response = await client.post(
                    url,
                    headers={
                        "Authorization": (
                            f"Bearer {settings.CLOUDFLARE_API_TOKEN}"
                        ),
                        "Content-Type": "application/json"
                    },
                    json=payload
                )

                if response.status_code != 200:
                    raise RuntimeError(
                        f"Cloudflare API error ({response.status_code}): "
                        f"{response.text[:1000]}"
                    )

                result = response.json()

                if not result.get("success"):
                    raise RuntimeError(
                        f"Cloudflare generation failed: "
                        f"{result.get('errors')}"
                    )

                image_base64 = result.get("result", {}).get("image")

                if not image_base64:
                    raise RuntimeError(
                        "Cloudflare returned no image data."
                    )

                try:
                    image_bytes = base64.b64decode(
                        image_base64,
                        validate=True
                    )

                    with PILImage.open(BytesIO(image_bytes)) as source:
                        image = source.convert("RGB")

                    image = ImageOps.fit(
                        image,
                        (width, height),
                        method=PILImage.Resampling.LANCZOS,
                        centering=(0.5, 0.5)
                    )

                    output_buffer = BytesIO()
                    image.save(
                        output_buffer,
                        format="JPEG",
                        quality=95,
                        optimize=True
                    )

                    processed_bytes = output_buffer.getvalue()

                except Exception as error:
                    raise RuntimeError(
                        "Could not decode or process the generated image."
                    ) from error

                filename = f"{uuid.uuid4()}.jpg"
                file_path = output_dir / filename
                file_path.write_bytes(processed_bytes)

                generated_images.append({
                    "filename": filename,
                    "file_path": str(file_path),
                    "width": image.width,
                    "height": image.height
                })

                print(
                    f"[Cloudflare] Image {index + 1} saved: "
                    f"{filename} ({image.width}x{image.height})"
                )

        print(
            f"[Cloudflare] Batch completed: "
            f"{len(generated_images)} image(s)."
        )

        return generated_images


cloudflare_service = CloudflareService()



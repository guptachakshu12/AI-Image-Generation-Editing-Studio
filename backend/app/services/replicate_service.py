
import base64
import uuid
from pathlib import Path

import httpx

from app.core.config import settings


class CloudflareService:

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
        # Validate Cloudflare credentials.
        if not settings.CLOUDFLARE_ACCOUNT_ID:
            raise ValueError("Cloudflare Account ID is missing.")

        if not settings.CLOUDFLARE_API_TOKEN:
            raise ValueError("Cloudflare API token is missing.")

        if not prompt or len(prompt) > 2048:
            raise ValueError("Prompt must contain 1 to 2048 characters.")

        if batch_size != 1:
            raise ValueError(
                "FLUX.1 Schnell currently supports one image per request "
                "in this integration."
            )

        # Build the Cloudflare API endpoint.
        url = (
            "https://api.cloudflare.com/client/v4/accounts/"
            f"{settings.CLOUDFLARE_ACCOUNT_ID}/ai/run/"
            f"{settings.CLOUDFLARE_MODEL}"
        )

        # FLUX.1 Schnell supports prompt and steps.
        payload = {
            "prompt": prompt,
            "steps": 4
        }

        print("\n[Cloudflare] Starting image generation...")
        print("[Cloudflare] Model:", settings.CLOUDFLARE_MODEL)

        # Send the request asynchronously.
        async with httpx.AsyncClient(timeout=180.0) as client:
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

        # Handle API errors.
        if response.status_code != 200:
            raise RuntimeError(
                f"Cloudflare API error ({response.status_code}): "
                f"{response.text[:1000]}"
            )

        result = response.json()

        if not result.get("success"):
            raise RuntimeError(
                f"Cloudflare generation failed: {result.get('errors')}"
            )

        image_base64 = result.get("result", {}).get("image")

        if not image_base64:
            raise RuntimeError("Cloudflare returned no image data.")

        # Decode the Base64 image.
        try:
            image_bytes = base64.b64decode(
                image_base64,
                validate=True
            )
        except Exception as error:
            raise RuntimeError(
                "Could not decode the generated image."
            ) from error

        # Create the output directory.
        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        # Save the generated JPEG image.
        filename = f"{uuid.uuid4()}.jpg"
        file_path = output_dir / filename
        file_path.write_bytes(image_bytes)

        print("[Cloudflare] Image saved:", filename)

        return [{
            "filename": filename,
            "file_path": str(file_path),
            "width": width,
            "height": height
        }]


cloudflare_service = CloudflareService()

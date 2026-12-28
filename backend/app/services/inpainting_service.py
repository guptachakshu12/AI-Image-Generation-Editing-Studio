
import uuid
from pathlib import Path

import httpx

from app.core.config import settings

class FreeAIInpaintingService:
    API_URL = "https://api.free.ai/v1/image/edit/"

    async def inpaint(
        self,
        image_path: str,
        mask_path: str,
        prompt: str
    ):
        if not settings.FREE_AI_API_KEY:
            raise ValueError("Free.ai API key is not configured.")

        headers = {
            "Authorization": f"Bearer {settings.FREE_AI_API_KEY}"
        }

        data = {
            "prompt": prompt,
            "mode": "inpaint"
        }

        with open(image_path, "rb") as image_file, open(mask_path, "rb") as mask_file:
            files = {
                "image": (
                    Path(image_path).name,
                    image_file,
                    "image/jpeg"
                ),
                "mask": (
                    Path(mask_path).name,
                    mask_file,
                    "image/png"
                )
            }

            async with httpx.AsyncClient(timeout=180) as client:
                response = await client.post(
                    self.API_URL,
                    headers=headers,
                    data=data,
                    files=files
                )

        if response.status_code != 200:
            raise RuntimeError(
                f"Free.ai API error ({response.status_code}): "
                f"{response.text[:1000]}"
            )

        result = response.json()

        output_url = (
            result.get("output_url")
            or result.get("image_url")
        )

        if not output_url and isinstance(result.get("result"), dict):
            output_url = (
                result["result"].get("output_url")
                or result["result"].get("image_url")
            )

        if not output_url:
            raise RuntimeError(
                f"Free.ai did not return an output image URL: {result}"
            )

        async with httpx.AsyncClient(timeout=120) as client:
            output_response = await client.get(output_url)
            output_response.raise_for_status()

        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        filename = f"{uuid.uuid4()}.png"
        file_path = output_dir / filename

        file_path.write_bytes(output_response.content)

        return {
            "filename": filename,
            "file_path": str(file_path)
        }

inpainting_service = FreeAIInpaintingService()
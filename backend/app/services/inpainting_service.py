
import asyncio
import uuid
from pathlib import Path
from urllib.parse import urljoin

import httpx

from app.core.config import settings


class FreeAIInpaintingService:
    API_URL = "https://api.free.ai/v1/image/edit/"
    BASE_URL = "https://free.ai"
    MAX_ATTEMPTS = 90
    POLL_INTERVAL = 3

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

        async with httpx.AsyncClient(timeout=180) as client:
            with (
                open(image_path, "rb") as image_file,
                open(mask_path, "rb") as mask_file
            ):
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

            print(f"[Inpainting] Submission response: {result}")

            output_url = self._extract_output_url(result)

            if not output_url:
                poll_url = result.get("poll_url")

                if not poll_url:
                    raise RuntimeError(
                        f"Free.ai returned no output URL or poll URL: {result}"
                    )

                job_url = urljoin(self.BASE_URL, poll_url)

                print(f"[Inpainting] Job ID: {result.get('job_id')}")
                print(f"[Inpainting] Poll URL: {job_url}")

                output_url = await self._wait_for_job(
                    client=client,
                    job_url=job_url,
                    headers=headers
                )

            image_response = await client.get(
                output_url,
                headers=headers,
                timeout=120
            )
            image_response.raise_for_status()

        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        filename = f"{uuid.uuid4()}.png"
        file_path = output_dir / filename

        file_path.write_bytes(image_response.content)

        print(f"[Inpainting] Image saved: {file_path}")

        return {
            "filename": filename,
            "file_path": str(file_path)
        }

    async def _wait_for_job(
        self,
        client: httpx.AsyncClient,
        job_url: str,
        headers: dict
    ):
        for attempt in range(self.MAX_ATTEMPTS):
            await asyncio.sleep(self.POLL_INTERVAL)

            response = await client.get(
                job_url,
                headers=headers,
                timeout=30
            )

            if response.status_code != 200:
                raise RuntimeError(
                    f"Free.ai job polling error "
                    f"({response.status_code}): {response.text[:1000]}"
                )

            result = response.json()

            print(f"[Inpainting] Job response: {result}")

            job_data = result.get("job", result)

            output_url = self._extract_output_url(job_data)

            if output_url:
                print("[Inpainting] Job completed successfully.")
                return output_url

            status = str(job_data.get("status", "")).lower()

            if status in (
                "failed",
                "error",
                "cancelled",
                "canceled"
            ) or job_data.get("failed"):
                raise RuntimeError(
                    f"Free.ai inpainting job failed: {result}"
                )

            print(
                f"[Inpainting] Processing... "
                f"Attempt {attempt + 1}/{self.MAX_ATTEMPTS}"
            )

        raise TimeoutError(
            "Free.ai inpainting job timed out after polling for 270 seconds."
        )

    @staticmethod
    def _extract_output_url(result: dict):
        if not isinstance(result, dict):
            return None

        for key in ("output_url", "image_url", "url"):
            value = result.get(key)

            if isinstance(value, str) and value.startswith("http"):
                return value

        for key in ("job", "result", "data", "output"):
            nested = result.get(key)

            if isinstance(nested, dict):
                url = FreeAIInpaintingService._extract_output_url(
                    nested
                )

                if url:
                    return url

            elif isinstance(nested, list):
                for item in nested:
                    if isinstance(item, dict):
                        url = FreeAIInpaintingService._extract_output_url(
                            item
                        )

                        if url:
                            return url

                    elif (
                        isinstance(item, str)
                        and item.startswith("http")
                    ):
                        return item

        return None


inpainting_service = FreeAIInpaintingService()

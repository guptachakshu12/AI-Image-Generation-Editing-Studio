
import asyncio
import uuid
from pathlib import Path

from rembg import remove

from app.core.config import settings


class BackgroundRemovalService:

    async def remove_background(self, image_bytes: bytes):
        if not image_bytes:
            raise ValueError("Image file is empty.")

        # Run background removal without blocking the async server.
        output_bytes = await asyncio.to_thread(remove, image_bytes)

        output_dir = Path(settings.GENERATED_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        filename = f"{uuid.uuid4()}.png"
        file_path = output_dir / filename

        file_path.write_bytes(output_bytes)

        return {
            "filename": filename,
            "file_path": str(file_path)
        }


background_removal_service = BackgroundRemovalService()

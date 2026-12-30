
import asyncio
import uuid
import threading
from io import BytesIO
from pathlib import Path

from PIL import Image as PILImage, ImageOps
from rembg import remove, new_session

from app.core.config import settings


class BackgroundRemovalService:

    MAX_DIMENSION = 1280
    MODEL_NAME = "u2netp"

    def __init__(self):
        self.session = None
        self.model_lock = threading.Lock()

    def _get_session(self):
        """Initialize the lightweight model only once."""
        if self.session is None:
            self.session = new_session(self.MODEL_NAME)

        return self.session

    def _process_image(self, image_bytes: bytes) -> dict:
        """Resize, remove background and save the transparent PNG."""

        with self.model_lock:
            with PILImage.open(BytesIO(image_bytes)) as image:
                image = ImageOps.exif_transpose(image)
                image = image.convert("RGB")

                original_width, original_height = image.size

                # Resize large images while preserving aspect ratio.
                image.thumbnail(
                    (self.MAX_DIMENSION, self.MAX_DIMENSION),
                    PILImage.Resampling.LANCZOS
                )

                resized_width, resized_height = image.size

                input_buffer = BytesIO()
                image.save(input_buffer, format="PNG")
                input_bytes = input_buffer.getvalue()

            # Initialize and reuse the lightweight AI model.
            session = self._get_session()

            output_bytes = remove(
                input_bytes,
                session=session
            )

            # Verify and save the generated transparent PNG.
            with PILImage.open(BytesIO(output_bytes)) as output:
                output.load()
                output = output.convert("RGBA")

                output_buffer = BytesIO()
                output.save(output_buffer, format="PNG", optimize=True)
                final_bytes = output_buffer.getvalue()

                output_width, output_height = output.size

            output_dir = Path(settings.GENERATED_DIR)
            output_dir.mkdir(parents=True, exist_ok=True)

            filename = f"{uuid.uuid4()}.png"
            file_path = output_dir / filename

            file_path.write_bytes(final_bytes)

            return {
                "filename": filename,
                "file_path": str(file_path),
                "width": output_width,
                "height": output_height,
                "model": self.MODEL_NAME
            }

    async def remove_background(self, image_bytes: bytes):
        if not image_bytes:
            raise ValueError("Image file is empty.")

        return await asyncio.to_thread(
            self._process_image,
            image_bytes
        )


background_removal_service = BackgroundRemovalService()

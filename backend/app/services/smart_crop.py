"""Frame the full image into aspect-ratio outputs without cropping.

Cloudflare's schnell model returns a fixed-size image, so 16:9/9:16
outputs must be reshaped to the requested dimensions. Cropping (even
face-aware) slices off heads and edge subjects that have no detected
face, so these helpers scale the whole frame to fit and pad the spare
area with a darkened blurred fill of the image itself. Nothing the
model drew is ever cut: Square, Landscape and Portrait all show the
complete picture, with exact output dimensions preserved.
"""

from __future__ import annotations

from PIL import Image as PILImage
from PIL import ImageFilter


def smart_crop_resize(
    image: PILImage.Image, dst_w: int, dst_h: int
) -> tuple[PILImage.Image, dict]:
    """Fit the full frame into (dst_w, dst_h), padding with blurred fill.

    Returns the new image plus {"faces": 0, "box": full-frame} for logs.
    """
    if min(image.width, image.height, dst_w, dst_h) <= 0:
        raise ValueError("Dimensions must be positive.")

    src = image.convert("RGB")
    src_w, src_h = src.size

    if src_w * dst_h == src_h * dst_w:
        out = src.resize((dst_w, dst_h), PILImage.Resampling.LANCZOS)
        return out, {"faces": 0, "box": (0, 0, src_w, src_h)}

    fit_scale = min(dst_w / src_w, dst_h / src_h)
    fit_w = max(1, round(src_w * fit_scale))
    fit_h = max(1, round(src_h * fit_scale))
    fit = src.resize((fit_w, fit_h), PILImage.Resampling.LANCZOS)

    cover_scale = max(dst_w / src_w, dst_h / src_h)
    cover = src.resize(
        (max(1, round(src_w * cover_scale)),
         max(1, round(src_h * cover_scale))),
        PILImage.Resampling.LANCZOS,
    )
    left = (cover.width - dst_w) // 2
    top = (cover.height - dst_h) // 2
    background = cover.crop((left, top, left + dst_w, top + dst_h))
    background = background.filter(
        ImageFilter.GaussianBlur(max(8, min(dst_w, dst_h) // 16))
    )
    black = PILImage.new("RGB", (dst_w, dst_h), (0, 0, 0))
    background = PILImage.blend(background, black, 0.25)

    background.paste(fit, ((dst_w - fit_w) // 2, (dst_h - fit_h) // 2))
    return background, {"faces": 0, "box": (0, 0, src_w, src_h)}

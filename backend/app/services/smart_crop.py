"""Face-aware crop for aspect-ratio framing.

Cloudflare's schnell model returns a fixed square, so 16:9/9:16 outputs
must be cut from it. A blind center cut beheads off-center subjects, so
these helpers slide the cut window over detected faces instead.

Detection must never break generation: any failure yields "no faces",
which falls back to the old center cut.
"""

from __future__ import annotations

import logging
from pathlib import Path

from PIL import Image as PILImage

logger = logging.getLogger(__name__)

# Detection runs on a downscaled copy for speed; boxes scale back up.
_DETECT_WIDTH = 512

# YuNet DNN weights shipped with the service (Haar cascades miss
# AI-generated faces too often to steer framing).
_MODEL_PATH = (
    Path(__file__).parent / "models" / "face_detection_yunet_2023mar.onnx"
)
_SCORE_THRESHOLD = 0.6

_detector = None


def _get_detector(det_w: int, det_h: int):
    """Lazily built YuNet detector, resized to each input."""
    import cv2

    global _detector

    if _detector is None:
        _detector = cv2.FaceDetectorYN_create(
            str(_MODEL_PATH),
            "",
            (det_w, det_h),
            score_threshold=_SCORE_THRESHOLD,
        )
    else:
        _detector.setInputSize((det_w, det_h))

    return _detector


def detect_faces(image: PILImage.Image) -> list[tuple[int, int, int, int]]:
    """Return face boxes as (x, y, w, h) in image pixels.

    Returns [] when OpenCV or the model file is missing, no faces are
    found, or anything goes wrong: callers treat that as "center crop".
    """
    try:
        import cv2
        import numpy as np
    except ImportError:
        return []

    try:
        if not _MODEL_PATH.exists():
            return []

        rgb = image.convert("RGB")
        src_w, src_h = rgb.size
        scale = _DETECT_WIDTH / max(src_w, 1)

        if scale < 1:
            det_w = _DETECT_WIDTH
            det_h = max(1, int(round(src_h * scale)))
            small = rgb.resize((det_w, det_h))
        else:
            det_w, det_h, scale = src_w, src_h, 1.0
            small = rgb

        bgr = cv2.cvtColor(np.array(small), cv2.COLOR_RGB2BGR)
        _, faces = _get_detector(det_w, det_h).detect(bgr)

        if faces is None:
            return []

        return [
            (
                int(face[0] / scale),
                int(face[1] / scale),
                int(face[2] / scale),
                int(face[3] / scale),
            )
            for face in faces
        ]
    except Exception:
        logger.warning(
            "Face detection failed; falling back to center crop.",
            exc_info=True,
        )
        return []


def _axis_center(
    boxes: tuple[tuple[int, int, int, int], ...],
    axis: int,
    src_len: int,
) -> float:
    """Center of the faces' union on one axis, or the image middle."""
    if not boxes:
        return src_len / 2

    if axis == 0:
        starts = [x for (x, _y, _w, _h) in boxes]
        ends = [x + w for (x, _y, w, _h) in boxes]
    else:
        starts = [y for (_x, y, _w, _h) in boxes]
        ends = [y + h for (_x, y, _w, h) in boxes]

    return (min(starts) + max(ends)) / 2


def _offset(slack: int, center: float, window: int) -> int:
    """Window start that centers `center`, clamped inside the image."""
    return min(max(int(round(center - window / 2)), 0), max(slack, 0))


def select_crop_box(
    src_w: int,
    src_h: int,
    dst_w: int,
    dst_h: int,
    boxes: tuple[tuple[int, int, int, int], ...] = (),
) -> tuple[int, int, int, int]:
    """Largest dst-aspect window inside the source as (l, u, r, b).

    Without faces the window is centered (the old behavior); with faces
    it slides toward them, clamped to the image edges.
    """
    if min(src_w, src_h, dst_w, dst_h) <= 0:
        raise ValueError("Dimensions must be positive.")

    if src_w / src_h > dst_w / dst_h:
        # Source is wider: full height, slide horizontally.
        win_w = round(src_h * dst_w / dst_h)
        left = _offset(src_w - win_w, _axis_center(boxes, 0, src_w), win_w)
        return (left, 0, left + win_w, src_h)

    # Source is taller (or equal): full width, slide vertically.
    win_h = round(src_w * dst_h / dst_w)
    top = _offset(src_h - win_h, _axis_center(boxes, 1, src_h), win_h)
    return (0, top, src_w, top + win_h)


def smart_crop_resize(
    image: PILImage.Image, dst_w: int, dst_h: int
) -> tuple[PILImage.Image, dict]:
    """Crop to the dst aspect (face-aware) and resize to exact dims.

    Returns the new image plus {"faces": n, "box": (l, u, r, b)} for logs.
    """
    faces = detect_faces(image)
    box = select_crop_box(
        image.width, image.height, dst_w, dst_h, tuple(faces)
    )
    out = image.crop(box).resize(
        (dst_w, dst_h), PILImage.Resampling.LANCZOS
    )
    return out, {"faces": len(faces), "box": box}

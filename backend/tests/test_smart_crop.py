"""Tests for full-frame aspect fitting (no network, no model calls).

The whole generated frame must survive every ratio: nothing is
cropped, spare area is blurred padding.

Run from app/backend: ./venv/bin/python -m unittest discover -s tests
"""

import unittest

from PIL import Image as PILImage

from app.services.smart_crop import smart_crop_resize


def _marked_frame():
    """1024x1024 red frame with a blue marker where a crop would cut."""
    image = PILImage.new("RGB", (1024, 1024), (255, 0, 0))
    image.paste(PILImage.new("RGB", (20, 20), (0, 0, 255)), (0, 0))
    return image


class FullFrameFitTest(unittest.TestCase):
    def test_landscape_keeps_full_frame(self):
        out, info = smart_crop_resize(_marked_frame(), 1024, 576)
        self.assertEqual(out.size, (1024, 576))
        # Marker at source (0..20, 0..20) lands at x 224..235, y 0..11.
        self.assertEqual(out.getpixel((229, 5)), (0, 0, 255))
        # Center is fitted content, not padding.
        self.assertEqual(out.getpixel((512, 288)), (255, 0, 0))

    def test_portrait_keeps_full_frame(self):
        out, info = smart_crop_resize(_marked_frame(), 576, 1024)
        self.assertEqual(out.size, (576, 1024))
        # Marker lands at x 0..11, y 224..235.
        self.assertEqual(out.getpixel((5, 229)), (0, 0, 255))
        self.assertEqual(out.getpixel((288, 512)), (255, 0, 0))

    def test_padding_is_not_stretch(self):
        out, _ = smart_crop_resize(_marked_frame(), 1024, 576)
        corner = out.getpixel((5, 5))
        self.assertNotEqual(corner, (255, 0, 0))

    def test_same_aspect_is_plain_resize(self):
        image = PILImage.new("RGB", (900, 900), "blue")
        out, info = smart_crop_resize(image, 576, 576)
        self.assertEqual(out.size, (576, 576))
        self.assertEqual(out.getpixel((288, 288)), (0, 0, 255))
        self.assertEqual(info["box"], (0, 0, 900, 900))

    def test_invalid_dimensions_rejected(self):
        image = PILImage.new("RGB", (100, 100), "white")
        with self.assertRaises(ValueError):
            smart_crop_resize(image, 0, 576)


if __name__ == "__main__":
    unittest.main()

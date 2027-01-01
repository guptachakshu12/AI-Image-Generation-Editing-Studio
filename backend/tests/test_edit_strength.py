"""Tests for strength blending on image edits (no network calls).

The edit model ignores strength, so the service blends the AI result
with the user's own photo: 0.1 shows mostly the original, 1.0 the full
edit. These cover the pure helper only.

Run from app/backend: ./venv/bin/python -m unittest discover -s tests
"""

import unittest

from PIL import Image as PILImage
from PIL import ImageChops

from app.services.image_edit_service import apply_strength


def _solid(size, color):
    return PILImage.new("RGB", size, color)


class ApplyStrengthTest(unittest.TestCase):
    def test_zero_returns_original(self):
        source = _solid((200, 100), (255, 0, 0))
        edit = _solid((200, 100), (0, 0, 255))
        out = apply_strength(source, edit, 0.0)
        self.assertIsNone(
            ImageChops.difference(out, source).getbbox()
        )

    def test_one_returns_edit(self):
        source = _solid((200, 100), (255, 0, 0))
        edit = _solid((200, 100), (0, 0, 255))
        out = apply_strength(source, edit, 1.0)
        self.assertIsNone(
            ImageChops.difference(out, edit).getbbox()
        )

    def test_effect_grows_with_strength(self):
        source = _solid((160, 160), (255, 0, 0))
        edit = _solid((160, 160), (0, 0, 255))
        diffs = []
        for strength in (0.1, 0.5, 0.9):
            out = apply_strength(source, edit, strength)
            diff = ImageChops.difference(out, source)
            diffs.append(
                sum(diff.convert("L").getdata()) / len(list(diff.getdata()))
            )
        self.assertEqual(diffs, sorted(diffs))
        self.assertGreater(diffs[0], 0)

    def test_mismatched_sizes_use_edit_frame(self):
        source = _solid((511, 300), (255, 0, 0))
        edit = _solid((1024, 1024), (0, 0, 255))
        out = apply_strength(source, edit, 0.5)
        self.assertEqual(out.size, (1024, 1024))

    def test_strength_out_of_range_is_clamped(self):
        source = _solid((64, 64), (255, 0, 0))
        edit = _solid((64, 64), (0, 0, 255))
        self.assertIsNone(
            ImageChops.difference(
                apply_strength(source, edit, 5.0), edit
            ).getbbox()
        )
        self.assertIsNone(
            ImageChops.difference(
                apply_strength(source, edit, -2.0), source
            ).getbbox()
        )


if __name__ == "__main__":
    unittest.main()

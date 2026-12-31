"""Tests for face-aware aspect cropping (no network, no model calls).

Face positions are synthetic boxes: detection itself is OpenCV's tested
code, and only its no-crash fallback is covered here.

Run from app/backend: ./venv/bin/python -m unittest discover -s tests
"""

import unittest

from PIL import Image as PILImage

from app.services.smart_crop import (
    detect_faces,
    select_crop_box,
    smart_crop_resize,
)


class SelectCropBoxTest(unittest.TestCase):
    def test_landscape_without_faces_is_centered(self):
        # 1024x1024 -> 16:9 window 1024x576, slack 448, top 224.
        self.assertEqual(
            select_crop_box(1024, 1024, 1024, 576),
            (0, 224, 1024, 800),
        )

    def test_portrait_without_faces_is_centered(self):
        # 1024x1024 -> 9:16 window 576x1024, slack 448, left 224.
        self.assertEqual(
            select_crop_box(1024, 1024, 576, 1024),
            (224, 0, 800, 1024),
        )

    def test_square_keeps_full_frame(self):
        self.assertEqual(
            select_crop_box(1024, 1024, 1024, 1024, ((100, 100, 50, 50),)),
            (0, 0, 1024, 1024),
        )

    def test_faces_near_top_shift_window_up(self):
        box = select_crop_box(1024, 1024, 1024, 576, ((400, 50, 120, 120),))
        self.assertEqual(box[1], 0)
        self.assertEqual((box[2] - box[0], box[3] - box[1]), (1024, 576))

    def test_faces_near_bottom_shift_window_down(self):
        box = select_crop_box(
            1024, 1024, 1024, 576, ((400, 850, 120, 120),)
        )
        self.assertEqual(box[3], 1024)
        self.assertEqual((box[2] - box[0], box[3] - box[1]), (1024, 576))

    def test_faces_on_left_shift_portrait_window_left(self):
        box = select_crop_box(1024, 1024, 576, 1024, ((50, 400, 120, 120),))
        self.assertEqual(box[0], 0)
        self.assertEqual((box[2] - box[0], box[3] - box[1]), (576, 1024))

    def test_window_follows_shared_face_height(self):
        box = select_crop_box(
            1024,
            1024,
            1024,
            576,
            ((100, 300, 100, 100), (800, 300, 100, 100)),
        )
        # Union y is 300..400 (center 350): top = 350 - 288 = 62.
        self.assertEqual(box, (0, 62, 1024, 638))

    def test_invalid_dimensions_rejected(self):
        with self.assertRaises(ValueError):
            select_crop_box(1024, 1024, 0, 576)


class SmartCropResizeTest(unittest.TestCase):
    def test_output_has_exact_dims(self):
        image = PILImage.new("RGB", (900, 700), "blue")
        out, info = smart_crop_resize(image, 1024, 576)
        self.assertEqual(out.size, (1024, 576))
        self.assertIn(info["faces"], (0,))
        self.assertEqual(len(info["box"]), 4)

    def test_blank_image_detects_no_faces(self):
        image = PILImage.new("RGB", (400, 400), "white")
        self.assertEqual(detect_faces(image), [])


if __name__ == "__main__":
    unittest.main()

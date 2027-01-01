"""Tests for seed reuse (no network calls; DB is in-memory sqlite).

Same seed + identical settings must return the saved picture; anything
else generates fresh.

Run from app/backend: ./venv/bin/python -m unittest discover -s tests
"""

import tempfile
import unittest
from pathlib import Path

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.database.base import Base
from app.models import Image
from app.services.seed_cache import (
    find_cached_image,
    normalize_negative,
    normalize_prompt,
    resolve_seed,
)


def _image(**overrides):
    params = {
        "user_id": 1,
        "filename": "seed-test.png",
        "file_path": "",
        "prompt": "a robot",
        "negative_prompt": None,
        "style": "realistic",
        "aspect_ratio": "1:1",
        "quality": "standard",
        "seed": 42,
        "model": "test-model",
        "generation_type": "text-to-image",
    }
    params.update(overrides)
    return Image(**params)


COMMON = {
    "prompt": "a robot",
    "negative_prompt": None,
    "style": "realistic",
    "aspect_ratio": "1:1",
    "quality": "standard",
    "seed": 42,
    "model": "test-model",
}


class NormalizeTest(unittest.TestCase):
    def test_prompt_strips_whitespace(self):
        self.assertEqual(normalize_prompt("  a robot\n"), "a robot")

    def test_prompt_matching_stays_case_sensitive(self):
        self.assertNotEqual(normalize_prompt("Robot"), normalize_prompt("robot"))

    def test_blank_negative_becomes_none(self):
        self.assertIsNone(normalize_negative("   "))
        self.assertIsNone(normalize_negative(None))
        self.assertEqual(normalize_negative(" cars "), "cars")

    def test_resolve_seed_passes_explicit_through(self):
        self.assertEqual(resolve_seed(7), 7)

    def test_blank_seed_becomes_random_int(self):
        seed = resolve_seed(None)
        self.assertIsInstance(seed, int)
        self.assertGreaterEqual(seed, 0)


class FindCachedImageTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.Session = async_sessionmaker(
            bind=self.engine, expire_on_commit=False
        )
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    async def asyncTearDown(self):
        await self.engine.dispose()

    def _stored(self, **overrides):
        path = Path(self.tmp.name) / "pic.png"
        path.write_bytes(b"\x89PNG\r\n\x1a\n")
        return _image(file_path=str(path), **overrides)

    async def test_exact_repeat_is_a_hit(self):
        async with self.Session() as session:
            session.add(self._stored())
            await session.commit()

        async with self.Session() as session:
            found = await find_cached_image(
                session, user_id=1, **COMMON
            )
            self.assertIsNotNone(found)
            self.assertEqual(found.seed, 42)

    async def test_different_seed_is_a_miss(self):
        async with self.Session() as session:
            session.add(self._stored())
            await session.commit()
            found = await find_cached_image(
                session, user_id=1, **{**COMMON, "seed": 43}
            )
            self.assertIsNone(found)

    async def test_other_user_is_a_miss(self):
        async with self.Session() as session:
            session.add(self._stored())
            await session.commit()
            found = await find_cached_image(
                session, user_id=2, **COMMON
            )
            self.assertIsNone(found)

    async def test_changed_negative_style_ratio_quality_model_miss(self):
        variants = [
            {"negative_prompt": "cars"},
            {"style": "anime"},
            {"aspect_ratio": "16:9"},
            {"quality": "high"},
            {"model": "other-model"},
            {"prompt": "a robot!"},
        ]
        for variant in variants:
            with self.subTest(variant=variant):
                async with self.Session() as session:
                    session.add(self._stored())
                    await session.commit()
                    found = await find_cached_image(
                        session, user_id=1, **{**COMMON, **variant}
                    )
                    self.assertIsNone(found)

    async def test_deleted_file_is_a_miss(self):
        async with self.Session() as session:
            session.add(_image(file_path="/nonexistent/gone.png"))
            await session.commit()
            found = await find_cached_image(
                session, user_id=1, **COMMON
            )
            self.assertIsNone(found)


if __name__ == "__main__":
    unittest.main()

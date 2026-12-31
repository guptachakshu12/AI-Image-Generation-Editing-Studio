"""Payload tests for the Cloudflare text-to-image service.

Regression cover for: negative_prompt was accepted by
CloudflareService.generate_images but silently dropped instead of
reaching the model. schnell accepts no negative_prompt parameter
(Cloudflare 400), so exclusions are folded into the prompt text; seed
is likewise not sent. HTTP is fully stubbed: these tests never touch
the network and write outputs to a temporary directory only.

Run from app/backend: ./venv/bin/python -m unittest discover -s tests
"""

import base64
import tempfile
import unittest
from unittest import mock

from app.core.config import settings
from app.services.replicate_service import CloudflareService


# A 1x1 transparent PNG, standing in for Cloudflare's image response.
PIXEL_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQG"
    "AhKmMIQAAAABJRU5ErkJggg=="
)


class FakeResponse:
    status_code = 200

    def json(self):
        return {"success": True, "result": {"image": PIXEL_PNG_B64}}


class FakeAsyncClient:
    """Stub for httpx.AsyncClient capturing every posted payload."""

    posts: list = []

    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    async def post(self, url, headers=None, json=None):
        FakeAsyncClient.posts.append({"url": url, "json": json})
        return FakeResponse()


class CloudflarePayloadTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        FakeAsyncClient.posts = []
        self.tmp = tempfile.TemporaryDirectory()
        patches = [
            mock.patch(
                "app.services.replicate_service.httpx.AsyncClient",
                FakeAsyncClient,
            ),
            mock.patch.object(settings, "CLOUDFLARE_ACCOUNT_ID", "test-id"),
            mock.patch.object(settings, "CLOUDFLARE_API_TOKEN", "test-token"),
            mock.patch.object(
                settings, "CLOUDFLARE_MODEL", "test-model"
            ),
            mock.patch.object(settings, "GENERATED_DIR", self.tmp.name),
        ]
        for patcher in patches:
            patcher.start()
            self.addCleanup(patcher.stop)
        self.addCleanup(self.tmp.cleanup)
        self.service = CloudflareService()

    async def generate(self, **kwargs):
        params = {
            "prompt": "a quiet lake at dawn",
            "width": 64,
            "height": 64,
            "batch_size": 1,
            "quality": "standard",
        }
        params.update(kwargs)
        await self.service.generate_images(**params)
        self.assertEqual(len(FakeAsyncClient.posts), 1)
        return FakeAsyncClient.posts[0]["json"]

    async def test_negative_prompt_reaches_payload(self):
        payload = await self.generate(negative_prompt="cars, trees")
        self.assertIn("cars, trees", payload["prompt"])
        self.assertTrue(
            payload["prompt"].startswith("a quiet lake at dawn")
        )

    async def test_no_negative_leaves_prompt_unchanged(self):
        payload = await self.generate(negative_prompt=None)
        self.assertEqual(payload["prompt"], "a quiet lake at dawn")

    async def test_blank_negative_leaves_prompt_unchanged(self):
        payload = await self.generate(negative_prompt="   ")
        self.assertEqual(payload["prompt"], "a quiet lake at dawn")

    async def test_long_negative_is_trimmed_to_limit(self):
        payload = await self.generate(negative_prompt="x" * 3000)
        self.assertLessEqual(len(payload["prompt"]), 2048)
        self.assertTrue(
            payload["prompt"].startswith("a quiet lake at dawn")
        )
        self.assertIn("x", payload["prompt"])

    async def test_seed_is_never_sent(self):
        # schnell rejects seed as an unevaluated property (Cloudflare 400),
        # so it must stay out of the payload even when provided.
        payload = await self.generate(seed=7)
        self.assertNotIn("seed", payload)


if __name__ == "__main__":
    unittest.main()


from google import genai

from app.core.config import settings


class GeminiPromptEnhancer:

    def __init__(self):
        self.client = None

        if settings.GEMINI_API_KEY:
            self.client = genai.Client(
                api_key=settings.GEMINI_API_KEY
            )

    async def enhance_prompt(
        self,
        prompt: str,
        style: str | None = None,
        creativity: float = 0.7
    ):
        if not self.client:
            raise ValueError("Gemini API key is not configured.")

        style_instruction = (
            f"Use the {style} visual style."
            if style else "Choose a suitable visual style."
        )

        instruction = f"""
You are an expert AI image prompt engineer.

Improve the following image generation prompt.

Original prompt: {prompt}

Visual style: {style_instruction}

Creativity level: {creativity}

Instructions:
1. Preserve the user's original idea.
2. Add useful visual details, lighting, composition and atmosphere.
3. Include suitable artistic and quality descriptions.
4. Make the prompt clear and suitable for AI image generation.
5. Do not add explanations or introductions.
6. Return only the enhanced prompt.
"""

        response = await self.client.aio.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=instruction
        )

        enhanced_prompt = (response.text or "").strip()

        if not enhanced_prompt:
            raise RuntimeError("Gemini returned an empty response.")

        return enhanced_prompt


gemini_service = GeminiPromptEnhancer()


from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Image Generation & Editing Studio"
    APP_VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"

    DATABASE_URL: str = "sqlite+aiosqlite:///./studio.db"

    UPLOAD_DIR: str = "uploads"
    GENERATED_DIR: str = "generated"

    # Cloudflare Workers AI settings
    CLOUDFLARE_ACCOUNT_ID: str = ""
    CLOUDFLARE_API_TOKEN: str = ""
    CLOUDFLARE_MODEL: str = "@cf/black-forest-labs/flux-1-schnell"

    # Free.ai inpainting API settings
    FREE_AI_API_KEY: str = ""

    # Gemini AI prompt enhancer settings
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"


    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

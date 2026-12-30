
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Image Generation & Editing Studio"
    APP_VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"

    # Database
    # Local development uses SQLite.
    # Render will override this with PostgreSQL through environment variables.
    DATABASE_URL: str = "sqlite+aiosqlite:///./studio.db"

    # File storage
    UPLOAD_DIR: str = "uploads"
    GENERATED_DIR: str = "generated"

    # CORS
    CORS_ORIGINS: str = (
        "http://localhost:3000,"
        "http://127.0.0.1:3000"
    )

    # Cloudflare Workers AI
    CLOUDFLARE_ACCOUNT_ID: str = ""
    CLOUDFLARE_API_TOKEN: str = ""
    CLOUDFLARE_MODEL: str = "@cf/black-forest-labs/flux-1-schnell"

    # Free.ai
    FREE_AI_API_KEY: str = ""

    # Gemini
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # JWT Authentication
    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Google Authentication
    GOOGLE_CLIENT_ID: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

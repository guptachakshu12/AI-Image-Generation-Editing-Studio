
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from app.core.config import settings
from app.database.init_db import init_db, close_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    Path(settings.GENERATED_DIR).mkdir(parents=True, exist_ok=True)

    await init_db()

    print("AI Image Studio backend started successfully!")

    try:
        yield
    finally:
        await close_db()
        print("AI Image Studio backend shutting down...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered image generation and editing platform",
    lifespan=lifespan
)


@app.get("/")
async def root():
    return {
        "success": True,
        "message": "Welcome to AI Image Generation & Editing Studio"
    }


@app.get("/api/health")
async def health_check():
    return {
        "success": True,
        "status": "healthy",
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION
    }

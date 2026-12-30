
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.init_db import init_db, close_db

from app.routes.generation import router as generation_router
from app.routes.gallery import router as gallery_router
from app.routes.collections import router as collections_router
from app.routes.image_edit import router as image_edit_router
from app.routes.inpainting import router as inpainting_router
from app.routes.background_removal import router as background_removal_router
from app.routes.prompt_enhancer import router as prompt_enhancer_router
from app.routes.generation_history import router as generation_history_router
from app.routes.auth import router as auth_router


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


# Configurable CORS for local development and Render deployment
cors_origins = [
    origin.strip()
    for origin in settings.CORS_ORIGINS.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routes
app.include_router(generation_router)
app.include_router(gallery_router)
app.include_router(collections_router)
app.include_router(image_edit_router)
app.include_router(inpainting_router)
app.include_router(background_removal_router)
app.include_router(prompt_enhancer_router)
app.include_router(generation_history_router)
app.include_router(auth_router)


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

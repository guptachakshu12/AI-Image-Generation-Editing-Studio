
from app.database.base import Base
from app.database.session import engine

# Import models so SQLAlchemy registers their tables.
from app.models import Image, Collection, GenerationHistory


async def init_db():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    print("Database tables created successfully!")


async def close_db():
    await engine.dispose()
    print("Database connection closed.")

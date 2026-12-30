
from sqlalchemy import inspect

from app.database.base import Base
from app.database.session import engine

# Import all models so SQLAlchemy registers their tables.
from app.models import Image, Collection, GenerationHistory, User


def migrate_user_columns(connection):
    inspector = inspect(connection)

    tables = [
        "images",
        "collections",
        "generation_history"
    ]

    existing_tables = inspector.get_table_names()

    for table in tables:
        if table not in existing_tables:
            continue

        existing_columns = {
            column["name"]
            for column in inspector.get_columns(table)
        }

        if "user_id" not in existing_columns:
            connection.exec_driver_sql(
                f'ALTER TABLE "{table}" '
                'ADD COLUMN user_id INTEGER REFERENCES users(id)'
            )

        connection.exec_driver_sql(
            f'CREATE INDEX IF NOT EXISTS '
            f'ix_{table}_user_id ON "{table}" (user_id)'
        )


async def init_db():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
        await connection.run_sync(migrate_user_columns)

    print("Database tables created and migrated successfully!")


async def close_db():
    await engine.dispose()
    print("Database connection closed.")

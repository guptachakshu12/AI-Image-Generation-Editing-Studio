
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models import Collection, Image, User
from app.core.dependencies import get_current_user
from app.schemas.collection import (
    CollectionCreate,
    CollectionUpdate
)

router = APIRouter(
    prefix="/api/collections",
    tags=["Collections"]
)


@router.post("/")
async def create_collection(
    request: CollectionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection = Collection(
        name=request.name,
        description=request.description,
        user_id=current_user.id
    )

    db.add(collection)
    await db.commit()
    await db.refresh(collection)

    return {
        "success": True,
        "message": "Collection created successfully",
        "collection": {
            "id": collection.id,
            "name": collection.name,
            "description": collection.description,
            "created_at": collection.created_at
        }
    }


@router.get("/")
async def get_collections(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Collection)
        .options(selectinload(Collection.images))
        .where(Collection.user_id == current_user.id)
        .order_by(Collection.created_at.desc())
    )

    collections = result.scalars().all()

    return {
        "success": True,
        "total": len(collections),
        "collections": [
            {
                "id": collection.id,
                "name": collection.name,
                "description": collection.description,
                "image_count": len(collection.images),
                "created_at": collection.created_at
            }
            for collection in collections
        ]
    }


# Get one collection with all its images.
@router.get("/{collection_id}")
async def get_collection_details(
    collection_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Collection)
        .options(selectinload(Collection.images))
        .where(
            Collection.id == collection_id,
            Collection.user_id == current_user.id
        )
    )

    collection = result.scalar_one_or_none()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    images = sorted(
        collection.images,
        key=lambda image: image.created_at,
        reverse=True
    )

    return {
        "success": True,
        "collection": {
            "id": collection.id,
            "name": collection.name,
            "description": collection.description,
            "image_count": len(images),
            "created_at": collection.created_at,
            "images": [
                {
                    "id": image.id,
                    "filename": image.filename,
                    "url": f"/api/gallery/{image.id}/file",
                    "prompt": image.prompt,
                    "style": image.style,
                    "generation_type": image.generation_type,
                    "aspect_ratio": image.aspect_ratio,
                    "width": image.width,
                    "height": image.height,
                    "provider": image.provider,
                    "seed": image.seed,
                    "created_at": image.created_at
                }
                for image in images
            ]
        }
    }


@router.put("/{collection_id}")
async def update_collection(
    collection_id: int,
    request: CollectionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Collection).where(
            Collection.id == collection_id,
            Collection.user_id == current_user.id
        )
    )

    collection = result.scalar_one_or_none()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    if request.name is not None:
        collection.name = request.name

    if request.description is not None:
        collection.description = request.description

    await db.commit()
    await db.refresh(collection)

    return {
        "success": True,
        "message": "Collection updated successfully",
        "collection": {
            "id": collection.id,
            "name": collection.name,
            "description": collection.description
        }
    }


@router.delete("/{collection_id}")
async def delete_collection(
    collection_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Collection).where(
            Collection.id == collection_id,
            Collection.user_id == current_user.id
        )
    )

    collection = result.scalar_one_or_none()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    await db.delete(collection)
    await db.commit()

    return {
        "success": True,
        "message": "Collection deleted successfully",
        "collection_id": collection_id
    }


@router.post("/{collection_id}/images/{image_id}")
async def add_image_to_collection(
    collection_id: int,
    image_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection_result = await db.execute(
        select(Collection)
        .options(selectinload(Collection.images))
        .where(
            Collection.id == collection_id,
            Collection.user_id == current_user.id
        )
    )

    collection = collection_result.scalar_one_or_none()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    image_result = await db.execute(
        select(Image).where(
            Image.id == image_id,
            Image.user_id == current_user.id
        )
    )

    image = image_result.scalar_one_or_none()

    if image is None:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    if image not in collection.images:
        collection.images.append(image)

    await db.commit()

    return {
        "success": True,
        "message": "Image added to collection successfully",
        "collection_id": collection_id,
        "image_id": image_id
    }


@router.delete("/{collection_id}/images/{image_id}")
async def remove_image_from_collection(
    collection_id: int,
    image_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Collection)
        .options(selectinload(Collection.images))
        .where(
            Collection.id == collection_id,
            Collection.user_id == current_user.id
        )
    )

    collection = result.scalar_one_or_none()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    image_result = await db.execute(
        select(Image).where(
            Image.id == image_id,
            Image.user_id == current_user.id
        )
    )

    image = image_result.scalar_one_or_none()

    if image is None:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    if image not in collection.images:
        raise HTTPException(
            status_code=404,
            detail="Image is not in this collection"
        )

    collection.images.remove(image)
    await db.commit()

    return {
        "success": True,
        "message": "Image removed from collection successfully",
        "collection_id": collection_id,
        "image_id": image_id
    }

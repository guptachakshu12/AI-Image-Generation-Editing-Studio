
from fastapi import APIRouter, Depends, HTTPException
from google.auth.transport import requests
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)
from app.database.session import get_db
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    GoogleAuthRequest
)
from app.core.dependencies import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/register")
async def register(
    request: RegisterRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(User).where(User.email == request.email)
    )

    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Email is already registered"
        )

    user = User(
        name=request.name,
        email=request.email,
        password_hash=hash_password(request.password)
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id)

    return {
        "success": True,
        "message": "Registration successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


@router.post("/login")
async def login(
    request: LoginRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(User).where(User.email == request.email)
    )

    user = result.scalar_one_or_none()

    if (
        user is None
        or user.password_hash is None
        or not verify_password(
            request.password,
            user.password_hash
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    return {
        "success": True,
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


@router.post("/google")
async def google_login(
    request: GoogleAuthRequest,
    db: AsyncSession = Depends(get_db)
):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=503,
            detail="Google authentication is not configured"
        )

    # Verify Google ID token
    try:
        google_user = id_token.verify_oauth2_token(
            request.id_token,
            requests.Request(),
            settings.GOOGLE_CLIENT_ID
        )

    except ValueError as exc:
        print(
            f"Google token verification failed: {exc}"
        )

        raise HTTPException(
            status_code=401,
            detail="Invalid Google ID token"
        )

    # Verify Google email
    if not google_user.get("email_verified"):
        raise HTTPException(
            status_code=401,
            detail="Google email is not verified"
        )

    google_sub = google_user.get("sub")
    email = google_user.get("email")

    if not google_sub or not email:
        raise HTTPException(
            status_code=401,
            detail="Google account information is incomplete"
        )

    # Check whether this Google account already exists
    result = await db.execute(
        select(User).where(
            User.google_sub == google_sub
        )
    )

    user = result.scalar_one_or_none()

    if user is None:

        # Check whether the email already exists
        result = await db.execute(
            select(User).where(
                User.email == email
            )
        )

        user = result.scalar_one_or_none()

        if user is None:
            # Create a new Google user
            user = User(
                name=google_user.get(
                    "name",
                    "Google User"
                ),
                email=email,
                google_sub=google_sub
            )

            db.add(user)

        else:
            # Link Google account to existing email
            if (
                user.google_sub
                and user.google_sub != google_sub
            ):
                raise HTTPException(
                    status_code=409,
                    detail=(
                        "This email is linked to "
                        "another Google account"
                    )
                )

            user.google_sub = google_sub

        await db.commit()
        await db.refresh(user)

    # Check account status
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    # Generate application JWT
    token = create_access_token(user.id)

    return {
        "success": True,
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


@router.get("/me")
async def get_me(
    current_user: User = Depends(get_current_user)
):
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email
        }
    }

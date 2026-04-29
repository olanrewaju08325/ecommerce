from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import timedelta
import uuid

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserSchema, LoginSchema, TokenSchema, RefreshTokenRequest
from app.services.auth_service import (
    authenticate_user, 
    create_access_token, 
    create_refresh_token,
    rotate_refresh_token,
    revoke_token,
    get_password_hash
)
from app.dependencies import get_current_user, get_current_merchant, require_scope
from app.models.merchant import Merchant
from app.exceptions import DomainException

router = APIRouter(prefix="/auth", tags=["auth"])

class EmailExistsError(DomainException):
    def __init__(self):
        super().__init__(
            type_uri="https://ecommerce.api/errors/email-exists",
            title="Email Already Exists",
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists."
        )

@router.post("/register", response_model=UserSchema, status_code=status.HTTP_201_CREATED)
async def register(
    user_data: UserCreate, 
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("auth:write"))
):
    from sqlalchemy.orm import selectinload
    result = await db.execute(
        select(User)
        .where(User.merchant_id == merchant.id, User.email == user_data.email)
        .options(selectinload(User.roles))
    )
    if result.scalars().first():
        raise EmailExistsError()
        
    new_user = User(
        merchant_id=merchant.id,
        email=user_data.email,
        full_name=user_data.full_name,
        hashed_password=get_password_hash(user_data.password)
    )
    db.add(new_user)
    await db.commit()
    
    # Re-fetch with roles to avoid MissingGreenlet
    result = await db.execute(
        select(User)
        .options(selectinload(User.roles))
        .where(User.id == new_user.id)
    )
    return result.scalars().first()

@router.post("/login", response_model=TokenSchema)
async def login(
    login_data: LoginSchema, 
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("auth:write"))
):
    user = await authenticate_user(db, merchant.id, login_data.email, login_data.password)
    
    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token = await create_refresh_token(db, user.id)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

@router.post("/refresh", response_model=TokenSchema)
async def refresh_token(
    request: RefreshTokenRequest, 
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("auth:write"))
):
    access_token, new_refresh_token = await rotate_refresh_token(db, merchant.id, request.refresh_token)
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: RefreshTokenRequest, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("auth:write"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="User does not belong to this merchant")
        
    await revoke_token(db, merchant.id, request.refresh_token, current_user.id)
    return None

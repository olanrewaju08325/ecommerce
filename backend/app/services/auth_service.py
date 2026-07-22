from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
from fastapi import status
import uuid

from app.config import get_settings
from app.models.user import User, RefreshToken
from app.exceptions import DomainException

settings = get_settings()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
ALGORITHM = "HS256"

class InvalidCredentialsError(DomainException):
    def __init__(self):
        super().__init__(
            type_uri="https://ecommerce.api/errors/invalid-credentials",
            title="Invalid Credentials",
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

class InvalidTokenError(DomainException):
    def __init__(self):
        super().__init__(
            type_uri="https://ecommerce.api/errors/invalid-token",
            title="Invalid Token",
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired"
        )

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def create_refresh_token(db: AsyncSession, user_id: uuid.UUID) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    token = str(uuid.uuid4())
    
    db_token = RefreshToken(
        user_id=user_id,
        token=token,
        expires_at=expires_at
    )
    db.add(db_token)
    await db.commit()
    return token

async def authenticate_user(db: AsyncSession, merchant_id: uuid.UUID, email: str, password: str) -> User:
    from sqlalchemy.orm import selectinload
    result = await db.execute(
        select(User)
        .where(
            User.merchant_id == merchant_id,
            User.email == email, 
            User.is_deleted == False
        )
        .options(selectinload(User.roles))
    )
    user = result.scalars().first()
    if not user:
        raise InvalidCredentialsError()
    if not verify_password(password, user.hashed_password):
        raise InvalidCredentialsError()
    if not user.is_active:
        raise InvalidCredentialsError()
    return user

async def rotate_refresh_token(db: AsyncSession, merchant_id: uuid.UUID, old_token_str: str) -> tuple[str, str]:
    result = await db.execute(
        select(RefreshToken)
        .join(User)
        .where(
            User.merchant_id == merchant_id,
            RefreshToken.token == old_token_str, 
            RefreshToken.revoked == False
        )
    )
    db_token = result.scalars().first()
    
    if not db_token or db_token.expires_at < datetime.now(timezone.utc):
        raise InvalidTokenError()
        
    # Revoke old token
    db_token.revoked = True
    
    # Check if user is still active and not deleted
    user_result = await db.execute(select(User).where(User.id == db_token.user_id))
    user = user_result.scalars().first()
    if not user or user.is_deleted or not user.is_active or user.merchant_id != merchant_id:
        raise InvalidTokenError()
    
    # Create new tokens
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user.id)}, expires_delta=access_token_expires
    )
    new_refresh_token = await create_refresh_token(db, user.id)
    
    return access_token, new_refresh_token

async def revoke_token(db: AsyncSession, merchant_id: uuid.UUID, token_str: str, user_id: uuid.UUID):
    await db.execute(
        update(RefreshToken)
        .where(
            RefreshToken.token == token_str, 
            RefreshToken.user_id == user_id
        )
        .values(revoked=True)
    )
    await db.commit()

async def cleanup_expired_tokens(db: AsyncSession):
    from sqlalchemy import delete
    from datetime import datetime, timezone
    
    # Delete tokens that are expired OR revoked
    query = delete(RefreshToken).where(
        (RefreshToken.expires_at < datetime.now(timezone.utc)) | 
        (RefreshToken.revoked == True)
    )
    await db.execute(query)
    await db.commit()

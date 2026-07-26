from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
from fastapi import status
import uuid
import httpx
import logging

from app.config import get_settings
from app.models.user import User, RefreshToken
from app.exceptions import DomainException
from app.services.email_service import EmailService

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

async def get_location(ip: str) -> str:
    if not ip or ip in ("127.0.0.1", "::1", "localhost"):
        return "Local Network"
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"http://ip-api.com/json/{ip}", timeout=2.0)
            data = resp.json()
            if data.get("status") == "success":
                return f"{data.get('city')}, {data.get('country')}"
    except Exception as e:
        logging.getLogger(__name__).warning(f"Failed to fetch IP location: {e}")
    return "Unknown Location"

async def create_refresh_token(db: AsyncSession, user_id: uuid.UUID, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    token = str(uuid.uuid4())
    
    location = await get_location(ip_address)
    
    # Check if new location
    if location != "Unknown Location" and location != "Local Network":
        result = await db.execute(
            select(RefreshToken.id).where(
                RefreshToken.user_id == user_id,
                RefreshToken.location == location
            ).limit(1)
        )
        if not result.scalars().first():
            # New location!
            user_result = await db.execute(select(User.email).where(User.id == user_id))
            email = user_result.scalars().first()
            if email:
                EmailService.send_new_login_alert(
                    to_email=email,
                    ip=ip_address or "Unknown",
                    location=location,
                    device=user_agent or "Unknown Device"
                )
    
    db_token = RefreshToken(
        user_id=user_id,
        token=token,
        expires_at=expires_at,
        ip_address=ip_address,
        location=location,
        user_agent=user_agent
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

async def rotate_refresh_token(db: AsyncSession, merchant_id: uuid.UUID, old_token_str: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> tuple[str, str]:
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
    new_refresh_token = await create_refresh_token(db, user.id, ip_address, user_agent)
    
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

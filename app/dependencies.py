from fastapi import Depends, status, Header, BackgroundTasks, Request
from uuid import UUID
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import Annotated, Optional

from app.config import get_settings
from app.database import get_db
from app.models.user import User, Role
from app.models.merchant import Merchant, ApiKey
from app.exceptions import DomainException
from app.services.usage_service import UsageService

settings = get_settings()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

class UnauthorizedException(DomainException):
    def __init__(self, detail: str = "Could not validate credentials"):
        super().__init__(
            type_uri="https://ecommerce.api/errors/unauthorized",
            title="Unauthorized",
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail
        )

class ForbiddenException(DomainException):
    def __init__(self, detail: str = "Not enough permissions"):
        super().__init__(
            type_uri="https://ecommerce.api/errors/forbidden",
            title="Forbidden",
            status_code=status.HTTP_403_FORBIDDEN,
            detail=detail
        )

async def decode_user_from_token(db: AsyncSession, token: str) -> Optional[User]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id_str: str = payload.get("sub")
        if user_id_str is None:
            return None
    except JWTError:
        return None
        
    result = await db.execute(
        select(User)
        .options(selectinload(User.roles))
        .where(User.id == user_id_str, User.is_deleted == False)
    )
    user = result.scalars().first()
    
    if user is None or not user.is_active:
        return None
    return user

async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: AsyncSession = Depends(get_db)
) -> User:
    user = await decode_user_from_token(db, token)
    if not user:
        raise UnauthorizedException()
    return user

class PaymentRequiredException(DomainException):
    def __init__(self, detail: str = "Subscription inactive or payment required"):
        super().__init__(
            type_uri="https://ecommerce.api/errors/payment-required",
            title="Payment Required",
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=detail
        )

async def get_current_merchant(
    request: Request,
    background_tasks: BackgroundTasks,
    x_merchant_id: Annotated[UUID, Header(...)],
    x_api_key: Annotated[str, Header(...)],
    db: AsyncSession = Depends(get_db)
) -> Merchant:
    # 1. Fetch Merchant
    result = await db.execute(
        select(Merchant).where(Merchant.id == x_merchant_id)
    )
    merchant = result.scalars().first()
    
    if not merchant:
        raise UnauthorizedException(detail="Invalid Merchant ID or API Key")
        
    # 2. Validate API Key
    import hashlib
    hashed_input = hashlib.sha256(x_api_key.encode()).hexdigest()
    
    result = await db.execute(
        select(ApiKey)
        .where(ApiKey.merchant_id == merchant.id, ApiKey.is_active == True)
    )
    keys = result.scalars().all()
    
    current_key: Optional[ApiKey] = None
    for k in keys:
        if hashed_input == k.key_hashed: 
            current_key = k
            break
            
    if not current_key:
        raise UnauthorizedException(detail="Invalid Merchant ID or API Key")

    # 3. Check Merchant Status (only after key is valid)
    if merchant.status != "active":
        raise PaymentRequiredException()
        
    # Optional: You can attach the key scopes to the merchant object or request state
    request.state.api_key_scopes = current_key.scopes or []
        
    # 3. Check Rate Limit
    await UsageService.check_rate_limit(db, merchant)
    
    # 4. Log Usage (Background)
    background_tasks.add_task(
        UsageService.log_usage,
        merchant_id=merchant.id,
        endpoint=request.url.path,
        method=request.method,
        ip=request.client.host if request.client else None,
        ua=request.headers.get("user-agent")
    )
    
    return merchant

def require_permission(department: str):
    async def permission_checker(current_user: User = Depends(get_current_user)):
        for role in current_user.roles:
            if role.department == "*" or role.department == department:
                return current_user
        raise ForbiddenException()
    return permission_checker

def require_scope(required_scope: str):
    async def scope_checker(request: Request):
        scopes = getattr(request.state, "api_key_scopes", [])
        if "*" in scopes or required_scope in scopes:
            return True
        raise ForbiddenException(detail=f"Missing required scope: {required_scope}")
    return scope_checker

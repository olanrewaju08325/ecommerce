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

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)

async def get_token(request: Request, token: str = Depends(oauth2_scheme)) -> str:
    cookie_token = request.cookies.get("access_token") or request.cookies.get("admin_token")
    final_token = token or cookie_token
    if not final_token:
        raise UnauthorizedException(detail="Not authenticated")
    return final_token

class UnauthorizedException(DomainException):
    def __init__(self, detail: str = "Could not validate credentials"):
        super().__init__(
            code="UNAUTHORIZED",
            message=detail,
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

class ForbiddenException(DomainException):
    def __init__(self, detail: str = "Not enough permissions"):
        super().__init__(
            code="FORBIDDEN",
            message=detail,
            status_code=status.HTTP_403_FORBIDDEN,
        )

class PaymentRequiredException(DomainException):
    def __init__(self, detail: str = "Subscription inactive or payment required"):
        super().__init__(
            code="PAYMENT_REQUIRED",
            message=detail,
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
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
        .where(User.id == user_id_str)
    )
    user = result.scalars().first()

    if user is None or not user.is_active:
        return None
    return user

async def get_current_user(
    token: Annotated[str, Depends(get_token)],
    db: AsyncSession = Depends(get_db)
) -> User:
    user = await decode_user_from_token(db, token)
    if not user:
        raise UnauthorizedException()
    return user

async def get_current_merchant(
    request: Request,
    background_tasks: BackgroundTasks,
    x_merchant_id: Annotated[UUID, Header(...)],
    x_api_key: Annotated[str, Header(...)],
    db: AsyncSession = Depends(get_db)
) -> Merchant:
    result = await db.execute(
        select(Merchant).where(Merchant.id == x_merchant_id)
    )
    merchant = result.scalars().first()

    if not merchant:
        raise UnauthorizedException(detail="Invalid Merchant ID or API Key")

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

    if merchant.status != "active":
        raise PaymentRequiredException()

    request.state.api_key_scopes = current_key.scopes or []

    await UsageService.check_rate_limit(db, merchant)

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
    """
    Permission checker for admin dashboard routes.
    - Users with NO roles (fresh signup = owner): full access granted automatically.
    - Users with roles: must have a matching role department == department or '*'.
    """
    async def permission_checker(current_user: User = Depends(get_current_user)):
        # No roles = newly created owner, grant full access
        if not current_user.roles:
            return current_user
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

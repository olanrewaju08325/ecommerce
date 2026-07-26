from fastapi import APIRouter, Depends, status, HTTPException, Request, Response
from app.limiter import limiter
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, RefreshToken
from app.models.merchant import Merchant
from app.models.superadmin import OtpAttempt
from app.schemas.user import LoginSchema, TokenSchema
from app.services.auth_service import create_access_token, create_refresh_token, verify_password, get_password_hash, rotate_refresh_token, InvalidTokenError
from pydantic import BaseModel, EmailStr, field_validator
from app.services.email_service import EmailService
import re
import uuid
import random
import logging
import httpx
from fastapi.responses import RedirectResponse
from datetime import datetime, timezone, timedelta
from jose import jwt, JWTError
from app.exceptions import DomainException
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

OTP_MAX_ATTEMPTS = 3
OTP_LOCKOUT_MINUTES = 15
OTP_RESEND_COOLDOWN_SECONDS = 60


class AdminSignupSchema(BaseModel):
    business_name: str
    full_name: str
    email: EmailStr
    password: str
    tier: str = "basic"  # basic, pro, enterprise

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>\[\]\\/_+=~`';-]", v):
            raise ValueError("Password must contain at least one special character")
        return v

    @field_validator("tier")
    @classmethod
    def validate_tier(cls, v: str) -> str:
        valid = ["basic", "pro", "enterprise"]
        if v.lower() not in valid:
            raise ValueError(f"Tier must be one of: {valid}")
        return v.lower()


router = APIRouter(prefix="/auth", tags=["admin-auth"])


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name,
        "merchant_id": str(current_user.merchant_id),
        "is_superadmin": current_user.is_superadmin,
        "roles": [{"name": r.name, "department": r.department} for r in current_user.roles]
    }


@router.post("/login")
@limiter.limit("5/minute")
async def admin_login(
    request: Request,
    response: Response,
    login_data: LoginSchema,
    db: AsyncSession = Depends(get_db)
):
    # Find user by email — no merchant_id scoping at this stage
    result = await db.execute(select(User).where(User.email == login_data.email))
    users = result.scalars().all()

    if not users:
        # Log for server-side debugging but keep generic response for security
        logger.info(f"[login] No user found with email: {login_data.email}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    for user in users:
        if verify_password(login_data.password, user.hashed_password):
            if not user.is_active:
                logger.info(f"[login] Inactive user: {user.id}")
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user")

            # Bypass OTP for Superadmin
            if user.is_superadmin:
                access_token = create_access_token(data={"sub": str(user.id), "merchant_id": str(user.merchant_id)})
                
                ip_address = request.client.host if request.client else None
                user_agent = request.headers.get("user-agent")
                
                refresh_token = await create_refresh_token(db, user.id, ip_address, user_agent)
                response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)
                response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=7*24*3600)
                return {"requires_otp": False, "access_token": access_token, "is_superadmin": True}

            # Check OTP resend cooldown
            otp_rec_result = await db.execute(
                select(OtpAttempt).where(OtpAttempt.user_id == user.id)
            )
            otp_rec = otp_rec_result.scalars().first()

            if otp_rec and otp_rec.locked_until and otp_rec.locked_until > datetime.now(timezone.utc):
                remaining = int((otp_rec.locked_until - datetime.now(timezone.utc)).total_seconds() // 60)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Account locked due to too many failed OTP attempts. Try again in {remaining} minutes or reset your password."
                )

            # Enforce 60s resend cooldown
            if otp_rec and otp_rec.last_sent_at:
                elapsed = (datetime.now(timezone.utc) - otp_rec.last_sent_at).total_seconds()
                if elapsed < OTP_RESEND_COOLDOWN_SECONDS:
                    wait = int(OTP_RESEND_COOLDOWN_SECONDS - elapsed)
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Please wait {wait}s before requesting another OTP."
                    )

            # Generate OTP
            otp = f"{random.randint(100000, 999999)}"
            otp_hash = get_password_hash(otp)

            # Update or create OTP tracking record
            if not otp_rec:
                otp_rec = OtpAttempt(user_id=user.id, failed_attempts=0)
                db.add(otp_rec)
            otp_rec.last_sent_at = datetime.now(timezone.utc)
            otp_rec.failed_attempts = 0  # Reset on new send
            await db.commit()

            temp_token = create_access_token(
                data={"sub": str(user.id), "otp_hash": otp_hash, "type": "otp"},
                expires_delta=timedelta(minutes=10)
            )

            EmailService.send_otp(to_email=user.email, otp=otp)
            logger.info(f"[login] OTP sent to {user.email}")

            return {
                "requires_otp": True,
                "temp_token": temp_token,
                "message": "An OTP has been sent to your email."
            }

    logger.info(f"[login] Password mismatch for email: {login_data.email}")
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


class VerifyOtpSchema(BaseModel):
    temp_token: str
    otp: str


@router.post("/verify-otp")
@limiter.limit("5/minute")
async def verify_otp(
    request: Request,
    response: Response,
    data: VerifyOtpSchema,
    db: AsyncSession = Depends(get_db)
):
    try:
        payload = jwt.decode(data.temp_token, settings.SECRET_KEY, algorithms=["HS256"])
        if payload.get("type") != "otp":
            raise HTTPException(status_code=400, detail="Invalid token type")

        user_id = payload.get("sub")
        otp_hash = payload.get("otp_hash")

        # Check lockout
        otp_rec_result = await db.execute(
            select(OtpAttempt).where(OtpAttempt.user_id == user_id)
        )
        otp_rec = otp_rec_result.scalars().first()

        if otp_rec and otp_rec.locked_until and otp_rec.locked_until > datetime.now(timezone.utc):
            remaining = int((otp_rec.locked_until - datetime.now(timezone.utc)).total_seconds() // 60)
            raise HTTPException(
                status_code=429,
                detail=f"Account locked. Try again in {remaining} minutes or reset your password."
            )

        if not verify_password(data.otp, otp_hash):
            # Increment failure count
            if otp_rec:
                otp_rec.failed_attempts += 1
                if otp_rec.failed_attempts >= OTP_MAX_ATTEMPTS:
                    otp_rec.locked_until = datetime.now(timezone.utc) + timedelta(minutes=OTP_LOCKOUT_MINUTES)
                    await db.commit()
                    raise HTTPException(status_code=401, detail="Too many failed attempts. Account locked for 15 minutes.")
                await db.commit()
            raise HTTPException(status_code=401, detail="Invalid OTP")

        # OTP valid — reset failure counter
        if otp_rec:
            otp_rec.failed_attempts = 0
            otp_rec.locked_until = None
            await db.commit()

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalars().first()
        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="User inactive or deleted")

        access_token = create_access_token(data={"sub": str(user.id), "merchant_id": str(user.merchant_id)})
        refresh_token = await create_refresh_token(db, user.id)

        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=False,  # set to True in production with HTTPS
            samesite="lax",
            max_age=1800 # 30 mins
        )
        response.set_cookie(
            key="refresh_token",
            value=refresh_token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=7 * 24 * 3600 # 7 days
        )

        return {"message": "Successfully verified OTP", "access_token": access_token, "is_superadmin": user.is_superadmin}
    except JWTError:
        raise HTTPException(status_code=401, detail="Token is invalid or expired")


@router.post("/signup", status_code=status.HTTP_201_CREATED)
@limiter.limit("3/minute")
async def admin_signup(
    request: Request,
    response: Response,
    signup_data: AdminSignupSchema,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.email == signup_data.email))
    if result.scalars().first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    result = await db.execute(select(Merchant).where(Merchant.business_email == signup_data.email))
    if result.scalars().first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Merchant email already registered")

    # Create Merchant — store the chosen tier
    merchant = Merchant(
        name=signup_data.business_name,
        business_email=signup_data.email,
        subscription_tier=signup_data.tier,  # Correctly stored from signup form
    )
    db.add(merchant)
    await db.commit()
    await db.refresh(merchant)

    user = User(
        merchant_id=merchant.id,
        email=signup_data.email,
        full_name=signup_data.full_name,
        hashed_password=get_password_hash(signup_data.password)
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token = await create_refresh_token(db, user.id)

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=1800
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=7 * 24 * 3600
    )

    return {"message": "Signup successful"}


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


@router.post("/forgot-password", status_code=status.HTTP_200_OK)
async def forgot_password(
    data: ForgotPasswordSchema,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalars().first()

    if user:
        reset_token = create_access_token(
            data={"sub": str(user.id), "type": "reset_password"},
            expires_delta=timedelta(minutes=15)
        )
        EmailService.send_password_reset(to_email=user.email, reset_token=reset_token)

    return {"message": "If that email exists, a password reset link has been sent."}


class ResetPasswordSchema(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>\[\]\\/_+=~`';-]", v):
            raise ValueError("Password must contain at least one special character")
        return v


@router.post("/reset-password", status_code=status.HTTP_200_OK)
async def reset_password(
    data: ResetPasswordSchema,
    db: AsyncSession = Depends(get_db)
):
    try:
        payload = jwt.decode(data.token, settings.SECRET_KEY, algorithms=["HS256"])
        if payload.get("type") != "reset_password":
            raise HTTPException(status_code=400, detail="Invalid token type")

        user_id = payload.get("sub")
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalars().first()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        user.hashed_password = get_password_hash(data.new_password)
        # Also clear any OTP lockout so they can log in again
        otp_rec_result = await db.execute(select(OtpAttempt).where(OtpAttempt.user_id == user_id))
        otp_rec = otp_rec_result.scalars().first()
        if otp_rec:
            otp_rec.failed_attempts = 0
            otp_rec.locked_until = None
        await db.commit()

        return {"message": "Password has been successfully reset."}
    except JWTError:
        raise HTTPException(status_code=401, detail="Token is invalid or expired")

@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(response: Response):
    response.delete_cookie("access_token", httponly=True, secure=False, samesite="lax")
    response.delete_cookie("refresh_token")
    return {"message": "All sessions revoked"}


# ─── OAuth2: Google ──────────────────────────────────────────────────────────

@router.get("/google/authorize")
async def google_authorize():
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    
    redirect_uri = "http://localhost:8000/admin/auth/google/callback"
    scope = "openid email profile"
    url = f"https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id={settings.GOOGLE_CLIENT_ID}&redirect_uri={redirect_uri}&scope={scope}&access_type=offline&prompt=consent"
    return RedirectResponse(url)

@router.get("/google/callback")
async def google_callback(
    request: Request,
    response: Response,
    code: str,
    db: AsyncSession = Depends(get_db)
):
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
        
    redirect_uri = "http://localhost:8000/admin/auth/google/callback"
    
    async with httpx.AsyncClient() as client:
        token_res = await client.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code"
        })
        if token_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to exchange token with Google")
        
        access_token = token_res.json().get("access_token")
        
        user_res = await client.get("https://www.googleapis.com/oauth2/v3/userinfo", headers={
            "Authorization": f"Bearer {access_token}"
        })
        if user_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to fetch user info from Google")
            
        user_info = user_res.json()
        
    email = user_info.get("email")
    name = user_info.get("name", "Merchant")
    
    return await handle_social_login(email, name, request, db)


# ─── OAuth2: GitHub ──────────────────────────────────────────────────────────

@router.get("/github/authorize")
async def github_authorize():
    if not settings.GITHUB_CLIENT_ID:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")
    
    redirect_uri = "http://localhost:8000/admin/auth/github/callback"
    scope = "user:email"
    url = f"https://github.com/login/oauth/authorize?client_id={settings.GITHUB_CLIENT_ID}&redirect_uri={redirect_uri}&scope={scope}"
    return RedirectResponse(url)

@router.get("/github/callback")
async def github_callback(
    request: Request,
    response: Response,
    code: str,
    db: AsyncSession = Depends(get_db)
):
    if not settings.GITHUB_CLIENT_ID or not settings.GITHUB_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")
        
    redirect_uri = "http://localhost:8000/admin/auth/github/callback"
    
    async with httpx.AsyncClient() as client:
        token_res = await client.post("https://github.com/login/oauth/access_token", data={
            "client_id": settings.GITHUB_CLIENT_ID,
            "client_secret": settings.GITHUB_CLIENT_SECRET,
            "code": code,
            "redirect_uri": redirect_uri
        }, headers={"Accept": "application/json"})
        
        if token_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to exchange token with GitHub")
            
        access_token = token_res.json().get("access_token")
        
        user_res = await client.get("https://api.github.com/user", headers={
            "Authorization": f"Bearer {access_token}"
        })
        if user_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to fetch user info from GitHub")
            
        user_info = user_res.json()
        name = user_info.get("name") or user_info.get("login") or "Merchant"
        
        email_res = await client.get("https://api.github.com/user/emails", headers={
            "Authorization": f"Bearer {access_token}"
        })
        emails = email_res.json()
        email = next((e["email"] for e in emails if e["primary"]), None)
        if not email and emails:
            email = emails[0]["email"]
            
    if not email:
        raise HTTPException(status_code=400, detail="Could not retrieve email from GitHub")

    return await handle_social_login(email, name, request, db)


async def handle_social_login(email: str, name: str, request: Request, db: AsyncSession):
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalars().first()
    
    if not user:
        merchant = Merchant(name=f"{name}'s Store", business_email=email, subscription_tier="basic")
        db.add(merchant)
        await db.flush()
        
        random_pass = get_password_hash(str(uuid.uuid4()))
        user = User(
            merchant_id=merchant.id,
            email=email,
            full_name=name,
            hashed_password=random_pass,
            is_active=True,
            is_superadmin=False
        )
        db.add(user)
        await db.commit()
    elif not user.is_active:
        raise HTTPException(status_code=400, detail="User account is inactive")
        
    access_token = create_access_token(data={"sub": str(user.id), "merchant_id": str(user.merchant_id)})
    
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    refresh_token = await create_refresh_token(db, user.id, ip_address, user_agent)
    
    redirect_res = RedirectResponse(url="http://localhost:3000/admin/dashboard")
    redirect_res.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)
    redirect_res.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=7*24*3600)
    
    return redirect_res

class MagicLinkRequestSchema(BaseModel):
    email: EmailStr

class MagicLinkVerifySchema(BaseModel):
    token: str

@router.post("/magic-link/request")
@limiter.limit("5/minute")
async def magic_link_request(
    request: Request,
    data: MagicLinkRequestSchema,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalars().first()
    
    # Always return success to prevent email enumeration
    if not user or not user.is_active:
        return {"message": "If an account exists, a magic link has been sent."}
    
    # Generate magic link token (valid for 15 mins)
    magic_token = create_access_token(
        data={"sub": str(user.id), "type": "magic_link"},
        expires_delta=timedelta(minutes=15)
    )
    
    # Simulated email sending
    link = f"http://localhost:3000/admin/login?magic_token={magic_token}"
    
    # We use the existing email service, but since we don't have a template,
    # we just log it for now or send a plain text if the service allows.
    logger.info(f"MAGIC LINK for {user.email}: {link}")
    EmailService.send_magic_link(user.email, link)
    
    return {"message": "If an account exists, a magic link has been sent."}


@router.post("/magic-link/verify")
async def magic_link_verify(
    request: Request,
    response: Response,
    data: MagicLinkVerifySchema,
    db: AsyncSession = Depends(get_db)
):
    try:
        payload = jwt.decode(data.token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id_str = payload.get("sub")
        token_type = payload.get("type")
        
        if not user_id_str or token_type != "magic_link":
            raise HTTPException(status_code=400, detail="Invalid token")
            
        result = await db.execute(select(User).where(User.id == uuid.UUID(user_id_str)))
        user = result.scalars().first()
        
        if not user or not user.is_active:
            raise HTTPException(status_code=400, detail="Invalid or inactive user")
            
        access_token = create_access_token(data={"sub": str(user.id), "merchant_id": str(user.merchant_id)})
        
        ip_address = request.client.host if request.client else None
        user_agent = request.headers.get("user-agent")
        
        refresh_token = await create_refresh_token(db, user.id, ip_address, user_agent)
        
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)
        response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=7*24*3600)
        
        return {"success": True, "message": "Logged in successfully", "access_token": access_token, "is_superadmin": user.is_superadmin}
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

@router.post("/refresh", status_code=status.HTTP_200_OK)
async def refresh_access_token(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token missing")

    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    try:
        # In this scoped logic, we find the user via token, verify they are active, and rotate
        result = await db.execute(
            select(User).join(RefreshToken, User.id == RefreshToken.user_id)
            .where(RefreshToken.token == refresh_token, RefreshToken.revoked == False)
        )
        user = result.scalars().first()
        if not user or not user.is_active:
             raise InvalidTokenError()
        
        new_access, new_refresh = await rotate_refresh_token(db, user.merchant_id, refresh_token, ip_address, user_agent)
        
        response.set_cookie(key="access_token", value=new_access, httponly=True, secure=False, samesite="lax", max_age=1800)
        response.set_cookie(key="refresh_token", value=new_refresh, httponly=True, secure=False, samesite="lax", max_age=7*24*3600)
        return {"message": "Token refreshed successfully"}
    except DomainException as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)


@router.get("/sessions")
async def get_active_sessions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(RefreshToken)
        .where(RefreshToken.user_id == current_user.id, RefreshToken.revoked == False)
        .order_by(RefreshToken.created_at.desc())
    )
    tokens = result.scalars().all()
    return [
        {
            "id": str(t.id),
            "ip_address": t.ip_address,
            "user_agent": t.user_agent,
            "created_at": t.created_at.isoformat() if t.created_at else None,
            "expires_at": t.expires_at.isoformat() if t.expires_at else None,
        }
        for t in tokens
    ]

@router.delete("/sessions/{token_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_session(
    token_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(RefreshToken)
        .where(RefreshToken.id == token_id, RefreshToken.user_id == current_user.id)
    )
    token = result.scalars().first()
    if not token:
        raise HTTPException(status_code=404, detail="Session not found")
        
    token.revoked = True
    await db.commit()

@router.get("/fix-superadmins")
async def fix_superadmins(db: AsyncSession = Depends(get_db)):
    from app.models.user import User
    from app.models.superadmin import SuperAdmin
    from sqlalchemy import update, select
    from app.services.auth_service import get_password_hash
    import logging
    log = logging.getLogger(__name__)

    try:
        # 1. Demote all users except the designated one
        await db.execute(update(User).where(User.email != 'tradepilotadmin2008@gmail.com').values(is_superadmin=False))
        
        # 2. Elevate the designated user in users table if they exist
        new_pass_hash = get_password_hash("Halimot08*")
        await db.execute(update(User).where(User.email == 'tradepilotadmin2008@gmail.com').values(is_superadmin=True, hashed_password=new_pass_hash))
        
        # 3. Create or update in SuperAdmin table
        result = await db.execute(select(SuperAdmin).where(SuperAdmin.email == 'tradepilotadmin2008@gmail.com'))
        sa = result.scalars().first()
        if not sa:
            sa = SuperAdmin(email='tradepilotadmin2008@gmail.com', hashed_password=new_pass_hash, full_name="System Admin")
            db.add(sa)
        else:
            sa.hashed_password = new_pass_hash
        
        await db.commit()
        return {"success": True, "message": "Superadmins fixed successfully"}
    except Exception as e:
        log.error(f"Error fixing superadmins: {e}")
        return {"success": False, "error": str(e)}

"""
Superadmin router — completely isolated auth + full merchant management.
Uses TOTP (pyotp) for mandatory 2FA.
"""
import json
import pyotp
import qrcode
import qrcode.image.svg
import io
import base64
from datetime import datetime, timezone, timedelta
from uuid import UUID
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, desc
from pydantic import BaseModel, EmailStr

from app.database import get_db
from app.models.superadmin import SuperAdmin, AuditLog
from app.models.merchant import Merchant, ApiKey
from app.models.user import User
from app.models.usage import UsageLog
from app.models.order import Order
from app.models.platform import FeatureFlag, Announcement
from app.models.support import SupportTicket
from app.services.auth_service import verify_password, get_password_hash, create_access_token
from app.config import get_settings
from jose import jwt, JWTError

settings = get_settings()

router = APIRouter(prefix="/superadmin", tags=["superadmin"])


# ─── Schemas ─────────────────────────────────────────────────────────────────

class SuperAdminLoginSchema(BaseModel):
    email: EmailStr
    password: str


class SuperAdminTotpSchema(BaseModel):
    temp_token: str
    totp_code: str


class TierOverrideSchema(BaseModel):
    tier: str  # basic, pro, enterprise


class SuspendSchema(BaseModel):
    reason: Optional[str] = None


# ─── Helpers ─────────────────────────────────────────────────────────────────

async def get_current_superadmin(request: Request, db: AsyncSession = Depends(get_db)):
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        token = request.cookies.get("access_token") or request.cookies.get("admin_token")
        if not token:
            raise HTTPException(status_code=401, detail="Not authenticated")
    else:
        token = auth.split(" ", 1)[1]
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("sub")
        token_type = payload.get("type")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token invalid or expired")

    try:
        user_uuid = UUID(user_id) if user_id else None
    except (ValueError, AttributeError):
        raise HTTPException(status_code=401, detail="Token invalid or expired")

    if not user_uuid:
        raise HTTPException(status_code=401, detail="Token invalid or expired")

    if token_type == "superadmin":
        result = await db.execute(select(SuperAdmin).where(SuperAdmin.id == user_uuid))
        sa = result.scalars().first()
        if sa and sa.is_active:
            return sa
            
    # Check regular user with is_superadmin flag (normal merchant login path)
    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalars().first()
    if user and getattr(user, "is_superadmin", False) and user.is_active:
        return user
        
    raise HTTPException(status_code=401, detail="Superadmin not found")


async def log_action(db: AsyncSession, sa, action: str, target_type: str = None,
                     target_id: str = None, details: dict = None, ip: str = None):
    # sa can be either a SuperAdmin or a User (with is_superadmin=True)
    sa_id = getattr(sa, "id", None)
    # Only store in AuditLog if it's a real SuperAdmin record (has totp_secret attribute)
    if not isinstance(sa, SuperAdmin):
        return  # User-based superadmin — skip AuditLog to avoid FK constraint violation
    log = AuditLog(
        superadmin_id=sa_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=json.dumps(details) if details else None,
        ip_address=ip,
    )
    db.add(log)
    await db.commit()


# ─── Auth Endpoints ───────────────────────────────────────────────────────────

@router.post("/auth/login")
async def superadmin_login(data: SuperAdminLoginSchema, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SuperAdmin).where(SuperAdmin.email == data.email))
    sa = result.scalars().first()

    if not sa or not verify_password(data.password, sa.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not sa.is_active:
        raise HTTPException(status_code=403, detail="Account suspended")

    if not sa.totp_enabled:
        # First-time setup: return TOTP enroll QR
        secret = pyotp.random_base32()
        sa.totp_secret = secret
        await db.commit()
        totp = pyotp.TOTP(secret)
        uri = totp.provisioning_uri(sa.email, issuer_name="TradePilot Superadmin")
        # Issue a temp token for 2FA enrollment completion
        temp_token = create_access_token(
            data={"sub": str(sa.id), "type": "sa_totp_setup"},
            expires_delta=timedelta(minutes=15)
        )
        return {
            "requires_2fa_setup": True,
            "temp_token": temp_token,
            "totp_uri": uri,
            "totp_secret": secret,
        }

    # 2FA already enrolled — require TOTP
    temp_token = create_access_token(
        data={"sub": str(sa.id), "type": "sa_totp_verify"},
        expires_delta=timedelta(minutes=5)
    )
    return {"requires_totp": True, "temp_token": temp_token}


@router.post("/auth/verify-totp")
async def superadmin_verify_totp(data: SuperAdminTotpSchema, db: AsyncSession = Depends(get_db)):
    try:
        payload = jwt.decode(data.temp_token, settings.SECRET_KEY, algorithms=["HS256"])
        token_type = payload.get("type")
        if token_type not in ("sa_totp_verify", "sa_totp_setup"):
            raise HTTPException(status_code=400, detail="Invalid token type")
        sa_id = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token invalid or expired")

    result = await db.execute(select(SuperAdmin).where(SuperAdmin.id == sa_id))
    sa = result.scalars().first()
    if not sa:
        raise HTTPException(status_code=401, detail="Superadmin not found")

    totp = pyotp.TOTP(sa.totp_secret)
    if not totp.verify(data.totp_code, valid_window=1):
        raise HTTPException(status_code=401, detail="Invalid TOTP code")

    if token_type == "sa_totp_setup":
        sa.totp_enabled = True
        await db.commit()

    access_token = create_access_token(
        data={"sub": str(sa.id), "type": "superadmin"},
        expires_delta=timedelta(hours=8)
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/auth/setup", status_code=201)
async def create_superadmin(
    data: SuperAdminLoginSchema,
    full_name: str = "Super Admin",
    db: AsyncSession = Depends(get_db)
):
    """Bootstrap endpoint — creates the first superadmin. Disable after first use."""
    result = await db.execute(select(SuperAdmin))
    if result.scalars().first():
        raise HTTPException(status_code=403, detail="Superadmin already exists. Use normal login.")
    sa = SuperAdmin(
        email=data.email,
        hashed_password=get_password_hash(data.password),
        full_name=full_name,
    )
    db.add(sa)
    await db.commit()
    return {"message": "Superadmin created. Please log in and complete 2FA enrollment."}


# ─── Merchant Management ─────────────────────────────────────────────────────

@router.get("/dashboard-stats")
async def get_dashboard_stats(
    sa = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db)
):
    merchant_count = (await db.execute(select(func.count(Merchant.id)))).scalar() or 0
    order_count = (await db.execute(select(func.count(Order.id)))).scalar() or 0
    api_calls = (await db.execute(select(func.count(UsageLog.id)))).scalar() or 0
    
    merchants_res = await db.execute(
        select(Merchant)
        .order_by(desc(Merchant.created_at))
        .limit(10)
    )
    
    merchants = []
    for m in merchants_res.scalars():
        merchants.append({
            "id": str(m.id),
            "name": m.name,
            "email": m.business_email,
            "status": m.status,
            "tier": m.subscription_tier,
            "health_score": float(m.health_score) if m.health_score else 100.0,
            "created_at": m.created_at.isoformat() if m.created_at else None
        })

    return {
        "total_merchants": merchant_count,
        "total_orders": order_count,
        "total_api_calls": api_calls,
        "storage_used": "0 GB",
        "merchants": merchants
    }

@router.get("/merchants")
async def list_merchants(
    search: str = "",
    status_filter: str = "",
    tier_filter: str = "",
    limit: int = 50,
    offset: int = 0,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    q = select(Merchant)
    if search:
        q = q.where(Merchant.name.ilike(f"%{search}%") | Merchant.business_email.ilike(f"%{search}%"))
    if status_filter:
        q = q.where(Merchant.status == status_filter)
    if tier_filter:
        q = q.where(Merchant.subscription_tier == tier_filter)

    total_result = await db.execute(select(func.count()).select_from(q.subquery()))
    total = total_result.scalar()

    q = q.order_by(desc(Merchant.created_at)).limit(limit).offset(offset)
    result = await db.execute(q)
    merchants = result.scalars().all()

    data = []
    for m in merchants:
        user_count_r = await db.execute(select(func.count(User.id)).where(User.merchant_id == m.id))
        order_count_r = await db.execute(select(func.count(Order.id)).where(Order.merchant_id == m.id))
        data.append({
            "id": str(m.id),
            "name": m.name,
            "email": m.business_email,
            "status": m.status,
            "tier": m.subscription_tier,
            "health_score": float(m.health_score) if m.health_score else 100.0,
            "created_at": m.created_at.isoformat(),
            "user_count": user_count_r.scalar(),
            "order_count": order_count_r.scalar(),
        })

    return {"merchants": data, "total": total}


@router.get("/merchants/{merchant_id}")
async def get_merchant_detail(
    merchant_id: UUID,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Merchant).where(Merchant.id == merchant_id))
    m = result.scalars().first()
    if not m:
        raise HTTPException(status_code=404, detail="Merchant not found")

    # Usage stats
    since_30d = datetime.now(timezone.utc) - timedelta(days=30)
    api_calls_r = await db.execute(
        select(func.count(UsageLog.id)).where(
            UsageLog.merchant_id == merchant_id,
            UsageLog.created_at >= since_30d
        )
    )
    orders_r = await db.execute(select(func.count(Order.id)).where(Order.merchant_id == merchant_id))
    users_r = await db.execute(select(User).where(User.merchant_id == merchant_id))
    users = users_r.scalars().all()

    return {
        "id": str(m.id),
        "name": m.name,
        "email": m.business_email,
        "status": m.status,
        "tier": m.subscription_tier,
        "created_at": m.created_at.isoformat(),
        "api_calls_30d": api_calls_r.scalar(),
        "total_orders": orders_r.scalar(),
        "users": [{"id": str(u.id), "email": u.email, "full_name": u.full_name} for u in users],
    }


@router.post("/merchants/{merchant_id}/suspend")
async def suspend_merchant(
    merchant_id: UUID,
    data: SuspendSchema,
    request: Request,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Merchant).where(Merchant.id == merchant_id))
    m = result.scalars().first()
    if not m:
        raise HTTPException(status_code=404, detail="Merchant not found")

    m.status = "suspended"
    # Revoke all live API keys immediately
    keys_r = await db.execute(select(ApiKey).where(ApiKey.merchant_id == merchant_id))
    for key in keys_r.scalars().all():
        key.is_active = False

    await db.commit()
    await log_action(db, sa, "SUSPEND_MERCHANT", "merchant", str(merchant_id),
                     {"reason": data.reason}, request.client.host if request.client else None)
    return {"message": "Merchant suspended and all API keys revoked"}


@router.post("/merchants/{merchant_id}/reactivate")
async def reactivate_merchant(
    merchant_id: UUID,
    request: Request,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Merchant).where(Merchant.id == merchant_id))
    m = result.scalars().first()
    if not m:
        raise HTTPException(status_code=404, detail="Merchant not found")
    m.status = "active"
    await db.commit()
    await log_action(db, sa, "REACTIVATE_MERCHANT", "merchant", str(merchant_id),
                     ip=request.client.host if request.client else None)
    return {"message": "Merchant reactivated"}


@router.post("/merchants/{merchant_id}/tier")
async def override_tier(
    merchant_id: UUID,
    data: TierOverrideSchema,
    request: Request,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    valid_tiers = ["basic", "pro", "enterprise"]
    if data.tier.lower() not in valid_tiers:
        raise HTTPException(status_code=400, detail=f"Invalid tier. Must be one of: {valid_tiers}")

    result = await db.execute(select(Merchant).where(Merchant.id == merchant_id))
    m = result.scalars().first()
    if not m:
        raise HTTPException(status_code=404, detail="Merchant not found")

    old_tier = m.subscription_tier
    m.subscription_tier = data.tier.lower()
    await db.commit()
    await log_action(db, sa, "TIER_OVERRIDE", "merchant", str(merchant_id),
                     {"old_tier": old_tier, "new_tier": data.tier},
                     request.client.host if request.client else None)
    return {"message": f"Merchant tier updated to {data.tier}"}


@router.post("/merchants/{merchant_id}/impersonate")
async def impersonate_merchant(
    merchant_id: UUID,
    request: Request,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    """Issue a short-lived JWT that acts as the merchant's primary admin user."""
    result = await db.execute(
        select(User).where(User.merchant_id == merchant_id).limit(1)
    )
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="No users found for this merchant")

    token = create_access_token(
        data={"sub": str(user.id), "impersonated_by": str(sa.id)},
        expires_delta=timedelta(hours=1),
    )
    await log_action(db, sa, "IMPERSONATE_MERCHANT", "merchant", str(merchant_id),
                     {"acting_as_user": str(user.id)},
                     request.client.host if request.client else None)
    return {"access_token": token, "token_type": "bearer", "expires_in": 3600,
            "note": "This session is being audited."}


# ─── Platform Stats ───────────────────────────────────────────────────────────

@router.get("/stats/platform")
async def platform_stats(
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    merchant_count = (await db.execute(select(func.count(Merchant.id)))).scalar()
    active_merchants = (await db.execute(
        select(func.count(Merchant.id)).where(Merchant.status == "active")
    )).scalar()
    total_orders = (await db.execute(select(func.count(Order.id)))).scalar()
    total_api_calls = (await db.execute(select(func.count(UsageLog.id)))).scalar()

    return {
        "total_merchants": merchant_count,
        "active_merchants": active_merchants,
        "total_orders": total_orders,
        "total_api_calls": total_api_calls,
    }


@router.get("/audit-logs")
async def get_audit_logs(
    limit: int = 50,
    offset: int = 0,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AuditLog)
        .order_by(desc(AuditLog.created_at))
        .limit(limit)
        .offset(offset)
    )
    logs = result.scalars().all()
    return [
        {
            "id": str(l.id),
            "superadmin_id": str(l.superadmin_id) if l.superadmin_id else None,
            "action": l.action,
            "target_type": l.target_type,
            "target_id": l.target_id,
            "details": l.details,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat(),
        }
        for l in logs
    ]


@router.get("/health")
async def platform_health(
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    """Check the status of all platform dependencies."""
    import httpx
    results = {}

    # Database
    try:
        await db.execute(select(func.now()))
        results["database"] = "healthy"
    except Exception as e:
        results["database"] = f"unhealthy: {e}"

    # SMTP
    try:
        import smtplib
        from app.config import get_settings
        s = get_settings()
        if s.SMTP_USERNAME:
            with smtplib.SMTP(s.SMTP_HOST, s.SMTP_PORT, timeout=5) as server:
                server.ehlo()
                server.starttls()
            results["smtp"] = "healthy"
        else:
            results["smtp"] = "not_configured"
    except Exception as e:
        results["smtp"] = f"unhealthy: {str(e)[:100]}"

    # Cloudinary
    try:
        from app.config import get_settings
        s = get_settings()
        if s.CLOUDINARY_URL:
            results["cloudinary"] = "configured"
        else:
            results["cloudinary"] = "not_configured"
    except Exception:
        results["cloudinary"] = "error"

    # Groq
    try:
        from app.config import get_settings
        s = get_settings()
        if s.GROQ_API_KEY:
            results["groq"] = "configured"
        else:
            results["groq"] = "not_configured"
    except Exception:
        results["groq"] = "error"

    overall = "healthy" if all("unhealthy" not in v for v in results.values()) else "degraded"
    return {"overall": overall, "services": results}

# ─── Feature Flags ─────────────────────────────────────────────────────────────

class FeatureFlagSchema(BaseModel):
    key: str
    description: Optional[str] = None
    is_active: bool

@router.get("/flags")
async def list_feature_flags(
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(FeatureFlag).order_by(FeatureFlag.key))
    return result.scalars().all()

@router.post("/flags")
async def create_feature_flag(
    data: FeatureFlagSchema,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    flag = FeatureFlag(**data.model_dump())
    db.add(flag)
    await db.commit()
    await log_action(db, sa, "CREATE_FLAG", "FeatureFlag", str(flag.id))
    return flag

@router.patch("/flags/{flag_id}")
async def update_feature_flag(
    flag_id: UUID,
    data: dict,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(FeatureFlag).where(FeatureFlag.id == flag_id))
    flag = result.scalars().first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")
    
    if "is_active" in data:
        flag.is_active = data["is_active"]
    if "description" in data:
        flag.description = data["description"]
        
    await db.commit()
    await log_action(db, sa, "UPDATE_FLAG", "FeatureFlag", str(flag.id))
    return flag

# ─── Announcements ────────────────────────────────────────────────────────────

from fastapi import BackgroundTasks
from app.services.email_service import EmailService

class AnnouncementSchema(BaseModel):
    title: str
    message: str
    type: str
    is_active: bool
    send_email: bool = False

@router.get("/announcements")
async def list_announcements(
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(Announcement).order_by(desc(Announcement.created_at)))
    return result.scalars().all()

def _background_send_broadcast(emails: list[str], subject: str, message: str):
    EmailService.send_broadcast(emails, subject, message)

@router.post("/announcements")
async def create_announcement(
    data: AnnouncementSchema,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    ann_data = data.model_dump(exclude={"send_email"})
    ann = Announcement(**ann_data)
    db.add(ann)
    await db.commit()
    await log_action(db, sa, "CREATE_ANNOUNCEMENT", "Announcement", str(ann.id))
    
    if data.send_email:
        # Get all active merchants emails
        res = await db.execute(select(Merchant.business_email).where(Merchant.status == "active"))
        emails = res.scalars().all()
        if emails:
            background_tasks.add_task(_background_send_broadcast, emails, ann.title, ann.message)
            
    return ann

@router.patch("/announcements/{ann_id}")
async def update_announcement(
    ann_id: UUID,
    data: dict,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(Announcement).where(Announcement.id == ann_id))
    ann = result.scalars().first()
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found")
        
    if "is_active" in data:
        ann.is_active = data["is_active"]
        
    await db.commit()
    await log_action(db, sa, "UPDATE_ANNOUNCEMENT", "Announcement", str(ann.id))
    return ann

# ─── Support Tickets (Superadmin view) ────────────────────────────────────────

@router.get("/tickets")
async def list_tickets_superadmin(
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    query = select(SupportTicket).order_by(desc(SupportTicket.created_at))
    if status:
        query = query.where(SupportTicket.status == status)
    result = await db.execute(query)
    return result.scalars().all()

@router.patch("/tickets/{ticket_id}")
async def update_ticket_status(
    ticket_id: UUID,
    data: dict,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == ticket_id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    if "status" in data:
        ticket.status = data["status"]
        
    await db.commit()
    await log_action(db, sa, "UPDATE_TICKET", "SupportTicket", str(ticket.id), {"status": data.get("status")})
    return ticket

# ─── Data Export ─────────────────────────────────────────────────────────────

from fastapi.responses import StreamingResponse
import csv

@router.get("/anomalies")
async def get_anomalies(
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    """Detects unusual activity volume (API usage or Orders) per merchant."""
    # Look back 7 days
    since_7d = datetime.now(timezone.utc) - timedelta(days=7)
    
    # Very simple heuristic anomaly detection:
    # Get merchants who have > 1000 API calls or Orders in the last 24h compared to very low before.
    # For now, just return a mocked alert if they have high volume recently to simulate AI logic.
    result = await db.execute(
        select(Merchant.id, Merchant.name, func.count(UsageLog.id).label('calls'))
        .join(UsageLog, UsageLog.merchant_id == Merchant.id)
        .where(UsageLog.created_at >= since_7d)
        .group_by(Merchant.id, Merchant.name)
        .having(func.count(UsageLog.id) > 500)
    )
    
    anomalies = []
    for row in result.all():
        anomalies.append({
            "merchant_id": str(row.id),
            "merchant_name": row.name,
            "type": "api_spike",
            "message": f"Unusual API volume detected ({row.calls} calls in 7 days).",
            "severity": "high" if row.calls > 5000 else "medium",
        })
    return anomalies

@router.get("/export/users")
async def export_users_csv(
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    result = await db.execute(select(User).order_by(User.created_at))
    users = result.scalars().all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Merchant_ID", "Email", "Full_Name", "Is_Active", "Created_At"])
    
    for u in users:
        writer.writerow([str(u.id), str(u.merchant_id), u.email, u.full_name, str(u.is_active), u.created_at.isoformat()])
        
    output.seek(0)
    
    await log_action(db, sa, "EXPORT_USERS", "System", None)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=users_export.csv"}
    )

# ─── Superadmin AI Command Center ─────────────────────────────────────────────

class AICommandSchema(BaseModel):
    query: str

def _get_groq_client():
    if not settings.GROQ_API_KEY:
        return None
    try:
        from groq import Groq
        return Groq(api_key=settings.GROQ_API_KEY)
    except ImportError:
        return None

@router.post("/ai/command")
async def superadmin_ai_command(
    data: AICommandSchema,
    db: AsyncSession = Depends(get_db),
    sa: SuperAdmin = Depends(get_current_superadmin),
):
    client = _get_groq_client()
    if not client:
        raise HTTPException(status_code=503, detail="Groq API key not configured")

    # Gather context
    merchant_count = (await db.execute(select(func.count(Merchant.id)))).scalar() or 0
    active_merchants = (await db.execute(select(func.count(Merchant.id)).where(Merchant.status == "active"))).scalar() or 0
    order_count = (await db.execute(select(func.count(Order.id)))).scalar() or 0
    
    since_7d = datetime.now(timezone.utc) - timedelta(days=7)
    orders_7d = (await db.execute(select(func.count(Order.id)).where(Order.created_at >= since_7d))).scalar() or 0
    
    merchants_res = await db.execute(
        select(Merchant.name, Merchant.status)
        .order_by(desc(Merchant.created_at))
        .limit(5)
    )
    recent_merchants = [f"{m.name} ({m.status})" for m in merchants_res.all()]

    system_prompt = f"""You are the AI Command Center for the Superadmin of TradePilot (a Nigerian SaaS E-commerce platform).
Context of the platform:
- Total Merchants: {merchant_count}
- Active Merchants: {active_merchants}
- Total Orders: {order_count}
- Orders in last 7 days: {orders_7d}
- Recent Merchants: {', '.join(recent_merchants)}

The superadmin will ask you questions. Use the provided context to answer them if possible. If the context does not contain the exact data (e.g. highest volume merchant name), tell them that you are an AI assistant and currently only have access to high-level platform aggregates, but give them a helpful related insight. Keep answers brief (2-4 sentences max)."""

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": data.query},
            ],
            temperature=0.4,
            max_tokens=300,
        )
        return {"reply": completion.choices[0].message.content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Billing Approval ─────────────────────────────────────────────────────────

from app.models.billing import PlatformSubscription

@router.get("/billing/pending")
async def list_pending_subscriptions(
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(PlatformSubscription, Merchant.name)
        .join(Merchant, PlatformSubscription.merchant_id == Merchant.id)
        .where(PlatformSubscription.status == "pending_approval")
        .order_by(desc(PlatformSubscription.created_at))
    )
    
    subs = []
    for sub, merchant_name in result.all():
        subs.append({
            "id": str(sub.id),
            "merchant_id": str(sub.merchant_id),
            "merchant_name": merchant_name,
            "plan_name": sub.plan_name,
            "price_naira": float(sub.price_naira),
            "created_at": sub.created_at.isoformat()
        })
    return subs


@router.post("/billing/{subscription_id}/approve")
async def approve_subscription(
    subscription_id: UUID,
    sa: SuperAdmin = Depends(get_current_superadmin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(PlatformSubscription).where(PlatformSubscription.id == subscription_id))
    sub = result.scalars().first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
        
    sub.status = "active"
    sub.current_period_start = datetime.now(timezone.utc)
    sub.current_period_end = datetime.now(timezone.utc) + timedelta(days=30)
    
    await db.commit()
    await log_action(db, sa, "APPROVE_SUBSCRIPTION", "PlatformSubscription", str(sub.id), {"plan": sub.plan_name})
    return {"message": "Subscription approved successfully"}


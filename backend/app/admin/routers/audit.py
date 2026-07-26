from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.audit import MerchantAuditLog

router = APIRouter(prefix="/audit", tags=["admin-audit"])

@router.get("/")
async def get_audit_logs(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(MerchantAuditLog)
        .where(MerchantAuditLog.merchant_id == current_user.merchant_id)
        .order_by(MerchantAuditLog.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    logs = result.scalars().all()
    
    return [
        {
            "id": str(log.id),
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "details": log.details,
            "ip_address": log.ip_address,
            "created_at": log.created_at,
            "user_id": str(log.user_id) if log.user_id else None
        }
        for log in logs
    ]

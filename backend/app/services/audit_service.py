import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit import MerchantAuditLog
from fastapi import Request

async def log_audit(
    db: AsyncSession,
    merchant_id: uuid.UUID,
    action: str,
    resource_type: str,
    resource_id: str = None,
    details: dict = None,
    user_id: uuid.UUID = None,
    request: Request = None
):
    ip_address = None
    if request and request.client:
        ip_address = request.client.host

    log_entry = MerchantAuditLog(
        merchant_id=merchant_id,
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else None,
        details=details or {},
        ip_address=ip_address
    )
    db.add(log_entry)
    # Note: we typically don't await db.commit() here if we want it to be part of the caller's transaction

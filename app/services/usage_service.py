from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status

from app.models.usage import UsageLog
from app.models.merchant import Merchant

class UsageService:
    TIER_LIMITS = {
        "basic": 1000,
        "pro": 10000,
        "enterprise": 1000000
    }

    @staticmethod
    async def log_usage(
        merchant_id: UUID,
        endpoint: str,
        method: str,
        status_code: int = 200,
        ip: str = None,
        ua: str = None
    ):
        from app.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db:
            log = UsageLog(
                merchant_id=merchant_id,
                endpoint=endpoint,
                method=method,
                status_code=status_code,
                ip_address=ip,
                user_agent=ua
            )
            db.add(log)
            await db.commit()

    @staticmethod
    async def check_rate_limit(db: AsyncSession, merchant: Merchant):
        """
        Checks if the merchant has exceeded their daily rate limit.
        """
        tier = merchant.subscription_tier.lower()
        limit = UsageService.TIER_LIMITS.get(tier, 1000)
        
        # Count requests in the last 24 hours
        since = datetime.now(timezone.utc) - timedelta(days=1)
        
        query = (
            select(func.count(UsageLog.id))
            .where(UsageLog.merchant_id == merchant.id, UsageLog.created_at >= since)
        )
        
        result = await db.execute(query)
        count = result.scalar() or 0
        
        if count >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded for {tier} tier ({limit} req/day). Please upgrade."
            )
        
        return count

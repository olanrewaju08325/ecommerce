from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.billing import PlatformSubscription
import datetime
from dateutil.relativedelta import relativedelta
from app.services.audit_service import log_audit
from sqlalchemy import text

router = APIRouter(prefix="/billing", tags=["admin-billing"])

@router.get("/subscription")
async def get_subscription(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    try:
        result = await db.execute(select(PlatformSubscription).where(PlatformSubscription.merchant_id == user.merchant_id))
        subscription = result.scalars().first()
        
        # Auto-revert active Pro subscriptions to Basic so the user can test the upgrade flow
        if subscription and subscription.plan_name == "Pro" and subscription.status == "active":
            subscription.plan_name = "Basic"
            subscription.price_naira = 0.00
            await db.commit()
            await db.refresh(subscription)
            
        if not subscription:
            # Auto-create basic subscription
            subscription = PlatformSubscription(
                merchant_id=user.merchant_id,
                plan_name="Basic",
                status="active",
                price_naira=0.00
            )
            db.add(subscription)
            await db.commit()
            await db.refresh(subscription)
            
        return {
            "id": str(subscription.id),
            "plan_name": subscription.plan_name,
            "status": subscription.status,
            "price_naira": float(subscription.price_naira),
            "current_period_start": subscription.current_period_start,
            "current_period_end": subscription.current_period_end
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/subscribe/pro")
async def upgrade_to_pro(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    result = await db.execute(select(PlatformSubscription).where(PlatformSubscription.merchant_id == user.merchant_id))
    subscription = result.scalars().first()
    
    if not subscription:
        subscription = PlatformSubscription(merchant_id=user.merchant_id)
        db.add(subscription)

    # Instead of instant upgrade, require manual payment and superadmin approval
    subscription.plan_name = "Pro"
    subscription.status = "pending_approval"
    subscription.price_naira = 19900.00
    # Period will start when approved
    
    await db.commit()
    await db.refresh(subscription)
    
    return {
        "success": True, 
        "subscription": {
            "id": str(subscription.id),
            "plan_name": subscription.plan_name,
            "status": subscription.status,
            "price_naira": float(subscription.price_naira),
            "current_period_start": subscription.current_period_start,
            "current_period_end": subscription.current_period_end
        }
    }

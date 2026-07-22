from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timedelta, timezone

from app.database import get_db
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.usage import UsageLog
from app.models.merchant import Merchant
from app.services.usage_service import UsageService
from app.dependencies import require_permission

router = APIRouter(prefix="/analytics", tags=["admin-analytics"])

@router.get("/revenue")
async def get_revenue_analytics(
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics"))
):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    
    query = (
        select(
            func.date_trunc('day', Order.created_at).label('date'),
            func.sum(Order.total_amount).label('revenue')
        )
        .where(Order.merchant_id == user.merchant_id, Order.status == 'completed', Order.created_at >= since)
        .group_by(text('date'))
        .order_by(text('date'))
    )
    
    result = await db.execute(query)
    data = [{"date": row.date, "revenue": float(row.revenue)} for row in result]
    return data

@router.get("/top-products")
async def get_top_products(
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics"))
):
    query = (
        select(
            OrderItem.product_id,
            func.sum(OrderItem.quantity).label('total_qty')
        )
        .join(Order)
        .where(Order.merchant_id == user.merchant_id, Order.status == 'completed')
        .group_by(OrderItem.product_id)
        .order_by(text('total_qty DESC'))
        .limit(limit)
    )
    
    result = await db.execute(query)
    data = [{"product_id": row.product_id, "quantity": int(row.total_qty)} for row in result]
    return data

@router.get("/orders-summary")
async def get_orders_summary(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics"))
):
    query = (
        select(
            Order.status,
            func.count(Order.id).label('count')
        )
        .where(Order.merchant_id == user.merchant_id)
        .group_by(Order.status)
    )
    
    result = await db.execute(query)
    data = {row.status: row.count for row in result}
    return data

@router.get("/dashboard-summary")
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics"))
):
    # Get Merchant tier
    merchant_res = await db.execute(select(Merchant.subscription_tier).where(Merchant.id == user.merchant_id))
    tier = merchant_res.scalar() or "basic"
    tier = tier.lower()
    daily_limit = UsageService.TIER_LIMITS.get(tier, 1000)

    # Time boundaries
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # 1. Requests today
    req_today_res = await db.execute(
        select(func.count(UsageLog.id))
        .where(UsageLog.merchant_id == user.merchant_id, UsageLog.created_at >= today_start)
    )
    requests_today = req_today_res.scalar() or 0
    
    # 2. Requests this month
    req_month_res = await db.execute(
        select(func.count(UsageLog.id))
        .where(UsageLog.merchant_id == user.merchant_id, UsageLog.created_at >= month_start)
    )
    requests_this_month = req_month_res.scalar() or 0
    
    # 3. Quota remaining
    quota_remaining = max(0, daily_limit - requests_today)
    
    # 4. Total products
    prod_res = await db.execute(
        select(func.count(Product.id))
        .where(Product.merchant_id == user.merchant_id)
    )
    total_products = prod_res.scalar() or 0
    
    # 5. Total orders
    orders_res = await db.execute(
        select(func.count(Order.id))
        .where(Order.merchant_id == user.merchant_id)
    )
    total_orders = orders_res.scalar() or 0
    
    # 6. Pending manual payments (orders with status pending)
    pending_res = await db.execute(
        select(func.count(Order.id))
        .where(Order.merchant_id == user.merchant_id, Order.status == "pending")
    )
    pending_payments = pending_res.scalar() or 0
    
    return {
        "requests_today": requests_today,
        "requests_this_month": requests_this_month,
        "quota_remaining": quota_remaining,
        "total_products": total_products,
        "total_orders": total_orders,
        "pending_payments": pending_payments
    }

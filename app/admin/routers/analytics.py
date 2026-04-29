from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timedelta, timezone

from app.database import get_db
from app.models.order import Order, OrderItem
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

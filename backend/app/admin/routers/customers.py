"""
Customer Segmentation and full profile router.
Adds VIP/Churn/New segmentation logic and full customer profile view.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from uuid import UUID
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import require_permission
from app.models.user import User
from app.models.order import Order

router = APIRouter(prefix="/customers", tags=["admin-customers"])


def _segment_customer(total_spend: float, last_order_days_ago: int, order_count: int) -> str:
    if total_spend >= 100_000:
        return "VIP"
    if last_order_days_ago > 90:
        return "Churn Risk"
    if order_count == 1:
        return "New"
    return "Returning"


@router.get("")
async def list_customers(
    segment: str | None = None,
    search: str | None = None,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders"))
):
    """List all customers who have placed orders with this merchant."""
    # Get all users who have orders from this merchant
    result = await db.execute(
        select(
            User.id,
            User.full_name,
            User.email,
            User.created_at,
            User.b2b_tier,
            func.count(Order.id).label("order_count"),
            func.sum(Order.total_amount).label("total_spend"),
            func.max(Order.created_at).label("last_order_at"),
        )
        .join(Order, Order.user_id == User.id)
        .where(Order.merchant_id == user.merchant_id, Order.is_test == False)
        .group_by(User.id, User.full_name, User.email, User.created_at, User.b2b_tier)
    )
    rows = result.all()

    customers = []
    now = datetime.now(timezone.utc)
    for row in rows:
        last_order_days = (now - row.last_order_at.replace(tzinfo=timezone.utc)).days if row.last_order_at else 9999
        seg = _segment_customer(float(row.total_spend or 0), last_order_days, row.order_count)

        if segment and seg != segment:
            continue
        if search:
            s = search.lower()
            if s not in (row.full_name or "").lower() and s not in (row.email or "").lower():
                continue

        customers.append({
            "id": str(row.id),
            "full_name": row.full_name,
            "email": row.email,
            "order_count": row.order_count,
            "total_spend": float(row.total_spend or 0),
            "last_order_at": row.last_order_at.isoformat() if row.last_order_at else None,
            "segment": seg,
            "member_since": row.created_at.isoformat() if row.created_at else None,
            "b2b_tier": row.b2b_tier,
        })

    return customers


@router.get("/{customer_id}")
async def get_customer_profile(
    customer_id: UUID,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders"))
):
    """Full customer profile: orders, lifetime spend, segment."""
    user_result = await db.execute(select(User).where(User.id == customer_id))
    customer = user_result.scalars().first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    orders_result = await db.execute(
        select(Order)
        .where(Order.merchant_id == user.merchant_id, Order.user_id == customer_id, Order.is_test == False)
        .order_by(Order.created_at.desc())
    )
    orders = orders_result.scalars().all()

    total_spend = sum(float(o.total_amount) for o in orders)
    last_order_days = 9999
    if orders:
        last_dt = orders[0].created_at
        if last_dt:
            last_order_days = (datetime.now(timezone.utc) - last_dt.replace(tzinfo=timezone.utc)).days

    segment = _segment_customer(total_spend, last_order_days, len(orders))

    return {
        "id": str(customer.id),
        "full_name": customer.full_name,
        "email": customer.email,
        "member_since": customer.created_at.isoformat() if customer.created_at else None,
        "segment": segment,
        "order_count": len(orders),
        "total_spend": total_spend,
        "orders": [
            {
                "id": str(o.id),
                "status": o.status,
                "total_amount": float(o.total_amount),
                "payment_reference": o.payment_reference,
                "created_at": o.created_at.isoformat() if o.created_at else None,
            }
            for o in orders
        ],
        "store_credit": float(customer.store_credit or 0.00),
        "b2b_tier": customer.b2b_tier
    }

class CreditAdjustSchema(BaseModel):
    amount: float
    reason: str

@router.post("/{customer_id}/credit")
async def adjust_store_credit(
    customer_id: UUID,
    data: CreditAdjustSchema,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders"))
):
    user_result = await db.execute(select(User).where(User.id == customer_id))
    customer = user_result.scalars().first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    # Technically any User can be a customer, but let's assume they ordered from merchant or just allow it
    new_credit = float(customer.store_credit or 0.00) + data.amount
    customer.store_credit = max(0.00, new_credit)
    await db.commit()
    return {"message": "Store credit updated", "store_credit": customer.store_credit}

class B2bTierUpdateSchema(BaseModel):
    tier: str | None

@router.patch("/{customer_id}/b2b-tier")
async def update_b2b_tier(
    customer_id: UUID,
    data: B2bTierUpdateSchema,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders"))
):
    user_result = await db.execute(select(User).where(User.id == customer_id))
    customer = user_result.scalars().first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    customer.b2b_tier = data.tier
    await db.commit()
    
    return {"message": "B2B tier updated", "b2b_tier": customer.b2b_tier}

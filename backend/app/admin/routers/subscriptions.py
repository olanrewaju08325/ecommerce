from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import joinedload
from typing import List
from uuid import UUID

from app.database import get_db
from app.dependencies import get_current_merchant
from app.models.merchant import Merchant
from app.models.subscription import SubscriptionOrder
from app.schemas.subscription import SubscriptionOrderSchema

router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])

@router.get("", response_model=List[SubscriptionOrderSchema])
async def list_subscriptions(
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    query = (
        select(SubscriptionOrder)
        .where(SubscriptionOrder.merchant_id == merchant.id)
        .options(
            joinedload(SubscriptionOrder.user),
            joinedload(SubscriptionOrder.variant).joinedload("product")
        )
    )
    result = await db.execute(query)
    subs = result.scalars().all()
    
    # Map to schema with flattened fields
    output = []
    for sub in subs:
        output.append({
            "id": sub.id,
            "merchant_id": sub.merchant_id,
            "user_id": sub.user_id,
            "variant_id": sub.variant_id,
            "status": sub.status,
            "frequency": sub.frequency,
            "next_billing_date": sub.next_billing_date,
            "created_at": sub.created_at,
            "updated_at": sub.updated_at,
            "customer_email": sub.user.email if sub.user else None,
            "customer_name": sub.user.full_name if sub.user else None,
            "product_name": sub.variant.product.name if sub.variant and sub.variant.product else None,
            "price": float(sub.variant.price_override or (sub.variant.product.base_price if sub.variant and sub.variant.product else 0))
        })
    return output

@router.post("/{sub_id}/pause", response_model=dict)
async def pause_subscription(
    sub_id: UUID,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    result = await db.execute(
        update(SubscriptionOrder)
        .where(SubscriptionOrder.id == sub_id, SubscriptionOrder.merchant_id == merchant.id)
        .values(status="paused")
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    await db.commit()
    return {"message": "Subscription paused"}

@router.post("/{sub_id}/resume", response_model=dict)
async def resume_subscription(
    sub_id: UUID,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    result = await db.execute(
        update(SubscriptionOrder)
        .where(SubscriptionOrder.id == sub_id, SubscriptionOrder.merchant_id == merchant.id)
        .values(status="active")
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    await db.commit()
    return {"message": "Subscription resumed"}

@router.delete("/{sub_id}", response_model=dict)
async def cancel_subscription(
    sub_id: UUID,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    result = await db.execute(
        update(SubscriptionOrder)
        .where(SubscriptionOrder.id == sub_id, SubscriptionOrder.merchant_id == merchant.id)
        .values(status="cancelled")
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    await db.commit()
    return {"message": "Subscription cancelled"}

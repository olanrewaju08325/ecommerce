from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from uuid import UUID
from datetime import datetime, timezone

from app.database import get_db
from app.models.discount import DiscountCode
from app.dependencies import require_permission
from pydantic import BaseModel

router = APIRouter(prefix="/coupons", tags=["admin-coupons"])


class CouponCreateSchema(BaseModel):
    code: str
    discount_type: str  # 'percentage', 'fixed_amount', or 'bogo'
    discount_value: float = 0 # 0 for bogo
    usage_limit: Optional[int] = None
    min_order_value: Optional[float] = None
    bogo_buy_qty: Optional[int] = None
    bogo_get_qty: Optional[int] = None
    expires_at: Optional[datetime] = None


class CouponUpdateSchema(BaseModel):
    is_active: Optional[bool] = None
    usage_limit: Optional[int] = None
    min_order_value: Optional[float] = None
    expires_at: Optional[datetime] = None


@router.get("")
async def list_coupons(
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    result = await db.execute(
        select(DiscountCode)
        .where(DiscountCode.merchant_id == user.merchant_id)
        .order_by(DiscountCode.created_at.desc())
    )
    return result.scalars().all()


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_coupon(
    data: CouponCreateSchema,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    if data.discount_type not in ("percentage", "fixed_amount", "bogo"):
        raise HTTPException(
            status_code=400,
            detail="discount_type must be 'percentage', 'fixed_amount', or 'bogo'"
        )
        
    if data.discount_type == "bogo" and (not data.bogo_buy_qty or not data.bogo_get_qty):
         raise HTTPException(
            status_code=400,
            detail="bogo_buy_qty and bogo_get_qty are required for BOGO discounts"
        )
        
    coupon = DiscountCode(
        merchant_id=user.merchant_id,
        code=data.code.upper().strip(),
        discount_type=data.discount_type,
        discount_value=data.discount_value,
        usage_limit=data.usage_limit,
        min_order_value=data.min_order_value,
        bogo_buy_qty=data.bogo_buy_qty,
        bogo_get_qty=data.bogo_get_qty,
        expires_at=data.expires_at,
        is_active=True,
    )
    db.add(coupon)
    await db.commit()
    await db.refresh(coupon)
    return coupon


@router.patch("/{id}")
async def update_coupon(
    id: UUID,
    data: CouponUpdateSchema,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    result = await db.execute(
        select(DiscountCode).where(
            DiscountCode.id == id, DiscountCode.merchant_id == user.merchant_id
        )
    )
    coupon = result.scalars().first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    if data.is_active is not None:
        coupon.is_active = data.is_active
    if data.usage_limit is not None:
        coupon.usage_limit = data.usage_limit
    if data.min_order_value is not None:
        coupon.min_order_value = data.min_order_value
    if data.expires_at is not None:
        coupon.expires_at = data.expires_at
    await db.commit()
    return coupon


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_coupon(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    result = await db.execute(
        select(DiscountCode).where(
            DiscountCode.id == id, DiscountCode.merchant_id == user.merchant_id
        )
    )
    coupon = result.scalars().first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    await db.delete(coupon)
    await db.commit()

from fastapi import APIRouter, Depends, status, HTTPException, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import List, Optional
from uuid import UUID
from sqlalchemy import select

from app.database import get_db
from app.services.checkout_service import CheckoutService
from app.schemas.order import OrderSchema, CheckoutSchema
from app.dependencies import get_current_user, get_current_merchant, require_scope
from app.models.merchant import Merchant
from app.models.user import User
from app.models.order import Order, OrderItem
from app.models.idempotency import IdempotencyKey
from app.services.inventory_service import InventoryService
from app.routers.cart import get_cart_from_request

router = APIRouter(prefix="/orders", tags=["orders"])

@router.post("/checkout", status_code=status.HTTP_201_CREATED)
async def checkout(
    checkout_in: CheckoutSchema,
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    cart = Depends(get_cart_from_request),
    _scope = Depends(require_scope("order:write"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="User does not belong to this merchant")
        
    if idempotency_key:
        result = await db.execute(select(IdempotencyKey).where(IdempotencyKey.key == idempotency_key))
        if result.scalars().first():
            raise HTTPException(status_code=409, detail="Request already processed (idempotency key collision)")

    try:
        order = await CheckoutService.initiate_checkout(db, merchant.id, current_user, cart, checkout_in)
        if idempotency_key:
            db.add(IdempotencyKey(key=idempotency_key))
            await db.commit()
        return order
    except Exception as e:
        raise e

@router.get("", response_model=List[OrderSchema])
async def list_my_orders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("order:read"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="Access denied")
        
    query = (
        select(Order)
        .where(Order.merchant_id == merchant.id, Order.user_id == current_user.id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .order_by(Order.created_at.desc())
    )
    result = await db.execute(query)
    return result.scalars().all()

@router.get("/{id}", response_model=OrderSchema)
async def get_order_detail(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("order:read"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="Access denied")
        
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == merchant.id, Order.user_id == current_user.id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.post("/{id}/cancel")
async def cancel_order(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("order:write"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="Access denied")
        
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == merchant.id, Order.user_id == current_user.id)
        .options(selectinload(Order.items))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.status != "pending":
        raise HTTPException(status_code=400, detail="Only pending orders can be cancelled")
        
    order.status = "cancelled"
    # Release reserved inventory
    for item in order.items:
        await InventoryService.release_reserved(db, merchant.id, item.product_id, item.quantity)
    await db.commit()
    return {"message": "Order cancelled"}

@router.get("/{id}/receipt")
async def get_order_receipt(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("order:read"))
):
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == merchant.id, Order.user_id == current_user.id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    return {
        "order_id": order.id,
        "reference": order.payment_reference,
        "amount": float(order.total_amount),
        "status": order.status,
        "items": [
            {"name": item.product.name, "qty": item.quantity, "price": float(item.unit_price)}
            for item in order.items
        ],
        "bank_details": merchant.bank_details or {"message": "Bank details not configured by merchant"},
        "instructions": f"Please transfer {order.total_amount} NGN using reference {order.payment_reference}"
    }

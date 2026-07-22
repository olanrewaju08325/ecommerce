from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from datetime import datetime, timezone

from app.database import get_db
from app.models.order import Order, OrderItem, Payment
from app.services.inventory_service import InventoryService
from app.services.email_service import EmailService
from app.services.ai_service import AIService
from app.dependencies import require_permission

from app.schemas.order import OrderSchema
from typing import List

router = APIRouter(prefix="/orders", tags=["admin-orders"])

@router.get("", response_model=List[OrderSchema])
async def list_orders(
    status: Optional[str] = None,
    user_email: Optional[str] = None,
    payment_reference: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    query = (
        select(Order)
        .where(Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
    )
    
    if status:
        query = query.where(Order.status == status)
    if payment_reference:
        query = query.where(Order.payment_reference == payment_reference)
    if user_email:
        from app.models.user import User
        query = query.join(User).where(User.email == user_email)
        
    query = query.order_by(Order.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()

@router.patch("/{id}/status")
async def update_order_status(
    id: UUID,
    new_status: str,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    # This endpoint is now a wrapper around the specialized transition logic
    if new_status == "completed":
        return await confirm_order_payment(id, db, user)
    elif new_status == "cancelled":
        # Call the cancellation logic
        query = select(Order).where(Order.id == id, Order.merchant_id == user.merchant_id).options(selectinload(Order.items))
        result = await db.execute(query)
        order = result.scalars().first()
        if not order: raise HTTPException(status_code=404, detail="Order not found")
        if order.status != "pending": raise HTTPException(status_code=400, detail="Only pending orders can be cancelled")
        
        order.status = "cancelled"
        for item in order.items:
            await InventoryService.release_reserved(db, user.merchant_id, item.product_id, item.quantity)
        await db.commit()
        return {"message": "Order cancelled"}
    elif new_status == "fulfilled":
        return await fulfill_order(id, db, user)
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported direct status transition: {new_status}. Use specific endpoints.")

@router.post("/{id}/confirm-payment")
async def confirm_order_payment(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    # 1. Fetch Order (scoped by admin's merchant_id)
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.items), selectinload(Order.user))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.status != "pending":
        raise HTTPException(status_code=400, detail=f"Order is already {order.status}")
        
    # 2. Update Order Status
    order.status = "completed"
    
    # 3. Create Payment Record
    payment = Payment(
        merchant_id=user.merchant_id,
        order_id=order.id,
        payment_reference=order.payment_reference,
        status="success",
        amount=order.total_amount,
        currency="NGN",
        paid_at=datetime.now(timezone.utc),
        metadata_json={"manual_confirmation": True, "confirmed_by": str(user.id)}
    )
    db.add(payment)
    
    # 4. Finalize Inventory Deduction
    for item in order.items:
        await InventoryService.confirm_deduction(db, user.merchant_id, item.product_id, item.quantity)
        
    # 5. Create Notification (Stub)
    from app.models.notification import Notification
    notification = Notification(
        merchant_id=user.merchant_id,
        title="Order Paid",
        message=f"Order {order.payment_reference} has been marked as paid.",
        type="order_paid",
        metadata_json={"order_id": str(order.id)}
    )
    db.add(notification)
        
    await db.commit()
    
    # Send Email
    if order.user and order.user.email:
        EmailService.send_payment_confirmed(order.user.email, order.payment_reference)
    
    return {"message": "Payment confirmed and order completed"}

@router.post("/{id}/fulfill")
async def fulfill_order(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    query = select(Order).where(Order.id == id, Order.merchant_id == user.merchant_id).options(selectinload(Order.user))
    result = await db.execute(query)
    order = result.scalars().first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "completed":
        raise HTTPException(status_code=400, detail="Only completed orders can be fulfilled")
        
    order.status = "fulfilled"
    await db.commit()
    
    if order.user and order.user.email:
        EmailService.send_order_fulfilled(order.user.email, order.payment_reference)
        
    return {"message": "Order marked as fulfilled"}

@router.post("/{id}/summarize")
async def summarize_order(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    items_data = [{"name": item.product.name, "quantity": item.quantity} for item in order.items]
    summary = AIService.summarize_order(items_data, float(order.total_amount))
    
    return {"summary": summary}

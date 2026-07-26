from fastapi import APIRouter, Depends, status, HTTPException, Body, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from datetime import datetime, timezone
from decimal import Decimal

from app.database import get_db
from app.models.order import Order, OrderItem, Payment
from app.services.inventory_service import InventoryService
from app.services.email_service import EmailService
from app.services.ai_service import AIService
from app.dependencies import require_permission
from app.exceptions import InvalidOrderTransitionError
from app.models.product import ProductVariant

from app.schemas.order import OrderSchema

router = APIRouter(prefix="/orders", tags=["admin-orders"])

# ─── Order state machine ──────────────────────────────────────────────────────
# Defines which status can transition to which
VALID_TRANSITIONS: dict[str, list[str]] = {
    "pending":    ["paid", "cancelled"],
    "paid":       ["processing", "cancelled"],
    "processing": ["shipped"],
    "shipped":    ["delivered"],
    "delivered":  ["refunded"],
    "cancelled":  [],
    "refunded":   [],
    # Legacy statuses mapped to new names
    "completed":  ["fulfilled", "refunded"],
    "fulfilled":  ["refunded"],
}


def _assert_valid_transition(order: Order, new_status: str):
    allowed = VALID_TRANSITIONS.get(order.status, [])
    if new_status not in allowed:
        raise InvalidOrderTransitionError(from_status=order.status, to_status=new_status)


@router.get("", response_model=List[OrderSchema])
async def list_orders(
    filter_status: Optional[str] = None,
    user_email: Optional[str] = None,
    payment_reference: Optional[str] = None,
    limit: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    query = (
        select(Order)
        .where(
            Order.merchant_id == user.merchant_id,
            Order.is_test == is_test
        )
        .options(
            selectinload(Order.items).selectinload(OrderItem.variant).selectinload(ProductVariant.product),
            selectinload(Order.user),
        )
    )
    
    if filter_status:
        query = query.where(Order.status == filter_status)
    if payment_reference:
        query = query.where(Order.payment_reference == payment_reference)
    if user_email:
        from app.models.user import User
        query = query.join(User).where(User.email == user_email)
        
    query = query.order_by(Order.created_at.desc())
    if limit:
        query = query.limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.patch("/{id}/status")
async def update_order_status(
    id: UUID,
    new_status: str,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    """Generic status update, enforces the state machine."""
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.items), selectinload(Order.user))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    _assert_valid_transition(order, new_status)

    # Side effects for specific transitions
    if new_status in ("cancelled",):
        for item in order.items:
            await InventoryService.release_reserved(db, user.merchant_id, item.product_id, item.quantity)
    
    if new_status == "paid":
        # Create Payment record
        payment = Payment(
            merchant_id=user.merchant_id,
            order_id=order.id,
            payment_reference=order.payment_reference or f"manual_{order.id}",
            status="success",
            amount=order.total_amount,
            currency="NGN",
            paid_at=datetime.now(timezone.utc),
            metadata_json={"manual_confirmation": True, "confirmed_by": str(user.id)}
        )
        db.add(payment)
        # Confirm inventory
        for item in order.items:
            await InventoryService.confirm_deduction(db, user.merchant_id, item.product_id, item.quantity)
        # Notify
        from app.models.notification import Notification
        db.add(Notification(
            merchant_id=user.merchant_id,
            title="Order Paid",
            message=f"Order {order.payment_reference} has been marked as paid.",
            type="order_paid",
            metadata_json={"order_id": str(order.id)}
        ))
        if order.user and order.user.email:
            EmailService.send_payment_confirmed(order.user.email, order.payment_reference)

    elif new_status == "shipped":
        if order.user and order.user.email:
            EmailService.send_order_fulfilled(order.user.email, order.payment_reference)

    order.status = new_status
    await db.commit()
    return {"message": f"Order status updated to '{new_status}'"}


@router.patch("/{id}/notes")
async def update_order_notes(
    id: UUID,
    notes: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    query = select(Order).where(Order.id == id, Order.merchant_id == user.merchant_id)
    result = await db.execute(query)
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    order.internal_notes = notes
    await db.commit()
    return {"message": "Order notes updated"}


@router.post("/{id}/confirm-payment")
async def confirm_order_payment(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    """Legacy endpoint — mark pending order as paid."""
    return await update_order_status(id=id, new_status="paid", db=db, user=user)


@router.post("/{id}/fulfill")
async def fulfill_order(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    """Legacy endpoint — mark paid/processing order as shipped."""
    return await update_order_status(id=id, new_status="shipped", db=db, user=user)


@router.post("/{id}/refund")
async def refund_order(
    id: UUID,
    refund_amount: Decimal = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    """Issue a partial or full refund. Only Admins may do this."""
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.user))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Only delivered/paid orders can be refunded
    if order.status not in ("delivered", "paid", "shipped", "completed", "fulfilled"):
        raise HTTPException(status_code=400, detail=f"Orders with status '{order.status}' cannot be refunded")

    total_refundable = order.total_amount - (order.refunded_amount or Decimal("0"))
    if refund_amount <= 0 or refund_amount > total_refundable:
        raise HTTPException(
            status_code=400,
            detail=f"Refund amount must be between 0.01 and {total_refundable}"
        )

    order.refunded_amount = (order.refunded_amount or Decimal("0")) + refund_amount
    if order.refunded_amount >= order.total_amount:
        order.status = "refunded"

    await db.commit()
    return {
        "message": "Refund recorded successfully",
        "refunded_amount": float(refund_amount),
        "total_refunded": float(order.refunded_amount),
        "order_status": order.status,
    }


@router.post("/{id}/summarize")
async def summarize_order(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("orders"))
):
    query = (
        select(Order)
        .where(Order.id == id, Order.merchant_id == user.merchant_id)
        .options(selectinload(Order.items).selectinload(OrderItem.variant).selectinload(ProductVariant.product))
    )
    result = await db.execute(query)
    order = result.scalars().first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    items_data = [{"name": item.variant.product.name if item.variant and item.variant.product else "Unknown", "quantity": item.quantity} for item in order.items]
    summary = AIService.summarize_order(items_data, float(order.total_amount))
    
    return {"summary": summary}

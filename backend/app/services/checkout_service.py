from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Any, Tuple
from uuid import UUID
import uuid

from app.models.user import User
from app.models.cart import Cart, CartItem
from app.models.order import Order, OrderItem
from app.services.cart_service import CartService
from app.services.inventory_service import InventoryService
from app.services.payment_service import PaymentService
from app.exceptions import PriceChangedError, CartEmptyError

class CheckoutService:
    @staticmethod
    async def initiate_checkout(
        db: AsyncSession, 
        merchant_id: UUID,
        user: User, 
        cart: Cart, 
        checkout_in: Any
    ) -> Dict[str, Any]:
        if not cart.items:
            raise CartEmptyError()

        # 1. Detect price changes
        warnings = await CartService.get_price_changes(db, cart)
        if warnings:
            raise PriceChangedError("Some items in your cart have changed prices. Please review your cart.")

        # 2. Lock inventory
        for item in cart.items:
            await InventoryService.lock_inventory(db, merchant_id, item.product_id, item.quantity)

        # 3. Create Order
        total_amount = sum(item.quantity * item.unit_price_snapshot for item in cart.items)
        
        # --- Discount Code Logic ---
        coupon_id = None
        if hasattr(checkout_in, 'coupon_code') and checkout_in.coupon_code:
            from app.models.discount import DiscountCode
            from datetime import datetime, timezone
            from fastapi import HTTPException
            
            result = await db.execute(
                select(DiscountCode).where(
                    DiscountCode.merchant_id == merchant_id,
                    DiscountCode.code == checkout_in.coupon_code.upper().strip()
                )
            )
            coupon = result.scalars().first()
            if not coupon or not coupon.is_active:
                raise HTTPException(status_code=400, detail="Invalid or inactive coupon code")
            if coupon.expires_at and coupon.expires_at < datetime.now(timezone.utc):
                raise HTTPException(status_code=400, detail="Coupon code has expired")
            if coupon.usage_limit and coupon.times_used >= coupon.usage_limit:
                raise HTTPException(status_code=400, detail="Coupon usage limit reached")
            if coupon.min_order_value and total_amount < coupon.min_order_value:
                raise HTTPException(status_code=400, detail=f"Minimum order value of {coupon.min_order_value} required for this coupon")
            
            if coupon.discount_type == "percentage":
                discount = (total_amount * coupon.discount_value) / 100
                total_amount -= discount
            elif coupon.discount_type == "fixed_amount":
                total_amount -= coupon.discount_value
            elif coupon.discount_type == "bogo":
                bogo_discount = 0
                for item in cart.items:
                    sets = item.quantity // (coupon.bogo_buy_qty + coupon.bogo_get_qty)
                    free_items = sets * coupon.bogo_get_qty
                    remainder = item.quantity % (coupon.bogo_buy_qty + coupon.bogo_get_qty)
                    if remainder > coupon.bogo_buy_qty:
                        free_items += (remainder - coupon.bogo_buy_qty)
                    bogo_discount += free_items * item.unit_price_snapshot
                total_amount -= bogo_discount
            
            if total_amount < 0:
                total_amount = 0
                
            coupon.times_used += 1
            coupon_id = coupon.id
        # ---------------------------

        # --- Store Credit Logic ---
        if user.store_credit and user.store_credit > 0 and total_amount > 0:
            if user.store_credit >= total_amount:
                user.store_credit -= total_amount
                total_amount = 0
            else:
                total_amount -= user.store_credit
                user.store_credit = 0
        # --------------------------

        order_reference = str(uuid.uuid4())
        
        new_order = Order(
            merchant_id=merchant_id,
            user_id=user.id,
            total_amount=total_amount,
            shipping_address=checkout_in.shipping_address,
            payment_reference=order_reference,
            coupon_id=coupon_id,
            status="paid" if total_amount == 0 else "pending"
        )
        db.add(new_order)
        await db.flush() # Get order ID

        # 4. Create Order Items
        for item in cart.items:
            order_item = OrderItem(
                merchant_id=merchant_id,
                order_id=new_order.id,
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price_snapshot
            )
            db.add(order_item)

        # 5. Clear Cart
        from sqlalchemy import delete
        from app.models.cart import CartItem as CartItemModel
        await db.execute(delete(CartItemModel).where(CartItemModel.cart_id == cart.id))

        # 6. Initialize Manual Payment Instructions
        # Fetch merchant to get bank details
        from app.models.merchant import Merchant
        merchant_result = await db.execute(select(Merchant).where(Merchant.id == merchant_id))
        merchant = merchant_result.scalars().first()
        
        if not merchant.bank_details:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=400, 
                detail="Merchant has not configured bank payout details. Checkout is temporarily unavailable."
            )
            
        bank_details = merchant.bank_details

        if total_amount == 0:
            # Fully paid via store credit or discounts
            await db.commit()
            return {
                "order_id": str(new_order.id),
                "payment_instructions": "Fully paid using store credit or discount. No further action needed.",
                "bank_details": None,
                "reference": order_reference,
                "total_amount": float(total_amount)
            }

        amount_kobo = int(total_amount * 100)
        payment_data = await PaymentService.initialize_transaction(
            email=user.email,
            amount=amount_kobo,
            reference=order_reference,
            bank_details=bank_details
        )
        
        await db.commit()

        return {
            "order_id": str(new_order.id),
            "payment_instructions": payment_data.get("payment_instructions"),
            "bank_details": payment_data.get("bank_details"),
            "reference": order_reference,
            "total_amount": float(total_amount)
        }

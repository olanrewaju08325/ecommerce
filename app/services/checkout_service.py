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
        order_reference = str(uuid.uuid4())
        
        new_order = Order(
            merchant_id=merchant_id,
            user_id=user.id,
            total_amount=total_amount,
            shipping_address=checkout_in.shipping_address,
            payment_reference=order_reference,
            status="pending"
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

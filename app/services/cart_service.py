from sqlalchemy import select, delete, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import Optional, List, Tuple
from uuid import UUID
import uuid

from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.schemas.cart import PriceChangeWarning

class CartService:
    @staticmethod
    async def get_or_create_cart(
        db: AsyncSession,
        merchant_id: UUID,
        user_id: Optional[UUID] = None,
        session_token: Optional[str] = None
    ) -> Cart:
        if user_id:
            query = select(Cart).where(Cart.merchant_id == merchant_id, Cart.user_id == user_id).options(
                selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.category),
                selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.images)
            )
        elif session_token:
            query = select(Cart).where(Cart.merchant_id == merchant_id, Cart.session_token == session_token).options(
                selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.category),
                selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.images)
            )
        else:
            # Create a new guest cart
            new_session_token = str(uuid.uuid4())
            cart = Cart(merchant_id=merchant_id, session_token=new_session_token, is_guest=True)
            db.add(cart)
            await db.commit()
            await db.refresh(cart)
            return cart

        result = await db.execute(query)
        cart = result.scalars().first()

        if not cart:
            if user_id:
                cart = Cart(merchant_id=merchant_id, user_id=user_id, is_guest=False)
            else:
                new_session_token = str(uuid.uuid4())
                cart = Cart(merchant_id=merchant_id, session_token=new_session_token, is_guest=True)
            db.add(cart)
            await db.commit()
            await db.refresh(cart)
            
        return cart

    @staticmethod
    async def add_item(db: AsyncSession, cart: Cart, product_id: UUID, quantity: int) -> CartItem:
        if quantity <= 0:
            raise ValueError("Quantity must be greater than zero")
            
        # Check if product exists and get price (ensure product belongs to the same merchant)
        result = await db.execute(
            select(Product).where(Product.id == product_id, Product.merchant_id == cart.merchant_id)
        )
        product = result.scalars().first()
        if not product:
            raise ValueError("Product not found")

        # Check if item already in cart
        query = select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == product_id)
        result = await db.execute(query)
        item = result.scalars().first()

        if item:
            item.quantity += quantity
        else:
            item = CartItem(
                merchant_id=cart.merchant_id,
                cart_id=cart.id,
                product_id=product_id,
                quantity=quantity,
                unit_price_snapshot=product.base_price
            )
            db.add(item)
        
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def merge_carts(db: AsyncSession, merchant_id: UUID, user_id: UUID, guest_session_token: str):
        # Get guest cart
        guest_query = select(Cart).where(
            Cart.merchant_id == merchant_id, 
            Cart.session_token == guest_session_token
        ).options(selectinload(Cart.items))
        result = await db.execute(guest_query)
        guest_cart = result.scalars().first()
        
        if not guest_cart or not guest_cart.items:
            return

        # Get user cart
        user_cart = await CartService.get_or_create_cart(db, merchant_id, user_id=user_id)

        for guest_item in guest_cart.items:
            # Add or update item in user cart
            await CartService.add_item(db, user_cart, guest_item.product_id, guest_item.quantity)

        # Delete guest cart
        await db.delete(guest_cart)
        await db.commit()

    @staticmethod
    async def get_price_changes(db: AsyncSession, cart: Cart) -> List[PriceChangeWarning]:
        warnings = []
        for item in cart.items:
            if item.unit_price_snapshot != item.product.base_price:
                warnings.append(PriceChangeWarning(
                    product_id=item.product_id,
                    product_name=item.product.name,
                    old_price=item.unit_price_snapshot,
                    new_price=item.product.base_price
                ))
        return warnings

    @staticmethod
    async def cleanup_stale_carts(db: AsyncSession, days: int = 7):
        from sqlalchemy import delete
        from datetime import datetime, timezone, timedelta
        from app.models.cart import Cart
        
        limit = datetime.now(timezone.utc) - timedelta(days=days)
        # Delete guest carts (no user_id) that haven't been updated in 7 days
        query = delete(Cart).where(
            Cart.user_id == None,
            Cart.updated_at < limit
        )
        await db.execute(query)
        await db.commit()

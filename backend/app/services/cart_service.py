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
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("product").selectinload("category"),
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("product").selectinload("images"),
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("pricing_tiers")
            )
        elif session_token:
            query = select(Cart).where(Cart.merchant_id == merchant_id, Cart.session_token == session_token).options(
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("product").selectinload("category"),
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("product").selectinload("images"),
                selectinload(Cart.items).selectinload(CartItem.variant).selectinload("pricing_tiers")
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
    async def add_item(db: AsyncSession, cart: Cart, variant_id: UUID, quantity: int) -> CartItem:
        if quantity <= 0:
            raise ValueError("Quantity must be greater than zero")
            
        from app.models.product import ProductVariant, ProductPricingTier
        # Check if variant exists and get price
        result = await db.execute(
            select(ProductVariant).options(
                selectinload(ProductVariant.product),
                selectinload(ProductVariant.pricing_tiers)
            ).where(ProductVariant.id == variant_id)
        )
        variant = result.scalars().first()
        if not variant or variant.product.merchant_id != cart.merchant_id:
            raise ValueError("Variant not found")

        # Check if item already in cart
        query = select(CartItem).where(CartItem.cart_id == cart.id, CartItem.variant_id == variant_id)
        result = await db.execute(query)
        item = result.scalars().first()

        total_quantity = quantity
        if item:
            total_quantity = item.quantity + quantity
            item.quantity = total_quantity
            
        # Determine best price using pricing_tiers (Wholesale)
        unit_price = variant.price_override if variant.price_override is not None else variant.product.base_price
        
        # Check tiers descending by min_quantity to apply largest applicable discount
        if variant.pricing_tiers:
            applicable_tiers = [t for t in variant.pricing_tiers if total_quantity >= t.min_quantity]
            if applicable_tiers:
                best_tier = sorted(applicable_tiers, key=lambda x: x.min_quantity, reverse=True)[0]
                unit_price = best_tier.price

        if item:
            item.unit_price_snapshot = unit_price
        else:
            item = CartItem(
                merchant_id=cart.merchant_id,
                cart_id=cart.id,
                variant_id=variant_id,
                quantity=quantity,
                unit_price_snapshot=unit_price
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
            await CartService.add_item(db, user_cart, guest_item.variant_id, guest_item.quantity)

        # Delete guest cart
        await db.delete(guest_cart)
        await db.commit()

    @staticmethod
    async def get_price_changes(db: AsyncSession, cart: Cart) -> List[PriceChangeWarning]:
        warnings = []
        for item in cart.items:
            variant = item.variant
            expected_price = variant.price_override if variant.price_override is not None else variant.product.base_price
            
            if variant.pricing_tiers:
                applicable_tiers = [t for t in variant.pricing_tiers if item.quantity >= t.min_quantity]
                if applicable_tiers:
                    expected_price = sorted(applicable_tiers, key=lambda x: x.min_quantity, reverse=True)[0].price
            
            if item.unit_price_snapshot != expected_price:
                warnings.append(PriceChangeWarning(
                    product_id=variant.product_id,
                    product_name=variant.product.name,
                    old_price=item.unit_price_snapshot,
                    new_price=expected_price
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

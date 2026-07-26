from fastapi import APIRouter, Depends, Header, Response, status, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from uuid import UUID

from app.database import get_db
from app.services.cart_service import CartService
from app.schemas.cart import CartSchema, CartItemCreate, CartItemUpdate, PriceChangeWarning
from app.dependencies import get_current_user, get_current_merchant, decode_user_from_token, require_scope
from app.models.user import User
from app.models.merchant import Merchant

router = APIRouter(prefix="/cart", tags=["cart"])

async def get_cart_from_request(
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_session_token: Optional[str] = Header(None),
    authorization: Optional[str] = Header(None),
    merchant: Merchant = Depends(get_current_merchant)
):
    user = None
    if authorization:
        try:
            token = authorization.split(" ")[1]
            user = await decode_user_from_token(db, token)
            if user and user.merchant_id != merchant.id:
                user = None
        except Exception:
            pass
            
    if user:
        return await CartService.get_or_create_cart(db, merchant.id, user_id=user.id)
    elif x_session_token:
        return await CartService.get_or_create_cart(db, merchant.id, session_token=x_session_token)
    elif request.method != "GET":
        # Allow creating a new guest cart for POST/PUT/DELETE
        return await CartService.get_or_create_cart(db, merchant.id)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Session token (X-Session-Token) or Authentication required to access cart"
        )

@router.get("", response_model=CartSchema)
async def get_cart(
    response: Response,
    cart = Depends(get_cart_from_request),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("cart:read"))
):
    if cart.is_guest:
        response.headers["X-Session-Token"] = cart.session_token
    return cart

@router.post("/items", status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    item_in: CartItemCreate,
    response: Response,
    db: AsyncSession = Depends(get_db),
    cart = Depends(get_cart_from_request),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("cart:write"))
):
    try:
        await CartService.add_item(db, cart, item_in.variant_id, item_in.quantity)
        if cart.is_guest:
            response.headers["X-Session-Token"] = cart.session_token
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return {"message": "Item added to cart"}

@router.patch("/items/{item_id}")
async def update_cart_item(
    item_id: UUID,
    item_in: CartItemUpdate,
    response: Response,
    db: AsyncSession = Depends(get_db),
    cart = Depends(get_cart_from_request),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("cart:write"))
):
    from sqlalchemy import update
    from app.models.cart import CartItem
    
    await db.execute(
        update(CartItem)
        .where(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .values(quantity=item_in.quantity)
    )
    await db.commit()
    if cart.is_guest:
        response.headers["X-Session-Token"] = cart.session_token
    return {"message": "Cart item updated"}

@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cart_item(
    item_id: UUID,
    response: Response,
    db: AsyncSession = Depends(get_db),
    cart = Depends(get_cart_from_request),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("cart:write"))
):
    from sqlalchemy import delete
    from app.models.cart import CartItem
    
    await db.execute(
        delete(CartItem)
        .where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    await db.commit()
    if cart.is_guest:
        response.headers["X-Session-Token"] = cart.session_token
    return None

@router.post("/merge")
async def merge_cart(
    x_session_token: str = Header(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("cart:write"))
):
    if current_user.merchant_id != merchant.id:
        raise HTTPException(status_code=403, detail="User does not belong to this merchant")
        
    await CartService.merge_carts(db, merchant.id, current_user.id, x_session_token)
    return {"message": "Carts merged successfully"}

@router.get("/price-check", response_model=List[PriceChangeWarning])
async def price_check(
    db: AsyncSession = Depends(get_db),
    cart = Depends(get_cart_from_request),
    _scope = Depends(require_scope("cart:read"))
):
    return await CartService.get_price_changes(db, cart)
@router.post("/price-accept")
async def accept_price_changes(
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    cart = Depends(get_cart_from_request),
    _scope = Depends(require_scope("cart:write"))
):
    """
    Accepts all current product prices and updates the cart's snapshots.
    Unblocks checkout when a PriceChangedError has occurred.
    """
    if not cart.items:
        return {"message": "Cart is empty"}
        
    for item in cart.items:
        variant = item.variant
        expected_price = variant.price_override if variant.price_override is not None else variant.product.base_price
        
        if variant.pricing_tiers:
            applicable_tiers = [t for t in variant.pricing_tiers if item.quantity >= t.min_quantity]
            if applicable_tiers:
                expected_price = sorted(applicable_tiers, key=lambda x: x.min_quantity, reverse=True)[0].price
                
        item.unit_price_snapshot = expected_price
        
    await db.commit()
    return {"message": "Prices accepted and updated"}

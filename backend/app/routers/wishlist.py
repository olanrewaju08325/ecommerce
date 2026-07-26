from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID

from app.database import get_db
from app.dependencies import get_current_user, require_scope
from app.models.user import User
from app.models.wishlist import Wishlist, WishlistItem
from app.schemas.wishlist import WishlistSchema, WishlistItemSchema, WishlistItemCreate

router = APIRouter(prefix="/wishlists", tags=["wishlist"])

@router.get("/my", response_model=WishlistSchema)
async def get_my_wishlist(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
    _scope = Depends(require_scope("wishlist:read"))
):
    query = select(Wishlist).where(
        Wishlist.user_id == user.id, 
        Wishlist.merchant_id == user.merchant_id
    ).options(
        selectinload(Wishlist.items).selectinload(WishlistItem.product)
    )
    result = await db.execute(query)
    wishlist = result.scalars().first()
    
    if not wishlist:
        wishlist = Wishlist(user_id=user.id, merchant_id=user.merchant_id)
        db.add(wishlist)
        await db.commit()
        await db.refresh(wishlist)
        
    return wishlist

@router.post("/my/items", response_model=WishlistItemSchema, status_code=status.HTTP_201_CREATED)
async def add_to_wishlist(
    item_in: WishlistItemCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
    _scope = Depends(require_scope("wishlist:write"))
):
    # Get or create wishlist
    query = select(Wishlist).where(Wishlist.user_id == user.id)
    result = await db.execute(query)
    wishlist = result.scalars().first()
    
    if not wishlist:
        wishlist = Wishlist(user_id=user.id, merchant_id=user.merchant_id)
        db.add(wishlist)
        await db.flush()

    # Check if already exists
    item_query = select(WishlistItem).where(
        WishlistItem.wishlist_id == wishlist.id,
        WishlistItem.product_id == item_in.product_id
    )
    item_res = await db.execute(item_query)
    if item_res.scalars().first():
        raise HTTPException(status_code=400, detail="Item already in wishlist")

    new_item = WishlistItem(
        merchant_id=user.merchant_id,
        wishlist_id=wishlist.id,
        product_id=item_in.product_id
    )
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)
    
    # Reload with product relationship
    reload_query = select(WishlistItem).where(WishlistItem.id == new_item.id).options(selectinload(WishlistItem.product))
    res = await db.execute(reload_query)
    return res.scalars().first()

@router.delete("/my/items/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_from_wishlist(
    product_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
    _scope = Depends(require_scope("wishlist:write"))
):
    query = select(Wishlist).where(Wishlist.user_id == user.id)
    result = await db.execute(query)
    wishlist = result.scalars().first()
    
    if wishlist:
        await db.execute(
            delete(WishlistItem).where(
                WishlistItem.wishlist_id == wishlist.id,
                WishlistItem.product_id == product_id
            )
        )
        await db.commit()
    return None

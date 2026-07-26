from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from decimal import Decimal

from app.database import get_db
from app.services.product_service import ProductService
from app.schemas.product import ProductSchema, PaginatedProducts, CategorySchema
from app.models.product import Category
from sqlalchemy import select

from app.dependencies import get_current_merchant, require_scope
from app.models.merchant import Merchant

router = APIRouter(prefix="/products", tags=["products"])

@router.get("", response_model=PaginatedProducts)
async def list_products(
    q: Optional[str] = Query(None),
    category_slug: Optional[str] = Query(None),
    min_price: Optional[Decimal] = Query(None),
    max_price: Optional[Decimal] = Query(None),
    in_stock: bool = Query(False),
    sort: str = Query("created_desc"),
    cursor: Optional[str] = Query(None),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("catalog:read"))
):
    products, next_cursor = await ProductService.list_products(
        db, merchant.id, q, category_slug, min_price, max_price, in_stock, sort, cursor, limit
    )
    return {"items": products, "next_cursor": next_cursor}

@router.get("/{slug}", response_model=ProductSchema)
async def get_product(
    slug: str, 
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("catalog:read"))
):
    product = await ProductService.get_product_by_slug(db, merchant.id, slug)
    if not product:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.get("/{product_id}/recommendations", response_model=List[ProductSchema])
async def get_recommendations(
    product_id: str,
    limit: int = Query(4, le=12),
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("catalog:read"))
):
    from uuid import UUID
    try:
        product_uuid = UUID(product_id)
    except ValueError:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid product ID format")
        
    return await ProductService.get_recommendations(db, merchant.id, product_uuid, limit)

category_router = APIRouter(prefix="/categories", tags=["products"])

@category_router.get("", response_model=List[CategorySchema])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant),
    _scope = Depends(require_scope("catalog:read"))
):
    result = await db.execute(select(Category).where(Category.merchant_id == merchant.id))
    return result.scalars().all()

from fastapi import APIRouter, Depends
import httpx
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db

router = APIRouter(prefix="/store", tags=["store"])

# Simple in-memory cache for FX rates to avoid hitting external APIs constantly
_fx_cache = {
    "rates": {},
    "timestamp": None
}

@router.get("/exchange-rates")
async def get_exchange_rates(base: str = "NGN"):
    """
    Get exchange rates for multi-currency support.
    Mocks an FX API or uses a free tier.
    """
    now = datetime.now(timezone.utc)
    
    # Return cached if less than 1 hour old
    if _fx_cache["timestamp"] and (now - _fx_cache["timestamp"]).total_seconds() < 3600:
        return {"base": base, "rates": _fx_cache["rates"]}
        
    # Mock rates relative to NGN
    rates = {
        "NGN": 1.0,
        "USD": 0.00065, # 1 USD = ~1500 NGN
        "EUR": 0.00060,
        "GBP": 0.00052,
        "KES": 0.085,
        "GHS": 0.0088
    }
    
    _fx_cache["rates"] = rates
    _fx_cache["timestamp"] = now
    
    return {"base": base, "rates": rates}

@router.get("/{store_slug}")
async def get_store_config(store_slug: str, db: AsyncSession = Depends(get_db)):
    """
    Get public configuration for a storefront.
    """
    from sqlalchemy import select
    from app.models.merchant import Merchant
    
    result = await db.execute(select(Merchant).where(Merchant.slug == store_slug))
    merchant = result.scalars().first()
    
    if not merchant:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Store not found")
        
    settings = merchant.settings or {}
    
    # Filter only public settings
    public_settings = {
        "store_name": merchant.name,
        "store_slug": merchant.slug,
        "base_currency": settings.get("base_currency", "NGN"),
        "languages": settings.get("languages", ["English (EN)"]),
        "active_theme": settings.get("active_theme", "Dawn"),
        "landing_page_blocks": settings.get("landing_page_blocks", []),
        "meta_title": settings.get("meta_title", ""),
        "meta_desc": settings.get("meta_desc", ""),
    }
    return public_settings

@router.get("/{store_slug}/products")
async def get_store_products(
    store_slug: str,
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.merchant import Merchant
    from app.services.product_service import ProductService
    
    result = await db.execute(select(Merchant).where(Merchant.slug == store_slug))
    merchant = result.scalars().first()
    
    if not merchant:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Store not found")
        
    products, _ = await ProductService.list_products(db, merchant.id, limit=20, active_only=True)
    return {"items": products}

@router.get("/{store_slug}/products/{product_slug}")
async def get_store_product(
    store_slug: str,
    product_slug: str,
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.merchant import Merchant
    from app.services.product_service import ProductService
    
    result = await db.execute(select(Merchant).where(Merchant.slug == store_slug))
    merchant = result.scalars().first()
    
    if not merchant:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Store not found")
        
    product = await ProductService.get_product_by_slug(db, merchant.id, product_slug)
    if not product:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Product not found")
        
    return product

@router.get("/{store_slug}/products/{product_id}/recommendations")
async def get_store_product_recommendations(
    store_slug: str,
    product_id: str,
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.merchant import Merchant
    from app.services.product_service import ProductService
    from uuid import UUID
    
    result = await db.execute(select(Merchant).where(Merchant.slug == store_slug))
    merchant = result.scalars().first()
    
    if not merchant:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Store not found")
        
    try:
        product_uuid = UUID(product_id)
    except ValueError:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid product ID")
        
    recommendations = await ProductService.get_recommendations(db, merchant.id, product_uuid, limit=4)
    return recommendations

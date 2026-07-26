from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID

from app.database import get_db
from app.dependencies import require_permission
from app.models.bundle import ProductBundle, BundleItem
from app.schemas.bundle import ProductBundleSchema, ProductBundleCreate

router = APIRouter(prefix="/bundles", tags=["bundles"])

@router.get("", response_model=List[ProductBundleSchema])
async def list_bundles(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    query = select(ProductBundle).where(ProductBundle.merchant_id == user.merchant_id).options(
        selectinload(ProductBundle.items)
    )
    result = await db.execute(query)
    return result.scalars().all()

@router.post("", response_model=ProductBundleSchema, status_code=status.HTTP_201_CREATED)
async def create_bundle(
    bundle_in: ProductBundleCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    bundle = ProductBundle(
        merchant_id=user.merchant_id,
        name=bundle_in.name,
        description=bundle_in.description,
        price=bundle_in.price,
        compare_at_price=bundle_in.compare_at_price,
        is_active=bundle_in.is_active,
        image_url=bundle_in.image_url
    )
    db.add(bundle)
    await db.flush()
    
    for item in bundle_in.items:
        b_item = BundleItem(
            bundle_id=bundle.id,
            variant_id=item.variant_id,
            quantity=item.quantity
        )
        db.add(b_item)
        
    await db.commit()
    await db.refresh(bundle)
    
    # Reload with items
    query = select(ProductBundle).where(ProductBundle.id == bundle.id).options(selectinload(ProductBundle.items))
    res = await db.execute(query)
    return res.scalars().first()

@router.delete("/{bundle_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_bundle(
    bundle_id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    result = await db.execute(
        delete(ProductBundle).where(
            ProductBundle.id == bundle_id,
            ProductBundle.merchant_id == user.merchant_id
        )
    )
    await db.commit()
    return None

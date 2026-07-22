from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID

from app.database import get_db
from app.services.product_service import ProductService
from app.schemas.product import ProductCreate, ProductUpdate, ProductSchema
from app.dependencies import require_permission
from fastapi import UploadFile, File
from pydantic import BaseModel
from app.services.storage_service import StorageService
from app.services.ai_service import AIService

router = APIRouter(prefix="/products", tags=["admin-products"])

class GenerateDescriptionRequest(BaseModel):
    name: str
    category: str
    keywords: str

@router.get("", response_model=List[ProductSchema])
async def admin_list_products(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    # Pass admin's merchant_id to filter products, allow inactive ones
    products, _ = await ProductService.list_products(db, merchant_id=user.merchant_id, limit=100, active_only=False)
    return products

@router.post("", response_model=ProductSchema, status_code=status.HTTP_201_CREATED)
async def create_product(
    product_in: ProductCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    # Ensure product is created for the admin's merchant
    return await ProductService.create_product(db, user.merchant_id, product_in)

@router.patch("/{id}", response_model=ProductSchema)
async def update_product(
    id: UUID,
    product_in: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    product = await ProductService.update_product(db, user.merchant_id, id, product_in)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    success = await ProductService.delete_product(db, user.merchant_id, id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")
    return None

@router.post("/bulk-status")
async def bulk_update_status(
    product_ids: List[UUID],
    is_active: bool,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog"))
):
    from sqlalchemy import update
    from app.models.product import Product
    
    await db.execute(
        update(Product)
        .where(Product.id.in_(product_ids), Product.merchant_id == user.merchant_id)
        .values(is_active=is_active)
    )
    await db.commit()
    return {"message": f"Updated {len(product_ids)} products"}

@router.post("/generate-description")
async def generate_description(
    req: GenerateDescriptionRequest,
    user = Depends(require_permission("catalog"))
):
    desc = AIService.generate_product_description(req.name, req.category, req.keywords)
    return {"description": desc}

@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    user = Depends(require_permission("catalog"))
):
    contents = await file.read()
    url = StorageService.upload_image(contents)
    if not url:
        raise HTTPException(status_code=500, detail="Image upload failed")
    return {"url": url}

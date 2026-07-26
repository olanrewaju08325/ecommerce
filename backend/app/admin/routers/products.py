from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID

from app.database import get_db
from app.services.product_service import ProductService
from app.schemas.product import ProductCreate, ProductUpdate, ProductSchema
from app.dependencies import require_permission
from fastapi import UploadFile, File, Header, Request
from pydantic import BaseModel
from app.services.storage_service import StorageService
from app.services.ai_service import AIService
from app.services.audit_service import log_audit

router = APIRouter(prefix="/products", tags=["admin-products"])

class GenerateDescriptionRequest(BaseModel):
    name: str
    category: str
    keywords: str
    image_url: str | None = None

class AutoCategorizeRequest(BaseModel):
    name: str
    description: str

@router.get("", response_model=List[ProductSchema])
async def admin_list_products(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    # Pass admin's merchant_id to filter products, allow inactive ones
    products, _ = await ProductService.list_products(db, merchant_id=user.merchant_id, limit=100, active_only=False, is_test=is_test)
    return products

@router.post("", response_model=ProductSchema, status_code=status.HTTP_201_CREATED)
async def create_product(
    request: Request,
    product_in: ProductCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    # Ensure product is created for the admin's merchant
    product = await ProductService.create_product(db, user.merchant_id, product_in, is_test=is_test)
    
    await log_audit(
        db=db,
        merchant_id=user.merchant_id,
        user_id=user.id,
        action="PRODUCT_CREATED",
        resource_type="Product",
        resource_id=str(product.id),
        details={"name": product.name, "is_test": is_test},
        request=request
    )
    
    return product

@router.get("/{id}", response_model=ProductSchema)
async def get_product(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog")),
):
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload
    from app.models.product import Product
    result = await db.execute(
        select(Product).options(
            selectinload(Product.category),
            selectinload(Product.images),
            selectinload(Product.variants).selectinload(ProductVariant.pricing_tiers)
        ).where(Product.id == id, Product.merchant_id == user.merchant_id)
    )
    product = result.scalars().first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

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
    desc = AIService.generate_product_description(req.name, req.category, req.keywords, req.image_url)
    return {"description": desc}

@router.post("/auto-categorize")
async def auto_categorize(
    req: AutoCategorizeRequest,
    user = Depends(require_permission("catalog"))
):
    category = AIService.auto_categorize(req.name, req.description)
    return {"category": category}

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

@router.post("/{id}/duplicate", response_model=ProductSchema)
async def duplicate_product(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    
    from sqlalchemy.orm import selectinload
    from sqlalchemy import select
    from app.models.product import Product
    
    query = select(Product).options(
        selectinload(Product.variants)
    ).where(
        Product.id == id,
        Product.merchant_id == user.merchant_id,
        Product.is_test == is_test
    )
    result = await db.execute(query)
    product = result.scalars().first()
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    from app.schemas.product import ProductVariantCreate
    
    # Prepare variants
    variants_in = []
    if product.variants:
        for v in product.variants:
            variants_in.append(ProductVariantCreate(
                sku=f"{v.sku}-copy",
                size=v.size,
                color=v.color,
                price_override=v.price_override
            ))
            
    product_in = ProductCreate(
        name=f"Copy of {product.name}",
        slug=f"{product.slug}-copy",
        description=product.description,
        base_price=product.base_price,
        compare_at_price=product.compare_at_price,
        category_id=product.category_id,
        category_name=product.category_name,
        sku=f"{product.sku}-copy" if product.sku else None,
        is_active=False,
        variants=variants_in if variants_in else None
    )
    
    return await ProductService.create_product(db, user.merchant_id, product_in, is_test=is_test)

import csv
import io

@router.post("/import-csv")
async def import_products_csv(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("catalog")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    content = await file.read()
    text = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))
    
    count = 0
    for row in reader:
        # Expected columns: Name, Description, Price, SKU, Category
        name = row.get("Name")
        if not name:
            continue
            
        try:
            price = float(row.get("Price", 0))
        except:
            price = 0.0
            
        product_in = ProductCreate(
            name=name,
            slug=name.lower().replace(" ", "-"),
            description=row.get("Description", ""),
            base_price=price,
            sku=row.get("SKU"),
            category_name=row.get("Category"),
            is_active=True
        )
        await ProductService.create_product(db, user.merchant_id, product_in, is_test=is_test)
        count += 1
        
    return {"message": f"Successfully imported {count} products"}

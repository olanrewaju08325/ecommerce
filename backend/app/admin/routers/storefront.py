from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from uuid import UUID
from typing import List, Optional

from app.database import get_db
from app.dependencies import get_current_merchant
from app.models.merchant import Merchant
from app.models.storefront import StorefrontPage
from pydantic import BaseModel, ConfigDict

router = APIRouter(prefix="/storefront", tags=["storefront"])

class StorefrontPageBase(BaseModel):
    title: str
    slug: str
    layout: list
    is_published: bool = False

class StorefrontPageCreate(StorefrontPageBase):
    pass

class StorefrontPageSchema(StorefrontPageBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)

@router.get("/pages", response_model=List[StorefrontPageSchema])
async def list_pages(
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    result = await db.execute(select(StorefrontPage).where(StorefrontPage.merchant_id == merchant.id))
    return result.scalars().all()

@router.post("/pages", response_model=StorefrontPageSchema)
async def create_page(
    page_in: StorefrontPageCreate,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    page = StorefrontPage(
        merchant_id=merchant.id,
        title=page_in.title,
        slug=page_in.slug,
        layout=page_in.layout,
        is_published=page_in.is_published
    )
    db.add(page)
    await db.commit()
    await db.refresh(page)
    return page

@router.patch("/pages/{page_id}", response_model=StorefrontPageSchema)
async def update_page(
    page_id: UUID,
    page_in: StorefrontPageCreate,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    result = await db.execute(
        select(StorefrontPage).where(StorefrontPage.id == page_id, StorefrontPage.merchant_id == merchant.id)
    )
    page = result.scalars().first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
        
    page.title = page_in.title
    page.slug = page_in.slug
    page.layout = page_in.layout
    page.is_published = page_in.is_published
    
    await db.commit()
    await db.refresh(page)
    return page

@router.delete("/pages/{page_id}")
async def delete_page(
    page_id: UUID,
    db: AsyncSession = Depends(get_db),
    merchant: Merchant = Depends(get_current_merchant)
):
    await db.execute(
        delete(StorefrontPage).where(StorefrontPage.id == page_id, StorefrontPage.merchant_id == merchant.id)
    )
    await db.commit()
    return {"message": "Page deleted"}

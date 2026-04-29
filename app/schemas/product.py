from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime
from decimal import Decimal

class CategoryBase(BaseModel):
    name: str
    slug: str
    parent_id: Optional[UUID] = None

class CategoryCreate(CategoryBase):
    pass

class CategorySchema(CategoryBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class ImageBase(BaseModel):
    url: str
    is_primary: bool = False
    sort_order: int = 0

class ImageSchema(ImageBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class ProductBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    base_price: Decimal
    category_id: UUID
    is_active: bool = True

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    base_price: Optional[Decimal] = None
    category_id: Optional[UUID] = None
    is_active: Optional[bool] = None

class ProductSchema(ProductBase):
    id: UUID
    created_at: datetime
    category: CategorySchema
    images: List[ImageSchema] = []
    
    model_config = ConfigDict(from_attributes=True)

class PaginatedProducts(BaseModel):
    items: List[ProductSchema]
    next_cursor: Optional[str] = None

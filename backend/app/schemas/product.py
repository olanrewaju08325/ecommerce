from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Dict, Any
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

class PricingTierBase(BaseModel):
    min_quantity: int
    price: Decimal

class PricingTierCreate(PricingTierBase):
    pass

class PricingTierSchema(PricingTierBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class VariantBase(BaseModel):
    sku: Optional[str] = None
    size: Optional[str] = None
    color: Optional[str] = None
    price_override: Optional[Decimal] = None
    compare_at_price: Optional[Decimal] = None
    is_subscription: Optional[bool] = False
    b2b_pricing: Optional[Dict[str, float]] = Field(default_factory=dict)

class VariantCreate(VariantBase):
    pricing_tiers: Optional[List[PricingTierCreate]] = []

class VariantSchema(VariantBase):
    id: UUID
    is_test: bool
    pricing_tiers: List[PricingTierSchema] = []
    
    model_config = ConfigDict(from_attributes=True)

class ProductBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    base_price: Decimal
    category_id: Optional[UUID] = None
    is_active: bool = True
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    seo_keywords: Optional[str] = None

class ProductCreate(ProductBase):
    image_url: Optional[str] = None
    variants: Optional[List[VariantCreate]] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    base_price: Optional[Decimal] = None
    category_id: Optional[UUID] = None
    is_active: Optional[bool] = None
    image_url: Optional[str] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    seo_keywords: Optional[str] = None

class ProductSchema(ProductBase):
    id: UUID
    created_at: datetime
    category: Optional[CategorySchema] = None
    images: List[ImageSchema] = []
    variants: List[VariantSchema] = []
    status: str
    is_test: bool
    
    model_config = ConfigDict(from_attributes=True)

class PaginatedProducts(BaseModel):
    items: List[ProductSchema]
    next_cursor: Optional[str] = None

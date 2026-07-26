from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime

class BundleItemBase(BaseModel):
    variant_id: UUID
    quantity: int = 1

class BundleItemCreate(BundleItemBase):
    pass

class BundleItemSchema(BundleItemBase):
    id: UUID
    bundle_id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class ProductBundleBase(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    compare_at_price: Optional[float] = None
    is_active: bool = True
    image_url: Optional[str] = None

class ProductBundleCreate(ProductBundleBase):
    items: List[BundleItemCreate]

class ProductBundleSchema(ProductBundleBase):
    id: UUID
    merchant_id: UUID
    created_at: datetime
    items: List[BundleItemSchema] = []
    
    model_config = ConfigDict(from_attributes=True)

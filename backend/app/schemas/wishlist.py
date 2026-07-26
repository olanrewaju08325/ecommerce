from pydantic import BaseModel, ConfigDict
from typing import List
from uuid import UUID
from datetime import datetime
from app.schemas.product import ProductSchema

class WishlistItemBase(BaseModel):
    product_id: UUID

class WishlistItemCreate(WishlistItemBase):
    pass

class WishlistItemSchema(WishlistItemBase):
    id: UUID
    added_at: datetime
    product: ProductSchema
    
    model_config = ConfigDict(from_attributes=True)

class WishlistSchema(BaseModel):
    id: UUID
    user_id: UUID
    items: List[WishlistItemSchema] = []
    
    model_config = ConfigDict(from_attributes=True)

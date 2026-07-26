from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal
from app.schemas.product import ProductSchema

class CartItemBase(BaseModel):
    variant_id: UUID
    quantity: int = Field(1, ge=1)

class CartItemCreate(CartItemBase):
    pass

class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1)

class CartItemSchema(CartItemBase):
    id: UUID
    unit_price_snapshot: Decimal
    price_snapshot_at: datetime
    variant: dict # Should ideally be VariantSchema, but keeping simple for now
    
    model_config = ConfigDict(from_attributes=True)

class CartSchema(BaseModel):
    id: UUID
    user_id: Optional[UUID] = None
    session_token: Optional[str] = None
    is_guest: bool
    items: List[CartItemSchema] = []
    
    model_config = ConfigDict(from_attributes=True)

class PriceChangeWarning(BaseModel):
    product_id: UUID
    product_name: str
    old_price: Decimal
    new_price: Decimal

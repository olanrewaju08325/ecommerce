from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal

class ProductSimpleSchema(BaseModel):
    id: UUID
    name: str
    base_price: Decimal
    model_config = ConfigDict(from_attributes=True)

class VariantSimpleSchema(BaseModel):
    id: UUID
    sku: Optional[str] = None
    size: Optional[str] = None
    color: Optional[str] = None
    price_override: Optional[Decimal] = None
    product: Optional[ProductSimpleSchema] = None
    model_config = ConfigDict(from_attributes=True)

class UserSimpleSchema(BaseModel):
    id: UUID
    full_name: Optional[str] = None
    email: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class OrderItemSchema(BaseModel):
    id: UUID
    variant_id: UUID
    quantity: int
    unit_price: Decimal
    variant: Optional[VariantSimpleSchema] = None
    model_config = ConfigDict(from_attributes=True)

class OrderSchema(BaseModel):
    id: UUID
    user_id: UUID
    status: str
    total_amount: Decimal
    shipping_address: str
    payment_reference: Optional[str] = None
    created_at: datetime
    items: List[OrderItemSchema] = []
    user: Optional[UserSimpleSchema] = None
    model_config = ConfigDict(from_attributes=True)

class CheckoutSchema(BaseModel):
    shipping_address: str
    coupon_code: Optional[str] = None

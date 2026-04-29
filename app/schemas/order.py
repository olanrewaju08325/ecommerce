from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal
from app.schemas.product import ProductSchema

class OrderItemSchema(BaseModel):
    id: UUID
    product_id: UUID
    quantity: int
    unit_price: Decimal
    product: ProductSchema
    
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
    
    model_config = ConfigDict(from_attributes=True)

class CheckoutSchema(BaseModel):
    shipping_address: str
    # Shipping method, etc. can be added here

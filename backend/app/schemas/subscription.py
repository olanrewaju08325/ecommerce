from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import datetime

class SubscriptionOrderBase(BaseModel):
    status: str
    frequency: str
    next_billing_date: datetime

class SubscriptionOrderSchema(SubscriptionOrderBase):
    id: UUID
    merchant_id: UUID
    user_id: UUID
    variant_id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # Nested fields for UI convenience
    customer_email: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    price: Optional[float] = None
    
    model_config = ConfigDict(from_attributes=True)

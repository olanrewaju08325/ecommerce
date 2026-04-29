from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime

class WarehouseBase(BaseModel):
    name: str
    location: str
    is_active: bool = True

class WarehouseCreate(WarehouseBase):
    pass

class WarehouseSchema(WarehouseBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class InventoryItemBase(BaseModel):
    product_id: UUID
    warehouse_id: UUID
    quantity: int = 0
    reserved_quantity: int = 0

class InventoryItemCreate(InventoryItemBase):
    pass

class InventoryItemSchema(InventoryItemBase):
    id: UUID
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class StockAdjustment(BaseModel):
    inventory_item_id: UUID
    delta: int

class BulkAdjustSchema(BaseModel):
    adjustments: List[StockAdjustment]

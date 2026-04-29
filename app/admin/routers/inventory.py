from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.services.inventory_service import InventoryService
from app.schemas.inventory import (
    WarehouseSchema, WarehouseCreate, 
    InventoryItemSchema, BulkAdjustSchema
)
from app.dependencies import require_permission
from app.models.inventory import Warehouse
from sqlalchemy import select

router = APIRouter(prefix="/inventory", tags=["admin-inventory"])
warehouse_router = APIRouter(prefix="/warehouses", tags=["admin-inventory"])

@warehouse_router.get("", response_model=List[WarehouseSchema])
async def list_warehouses(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("inventory"))
):
    result = await db.execute(select(Warehouse).where(Warehouse.merchant_id == user.merchant_id))
    return result.scalars().all()

@warehouse_router.post("", response_model=WarehouseSchema, status_code=status.HTTP_201_CREATED)
async def create_warehouse(
    warehouse_in: WarehouseCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("inventory"))
):
    new_warehouse = Warehouse(**warehouse_in.model_dump(), merchant_id=user.merchant_id)
    db.add(new_warehouse)
    await db.commit()
    await db.refresh(new_warehouse)
    return new_warehouse

@router.get("", response_model=List[InventoryItemSchema])
async def list_inventory(
    warehouse_id: Optional[UUID] = None,
    product_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("inventory"))
):
    return await InventoryService.get_inventory(db, user.merchant_id, warehouse_id, product_id)

@router.patch("/{id}", response_model=InventoryItemSchema)
async def adjust_stock(
    id: UUID,
    delta: int,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("inventory"))
):
    item = await InventoryService.adjust_stock(db, user.merchant_id, id, delta)
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return item

@router.post("/bulk-adjust")
async def bulk_adjust_stock(
    body: BulkAdjustSchema,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("inventory"))
):
    count = await InventoryService.bulk_adjust(db, user.merchant_id, [adj.model_dump() for adj in body.adjustments])
    return {"message": f"Successfully adjusted {count} items"}

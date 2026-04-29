from sqlalchemy import select, update, and_
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from uuid import UUID

from app.models.inventory import InventoryItem, Warehouse
from app.exceptions import OutOfStockError

class InventoryService:
    @staticmethod
    async def get_inventory(
        db: AsyncSession,
        merchant_id: UUID,
        warehouse_id: Optional[UUID] = None,
        product_id: Optional[UUID] = None
    ) -> List[InventoryItem]:
        query = select(InventoryItem).where(InventoryItem.merchant_id == merchant_id)
        if warehouse_id:
            query = query.where(InventoryItem.warehouse_id == warehouse_id)
        if product_id:
            query = query.where(InventoryItem.product_id == product_id)
        
        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def lock_inventory(
        db: AsyncSession,
        merchant_id: UUID,
        product_id: UUID,
        requested_qty: int
    ) -> List[InventoryItem]:
        """
        Locks inventory items for a product across all warehouses of a merchant.
        """
        if requested_qty <= 0:
            raise ValueError("Requested quantity must be positive")

        query = (
            select(InventoryItem)
            .where(InventoryItem.product_id == product_id, InventoryItem.merchant_id == merchant_id)
            .with_for_update()
        )
        
        result = await db.execute(query)
        items = result.scalars().all()
        
        total_available = sum(item.quantity - item.reserved_quantity for item in items)
        
        if total_available < requested_qty:
            raise OutOfStockError(f"Insufficient stock for product {product_id}")
            
        remaining = requested_qty
        for item in items:
            available = item.quantity - item.reserved_quantity
            if available <= 0:
                continue
                
            reserve = min(available, remaining)
            item.reserved_quantity += reserve
            remaining -= reserve
            
            if remaining <= 0:
                break
                
        return items

    @staticmethod
    async def adjust_stock(
        db: AsyncSession,
        merchant_id: UUID,
        inventory_item_id: UUID,
        delta: int,
        commit: bool = True
    ) -> Optional[InventoryItem]:
        query = (
            select(InventoryItem)
            .where(InventoryItem.id == inventory_item_id, InventoryItem.merchant_id == merchant_id)
            .with_for_update()
        )
        result = await db.execute(query)
        item = result.scalars().first()
        
        if not item:
            return None
            
        if item.quantity + delta < 0:
            raise ValueError(f"Insufficient stock for adjustment (Current: {item.quantity}, Delta: {delta})")
            
        item.quantity += delta
        if commit:
            await db.commit()
            await db.refresh(item)
        return item

    @staticmethod
    async def bulk_adjust(db: AsyncSession, merchant_id: UUID, adjustments: List[dict]):
        """
        Adjusts multiple inventory items in a single transaction.
        adjustments: list of {inventory_item_id: UUID, delta: int}
        """
        # We use a single transaction for all adjustments
        for adj in adjustments:
            item_id = adj.get("inventory_item_id")
            delta = adj.get("delta")
            if not item_id or delta is None:
                continue
            
            await InventoryService.adjust_stock(db, merchant_id, item_id, delta, commit=False)
        
        await db.commit()
        return len(adjustments)

    @staticmethod
    async def release_reserved(db: AsyncSession, merchant_id: UUID, product_id: UUID, qty: int):
        if qty <= 0:
            return

        query = (
            select(InventoryItem)
            .where(
                InventoryItem.product_id == product_id, 
                InventoryItem.merchant_id == merchant_id,
                InventoryItem.reserved_quantity > 0
            )
            .with_for_update()
        )
        result = await db.execute(query)
        items = result.scalars().all()
        
        remaining = qty
        for item in items:
            release = min(item.reserved_quantity, remaining)
            item.reserved_quantity -= release
            remaining -= release
            if remaining <= 0:
                break

    @staticmethod
    async def confirm_deduction(db: AsyncSession, merchant_id: UUID, product_id: UUID, qty: int):
        if qty <= 0:
            return

        query = (
            select(InventoryItem)
            .where(
                InventoryItem.product_id == product_id, 
                InventoryItem.merchant_id == merchant_id,
                InventoryItem.reserved_quantity > 0
            )
            .with_for_update()
        )
        result = await db.execute(query)
        items = result.scalars().all()
        
        remaining = qty
        for item in items:
            deduct = min(item.reserved_quantity, remaining)
            item.reserved_quantity -= deduct
            item.quantity -= deduct
            remaining -= deduct
            if remaining <= 0:
                break

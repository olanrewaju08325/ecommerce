import base64
import json
from typing import Optional, List, Tuple, Any, Dict
from sqlalchemy import select, func, and_, or_, desc, asc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from uuid import UUID
from datetime import datetime
from decimal import Decimal

from app.models.product import Product, Category
from app.schemas.product import ProductCreate, ProductUpdate

class ProductService:
    @staticmethod
    def _encode_cursor(dt: datetime, uid: UUID) -> str:
        cursor_data = json.dumps({"dt": dt.isoformat(), "id": str(uid)})
        return base64.b64encode(cursor_data.encode()).decode()

    @staticmethod
    def _decode_cursor(cursor_str: str) -> Tuple[Any, UUID]:
        try:
            cursor_data = json.loads(base64.b64decode(cursor_str.encode()).decode())
            return cursor_data["v"], UUID(cursor_data["id"])
        except Exception:
            return None, None

    @staticmethod
    async def list_products(
        db: AsyncSession,
        merchant_id: UUID,
        q: Optional[str] = None,
        category_slug: Optional[str] = None,
        min_price: Optional[Decimal] = None,
        max_price: Optional[Decimal] = None,
        in_stock: bool = False,
        sort: str = "created_desc",
        cursor: Optional[str] = None,
        limit: int = 20,
        active_only: bool = True
    ) -> Tuple[List[Product], Optional[str]]:
        query = select(Product).options(
            selectinload(Product.category),
            selectinload(Product.images)
        ).where(
            Product.merchant_id == merchant_id,
            Product.is_deleted == False
        )

        if active_only:
            query = query.where(Product.is_active == True)

        # Full-text search
        if q:
            query = query.where(Product.search_vector.op("@@")(func.websearch_to_tsquery("english", q)))

        # Category filter
        if category_slug:
            query = query.join(Product.category).where(Category.slug == category_slug)

        # Price filters
        if min_price is not None:
            query = query.where(Product.base_price >= min_price)
        if max_price is not None:
            query = query.where(Product.base_price <= max_price)

        # In stock filter
        if in_stock:
            from app.models.inventory import InventoryItem
            stock_subquery = (
                select(InventoryItem.product_id)
                .where(InventoryItem.merchant_id == merchant_id)
                .group_by(InventoryItem.product_id)
                .having(func.sum(InventoryItem.quantity - InventoryItem.reserved_quantity) > 0)
            )
            query = query.where(Product.id.in_(stock_subquery))

        # Cursor pagination logic
        if cursor:
            cursor_val, cursor_id = ProductService._decode_cursor(cursor)
            if cursor_val is not None and cursor_id:
                if sort == "price_asc":
                    query = query.where(
                        or_(
                            Product.base_price > Decimal(cursor_val),
                            and_(Product.base_price == Decimal(cursor_val), Product.id < cursor_id)
                        )
                    )
                elif sort == "price_desc":
                    query = query.where(
                        or_(
                            Product.base_price < Decimal(cursor_val),
                            and_(Product.base_price == Decimal(cursor_val), Product.id < cursor_id)
                        )
                    )
                elif sort == "name_asc":
                    query = query.where(
                        or_(
                            Product.name > cursor_val,
                            and_(Product.name == cursor_val, Product.id < cursor_id)
                        )
                    )
                else: # created_desc
                    query = query.where(
                        or_(
                            Product.created_at < datetime.fromisoformat(cursor_val),
                            and_(Product.created_at == datetime.fromisoformat(cursor_val), Product.id < cursor_id)
                        )
                    )

        # Sorting
        if sort == "price_asc":
            query = query.order_by(Product.base_price.asc(), Product.id.desc())
        elif sort == "price_desc":
            query = query.order_by(Product.base_price.desc(), Product.id.desc())
        elif sort == "name_asc":
            query = query.order_by(Product.name.asc(), Product.id.desc())
        else: # created_desc
            query = query.order_by(Product.created_at.desc(), Product.id.desc())

        # Limit
        query = query.limit(limit + 1)
        
        result = await db.execute(query)
        products = result.scalars().all()

        next_cursor = None
        if len(products) > limit:
            last_product = products[limit - 1]
            if sort == "price_asc" or sort == "price_desc":
                val = str(last_product.base_price)
            elif sort == "name_asc":
                val = last_product.name
            else:
                val = last_product.created_at.isoformat()
            
            cursor_data = json.dumps({"v": val, "id": str(last_product.id)})
            next_cursor = base64.b64encode(cursor_data.encode()).decode()
            products = products[:limit]

        return products, next_cursor

    @staticmethod
    async def get_product_by_slug(db: AsyncSession, merchant_id: UUID, slug: str) -> Optional[Product]:
        query = select(Product).options(
            selectinload(Product.category),
            selectinload(Product.images),
            selectinload(Product.inventory_items)
        ).where(
            Product.merchant_id == merchant_id,
            Product.slug == slug, 
            Product.is_deleted == False,
            Product.is_active == True
        )
        
        result = await db.execute(query)
        return result.scalars().first()

    @staticmethod
    async def create_product(db: AsyncSession, merchant_id: UUID, product_in: ProductCreate) -> Product:
        new_product = Product(merchant_id=merchant_id, **product_in.model_dump())
        db.add(new_product)
        await db.commit()
        
        # Re-fetch with relationships to avoid MissingGreenlet
        query = select(Product).options(
            selectinload(Product.category),
            selectinload(Product.images)
        ).where(Product.id == new_product.id)
        result = await db.execute(query)
        return result.scalars().first()

    @staticmethod
    async def update_product(db: AsyncSession, merchant_id: UUID, product_id: UUID, product_in: ProductUpdate) -> Optional[Product]:
        query = select(Product).where(
            Product.merchant_id == merchant_id,
            Product.id == product_id, 
            Product.is_deleted == False
        )
        result = await db.execute(query)
        product = result.scalars().first()
        
        if not product:
            return None
            
        update_data = product_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(product, field, value)
            
        await db.commit()
        await db.refresh(product)
        return product

    @staticmethod
    async def soft_delete_product(db: AsyncSession, merchant_id: UUID, product_id: UUID) -> bool:
        query = select(Product).where(
            Product.merchant_id == merchant_id,
            Product.id == product_id, 
            Product.is_deleted == False
        )
        result = await db.execute(query)
        product = result.scalars().first()
        
        if not product:
            return False
            
        product.is_deleted = True
        product.deleted_at = datetime.utcnow()
        await db.commit()
        return True

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.product import Product
from app.models.order import Order

router = APIRouter(prefix="/search", tags=["admin-search"])

@router.get("")
async def global_search(
    q: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Search across products and orders for the current merchant.
    """
    if not user.merchant_id:
        return {"products": [], "orders": []}

    search_term = f"%{q}%"

    # Search Products
    product_query = (
        select(Product)
        .where(
            Product.merchant_id == user.merchant_id,
            or_(
                Product.name.ilike(search_term),
                Product.description.ilike(search_term)
            )
        )
        .limit(5)
    )
    product_results = await db.execute(product_query)
    products = product_results.scalars().all()

    # Search Orders
    order_query = (
        select(Order)
        .where(
            Order.merchant_id == user.merchant_id,
            or_(
                Order.id.ilike(search_term),
                Order.payment_reference.ilike(search_term),
                Order.customer_email.ilike(search_term)
            )
        )
        .limit(5)
    )
    order_results = await db.execute(order_query)
    orders = order_results.scalars().all()

    return {
        "products": [{"id": p.id, "name": p.name, "price": float(p.price) if p.price else 0} for p in products],
        "orders": [{"id": str(o.id), "payment_reference": o.payment_reference, "status": o.status, "customer_email": o.customer_email} for o in orders]
    }

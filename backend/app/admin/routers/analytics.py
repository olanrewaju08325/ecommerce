from fastapi import APIRouter, Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timedelta, timezone

from app.database import get_db
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.usage import UsageLog
from app.models.merchant import Merchant
from app.models.user import User
from app.services.usage_service import UsageService
from app.dependencies import require_permission

router = APIRouter(prefix="/analytics", tags=["admin-analytics"])

@router.get("/revenue")
async def get_revenue_analytics(
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    since = datetime.now(timezone.utc) - timedelta(days=days)
    
    query = (
        select(
            func.date_trunc('day', Order.created_at).label('date'),
            func.sum(Order.total_amount).label('revenue')
        )
        .where(Order.merchant_id == user.merchant_id, Order.status == 'completed', Order.created_at >= since, Order.is_test == is_test)
        .group_by(text('date'))
        .order_by(text('date'))
    )
    
    result = await db.execute(query)
    data = [{"date": row.date, "revenue": float(row.revenue)} for row in result]
    return data

@router.get("/top-products")
async def get_top_products(
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    from app.models.product import ProductVariant
    query = (
        select(
            Product.name,
            func.sum(OrderItem.quantity).label('sales'),
            func.sum(OrderItem.unit_price * OrderItem.quantity).label('revenue')
        )
        .select_from(OrderItem)
        .join(Order, Order.id == OrderItem.order_id)
        .join(ProductVariant, ProductVariant.id == OrderItem.variant_id)
        .join(Product, Product.id == ProductVariant.product_id)
        .where(Order.merchant_id == user.merchant_id, Order.status == 'completed', Order.is_test == is_test)
        .group_by(Product.name)
        .order_by(text('sales DESC'))
        .limit(limit)
    )
    
    result = await db.execute(query)
    data = [{"name": row.name, "sales": int(row.sales), "revenue": float(row.revenue), "trend": "+0%"} for row in result]
    return data

@router.get("/category-sales")
async def get_category_sales(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    from app.models.product import ProductVariant
    from app.models.product import Category
    query = (
        select(
            func.coalesce(Category.name, 'Uncategorized').label('name'),
            func.sum(OrderItem.unit_price * OrderItem.quantity).label('value')
        )
        .select_from(OrderItem)
        .join(Order, Order.id == OrderItem.order_id)
        .join(ProductVariant, ProductVariant.id == OrderItem.variant_id)
        .join(Product, Product.id == ProductVariant.product_id)
        .outerjoin(Category, Category.id == Product.category_id)
        .where(Order.merchant_id == user.merchant_id, Order.status == 'completed', Order.is_test == is_test)
        .group_by(Category.name)
        .order_by(text('value DESC'))
    )
    
    result = await db.execute(query)
    data = [{"name": row.name, "value": float(row.value)} for row in result]
    
    # Calculate percentages
    total = sum(item["value"] for item in data)
    if total > 0:
        for item in data:
            item["value"] = round((item["value"] / total) * 100, 1)
            
    return data

@router.get("/activity-feed")
async def get_activity_feed(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    # This combines recent orders and recent user registrations as an example feed
    
    # 1. Recent Orders
    order_query = (
        select(Order.id, Order.payment_reference, Order.status, Order.created_at, User.full_name)
        .outerjoin(User, Order.user_id == User.id)
        .where(Order.merchant_id == user.merchant_id, Order.is_test == is_test)
        .order_by(Order.created_at.desc())
        .limit(5)
    )
    order_result = await db.execute(order_query)
    
    feed = []
    for row in order_result:
        status = row.status
        if status == "paid":
            icon, color, text = "CheckCircle2", "emerald", f"Payment confirmed for order {row.payment_reference or row.id}"
        elif status == "pending":
            icon, color, text = "ShoppingCart", "indigo", f"New order received from {row.full_name or 'Guest'}"
        else:
            icon, color, text = "Package", "indigo", f"Order {row.payment_reference or row.id} status updated to {status}"
            
        feed.append({
            "icon": icon,
            "color": color,
            "text": text,
            "time": row.created_at.isoformat() if row.created_at else None
        })
        
    return feed

@router.get("/orders-summary")
async def get_orders_summary(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    query = (
        select(
            Order.status,
            func.count(Order.id).label('count')
        )
        .where(Order.merchant_id == user.merchant_id, Order.is_test == is_test)
        .group_by(Order.status)
    )
    
    result = await db.execute(query)
    data = {row.status: row.count for row in result}
    return data

@router.get("/dashboard-summary")
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
    x_test_mode: str = Header("false")
):
    is_test = x_test_mode.lower() == "true"
    # Get Merchant tier
    merchant_res = await db.execute(select(Merchant.subscription_tier).where(Merchant.id == user.merchant_id))
    tier = merchant_res.scalar() or "basic"
    tier = tier.lower()
    daily_limit = UsageService.TIER_LIMITS.get(tier, 1000)

    # Time boundaries
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # 1. Requests today
    req_today_res = await db.execute(
        select(func.count(UsageLog.id))
        .where(UsageLog.merchant_id == user.merchant_id, UsageLog.created_at >= today_start)
    )
    requests_today = req_today_res.scalar() or 0
    
    # 2. Requests this month
    req_month_res = await db.execute(
        select(func.count(UsageLog.id))
        .where(UsageLog.merchant_id == user.merchant_id, UsageLog.created_at >= month_start)
    )
    requests_this_month = req_month_res.scalar() or 0
    
    # 3. Quota remaining
    quota_remaining = max(0, daily_limit - requests_today)
    
    # 4. Total products
    prod_res = await db.execute(
        select(func.count(Product.id))
        .where(Product.merchant_id == user.merchant_id, Product.is_test == is_test)
    )
    total_products = prod_res.scalar() or 0
    
    # 5. Total orders
    orders_res = await db.execute(
        select(func.count(Order.id))
        .where(Order.merchant_id == user.merchant_id, Order.is_test == is_test)
    )
    total_orders = orders_res.scalar() or 0
    
    # 6. Pending manual payments (orders with status pending)
    pending_res = await db.execute(
        select(func.count(Order.id))
        .where(Order.merchant_id == user.merchant_id, Order.status == "pending", Order.is_test == is_test)
    )
    pending_payments = pending_res.scalar() or 0
    
    return {
        "requests_today": requests_today,
        "requests_this_month": requests_this_month,
        "quota_remaining": quota_remaining,
        "total_products": total_products,
        "total_orders": total_orders,
        "pending_payments": pending_payments
    }


@router.get("/platform-stats")
async def get_platform_stats(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("analytics")),
):
    """Platform-wide stats only accessible to superadmin users."""
    if not getattr(user, "is_superadmin", False):
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Superadmin access required")

    merchant_count = (await db.execute(select(func.count(Merchant.id)))).scalar() or 0
    order_count = (await db.execute(select(func.count(Order.id)))).scalar() or 0
    user_count = (await db.execute(select(func.count(User.id)))).scalar() or 0

    merchants_res = await db.execute(
        select(Merchant.id, Merchant.name, Merchant.business_email, Merchant.status, Merchant.subscription_tier, Merchant.created_at)
        .order_by(Merchant.created_at.desc())
        .limit(100)
    )
    merchants = [
        {
            "id": str(row.id),
            "name": row.name,
            "email": row.business_email,
            "status": row.status,
            "tier": row.subscription_tier,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in merchants_res
    ]

    return {
        "total_merchants": merchant_count,
        "total_orders": order_count,
        "total_users": user_count,
        "merchants": merchants,
    }

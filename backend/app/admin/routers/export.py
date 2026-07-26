"""
Data Export & VAT Reports router.
Allows merchants to download their data as JSON or CSV, and generate VAT reports.
"""
import csv
import io
import json
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.dependencies import require_permission
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.merchant import Merchant

router = APIRouter(prefix="/export", tags=["export"])


@router.get("/orders")
async def export_orders(
    format: str = Query("csv", regex="^(csv|json)$"),
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders"))
):
    """Export all orders for the merchant as CSV or JSON."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(Order)
        .where(Order.merchant_id == user.merchant_id, Order.created_at >= since)
        .order_by(Order.created_at.desc())
    )
    orders = result.scalars().all()

    rows = [
        {
            "id": str(o.id),
            "status": o.status,
            "total_amount": float(o.total_amount),
            "vat_amount": float(o.vat_amount),
            "shipping_fee": float(o.shipping_fee),
            "payment_reference": o.payment_reference or "",
            "shipping_address": o.shipping_address,
            "created_at": o.created_at.isoformat() if o.created_at else "",
        }
        for o in orders
    ]

    filename = f"orders_{datetime.now().strftime('%Y%m%d')}.{format}"

    if format == "json":
        content = json.dumps(rows, indent=2)
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    # CSV
    output = io.StringIO()
    if rows:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/products")
async def export_products(
    format: str = Query("csv", regex="^(csv|json)$"),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("products"))
):
    """Export all products for the merchant as CSV or JSON."""
    result = await db.execute(
        select(Product)
        .where(Product.merchant_id == user.merchant_id)
        .order_by(Product.created_at.desc())
    )
    products = result.scalars().all()

    rows = [
        {
            "id": str(p.id),
            "name": p.name,
            "description": p.description or "",
            "base_price": float(p.base_price),
            "sku": p.sku or "",
            "category": p.category or "",
            "status": p.status,
            "created_at": p.created_at.isoformat() if p.created_at else "",
        }
        for p in products
    ]

    filename = f"products_{datetime.now().strftime('%Y%m%d')}.{format}"

    if format == "json":
        content = json.dumps(rows, indent=2)
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    output = io.StringIO()
    if rows:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/vat-report")
async def generate_vat_report(
    format: str = Query("csv", regex="^(csv|json)$"),
    year: int = Query(datetime.now().year),
    month: Optional[int] = Query(None, ge=1, le=12),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("analytics"))
):
    """Generate a VAT report for filing purposes."""
    # Build date range
    if month:
        start = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        period_label = f"{year}-{month:02d}"
    else:
        start = datetime(year, 1, 1, tzinfo=timezone.utc)
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        period_label = str(year)

    # Fetch merchant's VAT rate
    m_result = await db.execute(select(Merchant).where(Merchant.id == user.merchant_id))
    merchant = m_result.scalars().first()
    vat_rate = float(merchant.vat_percentage) if merchant else 7.5

    result = await db.execute(
        select(Order)
        .where(
            Order.merchant_id == user.merchant_id,
            Order.status.in_(["paid", "processing", "shipped", "delivered", "completed", "fulfilled"]),
            Order.created_at >= start,
            Order.created_at < end,
            Order.is_test == False
        )
        .order_by(Order.created_at)
    )
    orders = result.scalars().all()

    rows = [
        {
            "order_id": str(o.id),
            "payment_reference": o.payment_reference or "",
            "date": o.created_at.strftime("%Y-%m-%d") if o.created_at else "",
            "gross_amount": float(o.total_amount),
            "vat_collected": float(o.vat_amount),
            "net_amount": float(o.total_amount) - float(o.vat_amount),
        }
        for o in orders
    ]

    summary = {
        "period": period_label,
        "vat_rate_pct": vat_rate,
        "total_orders": len(rows),
        "total_gross": round(sum(r["gross_amount"] for r in rows), 2),
        "total_vat_collected": round(sum(r["vat_collected"] for r in rows), 2),
        "total_net": round(sum(r["net_amount"] for r in rows), 2),
    }

    filename = f"vat_report_{period_label}.{format}"

    if format == "json":
        content = json.dumps({"summary": summary, "transactions": rows}, indent=2)
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    # CSV with summary at top
    output = io.StringIO()
    output.write(f"# VAT Report — {period_label}\n")
    output.write(f"# Period: {start.date()} to {end.date()}\n")
    output.write(f"# VAT Rate: {vat_rate}%\n")
    output.write(f"# Total Orders: {summary['total_orders']}\n")
    output.write(f"# Total Gross: {summary['total_gross']}\n")
    output.write(f"# Total VAT Collected: {summary['total_vat_collected']}\n")
    output.write(f"# Total Net: {summary['total_net']}\n\n")

    if rows:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

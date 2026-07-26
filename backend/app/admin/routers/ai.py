"""
TradePilot AI — Groq-powered chatbot + daily cached insights.
"""
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import require_permission
from app.models.merchant import Merchant
from app.models.order import Order
from app.models.product import Product
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])

# Simple in-memory daily insight cache keyed by merchant_id
_insights_cache: dict[str, dict] = {}


class ChatMessage(BaseModel):
    message: str
    context: Optional[str] = "admin"  # "admin" or "landing"


class ChatResponse(BaseModel):
    reply: str
    navigate_to: Optional[str] = None


def _get_groq_client():
    if not settings.GROQ_API_KEY:
        return None
    try:
        from groq import Groq
        return Groq(api_key=settings.GROQ_API_KEY)
    except ImportError:
        return None


SYSTEM_PROMPT = """You are TradePilot AI, the friendly assistant for TradePilot, a SaaS e-commerce backend platform for Nigerian merchants.

Your role:
- Answer questions about how to use TradePilot (getting API keys, adding products, managing orders, etc.)
- Be concise and helpful. Max 3 sentences per response.
- If a user asks HOW to do something that is a specific page in the admin panel, include a `navigate_to` field in your response with the URL path.

Known navigation routes:
- /admin/api-keys → API key management
- /admin/products → Products list and creation
- /admin/orders → Order management
- /admin/inventory → Inventory and stock
- /admin/analytics → Analytics and revenue
- /admin/settings → Store settings and webhooks
- /admin/media → Media uploads
- /admin/customers → Customer management
- /admin/coupons → Discount codes

Always respond in JSON with this exact format:
{"reply": "...", "navigate_to": "/admin/..." or null}

If it's a general question that doesn't need navigation, set navigate_to to null.
"""


@router.post("/chat", response_model=ChatResponse)
async def chat(
    message: ChatMessage,
    user=Depends(require_permission("analytics")),
):
    client = _get_groq_client()
    if not client:
        return ChatResponse(
            reply="TradePilot AI is not configured yet. Please add your GROQ_API_KEY to the backend .env file.",
            navigate_to=None,
        )

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": message.message},
            ],
            temperature=0.7,
            max_tokens=300,
            response_format={"type": "json_object"},
        )
        raw = completion.choices[0].message.content
        parsed = json.loads(raw)
        return ChatResponse(
            reply=parsed.get("reply", "I'm not sure about that. Try asking a more specific question."),
            navigate_to=parsed.get("navigate_to"),
        )
    except Exception as e:
        logger.error(f"Groq chat error: {e}")
        return ChatResponse(
            reply="I'm having trouble connecting right now. Please try again in a moment.",
            navigate_to=None,
        )


@router.get("/insights")
async def get_insights(
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("analytics")),
):
    """Returns daily AI-generated performance insights. Cached for 24 hours per merchant."""
    merchant_id_str = str(user.merchant_id)
    cache_entry = _insights_cache.get(merchant_id_str)

    if cache_entry and (datetime.now(timezone.utc) - cache_entry["generated_at"]) < timedelta(hours=24):
        return cache_entry

    # Gather stats for context
    since_7d = datetime.now(timezone.utc) - timedelta(days=7)
    since_30d = datetime.now(timezone.utc) - timedelta(days=30)

    orders_7d = (await db.execute(
        select(func.count(Order.id)).where(Order.merchant_id == user.merchant_id, Order.created_at >= since_7d)
    )).scalar() or 0

    revenue_7d = (await db.execute(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.merchant_id == user.merchant_id, Order.status.in_(["paid", "completed"]), Order.created_at >= since_7d)
    )).scalar() or 0

    top_product = (await db.execute(
        select(Product.name, func.sum(Order.total_amount).label("rev"))
        .join(Order, Order.merchant_id == Product.merchant_id)
        .where(Product.merchant_id == user.merchant_id)
        .group_by(Product.name)
        .order_by(func.sum(Order.total_amount).desc())
        .limit(1)
    )).first()

    context = (
        f"This merchant has {orders_7d} orders in the last 7 days, "
        f"generating ₦{float(revenue_7d):,.0f} in revenue. "
        f"{'Top product: ' + top_product.name if top_product else 'No products with orders yet.'}"
    )

    client = _get_groq_client()
    if not client:
        fallback = {
            "headline": "AI Insights Unavailable",
            "summary": "Configure your GROQ_API_KEY to enable AI-powered insights.",
            "suggestions": [],
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
        return fallback

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": "You are a concise e-commerce performance analyst for a Nigerian merchant. Respond only in JSON."},
                {"role": "user", "content": (
                    f"Analyze this merchant's performance and give actionable insights. Context: {context}\n"
                    "Respond with JSON: {\"headline\": \"...\", \"summary\": \"2-3 sentence analysis\", \"suggestions\": [\"tip1\", \"tip2\", \"tip3\"]}"
                )},
            ],
            temperature=0.5,
            max_tokens=400,
            response_format={"type": "json_object"},
        )
        parsed = json.loads(completion.choices[0].message.content)
        result = {
            **parsed,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"Groq insights error: {e}")
        result = {
            "headline": "Performance Overview",
            "summary": context,
            "suggestions": ["Review your top products", "Consider a promotional discount", "Check low-stock items"],
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    _insights_cache[merchant_id_str] = {**result, "generated_at": datetime.now(timezone.utc)}
    return result


@router.get("/restock-suggestions")
async def get_restock_suggestions(
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("analytics")),
):
    """AI-powered predictive restock suggestions based on sales velocity."""
    from app.models.product import Product
    from app.models.order import OrderItem, Order
    from sqlalchemy.orm import selectinload

    since_30d = datetime.now(timezone.utc) - timedelta(days=30)

    # Get sales velocity: total sold per product in last 30 days
    velocity_result = await db.execute(
        select(
            Product.id,
            Product.name,
            func.coalesce(func.sum(OrderItem.quantity), 0).label("sold_30d"),
        )
        .outerjoin(OrderItem, OrderItem.product_id == Product.id)
        .outerjoin(Order, Order.id == OrderItem.order_id)
        .where(
            Product.merchant_id == user.merchant_id,
            Product.environment == "live",
        )
        .filter((Order.created_at >= since_30d) | (Order.id == None))
        .group_by(Product.id, Product.name)
    )
    rows = velocity_result.all()

    # Compute daily velocity and estimate days until stockout per product
    suggestions = []
    for row in rows:
        sold_30d = int(row.sold_30d or 0)
        daily_velocity = sold_30d / 30

        # Get current inventory across all variants
        inv_result = await db.execute(
            select(func.coalesce(func.sum(ProductVariant.inventory_quantity), 0))
            .where(ProductVariant.product_id == row.id)
        )
        current_stock = int(inv_result.scalar() or 0)

        if daily_velocity > 0:
            days_until_stockout = current_stock / daily_velocity
        else:
            days_until_stockout = 999

        urgency = "critical" if days_until_stockout < 7 else ("warning" if days_until_stockout < 21 else "ok")

        if urgency in ("critical", "warning"):
            restock_qty = max(10, int(daily_velocity * 30))  # ~30 day buffer
            suggestions.append({
                "product_name": row.name,
                "current_stock": current_stock,
                "sold_30d": sold_30d,
                "daily_velocity": round(daily_velocity, 2),
                "days_until_stockout": round(days_until_stockout, 1) if days_until_stockout < 999 else None,
                "recommended_restock_qty": restock_qty,
                "urgency": urgency,
            })

    # Sort by urgency (critical first)
    suggestions.sort(key=lambda x: 0 if x["urgency"] == "critical" else 1)

    # If we have Groq, get an AI narrative
    ai_narrative = None
    client = _get_groq_client()
    if client and suggestions:
        try:
            top_items = suggestions[:5]
            context_str = ", ".join(
                f"{s['product_name']} ({s['current_stock']} left, {s['days_until_stockout']} days)"
                for s in top_items
            )
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": "You are a concise inventory analyst for a Nigerian merchant. Be specific, practical, and brief. Respond in 2-3 sentences."},
                    {"role": "user", "content": f"Give restock advice for these items: {context_str}. Include any urgency for items running out soon."},
                ],
                temperature=0.4,
                max_tokens=150,
            )
            ai_narrative = completion.choices[0].message.content
        except Exception:
            pass

    return {
        "suggestions": suggestions,
        "ai_narrative": ai_narrative,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }

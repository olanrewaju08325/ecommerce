"""
Admin Webhook Router — merchants register webhook endpoints and view delivery logs.
"""
import secrets
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc
from pydantic import BaseModel, HttpUrl
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.webhook import WebhookEndpoint, WebhookDeliveryLog

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


class WebhookCreateSchema(BaseModel):
    url: str
    events: List[str] = ["*"]  # subscribe to all by default


class WebhookResponseSchema(BaseModel):
    id: UUID
    url: str
    events: List[str]
    is_active: bool
    secret: Optional[str] = None  # Only returned once at creation

    class Config:
        from_attributes = True


@router.get("", response_model=List[WebhookResponseSchema])
async def list_webhooks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookEndpoint)
        .where(WebhookEndpoint.merchant_id == current_user.merchant_id)
        .order_by(desc(WebhookEndpoint.created_at))
    )
    endpoints = result.scalars().all()
    # Never expose secret after creation
    return [
        {
            "id": e.id,
            "url": e.url,
            "events": e.events,
            "is_active": e.is_active,
            "secret": None,
        }
        for e in endpoints
    ]


@router.post("", response_model=WebhookResponseSchema, status_code=201)
async def create_webhook(
    data: WebhookCreateSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    secret = secrets.token_hex(32)
    endpoint = WebhookEndpoint(
        merchant_id=current_user.merchant_id,
        url=data.url,
        events=data.events,
        secret=secret,
    )
    db.add(endpoint)
    await db.commit()
    await db.refresh(endpoint)
    # Return the secret once — never again
    return {
        "id": endpoint.id,
        "url": endpoint.url,
        "events": endpoint.events,
        "is_active": endpoint.is_active,
        "secret": secret,
    }


@router.delete("/{endpoint_id}", status_code=204)
async def delete_webhook(
    endpoint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.id == endpoint_id,
            WebhookEndpoint.merchant_id == current_user.merchant_id,
        )
    )
    endpoint = result.scalars().first()
    if not endpoint:
        raise HTTPException(status_code=404, detail="Webhook not found")
    await db.delete(endpoint)
    await db.commit()


@router.get("/{endpoint_id}/deliveries")
async def list_deliveries(
    endpoint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 20,
):
    # Verify ownership
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.id == endpoint_id,
            WebhookEndpoint.merchant_id == current_user.merchant_id,
        )
    )
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="Webhook not found")

    result = await db.execute(
        select(WebhookDeliveryLog)
        .where(WebhookDeliveryLog.endpoint_id == endpoint_id)
        .order_by(desc(WebhookDeliveryLog.created_at))
        .limit(limit)
    )
    deliveries = result.scalars().all()
    return [
        {
            "id": str(d.id),
            "event_type": d.event_type,
            "status_code": d.status_code,
            "success": d.success,
            "error_message": d.error_message,
            "created_at": d.created_at.isoformat(),
        }
        for d in deliveries
    ]

class WebhookSimulateSchema(BaseModel):
    url: str
    event_type: str = "order.created"

@router.post("/simulate")
async def simulate_webhook(
    data: WebhookSimulateSchema,
    current_user: User = Depends(get_current_user),
):
    import httpx
    import time
    
    # Generate a realistic mock payload
    mock_payload = {
        "event": data.event_type,
        "merchant_id": str(current_user.merchant_id),
        "data": {
            "id": "ord_mock_" + secrets.token_hex(4),
            "amount": 15000,
            "currency": "NGN",
            "status": "paid",
            "customer": {
                "email": "test@example.com",
                "name": "Test User"
            }
        },
        "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    }
    
    start_time = time.time()
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(data.url, json=mock_payload)
            elapsed = time.time() - start_time
            return {
                "success": True,
                "status_code": response.status_code,
                "response_body": response.text[:500], # Trucate long responses
                "time_ms": round(elapsed * 1000),
                "payload_sent": mock_payload
            }
    except Exception as e:
        elapsed = time.time() - start_time
        return {
            "success": False,
            "error": str(e),
            "time_ms": round(elapsed * 1000),
            "payload_sent": mock_payload
        }


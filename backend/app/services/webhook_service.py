"""
Webhook service — dispatches event payloads to registered merchant endpoints
with HMAC-SHA256 signature verification.
"""
import hmac
import hashlib
import json
import httpx
import logging
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.webhook import WebhookEndpoint, WebhookDeliveryLog

logger = logging.getLogger(__name__)


class WebhookService:

    @staticmethod
    def _sign_payload(secret: str, payload: dict) -> str:
        """Generate HMAC-SHA256 signature for a webhook payload."""
        body = json.dumps(payload, separators=(",", ":"), sort_keys=True)
        signature = hmac.new(
            secret.encode("utf-8"),
            body.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return f"sha256={signature}"

    @staticmethod
    async def dispatch(
        db: AsyncSession,
        merchant_id: UUID,
        event_type: str,
        payload: dict,
    ) -> None:
        """
        Fire-and-forget: find all active endpoints for this merchant that
        subscribe to `event_type` (or the wildcard '*'), sign and POST the
        payload, and log each delivery.
        """
        result = await db.execute(
            select(WebhookEndpoint).where(
                WebhookEndpoint.merchant_id == merchant_id,
                WebhookEndpoint.is_active == True,
            )
        )
        endpoints = result.scalars().all()

        for endpoint in endpoints:
            events = endpoint.events or ["*"]
            if "*" not in events and event_type not in events:
                continue

            final_payload = payload
            if "discord.com/api/webhooks" in endpoint.url:
                msg = f"**New Webhook Event: {event_type}**\n```json\n{json.dumps(payload, indent=2)}\n```"
                final_payload = {"content": msg}
            elif "hooks.slack.com" in endpoint.url:
                msg = f"*New Webhook Event: {event_type}*\n```\n{json.dumps(payload, indent=2)}\n```"
                final_payload = {"text": msg}

            signature = WebhookService._sign_payload(endpoint.secret, payload)
            headers = {
                "Content-Type": "application/json",
                "X-TradePilot-Signature": signature,
                "X-TradePilot-Event": event_type,
            }

            status_code: Optional[int] = None
            success = False
            error_message: Optional[str] = None

            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        endpoint.url,
                        json=final_payload,
                        headers=headers,
                    )
                    status_code = resp.status_code
                    success = 200 <= status_code < 300
                    if not success:
                        error_message = resp.text[:500]
            except Exception as exc:
                error_message = str(exc)[:500]
                logger.warning(f"Webhook delivery failed for {endpoint.url}: {exc}")

            log = WebhookDeliveryLog(
                endpoint_id=endpoint.id,
                merchant_id=merchant_id,
                event_type=event_type,
                payload=payload,
                status_code=status_code,
                success=success,
                error_message=error_message,
            )
            db.add(log)

        await db.commit()

import hmac
import hashlib
from fastapi import APIRouter, Request, Header, HTTPException, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
import json

from app.database import get_db
from app.config import get_settings
from app.models.order import Order, Payment
from app.models.inventory import InventoryItem

settings = get_settings()
router = APIRouter(prefix="/webhooks", tags=["webhooks"])

# Paystack webhooks removed as per user request for manual payment flow.
# Future automated payment providers can be added here.


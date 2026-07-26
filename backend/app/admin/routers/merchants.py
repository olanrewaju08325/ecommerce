from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from uuid import UUID
import uuid
from sqlalchemy import select

from app.database import get_db
from app.models.merchant import Merchant, ApiKey
from app.dependencies import require_permission, get_current_user
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/merchants", tags=["super-admin"])

# ── Self-service routes (any authenticated merchant user) ──────────────────────

class KeyCreateSchema(BaseModel):
    label: str
    scopes: List[str] = ["*"]

class MerchantConfigSchema(BaseModel):
    business_name: Optional[str] = None
    support_email: Optional[str] = None
    shipping_fee_flat: Optional[float] = None
    vat_percentage: Optional[float] = None

@router.get("/me/keys")
async def get_my_keys(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get all API keys for the currently logged-in user's merchant."""
    result = await db.execute(
        select(ApiKey).where(ApiKey.merchant_id == current_user.merchant_id)
    )
    keys = result.scalars().all()
    return [
        {
            "id": str(key.id),
            "label": key.label,
            "key_prefix": key.key_prefix,
            "key_suffix": key.key_hashed[-4:],
            "created_at": key.created_at.isoformat() if key.created_at else None,
            "is_active": key.is_active,
            "scopes": key.scopes or []
        } for key in keys
    ]

@router.post("/me/keys")
async def create_my_key(
    key_in: KeyCreateSchema,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Generate a new API key for the current user's merchant."""
    # Enforce tier limits
    result = await db.execute(select(Merchant).where(Merchant.id == current_user.merchant_id))
    merchant = result.scalars().first()
    
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    tier = merchant.subscription_tier.lower()
    limits = {"basic": 2, "pro": 10, "enterprise": 100}
    max_keys = limits.get(tier, 2)
    
    result = await db.execute(select(ApiKey).where(ApiKey.merchant_id == current_user.merchant_id, ApiKey.is_active == True))
    active_keys = len(result.scalars().all())
    
    if active_keys >= max_keys:
        raise HTTPException(
            status_code=403, 
            detail=f"API key limit reached for {tier} tier ({max_keys} keys). Please upgrade your plan."
        )

    raw_key = f"ecom_live_{uuid.uuid4().hex}"
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    new_key = ApiKey(
        merchant_id=current_user.merchant_id,
        key_prefix="ecom_live",
        key_hashed=hashed_key,
        label=key_in.label,
        scopes=key_in.scopes
    )
    db.add(new_key)
    await db.commit()
    return {
        "api_key": raw_key,
        "label": key_in.label,
        "scopes": key_in.scopes
    }

@router.delete("/me/keys/{key_id}")
async def revoke_my_key(
    key_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Revoke one of the current user's merchant API keys."""
    result = await db.execute(
        select(ApiKey).where(
            ApiKey.id == key_id,
            ApiKey.merchant_id == current_user.merchant_id
        )
    )
    key = result.scalars().first()
    if not key:
        raise HTTPException(status_code=404, detail="API Key not found")
    key.is_active = False
    await db.commit()
    return {"message": "API Key revoked"}

@router.get("/me/config")
async def get_my_config(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    result = await db.execute(select(Merchant).where(Merchant.id == current_user.merchant_id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    return {
        "business_name": merchant.name,
        "support_email": merchant.business_email,
        "shipping_fee_flat": float(merchant.shipping_fee_flat),
        "vat_percentage": float(merchant.vat_percentage)
    }

@router.patch("/me/config")
async def update_my_config(
    config: MerchantConfigSchema,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    result = await db.execute(select(Merchant).where(Merchant.id == current_user.merchant_id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    if config.business_name is not None:
        merchant.name = config.business_name
    if config.support_email is not None:
        merchant.business_email = config.support_email
    if config.shipping_fee_flat is not None:
        merchant.shipping_fee_flat = config.shipping_fee_flat
    if config.vat_percentage is not None:
        merchant.vat_percentage = config.vat_percentage
        
    await db.commit()
    return {"message": "Settings updated"}

@router.post("/me/reset-sandbox")
async def reset_sandbox_data(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Deletes all sandbox (is_test=True) data for the current merchant."""
    from app.models.order import Order
    from app.models.product import Product
    
    # Due to cascade deletes, deleting Orders removes OrderItems, Payments.
    # Deleting Products removes ProductVariants, InventoryItems, ProductImages.
    # We execute deletes for the merchant where is_test == True
    
    await db.execute(
        Order.__table__.delete().where(
            Order.merchant_id == current_user.merchant_id,
            Order.is_test == True
        )
    )
    
    await db.execute(
        Product.__table__.delete().where(
            Product.merchant_id == current_user.merchant_id,
            Product.is_test == True
        )
    )
    
    # If there are other models like Customer, they would go here.
    
    await db.commit()
    return {"message": "Sandbox data successfully reset"}

# ── Super-admin routes ─────────────────────────────────────────────────────────

class MerchantCreate(BaseModel):
    name: str
    business_email: EmailStr
    subscription_tier: str = "Basic"

class ApiKeyResponse(BaseModel):
    merchant_id: UUID
    api_key: str
    label: str
    scopes: List[str]

@router.post("", response_model=MerchantCreate, status_code=status.HTTP_201_CREATED)
async def create_merchant(
    merchant_in: MerchantCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas")) # Only super admins with "saas" permission
):
    # Check if exists
    result = await db.execute(select(Merchant).where(Merchant.business_email == merchant_in.business_email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Merchant email already exists")
        
    new_merchant = Merchant(**merchant_in.model_dump())
    db.add(new_merchant)
    await db.commit()
    await db.refresh(new_merchant)
    return new_merchant

import hashlib

class ApiKeyCreate(BaseModel):
    label: str
    scopes: List[str] = ["*"]

@router.post("/{id}/keys", response_model=ApiKeyResponse)
async def generate_api_key(
    id: UUID,
    key_in: ApiKeyCreate,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas"))
):
    result = await db.execute(select(Merchant).where(Merchant.id == id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    # Generate a random raw key
    raw_key = f"ecom_muiz_live_{uuid.uuid4().hex}"
    # Hash it before storing
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    
    new_key = ApiKey(
        merchant_id=id,
        key_prefix="ecom_muiz",
        key_hashed=hashed_key,
        label=key_in.label,
        scopes=key_in.scopes
    )
    db.add(new_key)
    await db.commit()
    
    return {
        "merchant_id": id,
        "api_key": raw_key, # Return the raw key ONLY ONCE
        "label": key_in.label,
        "scopes": key_in.scopes
    }

@router.delete("/{id}/keys/{key_id}")
async def revoke_api_key(
    id: UUID,
    key_id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas"))
):
    result = await db.execute(
        select(ApiKey).where(ApiKey.id == key_id, ApiKey.merchant_id == id)
    )
    key = result.scalars().first()
    if not key:
        raise HTTPException(status_code=404, detail="API Key not found")
        
    key.is_active = False
    await db.commit()
    return {"message": "API Key revoked"}

@router.get("/{id}/keys")
async def get_api_keys(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas"))
):
    result = await db.execute(
        select(ApiKey).where(ApiKey.merchant_id == id)
    )
    keys = result.scalars().all()
    
    return [
        {
            "id": str(key.id),
            "label": key.label,
            "key_prefix": key.key_prefix,
            "key_suffix": key.key_hashed[-4:],
            "created_at": key.created_at.isoformat() if key.created_at else None,
            "is_active": key.is_active,
            "scopes": key.scopes or []
        } for key in keys
    ]

@router.patch("/{id}/bank-details")
async def update_merchant_bank_details(
    id: UUID,
    bank_details: dict, # {account_number, bank_name, account_holder}
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas"))
):
    result = await db.execute(select(Merchant).where(Merchant.id == id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    merchant.bank_details = bank_details
    await db.commit()
    return {"message": "Bank details updated"}

@router.patch("/{id}/status")
async def update_merchant_status(
    id: UUID,
    status: str,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("saas"))
):
    result = await db.execute(select(Merchant).where(Merchant.id == id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
        
    merchant.status = status
    await db.commit()
    return {"message": f"Merchant status updated to {status}"}

from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID
import uuid
from sqlalchemy import select

from app.database import get_db
from app.models.merchant import Merchant, ApiKey
from app.dependencies import require_permission
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/merchants", tags=["super-admin"])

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

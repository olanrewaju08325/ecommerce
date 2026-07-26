from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import update
from sqlalchemy.future import select
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.merchant import Merchant
from pydantic import BaseModel
from typing import Dict, Any

router = APIRouter(prefix="/settings", tags=["Advanced Settings"])

class SettingsUpdate(BaseModel):
    settings: Dict[str, Any]

@router.get("/advanced")
async def get_advanced_settings(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    result = await db.execute(select(Merchant).where(Merchant.id == user.merchant_id))
    merchant = result.scalars().first()
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
    
    # Return empty dict if null
    return merchant.settings or {}

@router.post("/advanced")
async def update_advanced_settings(
    data: SettingsUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    await db.execute(
        update(Merchant)
        .where(Merchant.id == user.merchant_id)
        .values(settings=data.settings)
    )
    await db.commit()
    return {"success": True, "message": "Settings updated"}

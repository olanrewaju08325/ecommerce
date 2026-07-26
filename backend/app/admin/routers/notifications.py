from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from uuid import UUID

from app.database import get_db
from app.dependencies import get_current_user
from app.models.notification import Notification

router = APIRouter(prefix="/notifications", tags=["admin-notifications"])

@router.get("")
async def get_notifications(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user)
):
    query = (
        select(Notification)
        .where(Notification.merchant_id == user.merchant_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
    )
    result = await db.execute(query)
    notifications = result.scalars().all()
    
    return [
        {
            "id": str(n.id),
            "type": n.type,
            "title": n.title,
            "message": n.message,
            "is_read": n.is_read,
            "extra_data": n.extra_data,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        } for n in notifications
    ]

@router.patch("/{id}/read")
async def mark_read(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user)
):
    query = select(Notification).where(Notification.id == id, Notification.merchant_id == user.merchant_id)
    result = await db.execute(query)
    notification = result.scalars().first()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    notification.is_read = True
    await db.commit()
    return {"message": "Notification marked as read"}

@router.post("/mark-all-read")
async def mark_all_read(
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user)
):
    await db.execute(
        update(Notification)
        .where(Notification.merchant_id == user.merchant_id, Notification.is_read == False)
        .values(is_read=True)
    )
    await db.commit()
    return {"message": "All notifications marked as read"}

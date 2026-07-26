from fastapi import APIRouter, Depends, Request, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from typing import List

from app.database import get_db
from app.models.user import RefreshToken, User
from app.dependencies import get_current_user

router = APIRouter(prefix="/security", tags=["security"])

@router.get("/sessions")
async def get_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(RefreshToken)
        .where(RefreshToken.user_id == current_user.id, RefreshToken.revoked == False)
        .order_by(RefreshToken.created_at.desc())
    )
    sessions = result.scalars().all()
    
    return [
        {
            "id": str(s.id),
            "ip_address": s.ip_address,
            "location": s.location,
            "user_agent": s.user_agent,
            "created_at": s.created_at.isoformat(),
            "expires_at": s.expires_at.isoformat(),
        } for s in sessions
    ]

@router.delete("/sessions/{session_id}")
async def revoke_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.id == session_id,
            RefreshToken.user_id == current_user.id
        )
    )
    session = result.scalars().first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    await db.execute(delete(RefreshToken).where(RefreshToken.id == session_id))
    await db.commit()
    return {"message": "Session revoked successfully"}

@router.delete("/sessions")
async def revoke_all_other_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    current_token = request.cookies.get("refresh_token")
    
    query = delete(RefreshToken).where(RefreshToken.user_id == current_user.id)
    if current_token:
        query = query.where(RefreshToken.token != current_token)
        
    await db.execute(query)
    await db.commit()
    
    return {"message": "All other sessions revoked successfully"}

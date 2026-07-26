from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

from app.database import get_db
from app.models.user import User, Role
from app.dependencies import get_current_user

router = APIRouter(prefix="/users", tags=["admin-users"])

class UserTeamResponse(BaseModel):
    id: UUID
    full_name: str
    email: str
    role: str
    created_at: datetime

@router.get("/team", response_model=List[UserTeamResponse])
async def get_team(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all users belonging to the same merchant as the current user.
    """
    query = (
        select(User)
        .where(User.merchant_id == current_user.merchant_id)
        .options(selectinload(User.roles))
        .order_by(User.created_at.desc())
    )
    result = await db.execute(query)
    users = result.scalars().all()
    
    # We will just take the first role's name as the user's primary role for display.
    # If no role is attached, default to 'viewer'.
    team = []
    for u in users:
        role_name = "viewer"
        if u.roles:
            role_name = u.roles[0].name
            
        team.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "role": role_name,
            "created_at": u.created_at
        })
        
    return team

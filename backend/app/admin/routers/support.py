from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import Optional
from uuid import UUID

from app.database import get_db
from app.models.support import SupportTicket
from app.dependencies import require_permission
from pydantic import BaseModel

router = APIRouter(prefix="/support", tags=["merchant-support"])

class SupportTicketCreateSchema(BaseModel):
    subject: str
    message: str

@router.get("")
async def list_tickets(
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")), # General authenticated user for merchant
):
    result = await db.execute(
        select(SupportTicket)
        .where(SupportTicket.merchant_id == user.merchant_id)
        .order_by(desc(SupportTicket.created_at))
    )
    return result.scalars().all()

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_ticket(
    data: SupportTicketCreateSchema,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    ticket = SupportTicket(
        merchant_id=user.merchant_id,
        subject=data.subject,
        message=data.message,
        status="open"
    )
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)
    return ticket

@router.get("/{id}")
async def get_ticket(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    user=Depends(require_permission("orders")),
):
    result = await db.execute(
        select(SupportTicket).where(
            SupportTicket.id == id, SupportTicket.merchant_id == user.merchant_id
        )
    )
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

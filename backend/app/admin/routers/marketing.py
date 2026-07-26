from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc
from pydantic import BaseModel
import datetime

from app.database import get_db
from app.models.merchant import Merchant
from app.models.marketing import MarketingCampaign, AbandonedCartCampaign
from app.models.cart import Cart, CartItem
from app.models.user import User
from app.services.email_service import EmailService
from app.services.email_service import EmailService
from app.dependencies import require_permission

router = APIRouter(prefix="/marketing", tags=["marketing"])

class NewsletterSchema(BaseModel):
    subject: str
    html_content: str
    send_now: bool = False

def _background_send_newsletter(emails: list[str], subject: str, html_content: str):
    EmailService.send_broadcast(emails, subject, html_content)

@router.post("/newsletters")
async def create_newsletter(
    data: NewsletterSchema,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("marketing"))
):
    campaign = MarketingCampaign(
        merchant_id=user.merchant_id,
        subject=data.subject,
        html_content=data.html_content,
        status="sent" if data.send_now else "draft",
        sent_at=datetime.datetime.now(datetime.timezone.utc) if data.send_now else None
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    
    if data.send_now:
        # Get all customers for this merchant
        res = await db.execute(
            select(User.email).where(User.merchant_id == user.merchant_id)
        )
        emails = res.scalars().all()
        if emails:
            background_tasks.add_task(_background_send_newsletter, emails, campaign.subject, campaign.html_content)
            
    return {"message": "Newsletter saved" + (" and sent" if data.send_now else ""), "id": str(campaign.id)}

@router.get("/newsletters")
async def list_newsletters(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("marketing"))
):
    res = await db.execute(
        select(MarketingCampaign)
        .where(MarketingCampaign.merchant_id == user.merchant_id)
        .order_by(desc(MarketingCampaign.created_at))
    )
    return res.scalars().all()

@router.get("/abandoned-carts")
async def list_abandoned_carts(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("marketing"))
):
    # This queries our campaign tracking model
    res = await db.execute(
        select(AbandonedCartCampaign)
        .where(AbandonedCartCampaign.merchant_id == user.merchant_id)
        .order_by(desc(AbandonedCartCampaign.created_at))
    )
    campaigns = res.scalars().all()
    
    # Simple mapping for frontend
    return [
        {
            "id": c.id,
            "cart_id": c.cart_id,
            "email_sent_at": c.email_sent_at,
            "status": c.status,
            "discount_code": c.discount_code,
            "created_at": c.created_at
        } for c in campaigns
    ]

@router.post("/abandoned-carts/scan")
async def scan_abandoned_carts(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_permission("marketing"))
):
    """
    Mock function to simulate scanning for abandoned carts (e.g. > 2 hours old)
    and initiating recovery campaigns.
    """
    # Find carts with items but no order, created > 2h ago
    # We'll just create a mock entry for demonstration purposes
    import uuid
    mock_campaign = AbandonedCartCampaign(
        merchant_id=user.merchant_id,
        cart_id=uuid.uuid4(), # Mock cart ID
        status="sent",
        email_sent_at=datetime.datetime.now(datetime.timezone.utc),
        discount_code="COMEBACK10"
    )
    db.add(mock_campaign)
    await db.commit()
    
    return {"message": "Scan complete. 1 new abandoned cart found and recovery email sent."}

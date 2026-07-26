"""
Referral / Affiliate program router.
Merchants generate referral codes; new signups use them.
"""
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.dependencies import require_permission, get_current_user
from app.models.referral import Referral
from app.models.merchant import Merchant

router = APIRouter(prefix="/referrals", tags=["referrals"])


@router.get("/my-code")
async def get_or_create_referral_code(
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user)
):
    """Get this merchant's referral code, creating one if it doesn't exist yet."""
    result = await db.execute(
        select(Referral).where(Referral.referrer_merchant_id == user.merchant_id)
    )
    existing = result.scalars().first()

    if existing:
        # Count successful referrals
        count_result = await db.execute(
            select(func.count(Referral.id)).where(
                Referral.referrer_merchant_id == user.merchant_id,
                Referral.referee_merchant_id != None
            )
        )
        referral_count = count_result.scalar() or 0
        return {
            "referral_code": existing.referral_code,
            "referral_url": f"https://tradepilot.app/signup?ref={existing.referral_code}",
            "successful_referrals": referral_count,
            "status": existing.status,
        }

    # Create new referral code
    code = "TP-" + secrets.token_hex(4).upper()
    new_ref = Referral(
        referrer_merchant_id=user.merchant_id,
        referral_code=code,
        status="pending",
        reward_description="1 month of Pro tier for every successful referral"
    )
    db.add(new_ref)
    await db.commit()

    return {
        "referral_code": code,
        "referral_url": f"https://tradepilot.app/signup?ref={code}",
        "successful_referrals": 0,
        "status": "pending",
    }


@router.get("/stats")
async def get_referral_stats(
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user)
):
    """Get full referral statistics for this merchant."""
    result = await db.execute(
        select(Referral).where(Referral.referrer_merchant_id == user.merchant_id)
    )
    referrals = result.scalars().all()

    redeemed = [r for r in referrals if r.referee_merchant_id is not None]

    return {
        "total_referrals": len(redeemed),
        "pending_reward": len([r for r in redeemed if r.status == "pending"]),
        "rewards_applied": len([r for r in redeemed if r.status == "rewarded"]),
        "referral_code": referrals[0].referral_code if referrals else None,
    }

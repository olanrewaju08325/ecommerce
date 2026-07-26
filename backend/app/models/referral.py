"""
Referral / Affiliate program model.
Tracks referrer -> referee relationships and reward status.
"""
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Referral(Base):
    __tablename__ = "referrals"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    # The merchant who referred someone
    referrer_merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True)
    # Unique referral code (e.g. TP-ABCD1234)
    referral_code = Column(String(20), unique=True, index=True, nullable=False)
    # The merchant who signed up using this code (nullable until redeemed)
    referee_merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="SET NULL"), nullable=True)
    # Reward state
    status = Column(String, default="pending", nullable=False)  # pending, rewarded, expired
    # Reward value (e.g. months of Pro tier credited)
    reward_description = Column(String, nullable=True)
    reward_applied_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    referrer = relationship("Merchant", foreign_keys=[referrer_merchant_id])
    referee = relationship("Merchant", foreign_keys=[referee_merchant_id])

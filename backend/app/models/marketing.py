from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import text
import uuid
import datetime
from app.database import Base

class MarketingCampaign(Base):
    __tablename__ = "marketing_campaigns"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    subject = Column(String, nullable=False)
    html_content = Column(Text, nullable=False)
    status = Column(String, default="draft")  # draft, sent
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))

class EmailAutomationLog(Base):
    """Prevents duplicate automated emails to the same customer"""
    __tablename__ = "email_automation_logs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    customer_email = Column(String, nullable=False)
    automation_type = Column(String, nullable=False) # e.g. 'abandoned_cart', 'vip_reward', 'welcome_series'
    sent_at = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))

class AbandonedCartCampaign(Base):
    __tablename__ = "abandoned_cart_campaigns"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    cart_id = Column(UUID(as_uuid=True), ForeignKey("carts.id", ondelete="CASCADE"), nullable=False)
    
    email_sent_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(50), default="pending", nullable=False) # pending, sent, recovered
    discount_code = Column(String(50), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=text("now()"))
    updated_at = Column(DateTime(timezone=True), onupdate=text("now()"))

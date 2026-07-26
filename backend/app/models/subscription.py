from sqlalchemy import Column, String, Boolean, ForeignKey, Numeric, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class SubscriptionOrder(Base):
    __tablename__ = "subscription_orders"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    variant_id = Column(UUID(as_uuid=True), ForeignKey("product_variants.id", ondelete="CASCADE"), nullable=False)
    
    status = Column(String(50), default="active", nullable=False) # active, paused, cancelled
    frequency = Column(String(50), default="monthly", nullable=False) # weekly, monthly, quarterly
    next_billing_date = Column(DateTime(timezone=True), nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=text("now()"))
    updated_at = Column(DateTime(timezone=True), onupdate=text("now()"))

    merchant = relationship("Merchant")
    user = relationship("User")
    variant = relationship("ProductVariant")

"""
Notification model for in-app notification history.
"""
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from app.database import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    type = Column(String, nullable=False)  # e.g. "order", "low_stock", "payment"
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    extra_data = Column(JSONB, nullable=True)  # Additional context (order_id, product_id, etc.)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

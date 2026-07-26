import uuid
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.database import Base

class PlatformSubscription(Base):
    __tablename__ = "platform_subscriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, unique=True)
    plan_name = Column(String, default="Basic", nullable=False) # Basic, Pro, Enterprise
    status = Column(String, default="active", nullable=False) # active, past_due, canceled
    current_period_start = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    current_period_end = Column(DateTime(timezone=True), nullable=True)
    price_naira = Column(Numeric(12, 2), default=0.00, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

class BillingInvoice(Base):
    __tablename__ = "billing_invoices"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    amount_due = Column(Numeric(12, 2), nullable=False)
    status = Column(String, default="open", nullable=False) # open, paid, void
    due_date = Column(DateTime(timezone=True), nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

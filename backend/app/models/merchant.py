import sqlalchemy as sa
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text, JSON, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Merchant(Base):
    __tablename__ = "merchants"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    name = Column(String, nullable=False)
    business_email = Column(String, unique=True, index=True, nullable=False)
    status = Column(String, default="active", nullable=False) # active, suspended, payment_required
    subscription_tier = Column(String, default="basic", nullable=False)
    bank_details = Column(JSONB, nullable=True) # {account_number, bank_name, account_holder}
    shipping_fee_flat = Column(Numeric(10, 2), default=0.00, nullable=False)
    vat_percentage = Column(Numeric(5, 2), default=7.50, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    health_score = Column(Numeric(5, 2), default=100.00, nullable=False)
    settings = Column(JSONB, nullable=True, server_default=text("'{}'::jsonb"))

    api_keys = relationship("ApiKey", back_populates="merchant", cascade="all, delete-orphan")

class ApiKey(Base):
    __tablename__ = "merchant_api_keys"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    key_prefix = Column(String(16), nullable=False) # For display purposes: sk_live_...
    key_hashed = Column(String, unique=True, index=True, nullable=False)
    label = Column(String, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_test_mode = Column(Boolean, default=False, nullable=False)
    scopes = Column(JSONB, nullable=True, server_default=text("'[]'::jsonb")) # e.g. ["read:products", "write:orders"]
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    merchant = relationship("Merchant", back_populates="api_keys")

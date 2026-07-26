import sqlalchemy as sa
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text, Numeric, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class DiscountCode(Base):
    __tablename__ = "discount_codes"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    code = Column(String, index=True, nullable=False)
    discount_type = Column(String, nullable=False) # 'percentage' or 'fixed_amount'
    discount_value = Column(Numeric(10, 2), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    usage_limit = Column(Integer, nullable=True)
    times_used = Column(Integer, default=0, nullable=False)
    min_order_value = Column(Numeric(10, 2), nullable=True)
    bogo_buy_qty = Column(Integer, nullable=True) # E.g. Buy 2
    bogo_get_qty = Column(Integer, nullable=True) # Get 1 Free
    is_test = Column(Boolean, default=False, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        sa.UniqueConstraint('merchant_id', 'code', name='uq_discount_code_per_merchant'),
    )

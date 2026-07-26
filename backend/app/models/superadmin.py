"""
OTP lockout tracking model — stored in DB to avoid in-memory state loss on restart.
"""
import sqlalchemy as sa
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.database import Base

class OtpAttempt(Base):
    __tablename__ = "otp_attempts"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    failed_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime(timezone=True), nullable=True)
    last_sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

class SuperAdmin(Base):
    """
    Separate superadmin table — completely isolated from merchant user accounts.
    Uses TOTP (Google Authenticator) for mandatory 2FA.
    """
    __tablename__ = "super_admins"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    totp_secret = Column(String, nullable=True)  # pyotp secret key — NULL until 2FA is enrolled
    totp_enabled = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class AuditLog(Base):
    """
    Logs every superadmin action for accountability.
    """
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    superadmin_id = Column(UUID(as_uuid=True), ForeignKey("super_admins.id", ondelete="SET NULL"), nullable=True)
    action = Column(String, nullable=False)  # e.g. "SUSPEND_MERCHANT", "TIER_OVERRIDE"
    target_type = Column(String, nullable=True)  # e.g. "merchant", "api_key"
    target_id = Column(String, nullable=True)
    details = Column(String, nullable=True)  # JSON string with extra context
    ip_address = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

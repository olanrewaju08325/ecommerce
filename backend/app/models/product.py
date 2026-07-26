import uuid
import sqlalchemy as sa
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, text, Numeric, Integer, Index, Text
from sqlalchemy.dialects.postgresql import UUID, TSVECTOR, JSONB
from sqlalchemy.orm import relationship, backref
from sqlalchemy.sql import func
from app.database import Base

class Category(Base):
    __tablename__ = "categories"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, index=True, nullable=False)
    slug = Column(String, index=True, nullable=False)
    parent_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=True)

    products = relationship("Product", back_populates="category")
    parent = relationship("Category", remote_side=[id], back_populates="children")
    children = relationship("Category", back_populates="parent")

    __table_args__ = (
        sa.UniqueConstraint('merchant_id', 'name', name='uq_category_name_per_merchant'),
        sa.UniqueConstraint('merchant_id', 'slug', name='uq_category_slug_per_merchant'),
    )

class Product(Base):
    __tablename__ = "products"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    merchant_id = Column(UUID(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    slug = Column(String, index=True, nullable=False)
    description = Column(String, nullable=True)
    base_price = Column(Numeric(10, 2), nullable=False)
    category_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    status = Column(String, default="published", nullable=False) # draft, published
    is_test = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Full-text search vector
    search_vector = Column(TSVECTOR)

    # OpenGraph & SEO Fields
    meta_title = Column(String(255), nullable=True)
    meta_description = Column(Text, nullable=True)
    seo_keywords = Column(Text, nullable=True) # comma separated

    # Product Bundles
    is_bundle = Column(Boolean, default=False, nullable=False, server_default=sa.text('false'))
    bundle_items = Column(JSONB, nullable=True, server_default=sa.text("'[]'::jsonb")) # e.g. [{"product_id": "...", "quantity": 1}]

    category = relationship("Category", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_products_search_vector", search_vector, postgresql_using="gin"),
        sa.UniqueConstraint('merchant_id', 'slug', name='uq_product_slug_per_merchant'),
    )

class ProductVariant(Base):
    __tablename__ = "product_variants"
    
    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    sku = Column(String(100), nullable=True)
    size = Column(String(50), nullable=True)
    color = Column(String(50), nullable=True)
    price_override = Column(Numeric(10, 2), nullable=True)
    compare_at_price = Column(Numeric(10, 2), nullable=True)
    is_subscription = Column(Boolean, default=False, nullable=False, server_default=sa.text('false'))
    b2b_pricing = Column(JSONB, nullable=True, server_default=sa.text("'{}'::jsonb")) # e.g. {"bronze": 10.0, "silver": 9.0}
    is_test = Column(Boolean, default=False, nullable=False, server_default=sa.text('false'))
    
    product = relationship("Product", back_populates="variants")
    pricing_tiers = relationship("ProductPricingTier", back_populates="variant", cascade="all, delete-orphan")
    inventory_items = relationship("InventoryItem", back_populates="variant", cascade="all, delete-orphan")

class ProductImage(Base):
    __tablename__ = "product_images"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    url = Column(String, nullable=False)
    is_primary = Column(Boolean, default=False, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)

    product = relationship("Product", back_populates="images")

class ProductPricingTier(Base):
    __tablename__ = "product_pricing_tiers"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    variant_id = Column(UUID(as_uuid=True), ForeignKey("product_variants.id", ondelete="CASCADE"), nullable=False)
    min_quantity = Column(Integer, nullable=False)
    price = Column(Numeric(10, 2), nullable=False)

    variant = relationship("ProductVariant", back_populates="pricing_tiers")

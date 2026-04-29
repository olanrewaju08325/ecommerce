import pytest
import asyncio
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.database import Base, get_db
from app.main import app
from app.config import get_settings

settings = get_settings()

# Use a separate test database or handle transactions carefully
db_url = settings.DATABASE_URL
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
elif db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+asyncpg://", 1)

TEST_DATABASE_URL = db_url + "_test"

from sqlalchemy.pool import NullPool
engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
TestingSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


@pytest.fixture(scope="session")
async def db_engine():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Add search vector trigger for tests
        await conn.execute(text("""
            CREATE OR REPLACE FUNCTION product_search_vector_update() RETURNS trigger AS $$
            BEGIN
                new.search_vector :=
                    setweight(to_tsvector('english', coalesce(new.name, '')), 'A') ||
                    setweight(to_tsvector('english', coalesce(new.description, '')), 'B');
                RETURN new;
            END
            $$ LANGUAGE plpgsql;
        """))
        await conn.execute(text("DROP TRIGGER IF EXISTS tsvectorupdate ON products;"))
        await conn.execute(text("""
            CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
            ON products FOR EACH ROW EXECUTE FUNCTION product_search_vector_update();
        """))
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest.fixture(autouse=True)
async def clear_db():
    # Create a temporary engine for cleanup to avoid connection sharing issues
    from sqlalchemy.pool import NullPool
    clean_engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    async with clean_engine.begin() as conn:
        # Delete in reverse order of dependencies
        for table in reversed(Base.metadata.sorted_tables):
            await conn.execute(table.delete())
    await clean_engine.dispose()

@pytest.fixture
async def db(db_engine):
    async with TestingSessionLocal() as session:
        yield session
        await session.rollback()

@pytest.fixture
async def merchant(db: AsyncSession):
    from app.models.merchant import Merchant, ApiKey
    import hashlib
    m = Merchant(
        name="Test Merchant",
        business_email="test@example.com",
        status="active",
        subscription_tier="Enterprise",
        bank_details={
            "account_number": "1234567890",
            "bank_name": "Test Bank",
            "account_holder": "Test Holder"
        }
    )
    db.add(m)
    await db.flush()
    
    raw_key = "test_key_123"
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    
    key = ApiKey(
        merchant_id=m.id,
        key_prefix="test",
        key_hashed=hashed_key,
        label="Test Key",
        scopes=["*"]
    )
    db.add(key)
    await db.commit()
    m.test_raw_key = raw_key # Attach for tests
    return m

@pytest.fixture
async def client(db, merchant, monkeypatch):
    from app.admin_app import admin_app
    
    # Override the session factory used by background tasks
    monkeypatch.setattr("app.database.AsyncSessionLocal", TestingSessionLocal)
    
    async def override_get_db():
        async with TestingSessionLocal() as session:
            yield session
    
    app.dependency_overrides[get_db] = override_get_db
    admin_app.dependency_overrides[get_db] = override_get_db
    
    headers = {
        "X-Merchant-Id": str(merchant.id),
        "X-API-Key": merchant.test_raw_key
    }
    
    async with AsyncClient(app=app, base_url="http://test", headers=headers) as ac:
        yield ac
    
    app.dependency_overrides.clear()
    admin_app.dependency_overrides.clear()

@pytest.fixture
async def seed_roles(db: AsyncSession):
    from app.models.user import Role
    roles = [
        Role(name="superadmin", department="*"),
        Role(name="catalog_admin", department="catalog"),
        Role(name="inventory_admin", department="inventory"),
        Role(name="order_admin", department="orders"),
    ]
    db.add_all(roles)
    await db.commit()
    return roles

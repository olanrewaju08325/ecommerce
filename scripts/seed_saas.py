import asyncio
import uuid
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.database import Base
from app.models.merchant import Merchant, ApiKey
from app.config import get_settings

import hashlib

settings = get_settings()
db_url = settings.DATABASE_URL
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)

engine = create_async_engine(db_url)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def seed_merchant():
    async with AsyncSessionLocal() as db:
        # 1. Check if merchant exists
        result = await db.execute(select(Merchant).where(Merchant.business_email == "olanrewajuhalimot@gmail.com"))
        merchant = result.scalars().first()
        
        if not merchant:
            print("Creating default merchant: lima essential store...")
            merchant = Merchant(
                name="lima essential store",
                business_email="olanrewajuhalimot@gmail.com",
                status="active",
                subscription_tier="Basic"
            )
            db.add(merchant)
            await db.flush() # Get ID
            
            # 2. Create API Key
            import uuid
            api_key_str = f"ecom_muiz_live_{uuid.uuid4().hex}"
            hashed_key = hashlib.sha256(api_key_str.encode()).hexdigest()
            api_key = ApiKey(
                merchant_id=merchant.id,
                key_prefix="ecom_muiz",
                key_hashed=hashed_key,
                label="Primary Production Key",
                scopes=["*"]
            )
            db.add(api_key)
            await db.commit()
            print(f"Merchant Created! ID: {merchant.id}")
            print(f"API Key Created! Key: {api_key_str}")
        else:
            print("Merchant already exists.")

if __name__ == "__main__":
    asyncio.run(seed_merchant())

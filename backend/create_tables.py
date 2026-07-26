import asyncio
import asyncpg
from sqlalchemy.ext.asyncio import create_async_engine
from app.config import get_settings
from app.database import Base
from app.models import * # Import all models

settings = get_settings()

async def main():
    engine = create_async_engine(settings.DATABASE_URL)
    
    # 1. Create new tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Created missing tables.")
    
    # 2. Add new columns to existing tables
    db_url = settings.DATABASE_URL
    if db_url.startswith("postgresql+asyncpg://"):
        db_url = db_url.replace("postgresql+asyncpg://", "postgresql://")
        
    conn = await asyncpg.connect(db_url)
    try:
        await conn.execute("ALTER TABLE product_variants ADD COLUMN is_subscription BOOLEAN DEFAULT FALSE;")
        print("Added is_subscription to product_variants.")
    except Exception as e:
        print("Could not alter product_variants:", e)
        
    try:
        await conn.execute("ALTER TABLE products ADD COLUMN meta_title VARCHAR(255);")
        await conn.execute("ALTER TABLE products ADD COLUMN meta_description TEXT;")
        await conn.execute("ALTER TABLE products ADD COLUMN seo_keywords TEXT;")
        print("Added seo fields to products.")
    except Exception as e:
        print("Could not alter products:", e)
        
    await conn.close()
    await engine.dispose()

asyncio.run(main())

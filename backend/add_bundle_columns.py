import asyncio
from sqlalchemy import text
from app.database import engine

async def main():
    async with engine.begin() as conn:
        try:
            await conn.execute(text("ALTER TABLE products ADD COLUMN is_bundle BOOLEAN DEFAULT FALSE NOT NULL"))
            print("Added is_bundle to products table")
        except Exception as e:
            print(f"products.is_bundle already exists or error: {e}")
            
        try:
            await conn.execute(text("ALTER TABLE products ADD COLUMN bundle_items JSONB DEFAULT '[]'::jsonb"))
            print("Added bundle_items to products table")
        except Exception as e:
            print(f"products.bundle_items already exists or error: {e}")

if __name__ == "__main__":
    asyncio.run(main())

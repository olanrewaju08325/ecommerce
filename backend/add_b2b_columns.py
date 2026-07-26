import asyncio
from sqlalchemy import text
from app.database import engine

async def main():
    async with engine.begin() as conn:
        try:
            await conn.execute(text("ALTER TABLE users ADD COLUMN b2b_tier VARCHAR"))
            print("Added b2b_tier to users table")
        except Exception as e:
            print(f"users.b2b_tier already exists or error: {e}")
            
        try:
            await conn.execute(text("ALTER TABLE product_variants ADD COLUMN b2b_pricing JSONB DEFAULT '{}'::jsonb"))
            print("Added b2b_pricing to product_variants table")
        except Exception as e:
            print(f"product_variants.b2b_pricing already exists or error: {e}")

if __name__ == "__main__":
    asyncio.run(main())

import asyncio
import asyncpg
import json

async def main():
    # Read config to get DB URL
    # Or just use the hardcoded one if known. Usually it's in .env or settings.
    import os
    db_url = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/ecommerce")
    
    print("Connecting to:", db_url)
    try:
        conn = await asyncpg.connect(db_url)
        await conn.execute("UPDATE platform_subscriptions SET plan_name='Basic', status='active', price_naira=0;")
        print("Subscriptions reset to Basic successfully.")
        await conn.close()
    except Exception as e:
        print("Error connecting/updating:", e)

asyncio.run(main())

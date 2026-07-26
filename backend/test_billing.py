import asyncio
import traceback
from sqlalchemy.future import select
from app.database import AsyncSessionLocal
from app.models.billing import PlatformSubscription

async def main():
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(select(PlatformSubscription))
            subscriptions = result.scalars().all()
            print(f"Found {len(subscriptions)} subscriptions")
        except Exception as e:
            print("ERROR:")
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())

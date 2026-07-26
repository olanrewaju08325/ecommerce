import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.merchant import Merchant
from app.services.auth_service import get_password_hash

async def seed_superadmin():
    async with AsyncSessionLocal() as db:
        print("Checking for superadmin...")
        result = await db.execute(select(User).where(User.email == 'tradepilotadmin2008@gmail.com'))
        superadmin = result.scalars().first()
        
        if not superadmin:
            print("Creating superadmin...")
            # Create a placeholder merchant for the superadmin
            merchant = Merchant(
                name="TradePilot System",
                business_email="tradepilotadmin2008@gmail.com",
                subscription_tier="enterprise"
            )
            db.add(merchant)
            await db.commit()
            await db.refresh(merchant)
            
            user = User(
                merchant_id=merchant.id,
                email="tradepilotadmin2008@gmail.com",
                full_name="TradePilot Admin",
                hashed_password=get_password_hash("Halimot08*"),
                is_superadmin=True
            )
            db.add(user)
            await db.commit()
            print("Superadmin created successfully.")
        else:
            if not superadmin.is_superadmin:
                print("Elevating existing user to superadmin...")
                superadmin.is_superadmin = True
                await db.commit()
                print("Elevated successfully.")
            else:
                print("Superadmin already exists.")

if __name__ == "__main__":
    asyncio.run(seed_superadmin())

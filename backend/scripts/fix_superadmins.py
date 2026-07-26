import asyncio
from sqlalchemy import update, select
from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.merchant import Merchant
from app.models.superadmin import SuperAdmin
from app.services.auth_service import get_password_hash

async def main():
    async with AsyncSessionLocal() as db:
        new_pass_hash = get_password_hash("Halimot08*")
        
        print("Demoting all users except tradepilotadmin2008@gmail.com...")
        await db.execute(update(User).where(User.email != 'tradepilotadmin2008@gmail.com').values(is_superadmin=False))
        
        print("Checking if tradepilotadmin exists in User table...")
        result = await db.execute(select(User).where(User.email == 'tradepilotadmin2008@gmail.com'))
        user = result.scalars().first()
        
        if not user:
            print("Creating dummy merchant and user...")
            merchant = Merchant(name="TradePilot Admin", business_email="tradepilotadmin2008@gmail.com", subscription_tier="enterprise")
            db.add(merchant)
            await db.flush()
            
            user = User(
                merchant_id=merchant.id,
                email="tradepilotadmin2008@gmail.com",
                full_name="Super Admin",
                hashed_password=new_pass_hash,
                is_active=True,
                is_superadmin=True
            )
            db.add(user)
        else:
            print("Elevating user in User table...")
            user.is_superadmin = True
            user.hashed_password = new_pass_hash
            
        print("Updating SuperAdmin table...")
        result = await db.execute(select(SuperAdmin).where(SuperAdmin.email == 'tradepilotadmin2008@gmail.com'))
        sa = result.scalars().first()
        if not sa:
            sa = SuperAdmin(email='tradepilotadmin2008@gmail.com', hashed_password=new_pass_hash, full_name="System Admin")
            db.add(sa)
        else:
            sa.hashed_password = new_pass_hash
            
        await db.commit()
    print("SUCCESS: Database fixed! You can now log in.")

if __name__ == "__main__":
    asyncio.run(main())

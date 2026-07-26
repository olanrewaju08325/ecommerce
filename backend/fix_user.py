import asyncio
from app.database import AsyncSessionLocal
from app.models.user import User
from sqlalchemy.future import select

async def main():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == "olanrewajuhalimot19@gmail.com"))
        users = result.scalars().all()
        if not users:
            print("User not found!")
            return
            
        for user in users:
            print(f"Found user: {user.email}, is_superadmin was {user.is_superadmin}")
            user.is_superadmin = False
            
        await session.commit()
        print("Successfully set is_superadmin to False for all")

if __name__ == "__main__":
    asyncio.run(main())

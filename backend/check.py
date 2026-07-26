import asyncio
from app.database import async_session_maker
from app.models.user import User
from sqlalchemy import select

async def run():
    async with async_session_maker() as db:
        res = await db.execute(select(User).where(User.email == 'olanrewajuhalimot19@gmail.com'))
        user = res.scalars().first()
        print(f'User: {user.email}, is_superadmin: {user.is_superadmin}' if user else 'User not found')

asyncio.run(run())

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import update
from app.models.user import User
from app.database import SQLALCHEMY_DATABASE_URL

async def main():
    engine = create_async_engine(SQLALCHEMY_DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        await db.execute(update(User).values(is_superadmin=True))
        await db.commit()
    print("Upgraded users to superadmin")

asyncio.run(main())

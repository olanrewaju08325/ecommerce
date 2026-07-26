import asyncio
import asyncpg
from app.config import get_settings
from app.database import engine
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import update
from app.models.user import User

settings = get_settings()

async def main():
    # 1. Alter table
    db_url = settings.DATABASE_URL
    if db_url.startswith("postgresql+asyncpg://"):
        db_url = db_url.replace("postgresql+asyncpg://", "postgresql://")
        
    print("Connecting to:", db_url)
    conn = await asyncpg.connect(db_url)
    try:
        await conn.execute("ALTER TABLE merchants ADD COLUMN health_score NUMERIC(5, 2) DEFAULT 100.00 NOT NULL;")
        print("Added health_score to merchants.")
    except Exception as e:
        print("Could not alter table:", e)
    finally:
        await conn.close()

    # 2. Make user superadmin
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        await db.execute(update(User).values(is_superadmin=True))
        await db.commit()
    print("Upgraded users to superadmin.")

asyncio.run(main())

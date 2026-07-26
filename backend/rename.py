import asyncio
import os
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def main():
    async with AsyncSessionLocal() as db:
        result = await db.execute(text("SELECT id FROM merchants LIMIT 1"))
        row = result.first()
        merchant_id = row[0] if row else None
        print('merchant_id:', merchant_id)
        
        old_path = 'static/uploads/897993447f6a4a62aa622aadb54883af.jpeg'
        new_path = f'static/uploads/{merchant_id}_897993447f6a4a62aa622aadb54883af.jpeg'
        
        if merchant_id and os.path.exists(old_path):
            os.rename(old_path, new_path)
            print("Renamed")
        else:
            print("Skipped")

asyncio.run(main())

import asyncio
from app.database import async_session_maker
from app.models.user import User
from app.config import get_settings
from jose import jwt
from sqlalchemy import select
import urllib.request
import urllib.error
import ssl

async def test():
    async with async_session_maker() as db:
        res = await db.execute(select(User).limit(1))
        user = res.scalars().first()
    
    settings = get_settings()
    token = jwt.encode({"sub": str(user.id)}, settings.SECRET_KEY, algorithm="HS256")
    
    req = urllib.request.Request("http://localhost:8000/admin/marketing/newsletters")
    req.add_header("Cookie", f"access_token={token}")
    
    try:
        resp = urllib.request.urlopen(req, context=ssl._create_unverified_context())
        print("SUCCESS:", resp.code, resp.read().decode())
    except urllib.error.HTTPError as e:
        print("ERROR:", e.code, e.read().decode())

asyncio.run(test())

import asyncio
from fastapi.testclient import TestClient
from app.main import app
from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.merchant import Merchant
from sqlalchemy import text

client = TestClient(app)

async def test():
    async with AsyncSessionLocal() as db:
        # Get first user
        res = await db.execute(text("SELECT email, merchant_id FROM users LIMIT 1"))
        user = res.first()
        if not user:
            print("No users found.")
            return
            
        print("Testing with user:", user.email)
        
        # We need a valid JWT token. But TestClient can't easily mock Depends without app.dependency_overrides.
        pass

asyncio.run(test())

# Let's override the dependency for TestClient
from app.dependencies import get_current_user

async def mock_get_current_user():
    async with AsyncSessionLocal() as db:
        from sqlalchemy.future import select
        res = await db.execute(select(User).limit(1))
        return res.scalars().first()

app.dependency_overrides[get_current_user] = mock_get_current_user

response = client.get("/admin/billing/subscription")
print("GET /admin/billing/subscription:", response.status_code)
print(response.json())

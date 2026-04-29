import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
import uuid

@pytest.mark.asyncio
async def test_guest_cart_flow(client: AsyncClient, db: AsyncSession, merchant):
    # 1. Add product to cart
    # Create product first
    from app.models.product import Product, Category
    u = uuid.uuid4().hex[:8]
    cat = Category(name=f"Cat {u}", slug=f"cat-{u}", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    p = Product(name=f"Prod {u}", slug=f"prod-{u}", base_price=10.0, category_id=cat.id, merchant_id=merchant.id)
    db.add(p)
    await db.commit()
    await db.refresh(p)

    # Add to cart
    res = await client.post("/cart/items", json={"product_id": str(p.id), "quantity": 2})
    assert res.status_code == 201
    
    # Get session token from header
    session_token = res.headers.get("X-Session-Token")
    
    # 2. Get cart
    res = await client.get("/cart", headers={"X-Session-Token": session_token})
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["quantity"] == 2

@pytest.mark.asyncio
async def test_merge_cart(client: AsyncClient, db: AsyncSession, merchant):
    # 1. Create product and guest cart
    from app.models.product import Product, Category
    u = uuid.uuid4().hex[:8]
    cat = Category(name=f"Cat {u}", slug=f"cat-{u}", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    p = Product(name=f"Prod {u}", slug=f"prod-{u}", base_price=20.0, category_id=cat.id, merchant_id=merchant.id)
    db.add(p)
    await db.commit()
    await db.refresh(p)

    res = await client.post("/cart/items", json={"product_id": str(p.id), "quantity": 1})
    session_token = res.headers.get("X-Session-Token")

    # 2. Register and Login user
    await client.post("/auth/register", json={"email": "m@test.com", "full_name": "M", "password": "p"})
    login_res = await client.post("/auth/login", json={"email": "m@test.com", "password": "p"})
    token = login_res.json()["access_token"]

    # 3. Merge cart
    res = await client.post(
        "/cart/merge", 
        headers={"Authorization": f"Bearer {token}", "X-Session-Token": session_token}
    )
    assert res.status_code == 200

    # 4. Verify user cart has items
    res = await client.get("/cart", headers={"Authorization": f"Bearer {token}"})
    assert len(res.json()["items"]) == 1

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID
import uuid

@pytest.mark.asyncio
async def test_create_and_list_products(client: AsyncClient, db: AsyncSession, seed_roles, merchant):
    # 1. Create a category
    from app.models.product import Category
    u = uuid.uuid4().hex[:8]
    cat = Category(name=f"Electronics {u}", slug=f"electronics-{u}", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)

    # 2. Create a product
    from app.models.user import User, UserRole
    from app.services.auth_service import get_password_hash, create_access_token
    
    admin_user = User(
        email=f"admin-{u}@test.com", 
        full_name="Admin", 
        hashed_password=get_password_hash("p"),
        merchant_id=merchant.id
    )
    db.add(admin_user)
    await db.commit()
    await db.refresh(admin_user)
    
    # Assign catalog_admin role
    role = [r for r in seed_roles if r.name == "catalog_admin"][0]
    db.add(UserRole(user_id=admin_user.id, role_id=role.id))
    await db.commit()
    
    token = create_access_token({"sub": str(admin_user.id)})
    headers = {"Authorization": f"Bearer {token}"}

    # Create product via admin API
    res = await client.post(
        "/admin/products",
        json={
            "name": "Smartphone",
            "slug": "smartphone",
            "description": "A great phone",
            "base_price": "500.00",
            "category_id": str(cat.id)
        },
        headers=headers
    )
    assert res.status_code == 201
    
    # 3. List products via public API
    res = await client.get("/products")
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["name"] == "Smartphone"

@pytest.mark.asyncio
async def test_search_products(client: AsyncClient, db: AsyncSession, merchant):
    from app.models.product import Category, Product
    u = uuid.uuid4().hex[:8]
    cat = Category(name=f"Search Cat {u}", slug=f"search-cat-{u}", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    p = Product(name=f"Search Phone {u}", slug=f"search-phone-{u}", description="A fancy mobile device", base_price=100.0, category_id=cat.id, merchant_id=merchant.id)
    db.add(p)
    await db.commit()
    
    # Search for "fancy" or "mobile"
    res = await client.get("/products?q=fancy")
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) >= 1
    assert any("fancy" in item["description"].lower() for item in data["items"])

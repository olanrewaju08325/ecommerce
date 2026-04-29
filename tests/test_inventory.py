import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.auth_service import get_password_hash, create_access_token

@pytest.mark.asyncio
async def test_inventory_adjustments(client: AsyncClient, db: AsyncSession, seed_roles, merchant):
    # 1. Setup Admin, Product, Warehouse, Inventory
    from app.models.user import User, UserRole
    from app.models.product import Product, Category
    from app.models.inventory import Warehouse, InventoryItem

    admin = User(email="inv@test.com", full_name="Inv", hashed_password=get_password_hash("p"), merchant_id=merchant.id)
    db.add(admin)
    await db.commit()
    
    role = [r for r in seed_roles if r.name == "inventory_admin"][0]
    db.add(UserRole(user_id=admin.id, role_id=role.id))
    await db.commit()
    
    token = create_access_token({"sub": str(admin.id)})
    headers = {"Authorization": f"Bearer {token}"}

    cat = Category(name="C4", slug="c4", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    p = Product(name="P4", slug="p4", base_price=10.0, category_id=cat.id, merchant_id=merchant.id)
    db.add(p)
    await db.commit()
    w = Warehouse(name="W1", location="L1", merchant_id=merchant.id)
    db.add(w)
    await db.commit()
    inv = InventoryItem(product_id=p.id, warehouse_id=w.id, quantity=10, merchant_id=merchant.id)
    db.add(inv)
    await db.commit()

    # 2. Adjust stock
    res = await client.patch(f"/admin/inventory/{inv.id}?delta=5", headers=headers)
    assert res.status_code == 200
    assert res.json()["quantity"] == 15

    # 3. Bulk adjust
    res = await client.post(
        "/admin/inventory/bulk-adjust",
        json={"adjustments": [{"inventory_item_id": str(inv.id), "delta": -10}]},
        headers=headers
    )
    assert res.status_code == 200
    
    await db.refresh(inv)
    assert inv.quantity == 5
